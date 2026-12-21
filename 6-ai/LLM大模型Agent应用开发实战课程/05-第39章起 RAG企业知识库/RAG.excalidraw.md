---

excalidraw-plugin: parsed
tags: [excalidraw]

---
==⚠  Switch to EXCALIDRAW VIEW in the MORE OPTIONS menu of this document. ⚠== You can decompress Drawing data with the command palette: 'Decompress current Excalidraw file'. For more info check in plugin settings under 'Saving'
# 安装依赖包

```bash
# 0. 建项目
mkdir chapter45-enterprise-rag && cd chapter45-enterprise-rag
uv init

# 1. Web 底座（最先装——没有它连 /docs 都打不开）
uv add fastapi uvicorn python-dotenv

# 2. LangChain 核心（后面所有模块的地基）
uv add langchain langchain-core langchain-community

# 3. LLM / Embedding 提供方（OpenAI 兼容接口 + 本地 Ollama）
uv add langchain-openai langchain-ollama

# 4. 向量库与切分（pgvector + 文本切分器）
uv add langchain-postgres langchain-text-splitters

# 5. 编排 / Agent / 追踪（LangGraph + DeepAgents + LangSmith）
uv add langgraph deepagents langsmith

# 6. 文档解析（pypdf 读 PDF，psycopg 连 Postgres）
uv add pypdf "psycopg[binary]"

# 7. 进度条等工具
uv add tqdm
```
# 向量结果sucq

```python
import numpy as np
from langchain_openai import OpenAIEmbeddings # 或 DashScopeEmbeddings


embedding_model = OpenAIEmbeddings(
            model="qwen3.7-text-embedding",
            api_key=OS.get_env("api_key"),
            base_url=os.getn_env("base_url"),
            # 可选：指定输出向量维度（text-embedding-v3 支持 1024 / 768 / 512 等，需与 pgvector 表字段维度一致）
            dimensions=1024,
            # 关键坑点：百炼 OpenAI 兼容接口要求关闭 token 长度预检查（否则传 token 数组会报错）
            check_embedding_ctx_length=False,
        )

def cosine_sim(a, b):
    a, b = np.array(a), np.array(b)
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))

# 1. 构造三组测试文本：原句、同义改写（正样本）、无关干扰（负样本）
doc = "员工每年享有10天带薪年假，需提前3个工作日在OA系统提交审批。"
pos_query = "年假有几天，怎么请假？"          # 语义高度相关，但字面重合度低
neg_query = "公司食堂午饭几点开餐？"          # 完全无关

v_doc, v_pos, v_neg = embedding_model.embed_documents([doc, pos_query, neg_query])

# 2. 检查向量健康度
print("维度:", len(v_doc))
print("L2范数 (是否为1.0左右):", np.linalg.norm(v_doc)) # 主流模型默认做过L2归一化，范数约为1.0
print("是否含NaN或全0:", np.isnan(v_doc).any(), np.all(np.array(v_doc) == 0))

# 3. 检查语义区分度
print(f"正样本相似度: {cosine_sim(v_doc, v_pos):.4f}")  # 正常一般 > 0.65 ~ 0.80
print(f"负样本相似度: {cosine_sim(v_doc, v_neg):.4f}")  # 正常一般 < 0.35
```
# documents

```sql
CREATE TABLE knowledge_documents (
    id BIGSERIAL PRIMARY KEY,
    tenant_id VARCHAR(128) NOT NULL,
    title VARCHAR(255) NOT NULL,
    source_type VARCHAR(64) NOT NULL,
    source_uri TEXT,
    file_type VARCHAR(32),
    status VARCHAR(32) NOT NULL,
    version VARCHAR(64),
    created_by VARCHAR(128),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```
# chunks

```sql
CREATE TABLE knowledge_chunks (
    id BIGSERIAL PRIMARY KEY,
    tenant_id VARCHAR(128) NOT NULL,
    document_id BIGINT NOT NULL,
    chunk_index INT NOT NULL,
    content TEXT NOT NULL,
    metadata JSONB,
    token_count INT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```
# query_logs

```sql
CREATE TABLE knowledge_query_logs (
    id BIGSERIAL PRIMARY KEY,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128),
    question TEXT NOT NULL,
    rewritten_question TEXT,
    retrieved_chunk_ids JSONB,
    answer TEXT,
    latency_ms INT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```
# upload documents

```python
import os
import uuid
import shutil
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, Form, BackgroundTasks, HTTPException

router = APIRouter(prefix="/api/v1/knowledge", tags=["Knowledge"])
UPLOAD_DIR = Path("./tmp_uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
ALLOWED_EXTS = {".pdf", ".md", ".txt"}


@router.post("/upload")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    tenant_id: str = Form("default"),
):
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTS:
        raise HTTPException(status_code=400, detail=f"不支持的文件格式: {ext}")

    doc_id = f"doc_{uuid.uuid4().hex[:12]}"
    save_path = UPLOAD_DIR / f"{doc_id}{ext}"

    # 1. 流式写入临时文件（避免大文件直接 await file.read() 撑爆内存）
    with save_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # 2. 写入主表 knowledge_documents，初始状态设为 processing（此处略去具体 ORM 语句）
    # await create_doc_record(doc_id=doc_id, filename=file.filename, tenant_id=tenant_id, status="processing")

    # 3. 丢进后台任务执行解析与向量化，接口立刻返回
    background_tasks.add_task(
        ingest_document_pipeline,
        file_path=str(save_path),
        ext=ext,
        doc_id=doc_id,
        filename=file.filename,
        tenant_id=tenant_id,
    )

    return {"doc_id": doc_id, "filename": file.filename, "status": "processing"}
```
# load documents

```python
import json
from sqlalchemy import text
from langchain_community.document_loaders import PyMuPDFLoader, TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_openai import OpenAIEmbeddings  # 兼容百炼 DashScope / OpenAI 协议

# 初始化 Embedding 模型（注意：不要用 ChatOpenAI 调 Embedding 模型）
embeddings = OpenAIEmbeddings(
    model="text-embedding-v3",
    base_url="https://dashscope.aliyuncs.com/compatible-mode/v1",
    api_key=os.getenv("DASHSCOPE_API_KEY"),
    chunk_size=10,  # 每次 API 请求最多打包的文本条数，防止触发厂商单次批处理上限
)


def parse_and_split(file_path: str, ext: str, doc_id: str, filename: str, tenant_id: str):
    """步骤 2 & 3：加载文档并切分为带标准 metadata 的 Document 列表"""
    if ext == ".pdf":
        loader = PyMuPDFLoader(file_path)
    else:
        loader = TextLoader(file_path, encoding="utf-8")

    raw_docs = loader.load()

    # 中文场景优先按双换行、换行、句号、逗号递归切分
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=500,
        chunk_overlap=80,
        separators=["\n\n", "\n", "。", "！", "？", "；", " ", ""],
        add_start_index=True,
    )
    chunks = splitter.split_documents(raw_docs)

    # 清洗并补充标准 metadata（扁平、基础类型），同时给正文加上文档名上下文
    for idx, chunk in enumerate(chunks):
        chunk.page_content = f"[文档: {filename}]\n{chunk.page_content.strip()}"
        chunk.metadata = {
            "tenant_id": tenant_id,
            "document_id": doc_id,
            "source": filename,
            "page": int(chunk.metadata.get("page", 0)) + 1,
            "chunk_index": idx,
        }
    return chunks


async def ingest_document_pipeline(
    file_path: str, ext: str, doc_id: str, filename: str, tenant_id: str
):
    """完整后台入库任务"""
    try:
        # 1. 解析与切分（CPU/IO 操作，生产大文件可用 asyncio.to_thread 避免阻塞事件循环）
        chunks = parse_and_split(file_path, ext, doc_id, filename, tenant_id)
        if not chunks:
            raise ValueError("文档解析结果为空")

        # 2. 批量生成向量（aembed_documents 是异步批量接口）
        texts = [c.page_content for c in chunks]
        vectors = await embeddings.aembed_documents(texts)

        # 3. 批量写入 PostgreSQL（同时写入向量列与全文检索 tsvector）
        insert_sql = text("""
            INSERT INTO knowledge_chunks (
                tenant_id, document_id, chunk_index, content, metadata, embedding, fts_vector
            ) VALUES (
                :tenant_id, :document_id, :chunk_index, :content, :metadata::jsonb,
                :embedding::vector, to_tsvector('simple', :content)
            )
        """)

        rows = [
            {
                "tenant_id": tenant_id,
                "document_id": doc_id,
                "chunk_index": chunk.metadata["chunk_index"],
                "content": chunk.page_content,
                "metadata": json.dumps(chunk.metadata, ensure_ascii=False),
                "embedding": str(vec),  # pgvector 接受 "[0.1, 0.2, ...]" 字符串格式
            }
            for chunk, vec in zip(chunks, vectors)
        ]

        async with AsyncSessionLocal() as session:
            await session.execute(insert_sql, rows)
            # 更新主表状态为 completed
            # await session.execute(text("UPDATE knowledge_documents SET status='completed' WHERE id=:id"), {"id": doc_id})
            await session.commit()

    except Exception as e:
        # 失败时更新主表状态为 failed 并记录 error_msg，方便前端展示重试按钮
        print(f"[IngestFailed] doc_id={doc_id}, err={e}")
    finally:
        # 4. 清理本地临时文件
        if os.path.exists(file_path):
            os.remove(file_path)
```

# Markdown Images

# 0. 建项目
mkdir chapter45-enterprise-rag && cd chapter45-enterprise-rag
uv init

# 1. Web 底座（最先装——没有它连 /docs 都打不开）
uv add fastapi uvicorn python-dotenv

# 2. LangChain 核心（后面所有模块的地基）
uv add langchain langchain-core langchain-community

# 3. LLM / Embedding 提供方（OpenAI 兼容接口 + 本地 Ollama）
uv add langchain-openai langchain-ollama

# 4. 向量库与切分（pgvector + 文本切分器）
uv add langchain-postgres langchain-text-splitters

# 5. 编排 / Agent / 追踪（LangGraph + DeepAgents + LangSmith）
uv add langgraph deepagents langsmith

# 6. 文档解析（pypdf 读 PDF，psycopg 连 Postgres）
uv add pypdf "psycopg[binary]"

# 7. 进度条等工具
uv add tqdm

<!-- excalidraw-markdown-image:b20fe9a9af2c482dc05e688f4bfca1afc8ccf7b1 -->

|阶段|对应章节|`uv add` 命令|装完能做什么|
|---|---|---|---|
|① Web 底座|45|`fastapi uvicorn python-dotenv`|启动服务、打开 `/docs`、读 `.env`|
|② Mini RAG|39|`langchain-core langchain-ollama langchain-openai langchain-text-splitters python-dotenv`|跑通最小"切块→Embedding→InMemoryVectorStore→生成"|
|③ 文档解析（教学版）|40|`pymupdf python-docx beautifulsoup4 lxml`|解析 PDF / Word / HTML|
|③' 文档解析（框架版）|40 框架|`langchain-community pypdf docx2txt unstructured openpyxl pandas jq`  <br>`pymupdf pytesseract pillow`|Document Loader 全家桶 + OCR|
|④ Chunk 切分|41|`langchain-text-splitters tiktoken`|递归 / Token / Markdown Header / 父子切块|
|⑤ Embedding + 向量库|42|`langchain-postgres asyncpg`（框架版）  <br>或 `langchain-chroma chromadb`（教学版）|pgvector / Chroma 持久化向量库|
|⑥ 高级检索|43|`rank-bm25 langchain-cohere langgraph langsmith`|混合召回 + Cohere Rerank + 工作流|
|⑦ 评估|44|`ragas` 或 `langsmith`|离线打分 / 全链路评测|
|⑧ 上传接口|40/45|`python-multipart`|`UploadFile = File(...)` 接收上传|

<!-- /excalidraw-markdown-image:b20fe9a9af2c482dc05e688f4bfca1afc8ccf7b1 -->

# Excalidraw Data

## Text Elements
RAG ^CzxyJ7s5

开发 ^HjDmQEI2

上传 / 指定文档TXT / MD / HTML / DOCX /PDF ^tsBjjiRL

① 解析 ParsedDocumentpymupdf / pypdf /python-docx / bs4
 ^sQ2TFBtQ

② 切块 ChunkDocument按标题/段落/页码/表格，留overlap
 ^3NWrK0t2

③ Embedding 向量化Ollama / OpenAI，建库查询同模型
 ^KXerVIn8

④ 写入 Vector Store向量 + 原文 + metadata
 ^LOWHPuQl

⑤ 状态 = indexed可检索
 ^KsgxUyL6

rag原理 ^BMVa5bI9

向量化的结果
常见于表按 OpenAI text-embedding-3-small 的 1536 维设计，
阿里云百炼 text-embedding-v3/v4 或 bge-m3/bge-large-zh 等默认输出 1024 维的模型 ^7ogSXdW7

OpenAIEmbeddings ^v5MfgYGB

向量维度在数据库存储和相似度计算层面上是绝对不能混用兼容的，哪怕 1536 维比 1024 维“多”也不行。 ^zOcZNndG

向量化结果验证 ^UpSYDA4B

一串 1024 维的浮点数（比如 [0.012, -0.045, ...]），人类是无法判断好坏的——单个维度没有固定物理含义， ^eSpP4iJ0

向量的质量只能通过“相对几何关系”和“下游检索表现”来验证。 ^gXWWfqMf

判定标准：

健康信号：L2 范数接近 1.0；正样本相似度 显著高于 负样本相似度（差值至少在 0.25 以上）。

异常信号（各向异性坍缩）：如果任意两句毫无关系的话算出来的相似度都在 0.75 以上，说明模型对你的垂直领域文本区分度极差，或者在调用接口时传错了参数（比如把 query 和 document 混用了错误的指令前缀）。 ^6dd1CnXk

用户 ^YkH6oKcs

大模型 ^GV5bEbAN

agent ^0Gw97zsw

retriever ^hba3Hia8

vector ^Whtuf4US

## Element Links
zDEu20PO: [[6-ai/LLM大模型Agent应用开发实战课程/05-第39章起 RAG企业知识库/RAG.excalidraw.md#安装依赖包]]

rvflM5ke: [[6-ai/LLM大模型Agent应用开发实战课程/05-第39章起 RAG企业知识库/RAG.excalidraw.md#向量结果sucq]]

DUr1Nmv0: [[6-ai/LLM大模型Agent应用开发实战课程/05-第39章起 RAG企业知识库/RAG.excalidraw.md#documents]]

a1Kl8ZWk: [[6-ai/LLM大模型Agent应用开发实战课程/05-第39章起 RAG企业知识库/RAG.excalidraw.md#chunks]]

BQCge4fG: [[6-ai/LLM大模型Agent应用开发实战课程/05-第39章起 RAG企业知识库/RAG.excalidraw.md#query_logs]]

w32mXAwN: [[6-ai/LLM大模型Agent应用开发实战课程/05-第39章起 RAG企业知识库/RAG.excalidraw.md#upload documents]]

sC4ZpYGc: [[6-ai/LLM大模型Agent应用开发实战课程/05-第39章起 RAG企业知识库/RAG.excalidraw.md#load documents]]

## Embedded Files
b20fe9a9af2c482dc05e688f4bfca1afc8ccf7b1: markdown-image

%%
## Drawing
```compressed-json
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

R+ZV2HMRJIRauzBLEIsCAA==
```
%%