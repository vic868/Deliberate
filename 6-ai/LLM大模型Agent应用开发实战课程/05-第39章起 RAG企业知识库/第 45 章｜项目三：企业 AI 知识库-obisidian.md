---
title: "第 45 章｜项目三：企业 AI 知识库"
chapter: "45"
source: "第 45 章｜项目三：企业 AI 知识库.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - rag
  - 项目实战
  - knowledge-base
---

# 第 45 章｜项目三：企业 AI 知识库

> [!abstract] 本章重点
>
> - ==两条主链路：文档入库 + 检索问答== — 入库负责解析切分向量化，问答负责检索生成带来源。
> - ==分层：Repository / Service / Answer Generator / API== — 存储、业务、生成、接口各管各的，便于替换。
> - ==答案必须带 sources 可追溯== — 企业场景里「答案从哪来」比答案本身更重要。
> - ==把第 39～44 章串成一个能点能查的系统== — 这一章是 RAG 阶段的总验收。

> [!note] 大白话
>
> - **项目三**：课程第三个完整项目，也是 RAG 能力的收尾实战。
> - **Source**：答案引用的原始文档片段，通常带文档名和位置。

> [!info] 导航与来源
> - 原始讲义：[[第 45 章｜项目三：企业 AI 知识库|打开原始讲义]]
> - [[第 44 章｜RAG Evaluation|上一章｜第 44 章]]
> - [[第 46 章｜为什么需要 DeepAgents|下一章｜第 46 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#企业 AI 知识库]]
- [[#二、本章最终效果]]
- [[#三、项目一句话介绍]]
- [[#四、本章学习目标]]
- [[#五、企业 AI 知识库整体架构]]
- [[#六、企业知识库两条主链路]]
- [[#七、项目技术栈]]
- [[#八、本章项目结构]]
- [[#九、创建目录和文件]]
- [[#十、定义项目 Schema]]
- [[#十一、实现内存 Repository]]
- [[#十二、实现 RAG Answer Generator]]
- [[#十三、实现核心 Service]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

==前面我们已经完成了 RAG 阶段的核心能力：==

```text
第 39 章｜RAG 原理
第 40 章｜企业文档解析
第 41 章｜Chunk 文档切分
第 42 章｜Embedding 与 Vector Database
第 43 章｜高级 Retrieval
第 44 章｜RAG Evaluation
```

这一章是项目整合章。

也就是把前面所有模块串成一个完整项目：

## 企业 AI 知识库
完整链路：

```text
上传 / 指定文档
 ↓
文档解析 ParsedDocument
 ↓
Chunk 切分 ChunkDocument
 ↓
Embedding 向量化
 ↓
写入 Vector Store
 ↓
用户提问
 ↓
高级 Retrieval
 ↓
Context Builder
 ↓
RAG Answer
 ↓
Sources 来源引用
 ↓
Query Log
 ↓
Feedback
 ↓
Evaluation
```

---

## 二、本章最终效果
完成后，项目可以支持这些能力：

```text
1. 索引本地文档
2. 支持 TXT / Markdown / HTML / DOCX / PDF
3. 自动解析文档
4. 自动切分 Chunk
5. 自动向量化
6. 写入知识库索引
7. 用户自然语言提问
8. 高级检索相关 Chunk
9. 生成基于资料的回答
10. 返回来源引用
11. 记录 Query Log
12. 收集用户反馈
13. 查看知识库文档列表
14. 运行 RAG Evaluation
15. 对比检索策略
16. 提供 FastAPI 接口
```

---

## 三、项目一句话介绍
可以这样介绍：

```text
企业 AI 知识库是一个基于 RAG 的智能问答系统，支持企业文档上传、解析、切分、向量化、语义检索、混合检索、来源引用、问答反馈和评估体系，帮助企业把内部制度、产品文档、售后规则、FAQ、技术文档变成可问可查的 AI 知识助手。
```

面试里可以说得更项目化：

```text
我做过一个企业 AI 知识库项目，主要解决企业内部文档分散、搜索效率低、知识更新慢的问题。系统基于 RAG 架构，把 PDF、Word、Markdown、HTML、TXT 等文档解析成统一结构，经过 Chunk 切分、Embedding 向量化后写入向量库。用户提问时，通过 Query Rewrite、Hybrid Search、Metadata Filter、Rerank 和 Context Builder 召回相关资料，再让大模型基于资料生成回答，并返回来源引用。同时系统记录 Query Log 和用户反馈，并通过 Recall@K、MRR、Faithfulness、Citation Accuracy 等指标做 RAG Evaluation。
```

---

## 四、本章学习目标

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

学完这一章以后，学员需要掌握：

```text
1. 如何把 RAG 模块整合成完整项目
2. 企业知识库整体架构怎么设计
3. 文档入库链路怎么封装
4. 问答链路怎么封装
5. 来源引用怎么设计
6. Query Log 怎么记录
7. Feedback 怎么收集
8. Evaluation 怎么接入
9. FastAPI 接口怎么设计
10. 简历里怎么包装企业 AI 知识库
11. 面试中怎么讲项目难点和亮点
12. 生产环境还需要补哪些能力
```

---

## 五、企业 AI 知识库整体架构
```text
┌──────────────────────────────┐
│          前端页面              │
│ 文档管理 / 知识库问答 / 反馈     │
└───────────────┬──────────────┘
                ↓
┌──────────────────────────────┐
│          FastAPI API          │
│ documents / chat / feedback   │
└───────────────┬──────────────┘
                ↓
┌──────────────────────────────┐
│     EnterpriseKnowledgeService │
└───────────────┬──────────────┘
                ↓
┌───────────────────────────────────────────┐
│                 RAG Core                  │
│ DocumentParsingService                     │
│ DocumentChunkingService                    │
│ EmbeddingService                           │
│ AdvancedRetrievalService                   │
│ AnswerGenerator                            │
│ RAGEvaluationService                       │
└───────────────┬───────────────────────────┘
                ↓
┌──────────────────────────────┐
│       Storage Layer           │
│ InMemory / PostgreSQL         │
│ Vector Store / Query Logs     │
└──────────────────────────────┘
```

---

## 六、企业知识库两条主链路
### 1. 文档入库链路
```text
用户上传文档 / 指定本地文件
 ↓
保存文档记录
 ↓
解析文档
 ↓
切分 Chunk
 ↓
Embedding
 ↓
写入向量索引
 ↓
文档状态变为 indexed
```

---

### 2. 在线问答链路
```text
用户提问
 ↓
鉴权和构造 metadata_filter
 ↓
高级 Retrieval
 ↓
返回 TopK 相关 Chunk
 ↓
构建 Context
 ↓
生成 Grounded Answer
 ↓
返回 answer + sources
 ↓
记录 query log
 ↓
用户反馈
```

---

### 【重点内容】
这里要给学员强调：

企业知识库不是一个单点功能。

它至少有两条链路。

第一条是入库链路，负责把文档变成知识。

第二条是问答链路，负责让用户基于知识提问。

很多同学做 RAG 项目，只做了问答接口。

但面试官会问：

```text
文档怎么上传？
解析失败怎么办？
Chunk 怎么管理？
文档更新怎么重建索引？
用户反馈怎么收集？
效果怎么评估？
```

==所以这一章我们要把项目形态补完整。==

---

## 七、项目技术栈
```text
后端框架：
FastAPI

参数校验：
Pydantic v2

文档解析：
第 40 章 DocumentParsingService

Chunk 切分：
第 41 章 DocumentChunkingService

Embedding：
第 42 章 EmbeddingService

向量存储：
教学版 InMemoryVectorStore

高级检索：
第 43 章 AdvancedRetrievalService

评估体系：
第 44 章 RAGEvaluationService

生产可替换：
PostgreSQL / pgvector / Chroma / Qdrant / Milvus / Elasticsearch
```

FastAPI 官方文档里，文件上传通常使用 `File` 和 `UploadFile`；`UploadFile` 提供 `filename`、`content_type`、`read`、`write`、`seek`、`close` 等能力，适合做文档上传接口。

---

## 八、本章项目结构
新增目录：

```text
ai-agent-course/
├── app/
│   ├── enterprise_kb/
│   │   ├── __init__.py
│   │   ├── schemas.py
│   │   ├── repository.py
│   │   ├── answer_generator.py
│   │   ├── service.py
│   │   ├── demo_01_index_file.py
│   │   ├── demo_02_chat.py
│   │   ├── demo_03_feedback.py
│   │   ├── demo_04_query_logs.py
│   │   ├── demo_05_evaluation.py
│   │   └── demo_06_full_flow.py
│   │
│   ├── api/
│   │   └── v1/
│   │       └── enterprise_kb.py
│   │
│   └── ...
│
├── data/
│   ├── sample_docs/
│   └── uploaded_docs/
│
├── scripts/
│   ├── test_kb45_01_index_file.py
│   ├── test_kb45_02_chat.py
│   ├── test_kb45_03_feedback.py
│   ├── test_kb45_04_query_logs.py
│   ├── test_kb45_05_evaluation.py
│   └── test_kb45_06_full_flow.py
│
└── README.md
```

---

## 九、创建目录和文件
执行：

```bash
mkdir -p app/enterprise_kb
mkdir -p data/uploaded_docs

touch app/enterprise_kb/__init__.py
touch app/enterprise_kb/schemas.py
touch app/enterprise_kb/repository.py
touch app/enterprise_kb/answer_generator.py
touch app/enterprise_kb/service.py
touch app/enterprise_kb/demo_01_index_file.py
touch app/enterprise_kb/demo_02_chat.py
touch app/enterprise_kb/demo_03_feedback.py
touch app/enterprise_kb/demo_04_query_logs.py
touch app/enterprise_kb/demo_05_evaluation.py
touch app/enterprise_kb/demo_06_full_flow.py

touch app/api/v1/enterprise_kb.py

touch scripts/test_kb45_01_index_file.py
touch scripts/test_kb45_02_chat.py
touch scripts/test_kb45_03_feedback.py
touch scripts/test_kb45_04_query_logs.py
touch scripts/test_kb45_05_evaluation.py
touch scripts/test_kb45_06_full_flow.py
```

Windows PowerShell：

```powershell
mkdir app\enterprise_kb
mkdir data\uploaded_docs

New-Item app\enterprise_kb\__init__.py
New-Item app\enterprise_kb\schemas.py
New-Item app\enterprise_kb\repository.py
New-Item app\enterprise_kb\answer_generator.py
New-Item app\enterprise_kb\service.py
New-Item app\enterprise_kb\demo_01_index_file.py
New-Item app\enterprise_kb\demo_02_chat.py
New-Item app\enterprise_kb\demo_03_feedback.py
New-Item app\enterprise_kb\demo_04_query_logs.py
New-Item app\enterprise_kb\demo_05_evaluation.py
New-Item app\enterprise_kb\demo_06_full_flow.py
```

---

## 十、定义项目 Schema
打开：

```text
app/enterprise_kb/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class KnowledgeDocumentStatus(str, Enum):
    UPLOADED = "uploaded"
    PARSING = "parsing"
    PARSED = "parsed"
    CHUNKING = "chunking"
    EMBEDDING = "embedding"
    INDEXED = "indexed"
    FAILED = "failed"


class FeedbackRating(str, Enum):
    GOOD = "good"
    BAD = "bad"
    UNKNOWN = "unknown"


@dataclass
class KnowledgeDocumentRecord:
    document_id: str
    tenant_id: str
    title: str
    file_name: str
    file_path: str
    file_type: str
    status: KnowledgeDocumentStatus
    chunk_count: int = 0
    error_message: str | None = None
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class KnowledgeSource:
    chunk_id: str
    document_id: str
    source_path: str | None
    heading: str | None
    page_number: int | None
    score: float
    matched_by: list[str] = field(default_factory=list)


@dataclass
class KnowledgeChatRequest:
    question: str
    tenant_id: str = "tenant_001"
    user_id: str = "anonymous"
    top_k: int = 3
    metadata_filter: dict[str, Any] | None = None


@dataclass
class KnowledgeChatResponse:
    query_id: str
    question: str
    answer: str
    sources: list[KnowledgeSource]
    context: str
    fallback_reason: str | None = None
    debug: dict[str, Any] = field(default_factory=dict)


@dataclass
class KnowledgeQueryLog:
    query_id: str
    tenant_id: str
    user_id: str
    question: str
    answer: str
    retrieved_chunk_ids: list[str]
    retrieved_scores: list[float]
    sources: list[dict[str, Any]]
    fallback_reason: str | None
    metadata_filter: dict[str, Any] | None = None


@dataclass
class KnowledgeFeedback:
    feedback_id: str
    query_id: str
    tenant_id: str
    user_id: str
    rating: FeedbackRating
    comment: str = ""


@dataclass
class IndexFileResult:
    document: KnowledgeDocumentRecord
    chunk_count: int
    message: str


@dataclass
class KnowledgeBaseStats:
    document_count: int
    indexed_document_count: int
    query_count: int
    feedback_count: int
```

---

### 【重点内容】
这一层是项目自己的业务 Schema。

它和前面 RAG 底层模块的 Schema 不一样。

前面是：

```text
ParsedDocument
ChunkDocument
VectorSearchResult
AdvancedRetrievalResponse
```

这一章是业务层：

```text
KnowledgeDocumentRecord
KnowledgeChatRequest
KnowledgeChatResponse
KnowledgeQueryLog
KnowledgeFeedback
```

也就是说：

底层模块负责能力，业务 Schema 负责项目表达。

---

## 十一、实现内存 Repository
打开：

```text
app/enterprise_kb/repository.py
```

写入：

```python
from app.enterprise_kb.schemas import (
    KnowledgeDocumentRecord,
    KnowledgeFeedback,
    KnowledgeQueryLog,
)


class InMemoryKnowledgeRepository:
    """
    教学版 Repository。

    说明：
    1. 本章为了代码可直接运行，使用内存保存。
    2. 生产环境请替换成 PostgreSQL / MySQL。
    """

    def __init__(self):
        self.documents: dict[str, KnowledgeDocumentRecord] = {}
        self.query_logs: dict[str, KnowledgeQueryLog] = {}
        self.feedbacks: dict[str, KnowledgeFeedback] = {}

    def save_document(
        self,
        document: KnowledgeDocumentRecord,
    ) -> None:
        self.documents[document.document_id] = document

    def get_document(
        self,
        document_id: str,
    ) -> KnowledgeDocumentRecord | None:
        return self.documents.get(document_id)

    def list_documents(
        self,
        tenant_id: str,
    ) -> list[KnowledgeDocumentRecord]:
        return [
            document for document in self.documents.values()
            if document.tenant_id == tenant_id
        ]

    def save_query_log(
        self,
        query_log: KnowledgeQueryLog,
    ) -> None:
        self.query_logs[query_log.query_id] = query_log

    def get_query_log(
        self,
        query_id: str,
    ) -> KnowledgeQueryLog | None:
        return self.query_logs.get(query_id)

    def list_query_logs(
        self,
        tenant_id: str,
        limit: int = 20,
    ) -> list[KnowledgeQueryLog]:
        logs = [
            log for log in self.query_logs.values()
            if log.tenant_id == tenant_id
        ]

        return logs[-limit:]

    def save_feedback(
        self,
        feedback: KnowledgeFeedback,
    ) -> None:
        self.feedbacks[feedback.feedback_id] = feedback

    def list_feedbacks(
        self,
        tenant_id: str,
        limit: int = 20,
    ) -> list[KnowledgeFeedback]:
        items = [
            feedback for feedback in self.feedbacks.values()
            if feedback.tenant_id == tenant_id
        ]

        return items[-limit:]

    def count_documents(
        self,
        tenant_id: str,
    ) -> int:
        return len(
            self.list_documents(tenant_id)
        )

    def count_indexed_documents(
        self,
        tenant_id: str,
    ) -> int:
        return len([
            document for document in self.documents.values()
            if document.tenant_id == tenant_id
            and document.status.value == "indexed"
        ])

    def count_query_logs(
        self,
        tenant_id: str,
    ) -> int:
        return len([
            log for log in self.query_logs.values()
            if log.tenant_id == tenant_id
        ])

    def count_feedbacks(
        self,
        tenant_id: str,
    ) -> int:
        return len([
            feedback for feedback in self.feedbacks.values()
            if feedback.tenant_id == tenant_id
        ])


knowledge_repository = InMemoryKnowledgeRepository()
```

---

### 【重点内容】
这里我们用 InMemory Repository。

好处是：

```text
下载代码就能跑
不用装数据库
方便讲项目流程
```

==但是生产环境一定要替换成数据库。==

比如：

```text
knowledge_documents
knowledge_chunks
knowledge_query_logs
knowledge_feedbacks
rag_evaluation_runs
```

这也是你面试时要主动说明的点。

---

## 十二、实现 RAG Answer Generator
打开：

```text
app/enterprise_kb/answer_generator.py
```

写入：

```python
from app.advanced_retrieval.schemas import AdvancedRetrievalResponse


class EnterpriseRAGAnswerGenerator:
    """
    教学版 RAG Answer Generator。

    真实项目里这里会调用 LLM：
    1. system prompt 约束只能基于资料回答。
    2. user question + retrieved context。
    3. structured output 返回 answer / citations / confidence。
    """

    def generate(
        self,
        question: str,
        retrieval_response: AdvancedRetrievalResponse,
    ) -> str:
        if retrieval_response.fallback_reason:
            return "根据当前资料无法确认。"

        if not retrieval_response.results:
            return "根据当前资料无法确认。"

        context = retrieval_response.context

        if not context:
            return "根据当前资料无法确认。"

        if "未发货" in context and "退款" in context:
            return (
                "根据知识库资料，订单未发货时，用户可以申请取消订单并退款。"
                "退款通常会在审核通过后 1 到 3 个工作日原路返回。"
            )

        if "已发货" in context and "退货" in context:
            return (
                "根据知识库资料，订单已发货后，用户需要收到商品后再发起退货退款申请。"
                "如果商品存在质量问题，可以提交照片或视频凭证申请售后。"
            )

        if "物流超过 7 天" in context:
            return (
                "根据知识库资料，如果物流超过 7 天没有更新，建议联系客服协助核查。"
            )

        if "企业发票" in context or "纳税人识别号" in context:
            return (
                "根据知识库资料，企业发票需要填写公司名称和纳税人识别号。"
            )

        if "年假" in context:
            return (
                "根据知识库资料，员工入职满一年后，可以按照公司制度申请年假。"
            )

        if "差旅报销" in context or "审批记录" in context:
            return (
                "根据知识库资料，差旅报销需要提交发票、行程单和审批记录。"
            )

        best = retrieval_response.results[0]

        return (
            "根据知识库资料，可以参考以下内容："
            f"{best.content}"
        )
```

---

### 【重点内容】
这里我们还是用教学版规则生成。

生产环境要替换成真实 LLM。

==但是要注意，真实 LLM 的 Prompt 一定要强约束：==

```text
只根据参考资料回答；
资料不足就说无法确认；
不要编造；
返回来源；
不要承诺资料里没有的内容。
```

这是企业知识库非常重要的底线。

---

## 十三、实现核心 Service

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

打开：

```text
app/enterprise_kb/service.py
```

写入：

```python
import uuid
from dataclasses import asdict
from pathlib import Path

from app.advanced_retrieval.schemas import (
    AdvancedRetrievalRequest,
    RetrievalConfig,
    RetrievalMode,
)
from app.advanced_retrieval.service import AdvancedRetrievalService
from app.document_chunking.schemas import (
    ChunkConfig,
    ChunkStrategy,
)
from app.document_chunking.service import document_chunking_service
from app.document_parsing.service import document_parsing_service
from app.enterprise_kb.answer_generator import EnterpriseRAGAnswerGenerator
from app.enterprise_kb.repository import knowledge_repository
from app.enterprise_kb.schemas import (
    FeedbackRating,
    IndexFileResult,
    KnowledgeBaseStats,
    KnowledgeChatRequest,
    KnowledgeChatResponse,
    KnowledgeDocumentRecord,
    KnowledgeDocumentStatus,
    KnowledgeFeedback,
    KnowledgeQueryLog,
    KnowledgeSource,
)
from app.rag_evaluation.service import rag_evaluation_service


class EnterpriseKnowledgeBaseService:
    def __init__(self):
        self.repository = knowledge_repository
        self.retrieval_service = AdvancedRetrievalService()
        self.answer_generator = EnterpriseRAGAnswerGenerator()

    def index_file(
        self,
        file_path: str,
        tenant_id: str = "tenant_001",
        created_by: str = "system",
        doc_type: str | None = None,
        department: str | None = None,
        version: str = "v1",
        chunk_strategy: ChunkStrategy = ChunkStrategy.HEADING,
        chunk_size: int = 500,
        chunk_overlap: int = 80,
    ) -> IndexFileResult:
        path = Path(file_path)

        if not path.exists():
            raise FileNotFoundError(
                f"文件不存在：{file_path}"
            )

        document_id = f"kb_doc_{uuid.uuid4().hex[:12]}"

        record = KnowledgeDocumentRecord(
            document_id=document_id,
            tenant_id=tenant_id,
            title=path.stem,
            file_name=path.name,
            file_path=str(path),
            file_type=path.suffix.lower(),
            status=KnowledgeDocumentStatus.UPLOADED,
            metadata={
                "tenant_id": tenant_id,
                "created_by": created_by,
                "doc_type": doc_type,
                "department": department,
                "version": version,
                "is_latest": True,
            },
        )

        self.repository.save_document(record)

        try:
            record.status = KnowledgeDocumentStatus.PARSING
            self.repository.save_document(record)

            parsed_document = document_parsing_service.parse_file(
                file_path=file_path,
                tenant_id=tenant_id,
                created_by=created_by,
            )

            # 统一覆盖 document_id，保证项目层 document_id 和 chunk 关联稳定。
            parsed_document.document_id = document_id
            parsed_document.metadata.update({
                "tenant_id": tenant_id,
                "created_by": created_by,
                "doc_type": doc_type,
                "department": department,
                "version": version,
                "is_latest": True,
            })

            if parsed_document.status.value in ["failed", "unsupported", "need_ocr"]:
                record.status = KnowledgeDocumentStatus.FAILED
                record.error_message = "; ".join(parsed_document.errors)
                self.repository.save_document(record)

                return IndexFileResult(
                    document=record,
                    chunk_count=0,
                    message="文档解析失败，未进入索引。",
                )

            record.status = KnowledgeDocumentStatus.CHUNKING
            self.repository.save_document(record)

            chunk_result = document_chunking_service.split_document(
                document=parsed_document,
                config=ChunkConfig(
                    strategy=chunk_strategy,
                    chunk_size=chunk_size,
                    chunk_overlap=chunk_overlap,
                    min_chunk_size=10,
                ),
            )

            for chunk in chunk_result.chunks:
                chunk.metadata.update({
                    "tenant_id": tenant_id,
                    "doc_type": doc_type,
                    "department": department,
                    "version": version,
                    "is_latest": True,
                    "document_id": document_id,
                    "document_title": parsed_document.title,
                    "source_path": str(path),
                })

            record.status = KnowledgeDocumentStatus.EMBEDDING
            self.repository.save_document(record)

            self.retrieval_service.index_chunks(
                chunk_result.chunks
            )

            record.status = KnowledgeDocumentStatus.INDEXED
            record.chunk_count = len(chunk_result.chunks)
            record.title = parsed_document.title
            self.repository.save_document(record)

            return IndexFileResult(
                document=record,
                chunk_count=len(chunk_result.chunks),
                message="文档已完成解析、切分、向量化和索引。",
            )

        except Exception as exc:
            record.status = KnowledgeDocumentStatus.FAILED
            record.error_message = str(exc)
            self.repository.save_document(record)

            return IndexFileResult(
                document=record,
                chunk_count=0,
                message=f"文档入库失败：{exc}",
            )

    def chat(
        self,
        request: KnowledgeChatRequest,
    ) -> KnowledgeChatResponse:
        query_id = f"kb_query_{uuid.uuid4().hex[:12]}"

        metadata_filter = {
            "tenant_id": request.tenant_id,
        }

        if request.metadata_filter:
            metadata_filter.update(request.metadata_filter)

        retrieval_response = self.retrieval_service.retrieve(
            AdvancedRetrievalRequest(
                query=request.question,
                config=RetrievalConfig(
                    mode=RetrievalMode.HYBRID,
                    top_k=request.top_k,
                    candidate_k=10,
                    vector_weight=0.7,
                    keyword_weight=0.3,
                    use_query_rewrite=True,
                    use_multi_query=True,
                    use_mmr=True,
                    use_rerank=True,
                    min_score=0.01,
                    max_context_chars=1600,
                    metadata_filter=metadata_filter,
                ),
            )
        )

        answer = self.answer_generator.generate(
            question=request.question,
            retrieval_response=retrieval_response,
        )

        sources = [
            KnowledgeSource(
                chunk_id=item.chunk_id,
                document_id=item.document_id,
                source_path=item.metadata.get("source_path"),
                heading=item.metadata.get("heading"),
                page_number=item.metadata.get("page_number"),
                score=item.final_score,
                matched_by=item.matched_by,
            )
            for item in retrieval_response.results
        ]

        response = KnowledgeChatResponse(
            query_id=query_id,
            question=request.question,
            answer=answer,
            sources=sources,
            context=retrieval_response.context,
            fallback_reason=retrieval_response.fallback_reason,
            debug=retrieval_response.debug,
        )

        self.repository.save_query_log(
            KnowledgeQueryLog(
                query_id=query_id,
                tenant_id=request.tenant_id,
                user_id=request.user_id,
                question=request.question,
                answer=answer,
                retrieved_chunk_ids=[
                    source.chunk_id
                    for source in sources
                ],
                retrieved_scores=[
                    source.score
                    for source in sources
                ],
                sources=[
                    asdict(source)
                    for source in sources
                ],
                fallback_reason=retrieval_response.fallback_reason,
                metadata_filter=metadata_filter,
            )
        )

        return response

    def submit_feedback(
        self,
        query_id: str,
        tenant_id: str,
        user_id: str,
        rating: FeedbackRating,
        comment: str = "",
    ) -> KnowledgeFeedback:
        query_log = self.repository.get_query_log(query_id)

        if not query_log:
            raise ValueError(
                f"query_id 不存在：{query_id}"
            )

        feedback = KnowledgeFeedback(
            feedback_id=f"kb_feedback_{uuid.uuid4().hex[:12]}",
            query_id=query_id,
            tenant_id=tenant_id,
            user_id=user_id,
            rating=rating,
            comment=comment,
        )

        self.repository.save_feedback(feedback)

        return feedback

    def list_documents(
        self,
        tenant_id: str,
    ) -> list[KnowledgeDocumentRecord]:
        return self.repository.list_documents(
            tenant_id=tenant_id
        )

    def list_query_logs(
        self,
        tenant_id: str,
        limit: int = 20,
    ) -> list[KnowledgeQueryLog]:
        return self.repository.list_query_logs(
            tenant_id=tenant_id,
            limit=limit,
        )

    def list_feedbacks(
        self,
        tenant_id: str,
        limit: int = 20,
    ) -> list[KnowledgeFeedback]:
        return self.repository.list_feedbacks(
            tenant_id=tenant_id,
            limit=limit,
        )

    def get_stats(
        self,
        tenant_id: str,
    ) -> KnowledgeBaseStats:
        return KnowledgeBaseStats(
            document_count=self.repository.count_documents(tenant_id),
            indexed_document_count=self.repository.count_indexed_documents(tenant_id),
            query_count=self.repository.count_query_logs(tenant_id),
            feedback_count=self.repository.count_feedbacks(tenant_id),
        )

    def run_evaluation(self) -> dict:
        return rag_evaluation_service.run_full_report()


enterprise_kb_service = EnterpriseKnowledgeBaseService()
```

---

### 【重点内容】
==这个 Service 是项目三的核心。==

它整合了前面所有模块：

```text
DocumentParsingService
DocumentChunkingService
AdvancedRetrievalService
EnterpriseRAGAnswerGenerator
RAGEvaluationService
Repository
```

这一章最重要的代码不是某一个算法，而是：

```text
如何把 RAG 能力组织成一个完整企业应用。
```

---

## 十四、示例一：索引文件
打开：

```text
app/enterprise_kb/demo_01_index_file.py
```

写入：

```python
from dataclasses import asdict

from app.document_chunking.schemas import ChunkStrategy
from app.enterprise_kb.service import enterprise_kb_service


def main():
    result = enterprise_kb_service.index_file(
        file_path="data/sample_docs/after_sales.txt",
        tenant_id="tenant_001",
        created_by="u_10001",
        doc_type="after_sales",
        department="customer_service",
        version="2026-08",
        chunk_strategy=ChunkStrategy.PARAGRAPH,
        chunk_size=120,
        chunk_overlap=20,
    )

    print("message:", result.message)
    print("chunk_count:", result.chunk_count)
    print("document:")
    print(asdict(result.document))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_kb45_01_index_file.py
```

写入：

```python
from app.enterprise_kb.demo_01_index_file import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_kb45_01_index_file.py
```

---

## 十五、示例二：知识库问答
打开：

```text
app/enterprise_kb/demo_02_chat.py
```

写入：

```python
from dataclasses import asdict

from app.document_chunking.schemas import ChunkStrategy
from app.enterprise_kb.schemas import KnowledgeChatRequest
from app.enterprise_kb.service import enterprise_kb_service


def prepare_index():
    enterprise_kb_service.index_file(
        file_path="data/sample_docs/after_sales.txt",
        tenant_id="tenant_001",
        created_by="u_10001",
        doc_type="after_sales",
        department="customer_service",
        version="2026-08",
        chunk_strategy=ChunkStrategy.PARAGRAPH,
        chunk_size=120,
        chunk_overlap=20,
    )

    enterprise_kb_service.index_file(
        file_path="data/sample_docs/employee_handbook.md",
        tenant_id="tenant_001",
        created_by="u_10001",
        doc_type="employee_handbook",
        department="hr",
        version="2026-08",
        chunk_strategy=ChunkStrategy.HEADING,
        chunk_size=180,
        chunk_overlap=30,
    )

    enterprise_kb_service.index_file(
        file_path="data/sample_docs/help_center.html",
        tenant_id="tenant_001",
        created_by="u_10001",
        doc_type="help_center",
        department="customer_service",
        version="2026-08",
        chunk_strategy=ChunkStrategy.ELEMENT,
        chunk_size=180,
        chunk_overlap=20,
    )


def main():
    prepare_index()

    questions = [
        "订单还没发货，可以退款吗？",
        "入职多久可以申请年假？",
        "公司班车路线是什么？",
    ]

    for question in questions:
        response = enterprise_kb_service.chat(
            KnowledgeChatRequest(
                question=question,
                tenant_id="tenant_001",
                user_id="u_10001",
                top_k=3,
                metadata_filter=None,
            )
        )

        print("question:", response.question)
        print("query_id:", response.query_id)
        print("answer:", response.answer)
        print("fallback_reason:", response.fallback_reason)

        print("sources:")
        for source in response.sources:
            print(asdict(source))

        print("=" * 120)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_kb45_02_chat.py
```

写入：

```python
from app.enterprise_kb.demo_02_chat import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_kb45_02_chat.py
```

---

### 【重点内容】
==这个示例是最核心的演示。==

它先索引三类文档：

```text
售后规则
员工手册
帮助中心
```

然后问三个问题：

```text
订单还没发货，可以退款吗？
入职多久可以申请年假？
公司班车路线是什么？
```

前两个应该能基于知识库回答。

第三个知识库没有资料，应该兜底：

```text
根据当前资料无法确认。
```

这就是企业知识库必须具备的能力。

---

## 十六、示例三：用户反馈
打开：

```text
app/enterprise_kb/demo_03_feedback.py
```

写入：

```python
from dataclasses import asdict

from app.document_chunking.schemas import ChunkStrategy
from app.enterprise_kb.schemas import (
    FeedbackRating,
    KnowledgeChatRequest,
)
from app.enterprise_kb.service import enterprise_kb_service


def main():
    enterprise_kb_service.index_file(
        file_path="data/sample_docs/after_sales.txt",
        tenant_id="tenant_001",
        created_by="u_10001",
        doc_type="after_sales",
        department="customer_service",
        version="2026-08",
        chunk_strategy=ChunkStrategy.PARAGRAPH,
        chunk_size=120,
        chunk_overlap=20,
    )

    response = enterprise_kb_service.chat(
        KnowledgeChatRequest(
            question="没发货可以退钱吗？",
            tenant_id="tenant_001",
            user_id="u_10001",
            top_k=3,
        )
    )

    feedback = enterprise_kb_service.submit_feedback(
        query_id=response.query_id,
        tenant_id="tenant_001",
        user_id="u_10001",
        rating=FeedbackRating.GOOD,
        comment="回答准确，有来源。",
    )

    print("query_id:", response.query_id)
    print("answer:", response.answer)

    print("=" * 80)
    print("feedback:")
    print(asdict(feedback))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_kb45_03_feedback.py
```

写入：

```python
from app.enterprise_kb.demo_03_feedback import main


if __name__ == "__main__":
    main()
```

---

## 十七、示例四：查看 Query Logs
打开：

```text
app/enterprise_kb/demo_04_query_logs.py
```

写入：

```python
from dataclasses import asdict

from app.document_chunking.schemas import ChunkStrategy
from app.enterprise_kb.schemas import KnowledgeChatRequest
from app.enterprise_kb.service import enterprise_kb_service


def main():
    enterprise_kb_service.index_file(
        file_path="data/sample_docs/after_sales.txt",
        tenant_id="tenant_001",
        created_by="u_10001",
        doc_type="after_sales",
        department="customer_service",
        version="2026-08",
        chunk_strategy=ChunkStrategy.PARAGRAPH,
        chunk_size=120,
        chunk_overlap=20,
    )

    enterprise_kb_service.chat(
        KnowledgeChatRequest(
            question="没发货可以退款吗？",
            tenant_id="tenant_001",
            user_id="u_10001",
            top_k=3,
        )
    )

    enterprise_kb_service.chat(
        KnowledgeChatRequest(
            question="退款多久到账？",
            tenant_id="tenant_001",
            user_id="u_10001",
            top_k=3,
        )
    )

    logs = enterprise_kb_service.list_query_logs(
        tenant_id="tenant_001",
        limit=10,
    )

    for log in logs:
        print(asdict(log))
        print("-" * 100)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_kb45_04_query_logs.py
```

写入：

```python
from app.enterprise_kb.demo_04_query_logs import main


if __name__ == "__main__":
    main()
```

---

### 【重点内容】
Query Log 是后面优化 RAG 的基础。

每次问答要记录：

```text
用户问题
最终答案
召回了哪些 chunk
分数是多少
来源是什么
有没有 fallback
```

如果线上用户说回答不准，我们不能只看 answer。

要从 Query Log 里反查：

```text
是不是没召回正确资料
是不是检索分数很低
是不是来源错了
是不是知识库本身没有资料
```

---

## 十八、示例五：运行 Evaluation
打开：

```text
app/enterprise_kb/demo_05_evaluation.py
```

写入：

```python
from app.enterprise_kb.service import enterprise_kb_service


def main():
    report = enterprise_kb_service.run_evaluation()

    print("name:", report["name"])
    print("total_cases:", report["total_cases"])

    print("=" * 80)
    print("retrieval_metrics:")
    for key, value in report["retrieval_metrics"].items():
        print(key, "=", round(value, 4))

    print("=" * 80)
    print("generation_metrics:")
    for key, value in report["generation_metrics"].items():
        print(key, "=", round(value, 4))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_kb45_05_evaluation.py
```

写入：

```python
from app.enterprise_kb.demo_05_evaluation import main


if __name__ == "__main__":
    main()
```

---

## 十九、示例六：完整流程
打开：

```text
app/enterprise_kb/demo_06_full_flow.py
```

写入：

```python
from dataclasses import asdict

from app.document_chunking.schemas import ChunkStrategy
from app.enterprise_kb.schemas import (
    FeedbackRating,
    KnowledgeChatRequest,
)
from app.enterprise_kb.service import enterprise_kb_service


def main():
    print("1. 索引文档")
    files = [
        {
            "file_path": "data/sample_docs/after_sales.txt",
            "doc_type": "after_sales",
            "department": "customer_service",
            "strategy": ChunkStrategy.PARAGRAPH,
        },
        {
            "file_path": "data/sample_docs/employee_handbook.md",
            "doc_type": "employee_handbook",
            "department": "hr",
            "strategy": ChunkStrategy.HEADING,
        },
        {
            "file_path": "data/sample_docs/help_center.html",
            "doc_type": "help_center",
            "department": "customer_service",
            "strategy": ChunkStrategy.ELEMENT,
        },
    ]

    for item in files:
        result = enterprise_kb_service.index_file(
            file_path=item["file_path"],
            tenant_id="tenant_001",
            created_by="u_10001",
            doc_type=item["doc_type"],
            department=item["department"],
            version="2026-08",
            chunk_strategy=item["strategy"],
            chunk_size=180,
            chunk_overlap=30,
        )

        print(result.message, result.document.file_name, result.chunk_count)

    print("=" * 120)
    print("2. 查看知识库统计")

    stats = enterprise_kb_service.get_stats(
        tenant_id="tenant_001"
    )
    print(asdict(stats))

    print("=" * 120)
    print("3. 用户提问")

    response = enterprise_kb_service.chat(
        KnowledgeChatRequest(
            question="订单还没发货，可以退款吗？",
            tenant_id="tenant_001",
            user_id="u_10001",
            top_k=3,
        )
    )

    print("query_id:", response.query_id)
    print("answer:", response.answer)
    print("sources:")
    for source in response.sources:
        print(asdict(source))

    print("=" * 120)
    print("4. 提交反馈")

    feedback = enterprise_kb_service.submit_feedback(
        query_id=response.query_id,
        tenant_id="tenant_001",
        user_id="u_10001",
        rating=FeedbackRating.GOOD,
        comment="回答准确，来源清楚。",
    )
    print(asdict(feedback))

    print("=" * 120)
    print("5. 查看 Query Logs")

    logs = enterprise_kb_service.list_query_logs(
        tenant_id="tenant_001",
        limit=10,
    )

    for log in logs:
        print(asdict(log))

    print("=" * 120)
    print("6. 运行 Evaluation")

    report = enterprise_kb_service.run_evaluation()
    print("retrieval_metrics:", report["retrieval_metrics"])
    print("generation_metrics:", report["generation_metrics"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_kb45_06_full_flow.py
```

写入：

```python
from app.enterprise_kb.demo_06_full_flow import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_kb45_06_full_flow.py
```

---

## 二十、FastAPI 接口设计
这一章接口分成 5 类：

```text
1. 文档管理
2. 知识库问答
3. Query Log
4. Feedback
5. Evaluation
```

接口清单：

```http
POST   /enterprise-kb/documents/index-file
GET    /enterprise-kb/documents
POST   /enterprise-kb/chat
GET    /enterprise-kb/query-logs
POST   /enterprise-kb/feedback
GET    /enterprise-kb/feedbacks
GET    /enterprise-kb/stats
POST   /enterprise-kb/evaluation
```

---

## 二十一、实现 FastAPI Router
打开：

```text
app/api/v1/enterprise_kb.py
```

写入：

```python
from dataclasses import asdict
from typing import Any, Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.dependencies.auth import get_current_user
from app.document_chunking.schemas import ChunkStrategy
from app.enterprise_kb.schemas import (
    FeedbackRating,
    KnowledgeChatRequest,
)
from app.enterprise_kb.service import enterprise_kb_service
from app.schemas.response import ApiResponse
from app.schemas.user import CurrentUser


router = APIRouter()


class IndexFileApiRequest(BaseModel):
    file_path: str = Field(..., min_length=1)
    tenant_id: str = Field(default="tenant_001")
    doc_type: str | None = None
    department: str | None = None
    version: str = "v1"
    chunk_strategy: Literal[
        "fixed_size",
        "paragraph",
        "page",
        "element",
        "heading",
        "table_aware",
        "code_aware",
    ] = "heading"
    chunk_size: int = Field(default=500, gt=0)
    chunk_overlap: int = Field(default=80, ge=0)


class ChatApiRequest(BaseModel):
    question: str = Field(..., min_length=1)
    tenant_id: str = Field(default="tenant_001")
    top_k: int = Field(default=3, ge=1, le=20)
    metadata_filter: dict[str, Any] | None = None


class FeedbackApiRequest(BaseModel):
    query_id: str = Field(..., min_length=1)
    tenant_id: str = Field(default="tenant_001")
    rating: Literal["good", "bad", "unknown"] = "unknown"
    comment: str = ""


@router.post(
    "/enterprise-kb/documents/index-file",
    response_model=ApiResponse[dict],
)
async def index_file(
    request: IndexFileApiRequest,
    current_user: CurrentUser = Depends(get_current_user),
) -> ApiResponse[dict]:
    result = enterprise_kb_service.index_file(
        file_path=request.file_path,
        tenant_id=request.tenant_id,
        created_by=current_user.user_id,
        doc_type=request.doc_type,
        department=request.department,
        version=request.version,
        chunk_strategy=ChunkStrategy(request.chunk_strategy),
        chunk_size=request.chunk_size,
        chunk_overlap=request.chunk_overlap,
    )

    return ApiResponse[dict](
        data={
            "message": result.message,
            "chunk_count": result.chunk_count,
            "document": asdict(result.document),
        }
    )


@router.get(
    "/enterprise-kb/documents",
    response_model=ApiResponse[list[dict]],
)
async def list_documents(
    tenant_id: str = "tenant_001",
) -> ApiResponse[list[dict]]:
    documents = enterprise_kb_service.list_documents(
        tenant_id=tenant_id
    )

    return ApiResponse[list[dict]](
        data=[
            asdict(document)
            for document in documents
        ]
    )


@router.post(
    "/enterprise-kb/chat",
    response_model=ApiResponse[dict],
)
async def chat(
    request: ChatApiRequest,
    current_user: CurrentUser = Depends(get_current_user),
) -> ApiResponse[dict]:
    response = enterprise_kb_service.chat(
        KnowledgeChatRequest(
            question=request.question,
            tenant_id=request.tenant_id,
            user_id=current_user.user_id,
            top_k=request.top_k,
            metadata_filter=request.metadata_filter,
        )
    )

    return ApiResponse[dict](
        data={
            "query_id": response.query_id,
            "question": response.question,
            "answer": response.answer,
            "sources": [
                asdict(source)
                for source in response.sources
            ],
            "fallback_reason": response.fallback_reason,
            "debug": response.debug,
        }
    )


@router.get(
    "/enterprise-kb/query-logs",
    response_model=ApiResponse[list[dict]],
)
async def list_query_logs(
    tenant_id: str = "tenant_001",
    limit: int = 20,
) -> ApiResponse[list[dict]]:
    logs = enterprise_kb_service.list_query_logs(
        tenant_id=tenant_id,
        limit=limit,
    )

    return ApiResponse[list[dict]](
        data=[
            asdict(log)
            for log in logs
        ]
    )


@router.post(
    "/enterprise-kb/feedback",
    response_model=ApiResponse[dict],
)
async def submit_feedback(
    request: FeedbackApiRequest,
    current_user: CurrentUser = Depends(get_current_user),
) -> ApiResponse[dict]:
    feedback = enterprise_kb_service.submit_feedback(
        query_id=request.query_id,
        tenant_id=request.tenant_id,
        user_id=current_user.user_id,
        rating=FeedbackRating(request.rating),
        comment=request.comment,
    )

    return ApiResponse[dict](
        data=asdict(feedback)
    )


@router.get(
    "/enterprise-kb/feedbacks",
    response_model=ApiResponse[list[dict]],
)
async def list_feedbacks(
    tenant_id: str = "tenant_001",
    limit: int = 20,
) -> ApiResponse[list[dict]]:
    feedbacks = enterprise_kb_service.list_feedbacks(
        tenant_id=tenant_id,
        limit=limit,
    )

    return ApiResponse[list[dict]](
        data=[
            asdict(feedback)
            for feedback in feedbacks
        ]
    )


@router.get(
    "/enterprise-kb/stats",
    response_model=ApiResponse[dict],
)
async def get_stats(
    tenant_id: str = "tenant_001",
) -> ApiResponse[dict]:
    stats = enterprise_kb_service.get_stats(
        tenant_id=tenant_id
    )

    return ApiResponse[dict](
        data=asdict(stats)
    )


@router.post(
    "/enterprise-kb/evaluation",
    response_model=ApiResponse[dict],
)
async def run_evaluation() -> ApiResponse[dict]:
    report = enterprise_kb_service.run_evaluation()

    return ApiResponse[dict](
        data=report
    )
```

---

## 二十二、注册 Router
打开：

```text
app/api/v1/api.py
```

增加：

```python
from app.api.v1.enterprise_kb import router as enterprise_kb_router
```

注册：

```python
api_router.include_router(
    enterprise_kb_router,
    tags=["Enterprise Knowledge Base"],
)
```

---

## 二十三、测试 API
启动服务：

```bash
uv run uvicorn app.main:app --reload
```

---

### 1. 索引文档
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/enterprise-kb/documents/index-file" \
  -H "Content-Type: application/json" \
  -H "x-api-key: dev-api-key-123" \
  -H "x-user-id: u_10001" \
  -H "x-username: dawei" \
  -d '{
    "file_path": "data/sample_docs/after_sales.txt",
    "tenant_id": "tenant_001",
    "doc_type": "after_sales",
    "department": "customer_service",
    "version": "2026-08",
    "chunk_strategy": "paragraph",
    "chunk_size": 120,
    "chunk_overlap": 20
  }'
```

---

### 2. 查看文档
```bash
curl -X GET "http://127.0.0.1:8000/api/v1/enterprise-kb/documents?tenant_id=tenant_001"
```

---

### 3. 知识库问答
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/enterprise-kb/chat" \
  -H "Content-Type: application/json" \
  -H "x-api-key: dev-api-key-123" \
  -H "x-user-id: u_10001" \
  -H "x-username: dawei" \
  -d '{
    "question": "订单还没发货，可以退款吗？",
    "tenant_id": "tenant_001",
    "top_k": 3
  }'
```

---

### 4. 查看 Query Logs
```bash
curl -X GET "http://127.0.0.1:8000/api/v1/enterprise-kb/query-logs?tenant_id=tenant_001"
```

---

### 5. 提交反馈
注意把 `query_id` 换成上一步返回的真实值。

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/enterprise-kb/feedback" \
  -H "Content-Type: application/json" \
  -H "x-api-key: dev-api-key-123" \
  -H "x-user-id: u_10001" \
  -H "x-username: dawei" \
  -d '{
    "query_id": "kb_query_xxxxxxxx",
    "tenant_id": "tenant_001",
    "rating": "good",
    "comment": "回答准确，来源清楚"
  }'
```

---

### 6. 查看统计
```bash
curl -X GET "http://127.0.0.1:8000/api/v1/enterprise-kb/stats?tenant_id=tenant_001"
```

---

### 7. 运行评估
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/enterprise-kb/evaluation"
```

---

## 二十四、真实上传接口怎么扩展
本章为了和前面模块保持一致，先实现：

```text
index_file：根据 file_path 索引本地文件。
```

真实项目可以再加上传接口：

```http
POST /enterprise-kb/documents/upload
```

流程：

```text
UploadFile
 ↓
保存到 data/uploaded_docs
 ↓
调用 enterprise_kb_service.index_file
 ↓
返回 document_id
```

FastAPI 支持用 `UploadFile = File(...)` 接收上传文件，适合文档上传场景。

示例代码：

```python
import shutil
from pathlib import Path

from fastapi import File, UploadFile

UPLOAD_DIR = Path("data/uploaded_docs")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@router.post("/enterprise-kb/documents/upload")
async def upload_document(
    file: UploadFile = File(...),
    tenant_id: str = "tenant_001",
    doc_type: str | None = None,
    department: str | None = None,
    current_user: CurrentUser = Depends(get_current_user),
):
    safe_file_name = Path(file.filename or "uploaded_file").name
    target_path = UPLOAD_DIR / safe_file_name

    with target_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    result = enterprise_kb_service.index_file(
        file_path=str(target_path),
        tenant_id=tenant_id,
        created_by=current_user.user_id,
        doc_type=doc_type,
        department=department,
    )

    return ApiResponse[dict](
        data={
            "message": result.message,
            "document": asdict(result.document),
        }
    )
```

---

## 二十五、生产环境数据库表设计
### 1. 文档表
```sql
CREATE TABLE knowledge_documents (
    id BIGSERIAL PRIMARY KEY,
    document_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    title VARCHAR(255) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path TEXT NOT NULL,
    file_type VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL,
    chunk_count INT DEFAULT 0,
    doc_type VARCHAR(64),
    department VARCHAR(64),
    version VARCHAR(64),
    is_latest BOOLEAN DEFAULT TRUE,
    error_message TEXT,
    metadata JSONB,
    created_by VARCHAR(128),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 2. Chunk 表
```sql
CREATE TABLE knowledge_chunks (
    id BIGSERIAL PRIMARY KEY,
    chunk_id VARCHAR(255) NOT NULL UNIQUE,
    document_id VARCHAR(128) NOT NULL,
    tenant_id VARCHAR(128) NOT NULL,
    chunk_index INT NOT NULL,
    content TEXT NOT NULL,
    strategy VARCHAR(64),
    token_count INT,
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 3. 向量表
```sql
CREATE TABLE knowledge_chunk_embeddings (
    id BIGSERIAL PRIMARY KEY,
    chunk_id VARCHAR(255) NOT NULL,
    tenant_id VARCHAR(128) NOT NULL,
    embedding_model VARCHAR(128) NOT NULL,
    embedding_dimension INT NOT NULL,
    embedding VECTOR,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

如果用 PostgreSQL + pgvector，需要先安装并启用 `vector` 扩展；pgvector 支持在 PostgreSQL 中定义 `vector(n)` 列，并使用 L2、inner product、cosine 等距离操作符做相似度检索。

---

### 4. Query Log 表
```sql
CREATE TABLE knowledge_query_logs (
    id BIGSERIAL PRIMARY KEY,
    query_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128),
    question TEXT NOT NULL,
    rewritten_query TEXT,
    expanded_queries JSONB,
    answer TEXT,
    retrieved_chunk_ids JSONB,
    retrieved_scores JSONB,
    sources JSONB,
    fallback_reason VARCHAR(128),
    metadata_filter JSONB,
    latency_ms INT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 5. Feedback 表
```sql
CREATE TABLE knowledge_feedbacks (
    id BIGSERIAL PRIMARY KEY,
    feedback_id VARCHAR(128) NOT NULL UNIQUE,
    query_id VARCHAR(128) NOT NULL,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128),
    rating VARCHAR(32) NOT NULL,
    comment TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 6. Evaluation 表
```sql
CREATE TABLE rag_evaluation_runs (
    id BIGSERIAL PRIMARY KEY,
    run_id VARCHAR(128) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    config JSONB,
    total_cases INT,
    retrieval_metrics JSONB,
    generation_metrics JSONB,
    created_by VARCHAR(128),
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 二十六、企业级权限过滤设计
==企业知识库一定不能全库乱搜。==

推荐 metadata：

```json
{
  "tenant_id": "tenant_001",
  "department": "customer_service",
  "doc_type": "after_sales",
  "version": "2026-08",
  "is_latest": true,
  "allowed_roles": ["customer_service", "admin"]
}
```

检索前构造 filter：

```python
metadata_filter = {
    "tenant_id": current_user.tenant_id,
    "is_latest": True,
}

if not current_user.is_admin:
    metadata_filter["department"] = current_user.department
```

---

### 【重点内容】
这点很重要。

权限过滤一定要在检索前做。

不要先全库检索，再过滤。

因为全库检索可能在日志、rerank、上下文构建阶段就暴露了无权限内容。

企业级 RAG 必须把权限 filter 前置。

---

## 二十七、文档更新和索引重建
文档更新流程：

```text
用户上传新版本
 ↓
旧版本 is_latest=false
 ↓
新版本解析
 ↓
新版本 Chunk
 ↓
新版本 Embedding
 ↓
新版本 indexed
 ↓
检索默认只查 is_latest=true
```

伪代码：

```python
def rebuild_document_index(document_id: str):
    old_document = repository.get_document(document_id)

    old_document.metadata["is_latest"] = False

    vector_store.delete_by_document_id(document_id)

    new_result = index_file(
        file_path=old_document.file_path,
        version="new_version",
    )

    return new_result
```

---

## 二十八、RAG Answer Prompt 设计
生产环境可以这样设计 Prompt：

```text
你是企业知识库助手。

要求：
1. 只能根据【参考资料】回答。
2. 如果参考资料不足，请回答“根据当前资料无法确认”。
3. 不要编造资料中没有的信息。
4. 不要承诺资料中没有的时间、金额、政策。
5. 回答要简洁、清楚、口语化。
6. 如果可以，请引用来源编号。

【参考资料】
{context}

【用户问题】
{question}

请输出：
- 答案
- 来源
```

---

### 【重点内容】
==企业知识库 Prompt 的重点不是让模型“聪明”。==

而是让模型“守规矩”。

尤其要强调：

```text
资料不足就说不知道；
不要编造；
不要超出资料承诺；
引用来源。
```

---

## 二十九、来源引用设计
最终返回给前端：

```json
{
  "answer": "根据知识库资料，订单未发货时可以申请取消订单并退款。",
  "sources": [
    {
      "chunk_id": "kb_doc_xxx_chunk_0",
      "document_id": "kb_doc_xxx",
      "source_path": "data/sample_docs/after_sales.txt",
      "heading": "未发货退款规则",
      "page_number": null,
      "score": 0.82,
      "matched_by": ["vector", "keyword"]
    }
  ]
}
```

前端展示：

```text
答案：
订单未发货时可以申请取消订单并退款。

参考来源：
1. after_sales.txt / 未发货退款规则 / score=0.82
```

---

## 三十、Query Log 的价值
Query Log 可以帮助你分析：

```text
1. 哪些问题经常被问
2. 哪些问题找不到答案
3. 哪些 Chunk 经常被召回
4. 哪些回答被用户差评
5. 哪些文档需要补充
6. 哪些 query rewrite 有问题
7. 哪些检索分数偏低
8. 哪些类别需要优化
```

面试里可以说：

```text
我没有只做一次性问答，而是把 query、retrieved_chunk_ids、scores、sources、fallback_reason 和 feedback 都记录下来，用于后续 RAG Evaluation 和知识库迭代。
```

---

## 三十一、Feedback 如何反哺知识库
用户反馈分三类：

```text
good：
回答有帮助。

bad：
回答不准确、不完整、来源不对。

unknown：
用户没有明确反馈。
```

bad 反馈要进入优化流程：

```text
bad feedback
 ↓
查看 query log
 ↓
检查召回结果
 ↓
判断是文档缺失 / 切分问题 / 检索问题 / 生成问题
 ↓
更新文档或策略
 ↓
加入 evaluation case
 ↓
重新评估
```

---

## 三十二、Evaluation 在项目里的位置
Evaluation 不只是第 44 章的独立模块。

在项目三里，它是持续优化机制。

```text
用户反馈
 ↓
沉淀问题集
 ↓
构建 golden dataset
 ↓
运行 Evaluation
 ↓
发现弱点
 ↓
优化 chunk / retrieval / prompt
 ↓
再次 Evaluation
```

LangSmith 官方 Evaluation 文档也强调，评估可以用于开发阶段测试，也可以用于生产监控；对于 RAG，可以分别评估检索步骤和答案生成步骤。

---

## 三十三、生产级架构升级
教学版：

```text
InMemory Repository
InMemory Vector Store
Rule-based Answer Generator
Rule-based Evaluation
```

生产版：

```text
PostgreSQL：
文档、Chunk、Query Log、Feedback

pgvector / Qdrant / Milvus：
向量索引

Redis：
任务状态、缓存、限流

Celery / Arq / RQ：
后台解析和索引任务

LLM：
真实回答生成

Reranker：
BGE / Cohere / Jina / Voyage

LangSmith / Ragas：
评估和观测
```

---

## 三十四、项目三和前两个项目的关系
```text
项目一：AI Chat 聊天系统
重点：LLM Provider、Streaming、Prompt、会话。

项目二：LangGraph 电商客服 Agent
重点：StateGraph、工具调用、条件路由、HITL、Memory。

项目三：企业 AI 知识库
重点：RAG、文档处理、Chunk、Embedding、Retrieval、Evaluation。
```

三个项目组合起来，就是：

```text
Chat 能力
Agent 能力
RAG 知识库能力
```

后面企业级 Agent 平台会把这些能力全部整合。

---

## 三十五、项目难点一：文档解析质量
可以讲：

```text
企业知识库最难的地方不是调大模型，而是文档解析。不同格式文档结构差异很大，PDF 可能存在页眉页脚、表格错乱、扫描件无法提取文本等问题。我在项目里把解析结果统一成 ParsedDocument 和 ParsedElement，并保留 page_number、element_type、source_path、metadata 和 errors，方便后续 Chunk 切分和问题排查。
```

---

## 三十六、项目难点二：Chunk 切分策略
可以讲：

```text
Chunk 切分不是简单按固定字符长度硬切。不同文档要使用不同策略，比如 Markdown 技术文档适合按标题结构切，PDF 适合保留页码，Word 合同和制度文档要保留段落和表格，代码文档要尽量按代码块或函数切分。同时每个 Chunk 都保留 document_id、source_path、heading、page_number、tenant_id、version 等 metadata，用于后续检索过滤和来源引用。
```

---

## 三十七、项目难点三：高级 Retrieval
可以讲：

```text
基础向量检索在企业知识库里不够稳定，所以我在检索链路里做了 Query Rewrite、Multi-query、Hybrid Search、Metadata Filter、MMR、Rerank 和低分兜底。对于口语化问题，通过 Query Rewrite 改写成更适合检索的表达；对于编号、条款、专业名词，通过关键词检索补足向量检索；检索后再做去重、重排和 Context Builder，减少噪音并提升答案准确率。
```

---

## 三十八、项目难点四：权限和版本过滤
可以讲：

```text
企业知识库不能全库搜索。我在文档解析和 Chunk 入库阶段就把 tenant_id、department、doc_type、version、is_latest 等信息写入 metadata，检索前根据当前用户身份构造 metadata_filter，确保只召回用户有权限、且当前有效版本的文档。这样可以避免跨租户、跨部门、旧版本文档被误召回。
```

---

## 三十九、项目难点五：RAG Evaluation
可以讲：

```bash
RAG 优化不能靠感觉。我在项目里构建了 Golden Dataset，为每个问题标注 expected_chunk_ids、expected_answer_keywords 和 expected_source_paths。检索阶段用 Recall@K、Precision@K、MRR、NDCG、Source Accuracy 评估召回和排序；生成阶段用 Faithfulness、Answer Relevance、Answer Correctness、Citation Accuracy 评估答案质量。每次调整 chunk_size、top_k、rerank 或 prompt 后，都通过评估报告对比效果。
```

---

## 四十、项目亮点总结

> [!success] 复盘要点
> 复盘时重点看这一节。

可以包装成 8 个亮点：

```text
1. 多格式文档解析
2. 结构化 Chunk 切分
3. 向量化知识索引
4. Hybrid Retrieval
5. Metadata 权限过滤
6. Grounded Answer 来源引用
7. Query Log + Feedback 闭环
8. RAG Evaluation 数据化评估
```

---

## 四十一、简历项目描述
可以直接写到简历里：

```text
企业 AI 知识库系统｜Python + FastAPI + RAG + Vector Database

项目背景：
企业内部制度、售后规则、产品文档、FAQ 和技术资料分散在不同文件中，传统关键词搜索效率低，员工和客服查询成本高。因此设计并实现一套基于 RAG 的企业 AI 知识库系统，支持文档入库、语义检索、智能问答、来源引用、用户反馈和效果评估。

核心职责：
1. 设计 RAG 入库链路，支持 TXT、Markdown、HTML、Word、PDF 等文档解析，并统一转换为 ParsedDocument / ParsedElement 标准结构。
2. 实现 Chunk 切分模块，支持段落、标题、页码、表格感知、代码感知等多种切分策略，保留 document_id、source_path、heading、page_number、tenant_id、version 等 metadata。
3. 封装 EmbeddingService 和 VectorKnowledgeService，将 Chunk 批量向量化并写入向量存储，支持 TopK similarity search 和 metadata filter。
4. 设计高级 Retrieval 链路，支持 Query Rewrite、Multi-query Expansion、Hybrid Search、MMR、Rerank、低分兜底和 Context Builder，提升复杂问题召回准确率。
5. 实现 Grounded Answer 生成逻辑，要求模型基于参考资料回答，并返回来源引用，降低幻觉风险。
6. 设计 Query Log 和 Feedback 机制，记录用户问题、召回 Chunk、分数、来源、回答和用户反馈，用于后续知识库优化。
7. 建立 RAG Evaluation 体系，基于 Golden Dataset 实现 Recall@K、Precision@K、MRR、NDCG、Faithfulness、Citation Accuracy 等指标，用数据评估 chunk、retrieval、rerank 和 prompt 优化效果。
```

---

## 四十二、简历亮点版本
如果简历空间有限，可以写成短版：

```text
基于 FastAPI + RAG 实现企业 AI 知识库系统，支持多格式文档解析、结构化 Chunk 切分、Embedding 向量化、Hybrid Retrieval、Metadata 权限过滤、Grounded Answer 来源引用、Query Log、用户反馈和 RAG Evaluation。通过 Query Rewrite、Multi-query、BM25 + Vector Search、MMR 和 Rerank 提升召回准确率，并使用 Recall@K、MRR、Faithfulness、Citation Accuracy 等指标构建评估闭环。
```

---

## 四十三、面试回答：项目整体怎么讲
```text
我做的企业 AI 知识库，本质是一个基于 RAG 的内部文档问答系统。

它分成两条链路。第一条是文档入库链路，用户上传 PDF、Word、Markdown、HTML 或 TXT 文档后，系统会先解析成统一的 ParsedDocument，再根据文档结构切分 Chunk，然后通过 Embedding 转成向量，写入向量数据库，同时保存文档、Chunk 和 metadata。

第二条是在线问答链路，用户提问后，系统先根据用户身份构造 metadata_filter，然后做 Query Rewrite、Multi-query、Hybrid Search、Rerank 和 Context Builder，召回相关 Chunk，再让模型基于资料生成回答，并返回来源引用。最后会记录 Query Log 和用户反馈，用于后续 RAG Evaluation 和优化。
```

---

## 四十四、面试回答：这个项目你负责哪些核心模块

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

```text
我主要负责 RAG 核心链路设计和后端实现。

包括文档解析模块、Chunk 切分模块、Embedding 和向量检索模块、高级 Retrieval 模块、问答接口、来源引用、Query Log、Feedback 和 Evaluation。

其中我重点做了几个优化：第一是 Chunk 切分不只是固定长度，而是结合标题、段落、页码和表格结构；第二是检索不是单纯向量 TopK，而是结合 Query Rewrite、Multi-query、关键词检索、向量检索和 Rerank；第三是所有 Chunk 都带 metadata，用于租户、部门、文档类型和版本过滤；第四是建立评估集，用 Recall@K、MRR、Faithfulness 等指标量化优化效果。
```

---

## 四十五、面试回答：RAG 答错你怎么排查
```text
我会按链路分层排查。

第一步看文档解析结果是否正确，比如 PDF 有没有乱码、表格有没有丢、页码有没有保留。

第二步看 Chunk 是否合理，比如标题和正文有没有分离、Chunk 是否太大或太小。

第三步看检索结果，确认 expected_chunk 有没有被召回，如果没召回，就看 query rewrite、embedding、metadata filter 和 top_k。

第四步看 rerank 排序，确认正确 Chunk 是否排在前面。

第五步看 context builder，确认关键信息有没有被截断。

第六步看生成结果，判断模型是否忠实于资料，有没有编造资料中没有的内容。

最后把失败问题加入 evaluation dataset，避免后续改动再次退化。
```

---

## 四十六、面试回答：为什么要做 Query Log 和 Feedback
```text
Query Log 和 Feedback 是 RAG 持续优化的基础。

Query Log 会记录用户问题、改写后的 query、召回的 chunk、分数、来源、最终答案和 fallback_reason。这样当用户反馈回答不准时，可以反查到底是没召回、召回错、排序错，还是生成阶段出现幻觉。

Feedback 则用来收集用户对回答的评价，比如 good 或 bad。bad feedback 会进入问题池，经过人工复核后可以加入 Golden Dataset，用于后续 RAG Evaluation。这样知识库不是上线后就结束，而是形成持续迭代闭环。
```

---

## 四十七、面试回答：为什么要做 RAG Evaluation
```bash
因为 RAG 优化不能靠感觉。

比如改了 chunk_size、换了 embedding 模型、加了 rerank，到底有没有提升，需要用评估集验证。

我会把 Evaluation 分成检索评估和生成评估。检索评估看 Recall@K、Precision@K、MRR、NDCG 和 Source Accuracy；生成评估看 Faithfulness、Answer Relevance、Answer Correctness 和 Citation Accuracy。

这样每次调整 RAG 链路，都可以通过评估报告判断是否真的变好，也可以作为 CI/CD 上线门槛。
```

---

## 四十八、生产环境还缺哪些能力
本章是可运行教学版。

生产环境还需要补：

```bash
1. PostgreSQL 持久化
2. pgvector / Qdrant / Milvus 向量库
3. 文档上传异步任务
4. 大文件解析队列
5. OCR
6. 表格结构化解析
7. 文档权限系统
8. 多租户隔离
9. 文档版本管理
10. 索引重建
11. 缓存和限流
12. 成本统计
13. LLM 调用日志
14. Trace 可观测性
15. 安全审计
16. 管理后台
17. CI/CD Evaluation
```

---

## 四十九、项目三和后续阶段关系
项目三完成后，我们已经具备：

```text
RAG 知识库能力
```

后面会进入：

```text
第 46 章｜为什么需要 DeepAgents
第 47 章｜DeepAgents 核心架构
第 48 章｜DeepAgents Planning
第 49 章｜DeepAgents Sub-Agent
第 50 章｜DeepAgents Context 管理
第 51 章｜项目四：Deep Research Agent
```

RAG 会成为 Deep Research Agent 的基础能力之一。

也就是说：

```text
项目三：企业知识库
解决“查企业资料”。

项目四：Deep Research Agent
解决“复杂研究任务规划、搜索、分析、总结”。
```

---

## 五十、本章完整复习
这一章我们完成了：

```text
1. 整合第 39～44 章 RAG 能力
2. 设计企业 AI 知识库整体架构
3. 设计文档入库链路
4. 设计在线问答链路
5. 设计项目目录结构
6. 定义 KnowledgeDocumentRecord
7. 定义 KnowledgeChatRequest
8. 定义 KnowledgeChatResponse
9. 定义 KnowledgeQueryLog
10. 定义 KnowledgeFeedback
11. 实现 InMemoryKnowledgeRepository
12. 实现 EnterpriseRAGAnswerGenerator
13. 实现 EnterpriseKnowledgeBaseService
14. 跑通文件索引
15. 跑通知识库问答
16. 跑通用户反馈
17. 跑通 Query Logs
18. 跑通 Evaluation
19. 跑通完整流程 Demo
20. 实现 FastAPI Router
21. 设计文档管理接口
22. 设计问答接口
23. 设计反馈接口
24. 设计统计接口
25. 设计 Evaluation 接口
26. 设计生产环境数据库表
27. 讲清楚权限过滤
28. 讲清楚文档更新和索引重建
29. 讲清楚 Answer Prompt
30. 讲清楚来源引用
31. 讲清楚 Query Log 价值
32. 讲清楚 Feedback 闭环
33. 讲清楚 Evaluation 位置
34. 总结项目难点
35. 总结项目亮点
36. 准备简历项目描述
37. 准备面试回答话术
38. 总结生产环境扩展方向
```

---

## 五十一、课后任务一：跑通文件索引
要求：

```text
1. 运行 scripts/test_kb45_01_index_file.py
2. 查看 document 状态
3. 查看 chunk_count
4. 修改 chunk_size 后重新运行
5. 对比 chunk_count 是否变化
```

---

## 五十二、课后任务二：跑通知识库问答
要求：

```text
1. 运行 scripts/test_kb45_02_chat.py
2. 测试退款问题
3. 测试年假问题
4. 测试知识库不存在的问题
5. 查看 fallback_reason
6. 查看 sources
```

---

## 五十三、课后任务三：跑通用户反馈
要求：

```text
1. 运行 scripts/test_kb45_03_feedback.py
2. 获取 query_id
3. 提交 good feedback
4. 修改为 bad feedback 再测试
5. 思考 bad feedback 如何进入评估集
```

---

## 五十四、课后任务四：查看 Query Logs
要求：

```text
1. 运行 scripts/test_kb45_04_query_logs.py
2. 查看 question
3. 查看 answer
4. 查看 retrieved_chunk_ids
5. 查看 retrieved_scores
6. 查看 fallback_reason
```

---

## 五十五、课后任务五：运行 Evaluation
要求：

```text
1. 运行 scripts/test_kb45_05_evaluation.py
2. 查看 retrieval_metrics
3. 查看 generation_metrics
4. 说明 Recall@K 和 Faithfulness 分别代表什么
```

---

## 五十六、课后任务六：跑通完整流程
要求：

```text
1. 运行 scripts/test_kb45_06_full_flow.py
2. 查看完整链路输出
3. 查看文档统计
4. 查看问答结果
5. 查看反馈
6. 查看 Evaluation
```

---

## 五十七、课后任务七：增加上传接口
要求：

```text
1. 实现 /enterprise-kb/documents/upload
2. 使用 UploadFile
3. 保存到 data/uploaded_docs
4. 调用 index_file
5. 返回 document_id 和 status
```

---

## 五十八、课后任务八：增加文档删除接口
要求：

```text
1. 删除 document record
2. 删除对应 chunks
3. 删除对应 embeddings
4. 删除或保留 query logs
5. 说明软删除和硬删除区别
```

---

## 五十九、课后任务九：增加权限过滤
要求：

```text
1. 模拟 current_user.department
2. 普通用户只能查本部门文档
3. admin 可以查全部文档
4. 检索前构造 metadata_filter
5. 测试 HR 文档不会被客服用户召回
```

---

## 六十、课后任务十：接入真实 LLM
要求：

```text
1. 替换 EnterpriseRAGAnswerGenerator
2. 调用前面统一 LLM Provider
3. 使用 Grounded Answer Prompt
4. 资料不足时拒答
5. 返回 answer 和 sources
```

---

## 六十一、课后任务十一：接入 pgvector
要求：

```text
1. 创建 knowledge_chunks 表
2. 创建 knowledge_chunk_embeddings 表
3. 安装 pgvector
4. 写入 embedding
5. 实现 similarity_search
6. 支持 tenant_id filter
```

---

## 六十二、课后任务十二：完善 Evaluation 闭环
要求：

```text
1. bad feedback 自动进入待标注池
2. 人工标注 expected_chunk_ids
3. 加入 golden dataset
4. 重新跑 evaluation
5. 输出策略对比报告
```

---

## 六十三、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 45 章我们就讲完了。

这一章我们完成了项目三：

## 企业 AI 知识库
这个项目把第 39 到 44 章的能力全部串起来了：

```text
RAG 原理
文档解析
Chunk 切分
Embedding
Vector Database
高级 Retrieval
RAG Evaluation
```

最终形成了一套完整链路：

```text
文档入库
 ↓
解析
 ↓
切分
 ↓
向量化
 ↓
索引
 ↓
用户提问
 ↓
高级检索
 ↓
基于资料回答
 ↓
来源引用
 ↓
Query Log
 ↓
Feedback
 ↓
Evaluation
```

这个项目最大的价值不只是“能问答”。

而是具备企业级 RAG 的完整意识：

```text
文档有状态
Chunk 有 metadata
检索有权限
回答有来源
问题有日志
用户有反馈
效果有评估
优化有闭环
```

面试里你不要只说：

```text
我做了一个知识库问答。
```

你要说：

```text
我做的是一套企业级 RAG 知识库系统，覆盖文档入库、结构化解析、Chunk 策略、Embedding、Hybrid Retrieval、权限过滤、Grounded Answer、来源引用、Feedback 和 Evaluation，并通过 Recall@K、MRR、Faithfulness 等指标驱动优化。
```

这就是项目三的价值。

---

# 
---

> [!success] 一句话带走
> ==企业知识库的门槛不在模型，而在整条链路的可追溯、可评估、可维护。==

> [!quote] 关于本文档
> 由原始讲义 `第 45 章｜项目三：企业 AI 知识库.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
