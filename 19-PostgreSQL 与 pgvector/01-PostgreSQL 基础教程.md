---
title: PostgreSQL 基础教程
tags: [postgresql, sql, 数据库, 基础]
created: 2026-12-09
up: "[[00-总览与学习路线]]"
---

# PostgreSQL 基础教程

> [!tldr] 一句话
> 这一篇只解决一件事：**能用 SQL 把数据可靠地存进去、查出来、改对、还能说清楚为什么慢**。向量部分在 [[02-pgvector 向量数据库操作教程]]。

---

## 1. 安装与连接

### 1.1 三种安装方式

```bash
# ① Docker（推荐，pgvector 镜像已自带扩展）
docker run -d --name pg-demo -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=demo -p 5432:5432 pgvector/pgvector:1.0.0-pg16-trixie

# ② macOS
brew install postgresql@16
brew services start postgresql@16

# ③ 已有 PG 但没装 pgvector
brew install pgvector        # 或按官方源码 make && make install
```

连接串格式：`postgresql://用户:密码@主机:端口/库名?sslmode=disable`

```bash
psql "postgresql://postgres:postgres@localhost:5432/demo"
```

> [!tip] 人话
> 连接串就是"账号密码 + 门牌号"，Python 里的 `DATABASE_URL` 用的也是同一串，别硬编码在代码里。

### 1.2 psql 常用命令（==背这 8 个就够==）

| 命令 | 作用 |
|---|---|
| `\l` | 列出所有数据库 |
| `\c 库名` | 切换数据库 |
| `\dt` | 列出当前 schema 的表 |
| `\d 表名` | 看表结构（列、索引、约束） |
| `\di` | 列出索引 |
| `\du` | 列出角色 / 用户 |
| `\x` | 切换扩展显示（宽表好看） |
| `\timing` | 显示每条 SQL 耗时 |
| `\q` | 退出 |

### 1.3 库 / 用户 / 权限

```sql
CREATE DATABASE rag_demo;
CREATE USER rag_app WITH PASSWORD 'change-me';
GRANT CONNECT ON DATABASE rag_demo TO rag_app;
GRANT USAGE, CREATE ON SCHEMA public TO rag_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO rag_app;
```

> [!warning] 建库的两个硬约束
> ① `CREATE DATABASE` **不能在事务块（含 `BEGIN...COMMIT`、`DO $$...$$`）里执行**，会报 `CREATE DATABASE cannot run inside a transaction block`；用 `psql -d postgres -c "CREATE DATABASE ..."` 单独执行，或让驱动以 `autocommit=True` 执行。
> ② 建完库**必须重新连接**到新库再建表，否则表会落在你当前连的 `postgres` 库里。PostgreSQL 也没有 `CREATE DATABASE IF NOT EXISTS`，要先查 `pg_database` 判断。
> 完整顺序与自动建库实现见 [[03-Python API 代码说明]] §三。

> [!tip] 人话
> 应用别用 `postgres` 超级用户连库；给一个最小权限账号，`CREATE EXTENSION` 这种动作单独用管理员做。

---

## 2. 建库建表（DDL）

### 2.1 常用类型速查

| 类型 | 说明 | 什么时候用 |
|---|---|---|
| `bigint` / `bigserial` | 8 字节整数 / 自增 | 主键统一用 `bigserial` |
| `text` | 无长度限制字符串 | 正文、文档内容（别用 `varchar(255)`） |
| `numeric(p,s)` | 精确小数 | 金额，绝不用 `float` |
| `double precision` | 浮点 | 分数、距离 |
| `timestamptz` | 带时区时间戳 | ==所有时间字段首选== |
| `boolean` | 布尔 | 状态位 |
| `jsonb` | 二进制 JSON，可索引 | 元数据、标签、扩展字段 |
| `uuid` | UUID | 对外暴露的 ID |
| `tsvector` | 全文检索向量 | 关键词检索，见 §5 |
| `vector(n)` | pgvector 向量 | 见 [[02-pgvector 向量数据库操作教程]] |

### 2.2 一张"像样"的表

```sql
CREATE TABLE documents (
    id          bigserial PRIMARY KEY,
    doc_key     text NOT NULL UNIQUE,                 -- 业务唯一键，用于幂等 upsert
    content     text NOT NULL,
    source      text,
    metadata    jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT content_not_empty CHECK (length(trim(content)) > 0)
);
```

> [!tip] 人话
> `UNIQUE` 是给 `ON CONFLICT` 幂等写入用的"抓手"；`CHECK` 是数据库最后一道防线，脏数据进不来。

### 2.3 修改表结构

```sql
ALTER TABLE documents ADD COLUMN model text;
ALTER TABLE documents ALTER COLUMN source SET NOT NULL;
ALTER TABLE documents RENAME COLUMN source TO origin;
CREATE INDEX CONCURRENTLY idx_documents_source ON documents (source);  -- 生产不锁写
DROP INDEX IF EXISTS idx_documents_source;
```

> [!warning] 生产环境加索引一律带 `CONCURRENTLY`，否则会阻塞写入。注意它不能在事务块里跑，且失败会留下 `INVALID` 索引，需要先 `DROP INDEX CONCURRENTLY` 再重建。

---

## 3. 增删改查（DML）

```sql
-- 插入并拿回生成的 id
INSERT INTO documents (doc_key, content, source, metadata)
VALUES ('doc-001', 'pgvector 让 PostgreSQL 支持向量检索', 'note', '{"lang":"zh"}'::jsonb)
RETURNING id, created_at;

-- 批量插入
INSERT INTO documents (doc_key, content) VALUES
    ('doc-002', 'HNSW 是近似最近邻索引'),
    ('doc-003', 'PostgreSQL 支持 jsonb 与全文检索');

-- 幂等 upsert（==写 RAG 入库必用==）
INSERT INTO documents (doc_key, content, source, metadata)
VALUES ('doc-001', '更新后的内容', 'note', '{"lang":"zh","v":2}'::jsonb)
ON CONFLICT (doc_key) DO UPDATE SET
    content    = EXCLUDED.content,
    metadata   = EXCLUDED.metadata,
    updated_at = now();

-- 条件更新 / 删除
UPDATE documents SET source = 'wiki' WHERE doc_key LIKE 'doc-00%';
DELETE FROM documents WHERE doc_key = 'doc-003' RETURNING id;

-- 查询
SELECT id, doc_key, left(content, 30) AS summary, metadata->>'lang' AS lang
FROM documents
WHERE source = 'note' AND metadata @> '{"lang":"zh"}'::jsonb
ORDER BY created_at DESC
LIMIT 10 OFFSET 0;
```

> [!tip] 人话
> `ON CONFLICT ... DO UPDATE` 就是"有则更新、无则插入"，重跑同一批文档不会产生重复数据——这对反复导入的知识库非常关键。

### 3.1 CTE 与窗口函数

```sql
-- CTE：把复杂查询拆成可读的临时结果
WITH recent AS (
    SELECT * FROM documents WHERE created_at > now() - interval '7 days'
)
SELECT source, count(*) AS cnt FROM recent GROUP BY source ORDER BY cnt DESC;

-- 窗口函数：分组内排名
SELECT doc_key, source,
       row_number() OVER (PARTITION BY source ORDER BY created_at DESC) AS rn
FROM documents;
```

> [!tip] 人话
> CTE 更像"给子查询起个名字"，窗口函数是"不把行合并也能算排名/累计"，混合检索的 RRF 就会用到 `row_number()`。

---

## 4. JSONB

```sql
-- 常用操作符
SELECT metadata->'lang'        AS lang_json,   -- 取出来还是 jsonb
       metadata->>'lang'       AS lang_text,   -- 取出来是 text
       metadata @> '{"lang":"zh"}'::jsonb AS matched,  -- 包含
       metadata ? 'v'          AS has_key
FROM documents;

-- 修改 JSONB 字段
UPDATE documents SET metadata = metadata || '{"v":3}'::jsonb WHERE doc_key = 'doc-001';

-- GIN 索引让 @> 走索引
CREATE INDEX idx_documents_metadata ON documents USING gin (metadata);
```

> [!tip] 人话
> `jsonb` 相当于"可以建索引、可以查询的自由字段"，向量库里常用来存 `source`、`chunk_index`、`tags` 这类过滤条件。

---

## 5. 全文检索（`tsvector`）

```sql
-- 生成列：内容变化时自动维护检索向量
ALTER TABLE documents ADD COLUMN content_tsv tsvector
    GENERATED ALWAYS AS (to_tsvector('simple', coalesce(content, ''))) STORED;

CREATE INDEX idx_documents_tsv ON documents USING gin (content_tsv);

-- 查询：plainto_tsquery 会把用户输入转成安全的查询表达式
SELECT doc_key, ts_rank_cd(content_tsv, q) AS score
FROM documents, plainto_tsquery('simple', '向量 检索') AS q
WHERE content_tsv @@ q
ORDER BY score DESC
LIMIT 5;
```

> [!warning] 中文分词
> 内置 `simple` / `english` 分词器**对中文效果很差**（整句当成一个词）。生产环境接中文要装 `zhparser` 或 `pgroonga`，再换成 `to_tsvector('zhcfg', ...)`。中文场景更稳妥的做法是"向量召回 + 关键词兜底"，见 [[02-pgvector 向量数据库操作教程]] §8。

> [!tip] 人话
> 全文检索负责"字面命中"（出现了这个词），向量检索负责"意思相近"，两者互补，合起来叫混合检索。

---

## 6. 索引

| 索引类型 | 适用 | 例子 |
|---|---|---|
| B-tree（默认） | 等值 / 范围 / 排序 | `CREATE INDEX ON documents (source);` |
| GIN | `jsonb`、`array`、`tsvector` | `USING gin (metadata)` |
| GiST / SP-GiST | 地理、范围、几何 | — |
| BRIN | 超大表且物理有序（如时序） | `USING brin (created_at)` |
| 部分索引 | 只索引热点子集 | `CREATE INDEX ON documents (source) WHERE source IS NOT NULL;` |
| 覆盖索引 | 免回表 | `CREATE INDEX ON documents (source) INCLUDE (doc_key);` |
| HNSW / IVFFlat | 向量近似检索 | 见向量篇 |

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM documents WHERE source = 'note' ORDER BY created_at DESC LIMIT 10;
```

> [!tip] 人话
> 看执行计划只盯三件事：`Seq Scan`（全表扫，通常要加索引）、`Index Scan`（走索引了）、`actual time`（真实耗时）。`EXPLAIN ANALYZE` 会真的执行 SQL，别在生产的写语句上乱跑。

---

## 7. 事务与并发

```sql
BEGIN;
SET LOCAL hnsw.ef_search = 100;          -- 只在本事务生效的参数
UPDATE documents SET content = 'A' WHERE doc_key = 'doc-001';
SELECT * FROM documents WHERE doc_key = 'doc-001';
COMMIT;                                   -- 或 ROLLBACK;

-- 查看锁等待
SELECT pid, wait_event_type, wait_event, query FROM pg_stat_activity WHERE state <> 'idle';
```

| 隔离级别 | 现象 | 默认 |
|---|---|---|
| Read Committed | 每条语句看到已提交数据 | ✅ PG 默认 |
| Repeatable Read | 事务内快照一致 | 需显式设置 |
| Serializable | 完全串行化，冲突会报错重试 | 金融场景 |

> [!tip] 人话
> 事务 = "要么全成功，要么全当没发生"；`SET LOCAL` 是"这个参数只对这一次查询生效"，调向量检索召回率时特别好用。

---

## 8. 备份与恢复

```bash
# 逻辑备份
pg_dump -Fc -d "postgresql://postgres:postgres@localhost:5432/demo" -f demo.dump
pg_restore -d "postgresql://postgres:postgres@localhost:5432/demo_new" demo.dump

# 单表 CSV 导出 / 导入
psql -d demo -c "\copy documents TO 'documents.csv' CSV HEADER"
psql -d demo -c "\copy documents FROM 'documents.csv' CSV HEADER"
```

> [!tip] 人话
> 向量列也是普通列，`pg_dump` 会一起备份；但**换 embedding 模型后旧向量备份没有复用价值**，要连带文档原文一起留着重新向量化。

---

## 9. 排错速查

| 现象 | 原因 / 处理 |
|---|---|
| `connection refused` | 服务没起 / 端口不对 / `listen_addresses` 未配置 |
| `password authentication failed` | `pg_hba.conf` 认证方式与连接串不匹配 |
| `permission denied to create extension` | `CREATE EXTENSION vector` 需超级用户或白名单扩展权限 |
| `relation does not exist` | 连错库 / 没指定 schema（`\dt` 确认） |
| 查询慢但没走索引 | 统计信息过期 → `ANALYZE documents;`；或条件对列做了函数运算 |
| `remaining connection slots are reserved` | 连接泄漏 → 用连接池，别每次请求都新开连接 |
| 死锁 `deadlock detected` | 多个事务加锁顺序不一致 → 统一更新顺序、缩短事务 |

> [!tip] 人话
> 九成问题先连三件事：`\l` 看连的是哪个库、`\dt` 看表在不在、`EXPLAIN` 看有没有走索引。

---

> [!success] 学完这一篇应该能做到
> 独立建表、写幂等 upsert、用 `jsonb` 过滤、给慢查询加对索引、看懂执行计划。下一步 → [[02-pgvector 向量数据库操作教程]]。
