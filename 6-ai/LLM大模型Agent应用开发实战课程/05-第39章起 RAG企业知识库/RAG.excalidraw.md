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

## Element Links
zDEu20PO: [[6-ai/LLM大模型Agent应用开发实战课程/05-第39章起 RAG企业知识库/RAG.excalidraw.md#安装依赖包]]

## Embedded Files
b20fe9a9af2c482dc05e688f4bfca1afc8ccf7b1: markdown-image

%%
## Drawing
```compressed-json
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
```
%%