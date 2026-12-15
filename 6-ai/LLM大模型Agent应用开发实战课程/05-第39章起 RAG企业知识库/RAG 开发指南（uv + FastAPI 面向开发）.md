---
title: "RAG 开发指南（uv + FastAPI 面向开发）"
type: obsidian-note
source: "第 39～45 章｜RAG 企业知识库（LLM 大模型 Agent 应用开发实战课程）"
created: 2026-12-15
status: 已完成
tags:
  - course/llm-agent
  - rag
  - fastapi
  - uv
  - 开发指南
  - 项目架构
---

# RAG 开发指南（uv + FastAPI 面向开发）

> [!abstract] 本篇重点
> - ==一条主线两条链路==：RAG 项目 = **离线入库链路**（文档→解析→切块→向量化→索引）+ **在线问答链路**（提问→检索→拼上下文→生成→带来源回答）。
> - ==先装哪些包==：起步只需 `fastapi uvicorn python-dotenv`，再按链路追加解析 / 切分 / Embedding / 向量库 / 检索 / 评估包（见 [[#二、从零起步：uv 初始化与依赖安装顺序]]）。
> - ==PDF 解析没有银弹==：教学版用 `pymupdf`（`import fitz`）文本型 PDF；框架版用 `pypdf`/`PyMuPDFLoader`；扫描件必须上 `pytesseract` OCR（见 [[#4.1 文档解析包（PDF / Word / HTML / Excel）]]）。
> - ==架构分层是骨架==：`前端 → FastAPI API → EnterpriseKnowledgeService → RAG Core（6 个 Service）→ Storage`（见 [[#五、RAG 项目架构整体全貌]]）。
> - ==检索决定上限，生成决定下限，评估决定你能不能发现差距== —— 全篇一句话总纲。

> [!note] 大白话
> **RAG 就是给大模型开卷考试：先把公司文档整理成一张张"资料卡片"存进书架（离线入库），用户提问时先去书架翻出最相关的几张卡片，再让模型照着卡片答题并标明出处（在线问答）。** 这套项目就是把这两件事用 FastAPI 包成一个能上传、能提问、能追溯、能评估的 Web 服务。

> [!info] 导航与来源
> - 课程主线：[[第 39 章｜RAG 原理]] → [[第 40 章｜企业文档解析]] → [[第 41 章｜Chunk 文档切分]] → [[第 42 章｜Embedding 与 Vector Database]] → [[第 43 章｜高级 Retrieval]] → [[第 44 章｜RAG Evaluation]] → [[第 45 章｜项目三：企业 AI 知识库]]
> - 全链路原理补充：[[AI胡说八道？RAG全链路深度拆解（详细整理版）]]、[[大模型总幻觉？RAG 一次讲透（详细整理版）]]
> - 速查入口：[[RAG总结]]（两个 zip 代码包与启动命令）
> - **定位**：本篇是「**面向开发的落地说明书**」——把 39～45 章的命令、包、流程、Schema、知识点抽出来串成一条能照着做的线；原理细节回到各章讲义。

> [!tip]- 配套可编辑 Excalidraw 图（点开即可拖拽修改，切换 EXCALIDRAW VIEW）
> 1. 逻辑骨架：![[RAG 全链路逻辑总览.excalidraw|1500]]
> 2. 开发顺序：![[RAG 开发顺序路线图.excalidraw|1500]]
> 3. 架构全貌：![[RAG 项目架构分层图.excalidraw|1500]]

## 本篇导航

- [[#一、先看全貌：一条主线，两条链路]]
- [[#二、从零起步：uv 初始化与依赖安装顺序]]
- [[#三、执行流程图]]
- [[#四、RAG 相关包逐个解释]]
- [[#五、RAG 项目架构整体全貌]]
- [[#六、文档中提出的知识点清单（按章节）]]
- [[#七、从看懂到跑通：学习路径与落地清单]]
- [[#附录 A：依赖包一键速查表]]
- [[#附录 B：命令速查]]
- [[#附录 C：术语中英对照]]

---

## 一、先看全貌：一条主线，两条链路

### 1.1 全链路一图看懂

```mermaid
flowchart TB
    subgraph OFF["📦 离线入库链路（Indexing）— 一次性的重活"]
        direction TB
        O1["上传 / 指定文档<br/>TXT / MD / HTML / DOCX / PDF"] --> O2["① 解析 ParsedDocument<br/>pymupdf / pypdf / python-docx / bs4"]
        O2 --> O3["② 切块 ChunkDocument<br/>按标题/段落/页码/表格，留 overlap"]
        O3 --> O4["③ Embedding 向量化<br/>Ollama / OpenAI，建库查询同模型"]
        O4 --> O5["④ 写入 Vector Store<br/>向量 + 原文 + metadata"]
        O5 --> O6["⑤ 状态 = indexed<br/>可检索"]
    end
    subgraph ON["⚡ 在线问答链路（Query）— 每次请求"]
        direction TB
        Q1["用户提问 + 鉴权"] --> Q2["① 构造 metadata_filter<br/>tenant / 部门 / 版本前置过滤"]
        Q2 --> Q3["② 高级 Retrieval<br/>Query 改写 → 多路召回 → MMR → Rerank"]
        Q3 --> Q4["③ 返回 TopK Chunk"]
        Q4 --> Q5["④ Context Builder<br/>拼资料 + 约束 Prompt"]
        Q5 --> Q6["⑤ Grounded Answer<br/>基于资料生成 + sources"]
        Q6 --> Q7["⑥ 记 Query Log + 收 Feedback"]
    end
    subgraph EVAL["📊 贯穿：Evaluation 闭环"]
        E1["检索：Recall@K / MRR / NDCG"]
        E2["生成：Faithfulness / Relevance / Citation"]
    end
    O6 -.->|"供检索"| Q3
    Q7 -.->|"沉淀 bad case"| EVAL
    EVAL -.->|"调切块 / 召回 / Prompt"| OFF
    EVAL -.->|"调阈值 / 权重"| ON
    classDef off fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef on fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef ev fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class O1,O2,O3,O4,O5,O6 off
    class Q1,Q2,Q3,Q4,Q5,Q6,Q7 on
    class E1,E2 ev
```

> [!tip] 💡 大白话
> **左边是"闭馆时整理书架"（慢、一次性），右边是"开馆后帮读者查资料答题"（快、每次请求），下面那圈评估是"定期复盘哪里找错了"。做项目先跑通左边，再接右边，最后补评估。**

### 1.2 分层架构一句话

```text
前端页面（文档管理 / 问答 / 反馈）
   ↓
FastAPI API（documents / chat / feedback）
   ↓
EnterpriseKnowledgeService（业务编排层）
   ↓
RAG Core：解析 / 切块 / Embedding / 检索 / 生成 / 评估 六个 Service
   ↓
Storage：InMemory（教学）或 PostgreSQL + pgvector（生产）
```

> [!important] 面试要主动说的一句话
> **企业知识库不是一个单点问答接口，它至少有"入库"和"问答"两条链路。** 只做问答的同学，面试官会追问：文档怎么上传？解析失败怎么办？文档更新怎么重建索引？反馈怎么收集？效果怎么评估？

---

## 二、从零起步：uv 初始化与依赖安装顺序

### 2.1 为什么先讲安装顺序

课程里每章都有一条 `uv add ...`，分散在 39～45 章。新手最容易卡在"到底先装什么"。下面按**依赖链路的先后顺序**重排，照着做即可：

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

> [!note] 教学版更省事
> 上面是**框架版（第 45 章补充）**的完整依赖。如果只想先跑通**手写教学版**（第 39～45 章的 InMemory 版），起步只要 `fastapi uvicorn python-dotenv`，再按需加解析包即可 —— 教学版用纯 Python dataclass + 内存字典，不装数据库也能跑。

### 2.2 分阶段依赖对照表（按章节）

| 阶段 | 对应章节 | `uv add` 命令 | 装完能做什么 |
|---|---|---|---|
| ① Web 底座 | 45 | `fastapi uvicorn python-dotenv` | 启动服务、打开 `/docs`、读 `.env` |
| ② Mini RAG | 39 | `langchain-core langchain-ollama langchain-openai langchain-text-splitters python-dotenv` | 跑通最小"切块→Embedding→InMemoryVectorStore→生成" |
| ③ 文档解析（教学版） | 40 | `pymupdf python-docx beautifulsoup4 lxml` | 解析 PDF / Word / HTML |
| ③' 文档解析（框架版） | 40 框架 | `langchain-community pypdf docx2txt unstructured openpyxl pandas jq`<br/>`pymupdf pytesseract pillow` | Document Loader 全家桶 + OCR |
| ④ Chunk 切分 | 41 | `langchain-text-splitters tiktoken` | 递归 / Token / Markdown Header / 父子切块 |
| ⑤ Embedding + 向量库 | 42 | `langchain-postgres asyncpg`（框架版）<br/>或 `langchain-chroma chromadb`（教学版） | pgvector / Chroma 持久化向量库 |
| ⑥ 高级检索 | 43 | `rank-bm25 langchain-cohere langgraph langsmith` | 混合召回 + Cohere Rerank + 工作流 |
| ⑦ 评估 | 44 | `ragas` 或 `langsmith` | 离线打分 / 全链路评测 |
| ⑧ 上传接口 | 40/45 | `python-multipart` | `UploadFile = File(...)` 接收上传 |

> [!warning] 常见坑
> - `psycopg[binary]` 在 zsh / bash 里 **要加引号** `"psycopg[binary]"`，否则方括号被当通配符。
> - 框架版的 `ParentDocumentRetriever`、`MultiQueryRetriever`、`EnsembleRetriever`、`CohereRerank` 都在 `langchain-classic` / `langchain-community` 里，只装 `langchain` 主包会导入失败（第 41/43 章专门补过 `uv add langchain-classic`）。
> - `rank-bm25` 提供 BM25 算法本体；LangChain 侧的 `BM25Retriever` 在 `langchain-community`。二者配套使用。

### 2.3 环境变量与外部服务

框架版用三个外部依赖，配置写进 `.env`（模板 `.env.example`）：

```ini
DEEPSEEK_API_KEY=your_deepseek_api_key        # DeepSeek 生成答案（OpenAI 兼容）
OLLAMA_BASE_URL=http://localhost:11434         # 本地 Embedding
OLLAMA_EMBEDDING_MODEL=nomic-embed-text        # 向量维度 768
POSTGRES_URL=postgresql+psycopg://rag:rag123@localhost:5432/rag_db
LANGSMITH_TRACING=true                         # 全链路追踪
LANGSMITH_API_KEY=your_langsmith_api_key
```

```bash
ollama pull nomic-embed-text   # 拉 Embedding 模型
ollama serve                    # 起 Ollama
docker compose up -d            # 起 pgvector/pgvector:pg16 镜像的 PostgreSQL
cp .env.example .env            # 填真实 Key
```

> [!tip] 💡 大白话
> **LangChain 负责"流水线零件"，Ollama 负责"把文字变成坐标"，PostgreSQL+pgvector 负责"存坐标并快速找相近的"，DeepSeek 负责"最后答题"，LangSmith 负责"全程录像"。** uv 只是帮你把这些零件版本锁好、一键装齐。

---

## 三、执行流程图

> [!note] 大白话
> 这一节把"代码到底怎么流动"画成图。三条图分别对应：离线入库、在线问答、以及一次 HTTP 请求的完整时序。

### 3.1 离线入库链路（`index_file`）

```mermaid
flowchart TB
    S["index_file(file_path, tenant_id, version...)"] --> C0["建 KnowledgeDocumentRecord<br/>status=UPLOADED"]
    C0 --> C1["status=PARSING<br/>document_parsing_service.parse_file()"]
    C1 --> J{"解析状态?<br/>failed / unsupported / need_ocr"}
    J -->|是| FAILED["status=FAILED<br/>记 error_message，直接返回"]
    J -->|否| C2["覆盖 document_id + 写 metadata<br/>status=CHUNKING"]
    C2 --> C3["document_chunking_service.split_document()<br/>ChunkConfig(strategy, size, overlap)"]
    C3 --> C4["给每个 chunk 补 metadata<br/>tenant/department/version/is_latest"]
    C4 --> C5["status=EMBEDDING<br/>retrieval_service.index_chunks()"]
    C5 --> C6["status=INDEXED<br/>chunk_count = len(chunks)"]
    C6 --> OK["返回 IndexFileResult"]
    classDef step fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef good fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    class S,C0,C1,C2,C3,C4,C5 step
    class C6,OK good
    class FAILED,J bad
```

**文档状态机**（`KnowledgeDocumentStatus`）：

```mermaid
stateDiagram-v2
    [*] --> UPLOADED
    UPLOADED --> PARSING
    PARSING --> CHUNKING
    PARSING --> FAILED: 解析失败/需OCR
    CHUNKING --> EMBEDDING
    EMBEDDING --> INDEXED
    EMBEDDING --> FAILED: 异常
    CHUNKING --> FAILED: 异常
    INDEXED --> [*]
```

### 3.2 在线问答链路（`chat`）

```mermaid
flowchart TB
    Q["KnowledgeChatRequest<br/>question / tenant / top_k"] --> M["构造 metadata_filter<br/>tenant_id + 自定义 + is_latest"]
    M --> R["AdvancedRetrievalService.retrieve()<br/>RetrievalConfig:"]
    R --> R1["mode=HYBRID（向量 0.7 + 关键词 0.3）"]
    R --> R2["use_query_rewrite / use_multi_query"]
    R --> R3["use_mmr 去冗余 + use_rerank 精排"]
    R --> R4["min_score / max_context_chars 兜底与截断"]
    R1 --> A["AnswerGenerator.generate()"]
    R2 --> A
    R3 --> A
    R4 --> A
    A --> S["组装 sources<br/>chunk_id / source_path / heading / page / score"]
    S --> RESP["KnowledgeChatResponse<br/>answer + sources + context + fallback"]
    RESP --> LOG["save_query_log（问题/答案/chunk/分数/来源/fallback）"]
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef r fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class Q,M q
    class R,R1,R2,R3,R4,A r
    class S,RESP,LOG ok
```

### 3.3 一次 HTTP 问答请求的时序

```mermaid
sequenceDiagram
    participant U as 前端/用户
    participant API as FastAPI Router
    participant AUTH as get_current_user
    participant SVC as EnterpriseKnowledgeService
    participant RET as AdvancedRetrievalService
    participant VDB as Vector Store(pgvector)
    participant GEN as AnswerGenerator
    participant REPO as Repository(Query Log)

    U->>API: POST /api/v1/enterprise-kb/chat
    API->>AUTH: 校验 x-api-key / x-user-id
    AUTH-->>API: CurrentUser
    API->>SVC: chat(KnowledgeChatRequest)
    SVC->>SVC: 构造 metadata_filter（权限前置）
    SVC->>RET: retrieve(query, config)
    RET->>RET: Query 改写 / Multi-query
    RET->>VDB: 向量检索 + BM25 混合召回
    VDB-->>RET: TopK Chunk
    RET->>RET: RRF 融合 → MMR → Rerank
    RET-->>SVC: AdvancedRetrievalResponse(context, results)
    SVC->>GEN: generate(question, retrieval_response)
    GEN-->>SVC: Grounded Answer（无资料则兜底拒答）
    SVC->>REPO: save_query_log(...)
    SVC-->>API: KnowledgeChatResponse
    API-->>U: ApiResponse{answer, sources, fallback_reason, debug}
```

> [!important] 权限过滤必须前置
> **不要先全库检索再过滤** —— 那样无权限内容可能在日志、Rerank、上下文阶段就已经暴露。检索前就用 `metadata_filter`（tenant_id / department / is_latest / allowed_roles）把范围锁死。

---

## 四、RAG 相关包逐个解释

> [!note] 大白话
> 这一节回答"这些包到底是干嘛的"。按链路分组，重点讲 PDF 解析包，因为它是企业知识库最容易被低估、也最容易翻车的一环。

### 4.1 文档解析包（PDF / Word / HTML / Excel）

| 包 | 导入方式 | 负责什么 | 什么时候用 / 注意 |
|---|---|---|---|
| **pymupdf** | `import fitz` | 读 PDF 文本 + **页码 + 坐标 + 布局**，`fitz.open()` → `page.get_text("text")` | 教学版主力；文本型 PDF 首选，能保留页码；**图片型（扫描件）提不出文字，需 OCR** |
| **pypdf** | `PyPDFLoader` | 纯 Python 读 PDF，LangChain `PyPDFLoader` 底层 | 框架版 Document Loader 用；轻量但排版信息弱于 PyMuPDF |
| **pdfplumber** | `import pdfplumber` | 表格 / 字符级提取强 | 讲义未在主线使用，遇到"PDF 表格错乱"时的备选（🧩 工程常识补充，非课程原话） |
| **pytesseract + pillow** | `pytesseract.image_to_string()` | **OCR**：把扫描件 / 图片型 PDF 里的图转成文字 | PyMuPDF 官方指出图片型内容需 OCR，依赖 Tesseract 引擎；解析状态对应 `need_ocr` |
| **python-docx** | `from docx import Document` | 解析 Word `.docx` 段落 + 表格 | 讲义强调：Word 表格**不一定是规则矩阵**（合并/缺失单元格），解析比二维数组复杂 |
| **docx2txt** | `Docx2txtLoader` | LangChain 侧轻量读 `.docx` | 框架版 Document Loader 用 |
| **beautifulsoup4 + lxml** | `from bs4 import BeautifulSoup` | 解析 HTML，`get_text(separator=...)` 提正文 | 教学版主力；`lxml` 是解析后端 |
| **openpyxl** | — | 解析 Excel `.xlsx` | 框架版 `openpyxl` loader；表格结构化时用 |
| **pandas** | `import pandas as pd` | 表格数据规整 | 框架版可选 |
| **unstructured** | `UnstructuredMarkdownLoader` 等 | 多格式非结构化文档统一解析 | 输出带 `page_number / category / element_id` 等丰富 metadata，适合"元素级"切分 |
| **jq** | — | JSON 字段抽取 | `JSONLoader` 按 jq 表达式取字段 |
| **pathlib / mimetypes** | 标准库 | 识别文件路径与后缀，路由到对应 Parser | 无需安装 |

> [!important] PDF 解析是项目第一大难点（面试原话可直接用）
> **"企业知识库最难的地方不是调大模型，而是文档解析。不同格式文档结构差异很大，PDF 可能存在页眉页脚、表格错乱、扫描件无法提取文本等问题。我把解析结果统一成 ParsedDocument / ParsedElement，并保留 page_number、element_type、source_path、metadata 和 errors，方便后续 Chunk 切分和问题排查。"**

**统一解析 Schema**（不管什么格式，先进同一个结构，后面 Chunk 就不用分支判断）：

```python
class ParsedElementType(str, Enum):
    TITLE / PARAGRAPH / TABLE / LIST / CODE / PAGE_TEXT / UNKNOWN

class ParseStatus(str, Enum):
    SUCCESS / PARTIAL_SUCCESS / FAILED / NEED_OCR / UNSUPPORTED

@dataclass
class ParsedElement:
    element_id: str; type: ParsedElementType; content: str
    page_number: int | None = None; order_index: int = 0
    metadata: dict = field(default_factory=dict)

@dataclass
class ParsedDocument:
    document_id: str; title: str; source_path: str; file_name: str; file_type: str
    text: str; elements: list[ParsedElement]; status: ParseStatus
    metadata: dict = field(default_factory=dict); errors: list[str] = field(default_factory=list)
```

### 4.2 切分与 Embedding 包

| 包 | 关键对象 | 作用 |
|---|---|---|
| **langchain-text-splitters** | `RecursiveCharacterTextSplitter`、`MarkdownHeaderTextSplitter`、`TokenTextSplitter`、`Language` | 递归 / Markdown 标题 / Token / 按代码语言切块；`chunk_overlap` 缓解边界丢信息 |
| **tiktoken** | — | OpenAI Token 计数，`TokenTextSplitter` 按 token 而非字符切 |
| **langchain-ollama** | `OllamaEmbeddings` | 本地 Embedding（`nomic-embed-text`，768 维），离线可跑、无 API 成本 |
| **langchain-openai** | `OpenAIEmbeddings` / `ChatOpenAI` | 走 OpenAI 兼容接口接 DeepSeek 等生成/向量模型 |

7 种切分策略（`ChunkStrategy`）：`fixed_size` / `paragraph` / `page` / `element` / `heading` / `table_aware` / `code_aware`。

```python
@dataclass
class ChunkConfig:
    strategy: ChunkStrategy = ChunkStrategy.PARAGRAPH
    chunk_size: int = 500
    chunk_overlap: int = 80
    min_chunk_size: int = 30
    preserve_metadata: bool = True
```

> [!tip] 💡 大白话
> **Markdown 按标题切、PDF 保留页码、Word 合同保留段落表格、代码按函数/代码块切 —— 切块因文档而异，别一刀切。** 每个 chunk 都带 `document_id / source_path / heading / page_number / tenant_id / version`，后面才能做过滤和溯源。

### 4.3 向量库包

| 包 | 关键对象 | 作用 |
|---|---|---|
| **langchain-postgres + psycopg / asyncpg** | `PGEngine`、`PGVectorStore`、`HNSWIndex` | 生产版主力；PostgreSQL 存向量，`vector` 列支持 L2 / 内积 / cosine，可建 HNSW 索引 |
| **pgvector**（Docker 镜像 `pgvector/pgvector:pg16`） | — | PostgreSQL 的向量扩展，提供 `VECTOR` 类型和相似度操作符 |
| **langchain-chroma + chromadb** | `Chroma` | 教学版持久化向量库，本地文件即可，无需数据库 |
| **langchain-core** | `InMemoryVectorStore`、`Embeddings`、`Document` | 最小内存向量库，Mini RAG 用，便于讲原理 |

> [!warning] 建库与查询必须同模型
> **Embedding 建库和查询必须用同一个模型、同一套预处理**，否则向量空间不对齐，检索全乱。换 Embedding 模型 → 历史向量必须整库重建或打版本标记。

### 4.4 检索 / Rerank 包

| 包 | 关键对象 | 作用 |
|---|---|---|
| **rank-bm25** | BM25 算法本体 | 稀疏关键词检索，抓**专有名词 / 型号 / 编号**（向量检索的软肋） |
| **langchain-community** | `BM25Retriever`、`HuggingFaceCrossEncoder` | LangChain 侧 BM25 与本地 Cross-Encoder 封装 |
| **langchain-classic** | `MultiQueryRetriever`、`EnsembleRetriever`、`ContextualCompressionRetriever` | 多查询扩展、融合、上下文压缩（都在 classic，不在主包） |
| **langchain-cohere** | `CohereRerank` | Cohere 重排序 API（Cross-Encoder 思路） |

> [!important] 为什么必须"混合召回 + Rerank"
> | | Bi-Encoder（双塔，向量） | Cross-Encoder（交叉编码，Rerank） |
> |---|---|---|
> | 输入 | Query 与文档**分别**编码 | Query 与文档**拼一起**进模型 |
> | 预计算 | ✅ 文档向量离线存好 | ❌ 每次查询重算 |
> | 速度/精度 | 快、可检索百万级 / 一般 | 慢、只处理几十~百级 / **高得多** |
>
> **向量（抓语义）与 BM25（抓精确）用 RRF 按名次融合（免归一化），再用 Cross-Encoder 粗排 100 → 精排 Top5。这就是"宽召回 + 精排序"的工业标配。**

### 4.5 编排 / 生成 / 评估 / Web 包

| 分组 | 包 | 作用 |
|---|---|---|
| 编排 | **langgraph** | `StateGraph / START / END` 把检索、生成串成有状态的工作流（RAG Graph） |
| Agent | **deepagents** | 多步骤知识分析 Agent（框架版项目） |
| 追踪 | **langsmith** | 全链路 tracing、调试、RAG 质量评测 |
| 评估 | **ragas** / **deepeval** | RAGAS 离线打分（Faithfulness 等）；DeepEval 接 CI/CD 做回归门禁 |
| Web | **fastapi** | `APIRouter`、`Depends`、`UploadFile = File(...)`，REST API |
| 校验 | **pydantic** | `BaseModel` + `Field(..., min_length/ge/le)` 做入参校验（FastAPI 自带 v2） |
| 服务 | **uvicorn** | ASGI 服务器，`uv run uvicorn app.main:app --reload` |
| 上传 | **python-multipart** | 多表单文件上传依赖（少了它 `UploadFile` 报错） |
| 配置 | **python-dotenv** | `load_dotenv()` 读 `.env` |
| 工具 | **tqdm** | 批量入库进度条 |

---

## 五、RAG 项目架构整体全貌

### 5.1 分层与目录（教学版项目三）

```text
ai-agent-course/
├── app/
│   ├── document_parsing/     # ① 解析：DocumentParsingService
│   ├── document_chunking/    # ② 切块：DocumentChunkingService
│   ├── embedding/            # ③ 向量化：EmbeddingService
│   ├── vector_store/         # ④ 存储：InMemoryVectorStore
│   ├── advanced_retrieval/   # ⑤ 检索：AdvancedRetrievalService
│   ├── rag_evaluation/       # ⑥ 评估：RAGEvaluationService
│   ├── enterprise_kb/        # ⑦ 业务编排：Service / Schema / Repository / AnswerGenerator + 6 demo
│   └── api/v1/               # ⑧ FastAPI Router（注册到 api_router）
├── data/{sample_docs,uploaded_docs}/
├── scripts/test_kb45_01~06_*.py
└── README.md
```

框架版目录（`chapter45-enterprise-rag/`）更精简：`app/{config,knowledge,rag_graph,deep_agent,main}.py` + `scripts/ingest.py` + `docker-compose.yml` + `pyproject.toml/uv.lock`。

### 5.2 核心 Schema 全景（看清数据怎么流动）

```mermaid
flowchart LR
    A["ParsedDocument<br/>ParsedElement[]"] --> B["ChunkDocument<br/>chunk_id/metadata"]
    B --> C["向量 + 原文 + metadata<br/>写入 Vector Store"]
    C --> D["HybridSearchResult<br/>vector_score/keyword_score/final_score"]
    D --> E["AdvancedRetrievalResponse<br/>context + results"]
    E --> F["KnowledgeChatResponse<br/>answer + sources"]
    F --> G["KnowledgeQueryLog"]
    G --> H["KnowledgeFeedback"]
    classDef s fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    class A,B,C,D,E,F,G,H s
```

**业务层 Schema**（项目自己的表达，区别于底层能力 Schema）：

| Schema | 字段要点 |
|---|---|
| `KnowledgeDocumentRecord` | document_id / tenant_id / status / chunk_count / metadata |
| `KnowledgeSource` | chunk_id / document_id / source_path / heading / page_number / score / matched_by |
| `KnowledgeChatRequest` | question / tenant_id / user_id / top_k / metadata_filter |
| `KnowledgeChatResponse` | query_id / answer / sources / context / fallback_reason / debug |
| `KnowledgeQueryLog` | question / answer / retrieved_chunk_ids / retrieved_scores / sources / fallback_reason |
| `KnowledgeFeedback` | query_id / rating(good/bad/unknown) / comment |
| `KnowledgeBaseStats` | document_count / indexed_count / query_count / feedback_count |

> [!important] 一图记住分层
> **底层模块负责"能力"（ParsedDocument / ChunkDocument / VectorSearchResult / AdvancedRetrievalResponse），业务 Schema 负责"项目表达"（Knowledge*）。** 核心代码不是某个算法，而是 `EnterpriseKnowledgeBaseService` 如何把 6 个 Service 组织成一个完整应用。

### 5.3 FastAPI 接口清单（8 个）

```http
POST /api/v1/enterprise-kb/documents/index-file    # 按路径索引本地文档
GET  /api/v1/enterprise-kb/documents               # 文档列表
POST /api/v1/enterprise-kb/chat                    # 知识库问答（带 sources）
GET  /api/v1/enterprise-kb/query-logs              # Query 日志
POST /api/v1/enterprise-kb/feedback                # 提交反馈
GET  /api/v1/enterprise-kb/feedbacks               # 反馈列表
GET  /api/v1/enterprise-kb/stats                   # 统计
POST /api/v1/enterprise-kb/evaluation              # 运行评估
# 扩展：POST /enterprise-kb/documents/upload（UploadFile = File(...)）
```

统一响应包装：`ApiResponse[T](data=...)`；鉴权：`Depends(get_current_user)` 提供 `CurrentUser`。

### 5.4 教学版 → 生产版替换表

| 教学版（能跑通流程） | 生产版（要替换） |
|---|---|
| InMemory Repository | PostgreSQL（documents / chunks / query_logs / feedbacks / eval_runs 五张表） |
| InMemoryVectorStore | pgvector / Qdrant / Milvus / Elasticsearch |
| Rule-based AnswerGenerator（if/else 匹配关键词） | 真实 LLM + Grounded Prompt |
| Rule-based Evaluation | RAGAS / LangSmith + Golden Dataset |
| 同步解析 | Celery / Arq / RQ 后台任务 + Redis（缓存 / 限流 / 状态） |
| 无权限 | tenant / department / version / allowed_roles 前置过滤 |

**六张生产表**：`knowledge_documents` / `knowledge_chunks` / `knowledge_chunk_embeddings` / `knowledge_query_logs` / `knowledge_feedbacks` / `rag_evaluation_runs`。

> [!tip] 💡 大白话
> **教学版把每个零件换成"内存里的假实现"，就是为了让你先把流程跑通；上线时把每个假零件换成真组件即可，接口不变。**

---

## 六、文档中提出的知识点清单（按章节）

> [!note] 大白话
> 这一节是"考试大纲"：39～45 章每章到底提出了哪些知识点，逐章列清，方便回头对照、查漏补缺。

### 第 39 章｜RAG 原理
1. RAG 定义：Retrieval-Augmented Generation，**不改模型权重，只改送进模型的上下文**（开卷考试）。
2. RAG 解决什么：私有知识缺失 / 知识过期 / 可溯源；**不解决**推理错误、格式问题，也不根除幻觉。
3. RAG vs 微调：RAG 改"知识"（可更新、可溯源、分钟级），微调改"行为/风格"（天级）；先 RAG 后微调，常叠加。
4. 核心组件：Document Loader → Text Splitter → Embedding → Vector Store → Retriever → Chat Model → Prompt。
5. 上下文窗口限制与切块必要性；`chunk_overlap` 缓解边界丢失。
6. Embedding 本质：文本→高维向量，语义相近距离近；余弦 / 欧氏 / 点积。
7. 相似度检索 Top-K；metadata filter。
8. Mini RAG 实战：LangChain 一条最小链路（Document → split → OllamaEmbeddings → InMemoryVectorStore → ChatPromptTemplate）。
9. RAG 架构分型：2-step RAG / Agentic RAG / Hybrid RAG。
10. 企业 RAG 数据表设计（见同名讲义）。

### 第 40 章｜企业文档解析
1. 企业文档格式多（PDF/Word/HTML/Markdown/Excel/PPT），**先统一成 ParsedDocument / ParsedElement**。
2. 解析包选型：pymupdf / python-docx / beautifulsoup4+lxml（+ 框架版 pypdf/docx2txt/unstructured/openpyxl/pytesseract）。
3. **PDF 文字型 vs 图片型**：图片型需 OCR（Tesseract）。
4. Word 表格不规则（合并/缺失单元格）的解析难点。
5. `ParsedElementType`（title/paragraph/table/list/code/page_text）与 `ParseStatus`（success/partial/failed/need_ocr/unsupported）。
6. 每个元素保留 page_number / order_index / metadata / errors，便于切块与排错。
7. Document Loader 实战（PyPDFLoader / Docx2txtLoader / TextLoader / CSVLoader / JSONLoader / UnstructuredMarkdownLoader）。
8. FastAPI 上传接口：`UploadFile = File(...)` + `python-multipart`，保存到 `data/uploaded_docs`。
9. 生产扩展：LangChain Document Loaders、Unstructured 的丰富 metadata。

### 第 41 章｜Chunk 文档切分
1. 为什么切块：上下文窗口有限；太大检索不精准，太小丢上下文。
2. 7 种策略：`fixed_size / paragraph / page / element / heading / table_aware / code_aware`——**因文档而异**。
3. `RecursiveCharacterTextSplitter`：按段落→句子→词逐级降级，工程默认首选。
4. `TokenTextSplitter` + tiktoken：按 token 切，控制精确预算。
5. `MarkdownHeaderTextSplitter`：按标题层级切，保留标题结构。
6. `ParentDocumentRetriever`（父子切块）：小块检索、大块喂给模型，兼顾精度与上下文。
7. `ChunkConfig` 参数：`chunk_size / chunk_overlap / min_chunk_size / preserve_metadata`。
8. 每个 Chunk 保留完整 metadata 供过滤与溯源。

### 第 42 章｜Embedding 与 Vector Database
1. Embedding：文本→高维向量，语义相近距离近；**建库与查询必须同模型**。
2. Embedding 模型选型：Ollama（nomic-embed-text, 768 维，本地）/ OpenAI / DashScope。
3. 向量库接口：add / delete / similarity_search，支持 k 与 metadata filter。
4. ANN 索引：HNSW（分层可导航小世界图，~O(log n)）/ IVF / Flat；近似换速度。
5. 向量库对比：InMemory / Chroma / pgvector。
6. pgvector 实战：`PGEngine` / `PGVectorStore` / `HNSWIndex`，`vector(n)` 列与 L2/内积/cosine。
7. 存什么：向量 + 原文 + metadata（source/page/chunk_id/更新时间/权限）。

### 第 43 章｜高级 Retrieval
1. 纯向量检索软肋：语义歧义（苹果公司/苹果水果）、专有名词无区分度。
2. Query Rewrite（口语化→检索友好）、Multi-query Expansion。
3. Hybrid Search：向量（Dense 语义）+ BM25（Sparse 精确）。
4. RRF 倒数排名融合：`score(d)=Σ1/(k+rank_i(d))`，k 常取 60，**按名次融合免归一化**。
5. MMR 去冗余（最大边际相关性）。
6. Rerank：Cross-Encoder 粗排 100→精排 Top5（宽召回+精排序）。
7. Metadata Filter 权限前置。
8. 低分兜底（fallback_reason）/ Context Builder（`max_context_chars`）。
9. `RetrievalMode`（vector/keyword/hybrid）与 `RetrievalConfig` 全套开关。
10. LangGraph 编排检索工作流。

### 第 44 章｜RAG Evaluation
1. 评估分层：检索层 + 生成层；**RAG 优化不能靠感觉**。
2. Golden Dataset：为每个问题标注 `expected_chunk_ids / expected_answer_keywords / expected_source_paths`。
3. 检索指标：**Recall@K**（全不全）、**Precision@K**（准不准）、**MRR**（第一个正确排第几）、**NDCG@K**（整体排序质量）、Source Accuracy。
4. 生成指标：**Faithfulness**（每条声明有无出处）、**Answer Relevance**（贴不贴题）、**Answer Correctness**（对不对，需 ground truth）、**Citation Accuracy**（引用是否支持答案）。
5. 工具：RAGAS 离线打分、LangSmith Judge Model、DeepEval 接 CI/CD。
6. faithfulness 高 ≠ 答案对（忠实于错误资料也 faithful）。
7. 每次只改一个变量，跑评测，用数据判断涨跌。

### 第 45 章｜项目三：企业 AI 知识库（总验收）
1. 两条主链路：入库 + 问答（完整 16 项能力清单）。
2. 分层架构：前端 → FastAPI → Service → RAG Core（6 Service）→ Storage。
3. 业务 Schema（Knowledge*）与底层 Schema 的分工。
4. `InMemoryKnowledgeRepository` 与 6 张生产表设计。
5. 8 个 FastAPI 接口 + UploadFile 上传扩展。
6. Grounded Answer Prompt（只依据资料、不足拒答、标来源、不承诺）。
7. 来源引用 sources 结构（前端可点击溯源）。
8. Query Log 价值 + Feedback 闭环（bad feedback → 查 log → 定位 → 入评估集）。
9. Evaluation 在项目中是持续优化机制。
10. 权限过滤前置、文档更新与索引重建（is_latest + delete_by_document_id）。
11. 生产级架构升级清单（17 项生产缺口）。
12. 项目难点 5 条 + 亮点 8 条 + 简历/面试话术。
13. （框架版）LangChain + LangGraph + DeepAgents + LangSmith + Ollama + DeepSeek + pgvector 全家桶实现。

### 全链路深度拆解补充（视频笔记，工程视野）
- 渐进形态演进：Naive RAG → Advanced RAG（混合召回+RRF+Rerank）→ GraphRAG（多跳）/ Self-RAG（reflection token 自检拒答）/ Agentic RAG（循环规划+多工具，必须设预算护栏）。
- 优化顺序：清洗/切块 → 混合召回 → 重排 → Prompt/拒答 → 生成模型 → 形态升级；**用能解决问题的最简单形态**。
- 关键经验参数：chunk 200~800 token、overlap 10~20%、召回 20~50、精排 Top3~5。（视频经验值，非通用标准）

---

## 七、从看懂到跑通：学习路径与落地清单

### 7.1 30 分钟跑通路线

```mermaid
flowchart LR
    A["1. uv init + 装 8 组依赖"] --> B["2. 配 .env + 起 Ollama/Postgres"]
    B --> C["3. 跑 test_kb45_01（索引单个文件）"]
    C --> D["4. 跑 test_kb45_02（三类文档+三问）"]
    D --> E["5. 跑 test_kb45_06（完整流程）"]
    E --> F["6. uv run uvicorn app.main:app --reload"]
    F --> G["7. 打开 /docs 用 Swagger 点接口"]
    classDef s fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    class A,B,C,D,E,F,G s
```

### 7.2 看懂全貌的自检清单

- [ ] 能说清"两条链路"各自的输入、输出、经过哪几个 Service
- [ ] 能画出 `ParsedDocument → ChunkDocument → 向量 → RetrievalResponse → ChatResponse` 的数据流
- [ ] 知道每种文档用哪个解析包、扫描件为什么要 OCR
- [ ] 能解释为什么"混合召回 + RRF + Rerank"，而不是单路向量
- [ ] 知道 metadata 为什么要前置过滤、为什么每个 chunk 都要带 metadata
- [ ] 能说清 8 个接口分别对应哪条链路的哪一步
- [ ] 知道教学版 4 个"假零件"分别要换成什么生产组件
- [ ] 能说清检索指标与生成指标各看什么、faithfulness 怎么算

> [!success] 一句话带走
> ==企业知识库的门槛不在模型，而在整条链路的**可追溯、可评估、可维护**：文档有状态、Chunk 有 metadata、检索有权限、回答有来源、问题有日志、用户有反馈、效果有评估、优化有闭环。==

---

## 附录 A：依赖包一键速查表

```bash
# 教学版最小集
uv add fastapi uvicorn python-dotenv
uv add pymupdf python-docx beautifulsoup4 lxml
uv add langchain-text-splitters tiktoken
uv add langchain-chroma chromadb

# 框架版完整集
uv add fastapi uvicorn python-dotenv
uv add langchain langchain-core langchain-community langchain-classic
uv add langchain-openai langchain-ollama langchain-text-splitters
uv add langchain-postgres asyncpg "psycopg[binary]"
uv add langgraph deepagents langsmith
uv add pypdf docx2txt unstructured openpyxl pandas jq
uv add pymupdf pytesseract pillow
uv add rank-bm25 langchain-cohere
uv add python-multipart tqdm

# 评估（按需）
uv add ragas        # 或 deepeval
```

## 附录 B：命令速查

```bash
# 数据准备
ollama pull nomic-embed-text && ollama serve
docker compose up -d
cp .env.example .env

# 跑脚本
python scripts/test_kb45_01_index_file.py
python scripts/test_kb45_02_chat.py
python scripts/test_kb45_06_full_flow.py

# 起服务
uv run uvicorn app.main:app --reload
# 打开 http://127.0.0.1:8000/docs

# curl 示例（问答）
curl -X POST "http://127.0.0.1:8000/api/v1/enterprise-kb/chat" \
  -H "Content-Type: application/json" \
  -H "x-api-key: dev-api-key-123" -H "x-user-id: u_10001" \
  -d '{"question":"订单还没发货，可以退款吗？","top_k":3}'
```

## 附录 C：术语中英对照

| 中文 | 英文 | 一句话 |
|---|---|---|
| 检索增强生成 | RAG | 先检索再生成，开卷考试 |
| 文档解析 | Parsing | 各格式统一成 ParsedDocument |
| 分块 | Chunking | 长文剪成资料卡片 |
| 嵌入/向量化 | Embedding | 文本转语义坐标 |
| 近似最近邻 | ANN / HNSW | 不遍历也能快速找 TopK |
| 稀疏/关键词检索 | BM25 / Sparse | 按字面精确命中专名 |
| 倒数排名融合 | RRF | 按名次合并多路结果 |
| 重排序 | Rerank / Cross-Encoder | 少量候选精挑 |
| 有依据的回答 | Grounded Answer | 每个结论有出处 |
| 忠实度 | Faithfulness | 声明能被资料支撑的比例 |
| 来源引用 | Sources / Citation | answer → chunk_id → source/page |
| 检索评估 | Recall@K / MRR / NDCG | 找得全 / 排得前 / 排序好 |
| 权限前置过滤 | Metadata Filter | 检索前锁定租户/部门/版本 |

---

> 相关：[[第 39 章｜RAG 原理]] · [[第 40 章｜企业文档解析]] · [[第 41 章｜Chunk 文档切分]] · [[第 42 章｜Embedding 与 Vector Database]] · [[第 43 章｜高级 Retrieval]] · [[第 44 章｜RAG Evaluation]] · [[第 45 章｜项目三：企业 AI 知识库]] · [[RAG总结]]
> 原理补充：[[AI胡说八道？RAG全链路深度拆解（详细整理版）]] · [[大模型总幻觉？RAG 一次讲透（详细整理版）]]
