---
title: Python API 代码说明（psycopg3 + pgvector + FastAPI）
tags: [python, psycopg3, pgvector, fastapi, api, rag]
created: 2026-12-09
up: "[[00-总览与学习路线]]"
prev: "[[02-pgvector 向量数据库操作教程]]"
---

# Python API 代码说明

> [!tldr] 一句话
> `code/` 里是一套**能直接跑通**的最小实现：`psycopg3 连接池 → Embedding → PgVectorStore（增删改查 + 向量/关键词/混合检索）→ FastAPI REST 接口`，默认用本地假向量，不需要任何 API Key 就能验证全链路。

> [!tip] 人话
> "API 代码"这里覆盖两层含义：① Python **调用**数据库 / Embedding 服务的 API；② 用 FastAPI **对外暴露**的检索 HTTP 接口。两者都在这一套里。

---

## 一、代码清单

| 文件 | 职责 | 关键 API |
|---|---|---|
| `code/requirements.txt` | 依赖清单 | `psycopg[binary,pool]`、`pgvector`、`fastapi`、`openai` |
| `code/env.example` | 环境变量模板（无真实密钥） | `DATABASE_URL`、`EMBEDDING_PROVIDER`、`DASHSCOPE_API_KEY` |
| `code/create-database.sql` | 手工建库（psql 专用，可选） | `CREATE DATABASE` + `\gexec` |
| `code/schema.sql` | 建扩展 + 建表 + 四个索引 | `CREATE EXTENSION vector` / `hnsw` / `gin` |
| `code/db.py` | **自动建库**、连接池、类型注册、建表 | `ensure_database()` / `get_pool()` / `connection()` / `init_schema()` / `close_pool()` |
| `code/embeddings.py` | 文本 → 向量 | `FakeEmbedder`、`DashScopeEmbedder`、`get_embedder()` |
| `code/vector_store.py` | 核心存储层 | `PgVectorStore.upsert / search / keyword_search / hybrid_search / delete / count` |
| `code/main.py` | FastAPI REST 服务 | `POST /documents` / `POST /search` / `GET /health` / `DELETE /documents/{doc_key}` |
| `code/demo.py` | 一键端到端验证 | `python demo.py` |

---

## 二、环境配置

> [!danger] 密钥一律走环境变量
> 代码里**没有任何硬编码 Key**：`DATABASE_URL`、`DASHSCOPE_API_KEY` 全部 `os.getenv()`。把 `env.example` 复制成 `.env` 后填入真实值即可——仓库 `.gitignore` 的 `.*` 规则会忽略 `.env`，正好避免再次触发 GitHub 的密钥推送保护。==也别把真实 Key 贴进 Markdown 笔记==。

```bash
cd "19-PostgreSQL 与 pgvector/code"

python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

cp env.example .env       # 然后按需修改；.env 不会被 git 跟踪
vim .env
```

| 变量 | 默认值 | 说明 |
|---|---|---|
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/pgvector_demo` | 连接串；目标库不存在时 `init_schema()` 自动创建，账号需 `CREATEDB` 权限 |
| `EMBEDDING_PROVIDER` | `fake` | `fake`=本地假向量（离线可跑）；`dashscope`=真实 Embedding |
| `EMBEDDING_DIM` | `1024` | ==必须与 `schema.sql` 里 `vector(n)` 一致== |
| `EMBEDDING_MODEL` | `text-embedding-v3` | DashScope 兼容模式模型名 |
| `DASHSCOPE_API_KEY` | 空 | 真实密钥，仅 `dashscope` 模式需要 |
| `DASHSCOPE_BASE_URL` | `https://dashscope.aliyuncs.com/compatible-mode/v1` | OpenAI 兼容端点 |

> [!warning] 改维度要改两处
> `EMBEDDING_DIM` 和 `schema.sql` 的 `vector(1024)` 必须一致；已建表要改维度需 `ALTER TABLE ... ALTER COLUMN embedding TYPE vector(新维度)` 并**重刷全部向量**，或直接删表重建。

---

## 三、跑通步骤：实例 → 库 → 扩展/表 → 应用

> [!warning] 为什么 `CREATE DATABASE` 不写在 `schema.sql` 里
> 不是漏了，是**不能放**：
> 1. `CREATE DATABASE` 不能在事务块里执行，而 `init_schema()` 把 `schema.sql` 放在一个事务里，塞进去必报 `CREATE DATABASE cannot run inside a transaction block`；
> 2. 就算建成了，后面的 `CREATE TABLE` 仍建在**当前连接**的库里，表会跑到 `postgres` 维护库去；
> 3. `DATABASE_URL` 指向目标库，库不存在时连接本身就失败，根本轮不到执行 SQL。
>
> 所以拆成两步：`ensure_database()` 连 `postgres` 维护库、以 `autocommit=True` 建库，再连进目标库执行 `schema.sql`。`demo.py` 与 FastAPI 启动时都会自动走完这两步；纯手工路线用 `create-database.sql`（`\gexec` 是 psql 元命令，只能用 psql 跑）。

```bash
cd "19-PostgreSQL 与 pgvector/code"     # 下面两条 psql -f 都相对此目录

# ① 起实例（镜像自带 pgvector 1.0.0，POSTGRES_DB 会顺带建库）
docker run -d --name pgvector-demo \
  -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=pgvector_demo \
  -p 5432:5432 pgvector/pgvector:1.0.0-pg16-trixie

# ② 建数据库：① 没带 POSTGRES_DB 时才需要；也可完全跳过，交给 Python 自动建
psql "postgresql://postgres:postgres@localhost:5432/postgres" -f create-database.sql

# ③ 建扩展 / 表 / 索引（demo.py 与 FastAPI 启动时也会自动执行）
psql "postgresql://postgres:postgres@localhost:5432/pgvector_demo" -f schema.sql

# ④ 跑端到端 demo（默认 fake 向量，无需 Key）
python demo.py
```

| 层 | 由谁负责 | 失败时的典型报错 |
|---|---|---|
| 实例 | Docker / 本机 PG 服务 | `connection refused` |
| 数据库 | `ensure_database()` 或 `create-database.sql` | `database "pgvector_demo" does not exist` |
| 扩展 | `schema.sql` 首句 `CREATE EXTENSION vector` | `type "vector" does not exist` |
| 表 / 索引 | `schema.sql` 其余语句 | `relation "documents" does not exist` |

期望输出：建库/建表 → 写入 4 条文档 → 向量检索命中 → 带 `source` 过滤的检索 → 关键词检索 → RRF 混合检索 → 删除与计数。

起 REST 服务：

```bash
uvicorn main:app --reload --port 8000
# 浏览器打开 http://127.0.0.1:8000/docs 看自动生成的 Swagger
curl -X POST http://127.0.0.1:8000/search \
  -H 'Content-Type: application/json' \
  -d '{"query": "怎么建向量索引", "top_k": 3, "hybrid": true}'
```

> [!tip] 人话
> 所有命令都在 `code/` 目录下执行；模块之间是同目录的平铺导入（`from db import ...`），用包方式导入会找不到模块。

---

## 四、Python API 速查

### 4.1 连接层 `db.py`

```python
from db import ensure_database, database_name, connection, init_schema, close_pool

database_name()      # -> 'pgvector_demo'，从 DATABASE_URL 解析
ensure_database()    # 连 postgres 维护库，库不存在则创建（autocommit=True）
init_schema()        # == ensure_database() + 执行 schema.sql ==（按分号拆句逐条执行）
with connection() as conn:          # 从连接池借连接，退出自动提交 / 异常回滚
    rows = conn.execute("SELECT count(*) FROM documents").fetchall()
```

关键点：`ConnectionPool(..., configure=_configure)` 里对每个新连接执行 `register_vector(conn)`。

> [!warning] 三层顺序不能乱
> **建库 → 建扩展/类型 → 注册类型 → 连接池**。全新库上扩展还没装，连接池的 `configure` 就会因找不到 `vector` 类型报错，所以 `init_schema()` 全程用**裸连接**，不经过连接池；`demo.py` 与 FastAPI 的 `lifespan` 都先调它再干活。
> 权限：建库账号需要 `CREATEDB`，`CREATE EXTENSION` 需要管理员或 trusted 扩展权限。

> [!tip] 人话
> `register_vector` 就是"告诉驱动：Python 的 `Vector` 对象要翻译成 PG 的 `vector` 类型"。**不注册就插不进向量**，这是 psycopg3 接入 pgvector 最容易漏的一步。

### 4.2 Embedding 层 `embeddings.py`

```python
from embeddings import get_embedder, FakeEmbedder, DashScopeEmbedder

emb = get_embedder()                # 按 EMBEDDING_PROVIDER 选实现
vecs = emb.embed(["第一段文本", "第二段文本"])   # -> list[list[float]]，已 L2 归一化
```

`DashScopeEmbedder` 用 OpenAI 兼容 SDK 调 `client.embeddings.create(...)`；若模型不支持 `dimensions` 参数会自动去掉重试一次。

> [!tip] 人话
> Embedding 就是"把文字变成一串数字"，语义相近的文字数字也相近；归一化后余弦距离和内积可以互换使用。

### 4.3 存储层 `vector_store.py`

| 方法 | 说明 | 对应 SQL |
|---|---|---|
| `upsert(docs)` | 批量幂等写入（自动生成向量） | `INSERT ... ON CONFLICT (doc_key) DO UPDATE` |
| `search(query, top_k, source, metadata_filter, ef_search)` | 向量最近邻 + 可选元数据过滤 | `ORDER BY embedding <=> %s::vector LIMIT n` |
| `keyword_search(query, top_k)` | 全文检索 | `content_tsv @@ plainto_tsquery(...)` + `ts_rank_cd` |
| `hybrid_search(query, top_k, candidate_k, rrf_k)` | RRF 融合两路排名 | Python 侧 `1/(k+rank)` 累加 |
| `delete(doc_key)` | 按业务键删除 | `DELETE ... RETURNING id` |
| `count()` | 文档数 | `SELECT count(*)` |

```python
from dataclasses import dataclass
from vector_store import PgVectorStore, Document

store = PgVectorStore()
store.upsert([
    Document(doc_key="doc-1", content="HNSW 是近似最近邻索引", source="note",
             metadata={"lang": "zh"}),
])
hits = store.search("怎么建向量索引", top_k=5, source="note", ef_search=100)
for h in hits:
    print(h.id, round(h.score, 4), h.content)

hits = store.hybrid_search("向量索引", top_k=3)
```

> [!warning] 参数化 + 命名占位符
> 所有用户输入都走 `%(name)s` 命名参数；`SET` 类语句不能带占位符，所以调参用可参数化的 `SELECT set_config('hnsw.ef_search', %s, true)`（`true` 表示 `SET LOCAL`，仅当前事务生效）。

### 4.4 服务层 `main.py`（FastAPI）

| 方法 | 路径 | 请求体 | 返回 |
|---|---|---|---|
| `GET` | `/health` | — | `{"status":"ok","documents":n}` |
| `POST` | `/documents` | `{"documents":[{doc_key, content, source, metadata}]}` | `{"upserted":n}` |
| `POST` | `/search` | `{"query", "top_k", "source", "metadata", "hybrid", "ef_search"}` | `{"hits":[...],"count":n}` |
| `DELETE` | `/documents/{doc_key}` | — | `{"deleted":true}`，不存在返回 404 |

启动时 `lifespan` 自动 `init_schema()`，退出时 `close_pool()` 归还连接。

> [!tip] 人话
> 服务层只是把存储层包成 HTTP，业务逻辑不写在路由里——这样以后换成 Java / Spring AI 调用同一张表也不用改数据库设计。

---

## 五、其他 Python 驱动写法（按官方 pgvector-python）

```python
# ① SQLAlchemy（声明式 + HNSW 索引）
from pgvector.sqlalchemy import VECTOR
from sqlalchemy import Index

class Item(Base):
    embedding: Mapped[list[float]] = mapped_column(VECTOR(3))

Index("my_index", Item.embedding,
      postgresql_using="hnsw",
      postgresql_with={"m": 16, "ef_construction": 64},
      postgresql_ops={"embedding": "vector_l2_ops"}).create(engine)

session.scalars(select(Item).order_by(Item.embedding.l2_distance([3, 1, 2])).limit(5))
# 注意：老版本 pgvector-python 里类型名是 Vector，新版 README 用 VECTOR；按装机版本核对

# ② asyncpg（异步）
from pgvector.asyncpg import register_vector
from pgvector import Vector
await register_vector(conn)
await conn.execute("INSERT INTO items (embedding) VALUES ($1)", Vector([1, 2, 3]))
await conn.fetch("SELECT * FROM items ORDER BY embedding <-> $1 LIMIT 5", Vector([1, 2, 3]))

# ③ psycopg2（老项目）
from pgvector.psycopg2 import register_vector
register_vector(conn)
```

> [!tip] 人话
> 驱动换了，SQL 不变；变的只是"怎么注册 vector 类型"和占位符风格（`%s` / `$1` / `%(name)s`）。

> [!info] 与 LangChain 衔接
> 若直接在 LangChain 里用，可查 `langchain-postgres` 提供的 PGVector 向量库（API 随版本变化，按官方文档核对）；本专题选择手写 `PgVectorStore`，好处是**过滤条件、混合检索、事务边界完全可控**，也方便和现有 Spring AI / RuoYi 侧共用同一张表。相关链路见 [[04-RAG 数据连接与检索]]。

---

## 六、排错速查

| 报错 | 原因 / 处理 |
|---|---|
| `database "pgvector_demo" does not exist` | 库没建。`init_schema()` 会自动建；手工路线 `psql -d postgres -f create-database.sql` |
| `CREATE DATABASE cannot run inside a transaction block` | 别把建库语句塞进 `schema.sql` / 事务 / `DO` 块，用 `autocommit=True` 单独执行 |
| `permission denied to create database` | 账号缺 `CREATEDB`，换管理员或 `ALTER ROLE 用户名 CREATEDB` |
| `type "vector" does not exist` | 没执行 `CREATE EXTENSION vector`，或连到了别的库 |
| `expected 1024 dimensions, not 768` | Embedding 模型维度与表定义不一致，见 §二 |
| `can't adapt type 'Vector'` | 漏了 `register_vector(conn)`（连接池要用 `configure` 回调） |
| `permission denied to create extension` | 用管理员账号执行 `init_schema()` 或手工 `psql -f schema.sql` |
| `syntax error at or near "$1"` / 参数报错 | 占位符风格混用；本项目统一 `%(name)s` |
| `SET` 语句参数报错 | `SET` 不支持占位符，改用 `set_config(..., true)` |
| 加了 HNSW 后结果变少 | 调 `hnsw.ef_search` / `max_scan_tuples` / `scan_mem_multiplier`，见向量篇 §9 |
| 索引没被用到 | `ORDER BY` 必须是距离算子本身且 ASC + `LIMIT`，用 `EXPLAIN ANALYZE` 确认 |
| `connection refused` / 连接池耗尽 | 数据库没起，或 `max_size` 太小；确认 `close_pool()` 被调用 |
| DashScope 401 / 超时 | 检查 `DASHSCOPE_API_KEY`、`DASHSCOPE_BASE_URL`、代理设置 |

---

## 七、可扩展方向

1. **文档切分接入**：把 `Document.content` 换成 RecursiveCharacterTextSplitter 的输出，`doc_key = 文件路径#chunk序号`。
2. **换模型不丢数据**：表里加 `model` / `dim` 列，重刷向量时按模型分批、双写验证后再切流量。
3. **重排（rerank）**：向量召回 top-50 → Cross-Encoder / Cohere Rerank 重排 top-5。
4. **生产化**：`CREATE INDEX CONCURRENTLY`、连接池上限与超时、慢查询日志、Prometheus 指标、按 `source` 分区。
5. **密钥治理**：接 `gitleaks` / `detect-secrets` 做 pre-commit 扫描，防止真实 Key 再进提交历史。

---

> [!success] 交付物位置
> 文档：`19-PostgreSQL 与 pgvector/00~03`；可运行代码：`19-PostgreSQL 与 pgvector/code/`。总览 → [[00-总览与学习路线]]。
