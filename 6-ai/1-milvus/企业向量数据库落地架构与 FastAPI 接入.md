---
title: 企业向量数据库真实用法与 FastAPI 接入
aliases:
  - 企业RAG架构
  - 关系数据接入向量库
  - FastAPI RAG 接入
tags:
  - RAG
  - 向量数据库
  - pgvector
  - Milvus
  - FastAPI
  - 落地架构
type: 学习笔记/工程落地
status: 整理中
priority: P1
created: 2026-12-06
location: 6-ai/1-milvus
source:
  - Gorgias / Zilliz 电商 RAG 案例（CDC 实时索引）
  - 袋鼠云《企业级 RAG 数据管道架构设计与落地》
  - 电科金仓《AI 数据库如何工作：从向量检索到原生融合》
  - 阿里云百炼 text-embedding-v3 文档
  - pgvector + SQLAlchemy 官方示例 / FastAPI RAG 实战系列
---

# 企业向量数据库真实用法与 FastAPI 接入

> [!abstract] 一句话结论
> ==真实企业里，向量数据库是挂在业务关系库旁边的「旁路语义索引」，不是主存储==；你的 FastAPI 服务不需要重写，只需要新增**一条写入旁路**（业务表 → 拼装文本 → Embedding → 向量索引）和**一个检索服务**（语义召回 + 结构化过滤 + 重排 → 带引用生成）。
> 先定「哪些字段该向量化」和「评测集」，再选 Milvus 还是 pgvector，顺序反了后面全要返工。

> [!note] 大白话
> - **向量库**：像图书馆门口的索引卡片柜，卡片记着「哪本书大概讲什么」。卡片丢了能重抄，书（原始业务数据）还在书架上。
> - **Embedding**：把一段中文变成一串数字，意思相近的文本，数字也相近。
> - **metadata 过滤**：先按「哪个租户、什么状态、哪段时间」把范围圈死，再在圈里找语义相近的。
> - **重排**：粗筛 50 条，再用更慢但更准的模型把最相关的 3～5 条挑出来。

> [!warning] 本文基于的假设（不成立请回来修正）
> 1. 关系库是 MySQL 或 PostgreSQL，单租户，数据量在百万行以内；
> 2. 中文为主，目标是「基于业务记录回答问题」，不是以图搜图；
> 3. 允许出网调用百炼 / DashScope 的 Embedding API；
> 4. 已有 FastAPI 服务，希望增量接入、不改动原有业务接口。
> 5. 下文用**工单表**举例，订单 / 商品 / 课程表同理替换字段即可。

> [!info] 导航与关联笔记
> - 选型：[[pgvector vs Milvus 选型对比]] · [[Milvus 学习文档]] · [[pgvector 学习文档]]
> - 基础：[[2-RAG]] · [[7-向量化与向量检索-Embedding相似度与向量数据库]] · [[6-NaiveRAG构建流程与文档分块]]
> - 检索：[[8-混合检索与NaiveRAG项目实战-BM25与HR智能问答]] · [[11-AdvancedRAG三-重排RAG-Fusion与多级检索综合实战]] · [[04-RAG 数据连接与检索]]
> - 评测：[[12-RAG评估-指标体系Ragas与检索器对比实验]] · [[13-LLM-as-a-Judge 评测与监控脚手架]]
> - 服务化：[[06-服务化部署 FastAPI 与 LangServe]] · [[02-五层架构与请求全链路]]

---

## 一、先纠正认知：向量库不是主数据库

| | 业务关系库（真相源） | 向量库（语义索引） |
| --- | --- | --- |
| 存什么 | 原始记录、事务、权限、主数据 | 文本切片、向量、用于过滤的 metadata |
| 谁写入 | 业务接口，强事务 | 旁路同步任务，**可重放、可重建** |
| 一致性 | ACID，不能丢 | 允许秒级～分钟级延迟 |
| 挂了会怎样 | 业务停摆 | 只是不能语义问答，业务照常跑 |
| 能不能 JOIN | 能 | 不建议跨库 join，代价高 |

> [!tip] 所以呢
> 别把业务表迁进向量库，也别在业务写接口里同步双写。向量库是**副本**，判定标准是：删掉整个 collection，能不能从关系库完整重建？不能，说明你放错东西了。

企业里常见的「MySQL 存业务 + Milvus 存向量」分体方案，真实痛点不是性能，而是**双写一致性、跨库查询延迟、两套备份与运维**。这也是为什么中小规模普遍优先用现有 PostgreSQL 的 pgvector 扩展——零新增组件、向量与业务字段同事务。

---

## 二、真实企业架构全景

```mermaid
flowchart TB
    subgraph W["离线：建索引（写旁路）"]
        direction LR
        S1["业务表<br/>INSERT / UPDATE / DELETE"] --> S2["变更捕获<br/>outbox / CDC / 定时扫"]
        S2 --> S3["拼装可检索文本<br/>+ 内容哈希去重"]
        S3 --> S4["Embedding 模型<br/>记录模型名与维度"]
        S4 --> S5[("向量索引<br/>pgvector / Milvus")]
    end
    subgraph Q["在线：答问题（读链路）"]
        direction LR
        Q1["用户提问"] --> Q2["权限 / 租户<br/>过滤条件下推"]
        Q2 --> Q3["向量 + BM25<br/>双路召回 20~50 条"]
        Q3 --> Q4["RRF 融合 + 重排<br/>留 3~5 条"]
        Q4 --> Q5["LLM 生成<br/>强制带 source_id 引用"]
    end
    subgraph G["治理面（最容易被跳过）"]
        G1["评测集 50~200 条"] --> G2["Recall@k / MRR<br/>faithfulness"]
        G2 --> G3["线上日志：命中 ID<br/>相似度 / 无答案率"]
        G3 --> G1
    end
    S5 -. "查询" .-> Q3
    Q2 -. "精确条件回查 SQL / 工具调用" .-> S1
    G -.-> W
    G -.-> Q
```

> [!note] 大白话
> 上面整张图只有两条主链路：**离线把数据变成索引，在线用索引找答案**。治理面是"体检科"，没有它你永远不知道改动是变好还是变坏。

### 一个真实案例：Gorgias 用 Zilliz 做电商推荐

规模约 **800 万商品、1.5 万商家**。这个案例的价值在于它把"知识库是活的"讲透了。

| | V1：每天一次 cron 全量批处理 | V2：CDC 事件流实时索引 |
| --- | --- | --- |
| 一致性 | 白天改价 / 下架，向量库还是旧的，已下架商品仍被推荐给客户 | 变更事件经 Kafka 实时写入，下架商品秒级从推荐池消失 |
| 性能 | 每天一次的巨型批处理把向量库打满，在线查询排队 | 更新负载摊平成持续小流量，读写互不挤压 |
| 规模 | 被迫给每商家设 4000 商品上限，长尾款永远进不来 | 依赖自动扩缩容，取消上限 |
| 精度 | 裸向量 ANN 召回 | 用真实「搜索—成交」数据训了专属重排器 |

> [!tip] 所以呢
> 三个问题里，两个是**更新流程**问题，只有一个是算法问题。新手容易把预算全花在"换更强的 Embedding 模型"上，而真正让线上翻车的是"数据没更新"。

---

## 三、你的关系数据怎么接：字段三分流（最关键的一步）

**一行业务记录里的字段，要去三个不同的地方，不要整行序列化成一坨文本。**

```mermaid
flowchart LR
    R["业务表里的一行记录"] --> A["① 语义字段<br/>标题 / 描述 / 处理结论<br/>→ 拼文本、Embedding、入向量库"]
    R --> B["② 约束字段<br/>tenant_id / status / 时间 / 品类<br/>→ 作 metadata 一起存，查询时硬过滤"]
    R --> C["③ 精确字段<br/>金额 / 单号 / 计数统计<br/>→ 留在关系库，走 SQL 或工具调用"]
```

| 字段类型 | 例子 | 处理方式 | 为什么 |
| --- | --- | --- | --- |
| 语义字段 | `title`、`description`、`resolution`、商品详情 | 拼成可检索文本 → Embedding | 用户会用自然语言问它 |
| 约束字段 | `tenant_id`、`status`、`product_line`、`created_at` | 随向量一起存为 metadata | 在召回**之前**圈定范围，也是权限边界 |
| 精确字段 | `amount`、`order_no`、库存、销量、聚合统计 | 不进向量库，走 SQL / Text-to-SQL / 工具 | 语义匹配对数字和精确 ID 天然不准 |

> [!danger] 新手最容易踩的三个坑
> 1. **把金额、状态码、时间戳塞进向量**：它们靠"意思像不像"永远算不准。
> 2. **权限放在 prompt 里**：写"请不要泄露其他租户数据"等于没防，内容已经进上下文了。权限必须下推到 metadata filter。
> 3. **统计类问题用 RAG 硬答**："上个月退款总额多少"该走 SQL，不该靠检索几个片段让模型自己加。

### 拼装文本的模板

切片要**脱离数据库也能读懂**，带上"面包屑"信息，并保留可回溯的业务主键：

```text
【工单 TK-2026-1182｜产品线：支付｜状态：已解决】
标题：回调重复通知导致订单状态被覆盖
问题描述：商户反馈同一笔订单收到两次支付回调……
处理结论：在回调处理层加幂等键，以 out_trade_no + 状态机校验……
```

> [!note] 大白话
> 只把 `description` 单独向量化，模型看到的是一段没头没尾的字；补上标题、产品线、状态，切片才知道自己在讲哪件事，检索也更准。

其他起步参数（先用默认值，之后靠评测集调）：切片 200～800 token、结构优先于定长、块首带标题；记录**模型名 + 维度**到索引元数据里，换模型必须全量重嵌，混用两套向量空间会静默毁掉召回率。

---

## 四、选型：你的情况该用哪个

| 你的现状 | 建议 | 理由 |
| --- | --- | --- |
| 业务库已是 PostgreSQL，向量 < 1000 万 | **pgvector** | 零新增组件，`CREATE EXTENSION vector`，向量与业务字段同库同事务 |
| 业务库是 MySQL，百万级以内 | 加一个 PG 跑 pgvector，或用已有 Milvus（`192.168.0.106`） | 二选一：前者多一套 DB，后者多一套分布式组件 |
| 亿级 / 多租户 / 需要原生混合检索 | Milvus / Qdrant | 水平扩展、Partition Key、存算分离 |
| 只是学习、跑通链路 | **pgvector 或 Milvus Lite / Chroma 本地** | 别一上来搭 etcd + MinIO + MQ 三容器 |

> [!tip] 判断口径
> 分界线不在"谁更快"，而在**数据量、过滤复杂度、运维意愿**。详见 [[pgvector vs Milvus 选型对比]]。
> ==起步阶段别建 HNSW 索引==：几千行时顺序扫比走索引还快，索引反而拖慢写入；上万行后再 `CREATE INDEX` 并 `ANALYZE`。

---

## 五、FastAPI 接入：分层与最小可运行骨架

### 5.1 工程结构（只加 `rag/` 包，不动原业务代码）

```text
app/
├── main.py                 # 原有 FastAPI 入口，只多一行 include_router
├── models/                 # 原有业务表
├── rag/
│   ├── schema.py           # 向量切片表定义
│   ├── embedder.py         # DashScope / 百炼 Embedding 封装
│   ├── indexer.py          # 离线：拼文本 + 哈希去重 + upsert
│   ├── retriever.py        # 在线：过滤 + ANN 召回（+ 后续 rerank）
│   ├── generator.py        # 拼 prompt、强制引用
│   └── api.py              # /rag/ask、/rag/reindex
└── worker.py               # 消费 outbox 的独立进程
```

> [!note] 大白话
> `Retriever` 是一个接口，业务层只认 `retrieve()` 一个方法。以后把 pgvector 换成 Milvus、把 bge-reranker 换成 Cohere，业务代码一行不用改。

### 5.2 依赖与建表

```bash
pip install "sqlalchemy>=2" asyncpg pgvector openai fastapi uvicorn
```

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

```python
# app/rag/schema.py
from datetime import datetime
from sqlalchemy import Index, String, Text, DateTime, text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from pgvector.sqlalchemy import Vector

class Base(DeclarativeBase):
    pass

EMBED_DIM = 1024  # text-embedding-v3 指定 dimensions=1024，与列定义锁死

class TicketChunk(Base):
    __tablename__ = "ticket_chunk"

    id: Mapped[int] = mapped_column(primary_key=True)
    source_id: Mapped[str] = mapped_column(String(64), index=True)   # 业务主键，用于引用与回查
    tenant_id: Mapped[str] = mapped_column(String(32), index=True)   # 权限硬过滤
    status: Mapped[str] = mapped_column(String(20), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    content: Mapped[str] = mapped_column(Text)                       # 拼装后的可检索文本
    content_hash: Mapped[str] = mapped_column(String(64))            # SHA-256，增量去重
    embedding = mapped_column(Vector(EMBED_DIM))

# 数据量上万后再单独执行，别在 create_all 时建：
# CREATE INDEX ix_ticket_chunk_embedding_hnsw ON ticket_chunk
#   USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
```

### 5.3 Embedding 封装（百炼 OpenAI 兼容接口）

```python
# app/rag/embedder.py
import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["DASHSCOPE_API_KEY"],
    base_url="https://dashscope.aliyuncs.com/compatible-mode/v1",
)
EMBED_MODEL = "text-embedding-v3"

def embed(texts: list[str], dim: int = 1024) -> list[list[float]]:
    resp = client.embeddings.create(
        model=EMBED_MODEL,
        input=texts,
        dimensions=dim,
        encoding_format="float",
    )
    return [d.embedding for d in resp.data]
```

> [!warning] 维度必须锁死
> `Vector(1024)` 与 `dimensions=1024` 是同一个数。换模型或改维度 → 必须重建整张向量表并全量重嵌，不能只改配置。

### 5.4 离线索引：幂等 upsert + 内容哈希

```python
# app/rag/indexer.py
import hashlib
from sqlalchemy import select
from sqlalchemy.orm import Session
from .schema import TicketChunk
from .embedder import embed

def render(row: dict) -> str:
    """只拼语义字段 + 少量面包屑，不拼金额/单号/统计字段。"""
    return (
        f"【工单 {row['ticket_no']}｜产品线：{row['product_line']}｜状态：{row['status']}】\n"
        f"标题：{row['title']}\n"
        f"问题描述：{row['description']}\n"
        f"处理结论：{row.get('resolution') or '暂无'}"
    )

def fingerprint(s: str) -> str:
    return hashlib.sha256(s.encode("utf-8")).hexdigest()

def upsert_ticket(db: Session, row: dict) -> str:
    content = render(row)
    h = fingerprint(content)
    obj = db.scalar(select(TicketChunk).where(TicketChunk.source_id == row["ticket_no"]))

    if obj and obj.content_hash == h:
        return "skip"                      # 内容没变，不重复调 Embedding，省钱

    vector = embed([content])[0]
    if obj is None:
        obj = TicketChunk(source_id=row["ticket_no"])
        db.add(obj)
    obj.content, obj.content_hash, obj.embedding = content, h, vector
    obj.tenant_id = row["tenant_id"]
    obj.status = row["status"]
    obj.created_at = row["created_at"]
    db.commit()
    return "upsert"
```

> [!note] 大白话
> `content_hash` 让"没改过的记录"直接跳过，全量重跑也只会对真正变过的记录花钱调 API。这是最便宜也最有效的增量手段。

### 5.5 在线检索 + 生成

```python
# app/rag/api.py
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session
from .schema import TicketChunk
from .embedder import embed, client
from .deps import get_db

router = APIRouter(prefix="/rag", tags=["rag"])

class AskReq(BaseModel):
    question: str
    tenant_id: str            # 从登录态取，绝不能由前端随便传
    top_k: int = 20

@router.post("/ask")
def ask(req: AskReq, db: Session = Depends(get_db)):
    q_vec = embed([req.question])[0]
    dist = TicketChunk.embedding.cosine_distance(q_vec)

    # 过滤条件与距离排序在同一条 SQL 里；权限在召回前生效
    stmt = (
        select(TicketChunk, dist.label("dist"))
        .where(TicketChunk.tenant_id == req.tenant_id)
        .where(TicketChunk.status == "已解决")
        .order_by(dist)
        .limit(req.top_k)
    )
    rows = db.execute(stmt).all()

    if not rows or rows[0].dist > 0.5:      # 阈值靠评测集标定，先给个占位值
        return {"answer": "现有资料无法确认该问题。", "citations": []}

    context = "\n\n".join(
        f"[{i}] 来源={c.source_id}\n{c.content}" for i, (c, _) in enumerate(rows[:5], 1)
    )
    completion = client.chat.completions.create(
        model="qwen-plus",
        messages=[
            {"role": "system", "content": (
                "只能依据参考资料回答；每个结论后标注来源编号；"
                "资料不足就明确说无法确认，不要推测或补充。"
            )},
            {"role": "user", "content": f"问题：{req.question}\n\n参考资料：\n{context}"},
        ],
    )
    return {
        "answer": completion.choices[0].message.content,
        "citations": [{"source_id": c.source_id, "distance": round(d, 4)} for c, d in rows[:5]],
    }
```

```python
# app/main.py 只需加一行
from app.rag.api import router as rag_router
app.include_router(rag_router)
```

> [!danger] 两个会直接把服务拖垮的细节
> 1. **别在 `async def` 里同步跑 Embedding / cross-encoder**：会阻塞整个事件循环，所有并发请求一起卡死。起步用普通 `def` 路由（FastAPI 自动丢线程池），或 `await run_in_threadpool(...)`；重排这种 CPU 密集活单独起推理服务。
> 2. **别在业务写接口里同步双写向量库**：Embedding 是网络调用，会拖慢并污染业务事务。用 outbox / BackgroundTasks / 独立 worker 异步做。

---

## 六、增量同步：从「全量重建」到「事件驱动」

| 阶段 | 做法 | 适用 | 判定标准 |
| --- | --- | --- | --- |
| 起步 | 定时扫 `updated_at > 上次水位` | 单表、数据量小 | 延迟可接受（分钟级） |
| 推荐 | **Outbox 表**：业务事务内顺带写一条待索引事件，worker 消费后删 | 已有 FastAPI 事务，不想引入 Kafka | 业务写入与索引解耦，不丢事件 |
| 规模化 | CDC（Debezium + Kafka）→ Embedding 服务 → upsert | 多服务、高频变更、要求秒级 | 下架 / 删除能秒级生效 |

另外三条硬规则：
- **删除用软删除 + 过滤**（`deleted_at` / `is_deleted`），向量索引的硬删代价高、易膨胀；
- **每条向量都带 `source_id`**，回答引用它、UI 能点回原业务记录，这是幻觉控制的基础；
- **索引版本号**：换 Embedding 模型时建新表 / 新 collection，双跑对比后再切流量。

---

## 七、评测集先行（没有它，所有优化都是盲人摸象）

先收 **50～200 条真实问题**（从客服日志、历史提问里捞），每条记三样：`问题` / `标准答案` / `应该被命中的 source_id`。之后每次改 chunk 大小、换模型、加 rerank，都跑同一套题。

| 层 | 指标 | 低了先动哪里 |
| --- | --- | --- |
| 检索 | Recall@k（正确片段有没有进候选） | 解析清洗、chunk、混合检索、metadata 过滤 |
| 排序 | MRR / top-5 命中率 | 加 rerank、调候选池大小 |
| 生成 | faithfulness（是否只依据资料）、答案正确率 | prompt、上下文条数、引用约束 |
| 运维 | P95 延迟、单次成本、无答案率 | 缓存、批量 Embedding、小模型 |

**症状 → 根因速查**

| 现象 | 大概率根因 | 先查哪层 |
| --- | --- | --- |
| 答得很自信但是错的 | 正确片段压根没被召回 | 检索（别先改 prompt） |
| 答案忽略给的资料 | 上下文太长 / 噪声多 | 重排 + 截断 |
| 出现已删除或过期内容 | 索引没更新、软删没过滤 | 同步链路 |
| 泄露了别的租户数据 | 权限放在 prompt 而非 filter | 检索过滤 |
| demo 很好，上线就崩 | 没有评测集，问题分布不同 | 评测体系 |

---

## 八、行动清单（按优先级）

| 优先级 | 动作 | 完成判定 |
| --- | --- | --- |
| **P0** | 写清楚「用户会问什么问题」，收 50 条真实问题做评测集 | 每条都有标准答案 + 应命中的 `source_id` |
| **P0** | 给业务表做字段三分流，定 `render()` 模板 | 抽查 20 条切片，脱离数据库也读得懂 |
| **P0** | 跑通最小闭环：单表 → pgvector（或 Milvus Lite）→ `/rag/ask` 返回带引用答案 | 评测集上能跑出 Recall@20 基线数字 |
| **P1** | 加 `content_hash` + outbox 增量同步，删除改软删 | 改一条业务记录，索引分钟内跟着变 |
| **P1** | 加 BM25 关键词路 + RRF 融合（k≈60） | 带错误码 / 单号的查询不再漏召回 |
| **P1** | 加 rerank（bge-reranker-v2-m3 / Cohere Rerank） | 评测集 top-5 命中率有可量化提升 |
| **P2** | 日志埋点：命中 ID、相似度、无答案率、用户复问 | 能自动把失败问题回补进评测集 |
| **P2** | 多租户隔离、索引版本号、Embedding 模型切换演练 | 换模型能双跑灰度，不中断服务 |

> [!warning] 顺序不要跳
> P0 没做完就上 Milvus 集群、上 rerank、上 Agent，是新手最典型的过度工程。没有评测数据的「精度提升」只是感觉。

---

## 九、风险与待确认（我需要你回答的 4 件事）

> [!question] 为了把上面的骨架变成你项目里能直接跑的代码，请确认
> 1. 关系库是 **MySQL 还是 PostgreSQL**？目标表大概多少行、要向量化的有几列？
> 2. 用户的问题偏「**查某条记录讲了什么**」（语义检索）还是「**统计 / 汇总 / 精确条件**」（该走 SQL 或 Text-to-SQL）？两者混合的话比例如何？
> 3. 有没有**多租户 / 权限隔离**？过滤字段是 `tenant_id` 还是更复杂的 ACL？
> 4. Embedding 能否出网调百炼，还是必须本地模型（bge-m3 等）？延迟预算大概多少？

**未标注的不确定性**：文中的 20～50 条候选、3～5 条输入、200～800 token、RRF k≈60、相似度阈值 0.5 都是**行业常用起点**，不是你数据上的结论；必须用第七节的评测集标定。案例数字来自公开资料，未经我本地复现。

> [!success] 一句话带走
> ==向量库是副本，关系库是真相；字段三分流决定成败，更新流程决定能不能上线，评测集决定你知不知道自己有没有变好。==

---

### 参考来源

- Gorgias / Zilliz 电商推荐 RAG 演进（cron 批处理 → CDC 实时索引）：https://www.jxxy.net/ai/articles/gorgias-rag-design-patterns
- 袋鼠云《企业级 RAG 数据管道架构设计与落地》（chunk 200–800 token、混合检索两阶段、内容指纹增量更新）：https://www.dtstack.com/zh-cn/blogs/rag-data-pipeline-architecture
- 电科金仓《AI 数据库如何工作》（MySQL + Milvus 分体方案的双写一致性痛点、强过滤下推 WHERE）：https://www.kingbase.com.cn/explore/tech-blog/ai-%e6%95%b0%e6%8d%ae%e5%ba%93%e5%a6%82%e4%bd%95%e5%b7%a5%e4%bd%9c%ef%bc%9a%e4%bb%8e%e5%90%91%e9%87%8f%e6%a3%80%e7%b4%a2%e5%88%b0%e5%8e%9f%e7%94%9f%e8%9e%8d%e5%90%88
- 生产级 RAG 架构指南（权限下推 metadata、离线评测与线上监控）：https://blog.travelaiplan.net/2026/09/01/production-rag-architecture-guide
- Production RAG Systems 八阶段流水线（ingest → chunk → embed → index → retrieve → rerank → generate → guard）：https://www.vakati-tech.ai/topics/rag-systems
- RAG 架构实践（RRF 融合、cross-encoder 重排、pre-filter vs post-filter）：https://skillmd.com/skills/jpoindexter/rag-architecture
- 阿里云百炼 `text-embedding-v3` OpenAI 兼容调用（`dimensions=1024`）：https://docs.bailian.console.aliyun.com/en/model-studio/dashscopeembedding-in-llamaindex
- pgvector + SQLAlchemy 2.0 官方示例（HNSW / `vector_cosine_ops` / `cosine_distance`）：https://github.com/azure-samples/azure-postgres-pgvector-python/blob/main/examples/sqlalchemy_movies.py
- 《从零手写一个 FastAPI RAG 问答系统（五）：pgvector、混合检索与 rerank》（中文分词坑、`asyncio.to_thread` offload）：https://mp.weixin.qq.com/s?__biz=MzcwNjQ4NDc5OA==&mid=2247485722&idx=1&sn=4572cf9409f60c6cddbfa1089257e415
