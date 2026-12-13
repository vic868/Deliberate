---
title: pgvector 向量数据库操作教程
tags: [pgvector, postgresql, 向量数据库, rag, 检索, 索引]
created: 2026-12-09
version: pgvector 1.0.0
up: "[[00-总览与学习路线]]"
prev: "[[01-PostgreSQL 基础教程]]"
next: "[[03-Python API 代码说明]]"
---

# pgvector 向量数据库操作教程

> [!tldr] 一句话
> pgvector 给 PostgreSQL 加了 `vector` 类型和一组**距离算子**，把"找最相似的 N 条"变成一句带 `ORDER BY ... LIMIT` 的普通 SQL；再配 HNSW / IVFFlat 索引，就能用少量召回率换大幅性能提升。

> [!tip] 人话
> 把每段文本变成一串数字（向量）存进表里；查询时把问题也变成数字，按"数字之间的距离"排序，最靠前的就是语义最接近的文档。

> [!info] 本文 SQL 的占位符
> 文中 `%(q)s::vector` 是 psycopg 命名参数写法（对应 Python 代码里的 `{"q": Vector(...)}`），在 `psql` 里手工试时把它换成字面量 `'[0.1,0.2,0.3]'` 即可。示例表结构见 `code/schema.sql`，完整设计见 [[03-Python API 代码说明]]。

---

## 1. 它解决什么问题 / 不解决什么问题

| 能力 | pgvector 提供 | 说明 |
|---|---|---|
| 向量存储 | ✅ `vector` 列 | 与普通列同事务、同备份、同权限 |
| 相似度检索 | ✅ 精确 + 近似 | 默认精确（100% 召回），加索引变近似 |
| 元数据过滤 | ✅ 任意 `WHERE` | `jsonb`、JOIN、分区、部分索引都能用 |
| 关键词检索 | ✅ 借 PG 的 `tsvector` | 同一条 SQL 里做混合检索 |
| Embedding 生成 | ❌ 不管 | 由外部模型（DashScope 等）生成，见 `code/embeddings.py` |
| 文档解析 / 切分 | ❌ 不管 | 属于 RAG 上游链路 |

> [!tip] 人话
> pgvector 只负责"存向量 + 找相似"，文本怎么变向量、怎么切块、怎么喂给大模型，都是你的应用代码的事。

---

## 2. 安装、启用与版本核对

> [!info] 前置条件：先有数据库，才谈得上装扩展
> `CREATE EXTENSION` 是在**某个数据库里**执行的。顺序必须是：起实例 → 建数据库 → 连进该库 → 装扩展 → 建表。
> `CREATE DATABASE` 不能塞进本文的建表 SQL（不能在事务块里执行，且后续 `CREATE TABLE` 会落在当前连接的库），建库写法见 [[01-PostgreSQL 基础教程]] §1.3 与 [[03-Python API 代码说明]] §三。

```bash
# Docker：直接用官方镜像，省掉编译
docker run -d --name pgvector-demo \
  -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=pgvector_demo \
  -p 5432:5432 pgvector/pgvector:1.0.0-pg16-trixie

# 已有 PostgreSQL：源码编译（需要 postgresql-server-dev / pg_config）
git clone --branch v1.0.0 https://github.com/pgvector/pgvector.git
cd pgvector && make && make install
```

```sql
-- ==每个数据库都要单独执行一次==
CREATE EXTENSION IF NOT EXISTS vector;

SELECT extversion FROM pg_extension WHERE extname = 'vector';   -- 确认版本
ALTER EXTENSION vector UPDATE;                                  -- 升级扩展
```

> [!warning] 权限
> `CREATE EXTENSION` 需要超级用户（或该扩展被标记为 trusted）。应用账号只做 DML，别给 superuser。

> [!tip] 人话
> 扩展是"按库"装的，不是按实例；新建库忘记执行这句，就会报 `type "vector" does not exist`。

---

## 3. 四种向量类型

| 类型 | 存储开销 | 维度上限 | 典型用途 |
|---|---|---|---|
| `vector(n)` | `4*n + 8` 字节，单精度 float | 16,000 | ==默认选择==，Embedding 常规写法 |
| `halfvec(n)` | `2*n + 8` 字节，半精度 | 16,000 | 高维省空间、索引可到 4,000 维 |
| `bit(n)` | `n/8 + 8` 字节 | 64,000（索引） | 二值量化 / 图片哈希，Hamming / Jaccard 距离 |
| `sparsevec(n)` | `8*非零数 + 16` 字节 | 16,000 非零元素 | 稀疏特征（BM25 / SPLADE） |

```sql
CREATE TABLE items (id bigserial PRIMARY KEY, embedding vector(3));
ALTER TABLE items ADD COLUMN embedding halfvec(3);            -- 给已有表加列
CREATE TABLE multi (model_id bigint, item_id bigint,
                    embedding vector, PRIMARY KEY (model_id, item_id));  -- 不写维度可混存

-- sparsevec 字面量：{下标:值,...}/总维度，下标从 1 开始
INSERT INTO sparse_items (embedding) VALUES ('{1:1,3:2,5:3}/5');
```

> [!tip] 人话
> `vector(1024)` 里的 1024 是 Embedding 模型输出的维度，**必须和模型一致**，插错维度会直接报错。

> [!warning] 索引维度上限
> HNSW 支持：`vector` ≤ 2,000 维、`halfvec` ≤ 4,000 维、`bit` ≤ 64,000 维、`sparsevec` ≤ 1,000 非零元素；IVFFlat 不支持 `sparsevec`。列上限（16,000）≠ 索引上限（2,000）。超过就用 `halfvec` 或降维。

---

## 4. 距离算子与相似度换算

| 算子 | 距离 | 常用场景 | 排序方向 |
|---|---|---|---|
| `<->` | L2 / 欧氏距离 | 通用 | 越小越近 |
| `<=>` | **余弦距离** | ==文本 Embedding 首选== | 越小越近 |
| `<#>` | 负内积 | 已归一化向量、最大内积搜索 | 越小越近 |
| `<+>` | L1 / 曼哈顿距离 | 特殊场景 | 越小越近 |
| `<~>` | Hamming 距离 | `bit` 二值向量 | 越小越近 |
| `<%>` | Jaccard 距离 | `bit` 二值向量 | 越小越近 |

```sql
-- 相似度换算（放在 SELECT 里算，不要放在 ORDER BY 里，见 §7 避坑）
SELECT 1 - (embedding <=> %(q)s::vector) AS cosine_similarity,  -- 余弦相似度
       (embedding <#> %(q)s::vector) * -1  AS inner_product,     -- <#> 返回负内积，要乘 -1
       embedding <-> %(q)s::vector         AS l2_distance
FROM items;

-- 常用函数
SELECT vector_dims(embedding), vector_norm(embedding), l2_normalize(embedding)
FROM items LIMIT 1;
```

> [!tip] 人话
> 余弦相似度 = `1 - 余弦距离`；`<=>` 只比较方向不管长度，所以文本向量几乎都用它。若用 `<#>`（内积），记得先把向量做 L2 归一化，否则长文本会"虚高"。

> [!warning] `NULL` 与零向量
> `NULL` 向量不进索引；**余弦距离的零向量也不进索引**。入库前过滤掉全零 / NaN 向量。

---

## 5. 建表：面向 RAG 的文档表

```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS documents (
    id          bigserial PRIMARY KEY,
    doc_key     text NOT NULL UNIQUE,                  -- 幂等 upsert 的唯一键
    content     text NOT NULL,
    embedding   vector(1024) NOT NULL,                -- 与 Embedding 模型维度一致
    source      text,                                -- 过滤条件
    metadata    jsonb NOT NULL DEFAULT '{}'::jsonb,   -- 扩展元数据
    content_tsv tsvector GENERATED ALWAYS AS
                (to_tsvector('simple', coalesce(content, ''))) STORED,  -- 关键词检索
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);

-- 标量过滤索引
CREATE INDEX IF NOT EXISTS idx_documents_source    ON documents (source);
CREATE INDEX IF NOT EXISTS idx_documents_metadata ON documents USING gin (metadata);
CREATE INDEX IF NOT EXISTS idx_documents_tsv      ON documents USING gin (content_tsv);

-- 向量索引（数据量大时建议先灌数据、后建索引）
CREATE INDEX IF NOT EXISTS idx_documents_embedding
    ON documents USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);
```

> [!tip] 人话
> `doc_key` 是自己定的业务 ID（如 `文件路径#chunk序号`），配合 `ON CONFLICT` 保证重复导入不产生重复块；`metadata` 存 `tags`、`chapter` 等，方便按条件缩小检索范围。

---

## 6. 增删改查与批量导入

```sql
INSERT INTO items (embedding) VALUES ('[1,2,3]'), ('[4,5,6]');

-- Upsert（RAG 批量入库标准写法）
INSERT INTO documents (doc_key, content, embedding, source, metadata)
VALUES (%(key)s, %(content)s, %(q)s::vector, %(source)s, %(meta)s::jsonb)
ON CONFLICT (doc_key) DO UPDATE SET
    content = EXCLUDED.content, embedding = EXCLUDED.embedding,
    source  = EXCLUDED.source,  metadata  = EXCLUDED.metadata,
    updated_at = now();

UPDATE items SET embedding = '[1,2,3]' WHERE id = 1;
DELETE FROM items WHERE id = 1;

-- 大批量导入用二进制 COPY（比逐条 INSERT 快一个数量级）
COPY items (embedding) FROM STDIN WITH (FORMAT BINARY);
```

> [!tip] 人话
> 先 `COPY` / 批量灌完数据再建向量索引，比"先建索引再一条条插"快得多——HNSW 构图是有成本的。

---

## 7. 精确检索（默认行为）

```sql
-- 最近邻 5 条（余弦）
SELECT id, content, 1 - (embedding <=> %(q)s::vector) AS score
FROM documents
ORDER BY embedding <=> %(q)s::vector
LIMIT 5;

-- 查某一行的相似文档
SELECT * FROM items WHERE id <> 1
ORDER BY embedding <-> (SELECT embedding FROM items WHERE id = 1) LIMIT 5;

-- 距离阈值过滤
SELECT * FROM items WHERE embedding <-> '[3,1,2]' < 5;
```

> [!danger] 走索引的硬性条件（==最容易踩的坑==）
> 查询必须满足：`ORDER BY` 是**距离算子本身**（不是表达式）且 **ASC**，同时有 `LIMIT`。
> ```sql
> ORDER BY embedding <=> '[3,1,2]' LIMIT 5;              -- ✅ 能用索引
> ORDER BY 1 - (embedding <=> '[3,1,2]') DESC LIMIT 5;   -- ❌ 表达式排序，退化为全表扫
> ```
> 想同时返回相似度，就把 `1 - (...)` 放在 `SELECT` 里，**别放进 ORDER BY**。

> [!tip] 人话
> 默认不建索引时是"一条条精确算距离"，结果 100% 准；数据量小（几万条以内）其实完全够用，别一上来就建 HNSW。

---

## 8. 近似最近邻索引：HNSW vs IVFFlat

| 对比 | HNSW | IVFFlat |
|---|---|---|
| 原理 | 多层图，逐层导航 | 先聚类分桶，只扫最近的几个桶 |
| 构建 / 内存 | 慢、吃内存 | 快、省内存 |
| 查询（速度-召回权衡） | ==更好，生产首选== | 略逊 |
| 数据变动 | 增量插入友好 | 数据分布变了最好重建 |
| 关键参数 | `m`、`ef_construction`、`hnsw.ef_search` | `lists`、`ivfflat.probes` |

### 8.1 HNSW

```sql
-- 按距离类型选 opclass（索引算子必须和查询算子一致！）
CREATE INDEX ON items USING hnsw (embedding vector_l2_ops);       -- <->  L2
CREATE INDEX ON items USING hnsw (embedding vector_cosine_ops);    -- <=> 余弦
CREATE INDEX ON items USING hnsw (embedding vector_ip_ops);        -- <#> 内积
CREATE INDEX ON items USING hnsw (embedding vector_l1_ops);        -- <+> L1
CREATE INDEX ON items USING hnsw (embedding bit_hamming_ops);      -- <~> bit
CREATE INDEX ON items USING hnsw (embedding bit_jaccard_ops);      -- <%> bit

-- 自定义构图参数
CREATE INDEX ON items USING hnsw (embedding vector_l2_ops)
    WITH (m = 16, ef_construction = 64);   -- m: 每层最大连接数(默认16); ef_construction: 构图候选集(默认64)

-- 生产不锁写
CREATE INDEX CONCURRENTLY idx_items_hnsw
    ON items USING hnsw (embedding vector_cosine_ops);

-- 查询期调召回率（越大越准越慢，默认 40）
SET hnsw.ef_search = 100;
BEGIN;
SET LOCAL hnsw.ef_search = 100;
SELECT * FROM items ORDER BY embedding <=> %(q)s::vector LIMIT 5;
COMMIT;

-- 1.0 起：限制扫描元组数 / 内存倍数
SET hnsw.max_scan_tuples = 20000;      -- 默认 20000
SET hnsw.scan_mem_multiplier = 2;      -- 相对 work_mem，默认 1
```

### 8.2 IVFFlat

```sql
CREATE INDEX ON items USING ivfflat (embedding vector_cosine_ops)
    WITH (lists = 100);

SET ivfflat.probes = 10;   -- 1.0 默认已改为 sqrt(lists)；旧版默认 1
```

`lists` 经验值：≤ 100 万行取 `行数 / 1000`，> 100 万行取 `sqrt(行数)`；`probes` 越大召回越全但越慢。

> [!tip] 人话
> HNSW 像"多层高速路网"，IVFFlat 像"先按小区分片再逐片找"。绝大多数场景直接选 HNSW + `vector_cosine_ops`。

### 8.3 建索引加速与进度

```sql
SET maintenance_work_mem = '8GB';           -- 图能装进内存时快得多，别设到把机器撑爆
SET max_parallel_maintenance_workers = 7;  -- 并行构建（默认 2）

-- HNSW 进度
SELECT phase, round(100.0 * blocks_done / nullif(blocks_total, 0), 1) AS "%"
FROM pg_stat_progress_create_index;
-- IVFFlat 进度用 tuples_done / tuples_total
```

> [!warning] 索引算子要和查询算子一致
> 用 `vector_l2_ops` 建的索引，查询写 `<=>` 是用不上的。==cosine 建索引就 cosine 查==。

---

## 9. 带 `WHERE` 的过滤检索

```sql
SELECT * FROM documents
WHERE source = 'note' AND metadata @> '{"lang":"zh"}'::jsonb
ORDER BY embedding <=> %(q)s::vector
LIMIT 5;
```

四种由简到繁的做法（官方推荐顺序）：

| 方案 | SQL | 适用 |
|---|---|---|
| ① 给过滤列建 B-tree | `CREATE INDEX ON documents (source);` | ==首选==，过滤后剩余行数少时精确又最快 |
| ② 多列联合索引 | `CREATE INDEX ON documents (source, category_id);` | 多个等值条件 |
| ③ 向量近似索引 | `CREATE INDEX ON documents USING hnsw (embedding vector_cosine_ops);` | 过滤条件命中比例高 |
| ④ 部分索引 / 分区 | `CREATE INDEX ON documents USING hnsw (embedding vector_cosine_ops) WHERE (category_id = 123);` / `PARTITION BY LIST (category_id)` | 枚举值少 / 枚举值多 |

```sql
-- 1.0 之前：结果被过滤条件削得太少时，开迭代扫描补足
SET hnsw.iterative_scan = strict_order;
SET ivfflat.iterative_scan = relaxed_order;
SET ivfflat.max_probes = 100;
```

> [!tip] 人话
> "先按标签筛，再在剩下里面找相似"听起来很自然，但近似索引可能只扫到少数候选就被 `LIMIT` 截断，导致结果变少——这时要么给标签列建普通 B-tree 走精确搜索，要么开迭代扫描。

---

## 10. 混合检索：关键词 + 向量（RRF）

```sql
-- RRF（Reciprocal Rank Fusion）：不比分数，只比两路结果各自的排名
WITH vector_ranked AS MATERIALIZED (
    SELECT id, row_number() OVER (ORDER BY distance) AS rank
    FROM (
        SELECT id, embedding <=> %(q)s::vector AS distance
        FROM documents
        ORDER BY embedding <=> %(q)s::vector
        LIMIT 20
    ) v
),
keyword_ranked AS MATERIALIZED (
    SELECT id, row_number() OVER (ORDER BY score DESC) AS rank
    FROM (
        SELECT id, ts_rank_cd(content_tsv, q) AS score
        FROM documents, plainto_tsquery('simple', %(text)s) AS q
        WHERE content_tsv @@ q
        ORDER BY score DESC
        LIMIT 20
    ) k
),
all_ids AS (
    SELECT id FROM vector_ranked UNION SELECT id FROM keyword_ranked
)
SELECT d.id, d.content, d.source, d.metadata,
       coalesce(1.0 / (60 + vr.rank), 0) + coalesce(1.0 / (60 + kr.rank), 0) AS rrf_score
FROM all_ids a
LEFT JOIN vector_ranked  vr ON vr.id = a.id
LEFT JOIN keyword_ranked kr ON kr.id = a.id
JOIN documents d ON d.id = a.id
ORDER BY rrf_score DESC
LIMIT 5;
```

> [!tip] 人话
> 两路召回的分数单位不一样（一个是距离、一个是词频权重），没法直接相加；RRF 改成"排第几名就给多少分"，简单又稳。`code/vector_store.py` 里提供了 Python 版实现，更易调试。

### 10.1 二值量化 + 重排（大规模省内存）

```sql
CREATE INDEX ON items USING hnsw ((binary_quantize(embedding)::bit(3)) bit_hamming_ops);

SELECT * FROM (
    SELECT * FROM items
    ORDER BY binary_quantize(embedding)::bit(3) <~> binary_quantize('[1,-2,3]')
    LIMIT 20
) ORDER BY embedding <=> '[1,-2,3]' LIMIT 5;   -- 用原始向量重排，补回精度
```

---

## 11. 性能调优清单

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM documents ORDER BY embedding <=> %(q)s::vector LIMIT 5;

ANALYZE documents;                                   -- 统计信息过期会导致选错执行计划
ALTER TABLE documents ALTER COLUMN embedding SET STORAGE PLAIN;  -- 避免 TOAST 带来的额外读取
SET hnsw.ef_search = 100;                            -- 召回不够就调大
SELECT phase, round(100.0 * blocks_done / nullif(blocks_total,0),1) AS "%"
FROM pg_stat_progress_create_index;                  -- 建索引进度
```

| 症状 | 先查什么 |
|---|---|
| 加了索引反而更慢 | `EXPLAIN` 是否 `Index Scan`；`ORDER BY` 是否写成了表达式 |
| 结果条数变少 | `hnsw.max_scan_tuples` / `hnsw.scan_mem_multiplier` / 迭代扫描 |
| 召回率明显下降 | `hnsw.ef_search` ↑、`ivfflat.probes` ↑、`ef_construction` ↑ |
| 建索引极慢 | `maintenance_work_mem` ↑、`max_parallel_maintenance_workers` ↑、先灌数据后建索引 |
| 维度不匹配报错 | `vector(n)` 的 n 是否与 Embedding 模型输出一致 |

---

## 12. pgvector 1.0 升级注意与常见坑

> [!warning] 1.0 起 HNSW 默认开启迭代索引扫描
> 带**距离阈值过滤**的查询可能出现性能回归，官方建议把距离过滤放到物化 CTE 外面：
> ```sql
> -- 不推荐（1.0 下可能变慢）
> SELECT id FROM items WHERE embedding <-> '[1,2,3]' < 5
>   ORDER BY embedding <-> '[1,2,3]' LIMIT 5;
>
> -- 推荐
> WITH nearest_items AS MATERIALIZED (
>     SELECT id, embedding <-> '[1,2,3]' AS distance FROM items ORDER BY distance LIMIT 5
> ) SELECT id FROM nearest_items WHERE distance < 5 ORDER BY distance;
>
> -- 或干脆关掉默认行为
> ALTER DATABASE dbname SET hnsw.iterative_scan = off;
> ```
> IVFFlat 的 `probes` 默认值也由 1 改为 `sqrt(lists)`，若要恢复旧行为：`ALTER DATABASE dbname SET ivfflat.probes = 1;`

| 坑 | 说明 |
|---|---|
| 索引与查询算子不一致 | `vector_l2_ops` 建的索引配 `<=>` 查询 = 索引白建 |
| `ORDER BY` 写成表达式 | `1 - (... ) DESC` 不走索引，相似度要放 `SELECT` |
| 换了 Embedding 模型 | **必须全量重刷向量**，不同模型的向量空间不可混用 |
| 维度超 2,000 | HNSW 不支持，改用 `halfvec` 或降维 |
| 中文全文检索没分词 | `simple` 分词器对中文差，生产用 `zhparser`，或主要靠向量召回 |
| 零向量 / NULL | 不进索引，余弦距离下会"查不到" |
| `CREATE EXTENSION` 报权限错 | 用管理员账号执行，应用账号只做 DML |

> [!tip] 人话
> 排查顺序永远是：版本 → 维度 → 算子是否成对 → `ORDER BY` 写法 → `EXPLAIN` 有没有走索引。

---

## 13. 生产上线检查清单

- [ ] `SELECT extversion` 确认版本，升级后回归测试距离过滤查询
- [ ] 向量列维度与 Embedding 模型一致，表里记录 `model` / `dim`
- [ ] `doc_key` 唯一约束 + `ON CONFLICT` 幂等写入
- [ ] 索引用 `CREATE INDEX CONCURRENTLY`，先灌数据后建索引
- [ ] 过滤列建 B-tree、`metadata` 建 GIN、`content_tsv` 建 GIN
- [ ] `SET LOCAL hnsw.ef_search` 按业务调，写进事务里
- [ ] 连接池 + 参数化 SQL（防注入），密钥走环境变量
- [ ] `pg_dump` 定期备份；保留文档原文以便换模型后重刷

---

> [!success] 下一步
> 动手跑通：[[03-Python API 代码说明]] → `code/demo.py`。Python 侧的连接池、`register_vector`、Embedding 接入、REST 接口都在那里。
