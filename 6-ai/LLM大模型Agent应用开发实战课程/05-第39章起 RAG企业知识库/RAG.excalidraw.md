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
3e78257b8b91c1173aaff938f8b8f9d535428374: [[RAG 文档 loader]]

b20fe9a9af2c482dc05e688f4bfca1afc8ccf7b1: markdown-image

%%
## Drawing
```compressed-json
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
```
%%