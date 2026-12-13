-- 前置条件：目标数据库已存在
-- 建库不放在本文件，见 create-database.sql 或 Python 的 db.ensure_database()
-- 原因：CREATE DATABASE 不能在事务块里执行，且后续 CREATE TABLE 会落在当前连接的库
-- 正确顺序：连 postgres 维护库建库 → 重连进目标库 → 建扩展 / 表 / 索引
--
-- 启用 pgvector 扩展 按库执行 需要超级用户或 trusted 扩展权限
CREATE EXTENSION IF NOT EXISTS vector;

-- 文档表 doc_key 是业务唯一键 用于幂等 upsert
-- embedding 维度必须与 EMBEDDING_DIM 一致
CREATE TABLE IF NOT EXISTS documents (
    id          bigserial PRIMARY KEY,
    doc_key     text NOT NULL UNIQUE,
    content     text NOT NULL,
    embedding   vector(1024) NOT NULL,
    source      text,
    metadata    jsonb NOT NULL DEFAULT '{}'::jsonb,
    content_tsv tsvector GENERATED ALWAYS AS
                (to_tsvector('simple', coalesce(content, ''))) STORED,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);

-- 标量过滤列索引 过滤后行数少时走精确搜索最快
CREATE INDEX IF NOT EXISTS idx_documents_source ON documents (source);

-- jsonb 包含查询索引 支持 metadata @> 条件
CREATE INDEX IF NOT EXISTS idx_documents_metadata ON documents USING gin (metadata);

-- 全文检索索引 中文生产环境请换 zhparser 分词配置
CREATE INDEX IF NOT EXISTS idx_documents_tsv ON documents USING gin (content_tsv);

-- HNSW 近似最近邻索引 算子与查询的余弦距离 <=> 保持一致
-- 数据量大时建议先灌数据再单独执行这一句 并用 CREATE INDEX CONCURRENTLY
CREATE INDEX IF NOT EXISTS idx_documents_embedding
    ON documents USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);
