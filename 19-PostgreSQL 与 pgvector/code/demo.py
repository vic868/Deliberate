"""一键端到端验证：建表 → 写入 → 向量检索 → 过滤 → 关键词 → 混合检索 → 删除。

默认使用 FakeEmbedder，不需要任何 API Key；想接真实 Embedding 就在 .env 里
把 EMBEDDING_PROVIDER 改成 dashscope 并填 DASHSCOPE_API_KEY。

运行：python demo.py
"""

from __future__ import annotations

import os
from dataclasses import asdict

from db import close_pool, init_schema
from vector_store import Document, PgVectorStore

SAMPLE_DOCS = [
    Document(
        doc_key="doc-001",
        content="pgvector 让 PostgreSQL 直接支持向量相似度检索，复用事务与 SQL",
        source="note",
        metadata={"lang": "zh", "topic": "vector"},
    ),
    Document(
        doc_key="doc-002",
        content="HNSW 是近似最近邻索引，查询要用 ORDER BY 距离算子并加 LIMIT",
        source="note",
        metadata={"lang": "zh", "topic": "index"},
    ),
    Document(
        doc_key="doc-003",
        content="IVFFlat 先把向量聚类分桶，构建更快、内存更省，但召回略低",
        source="note",
        metadata={"lang": "zh", "topic": "index"},
    ),
    Document(
        doc_key="doc-004",
        content="PostgreSQL 的 jsonb 与全文检索可以用 GIN 索引加速过滤查询",
        source="wiki",
        metadata={"lang": "zh", "topic": "postgres"},
    ),
]


def show(title: str, hits: list) -> None:
    print(f"\n=== {title}（{len(hits)} 条） ===")
    if not hits:
        print("  （无结果）")
        return
    for hit in hits:
        data = asdict(hit)
        print(f"  [{data['doc_key']}] score={data['score']:.4f} {data['content'][:46]}")


def main() -> int:
    provider = os.getenv("EMBEDDING_PROVIDER", "fake")
    dim = os.getenv("EMBEDDING_DIM", "1024")
    print(f"Embedding: provider={provider}, dim={dim}")

    try:
        init_schema()
    except Exception as exc:
        print("初始化失败，按顺序检查：")
        print("  1) PostgreSQL 实例已启动、DATABASE_URL 的账号密码正确")
        print("  2) 目标库不存在时会自动创建，账号需有 CREATEDB 权限")
        print("     也可手工：psql -d postgres -f create-database.sql")
        print("  3) CREATE EXTENSION vector 需要管理员 / trusted 权限")
        print("  Docker 启动示例：")
        print("    docker run -d --name pgvector-demo -e POSTGRES_PASSWORD=postgres \\")
        print("      -e POSTGRES_DB=pgvector_demo -p 5432:5432 \\")
        print("      pgvector/pgvector:1.0.0-pg16-trixie")
        print(f"原始错误: {exc}")
        return 1

    try:
        store = PgVectorStore()
        print(f"\n写入 {store.upsert(SAMPLE_DOCS)} 条文档（doc_key 幂等，可重复运行）")
        print(f"当前文档总数: {store.count()}")

        show("向量检索：怎么建向量索引", store.search("怎么建向量索引", top_k=3))
        show(
            "带过滤的向量检索：source=note 且 lang=zh",
            store.search(
                "向量索引",
                top_k=3,
                source="note",
                metadata_filter={"lang": "zh"},
                ef_search=100,
            ),
        )
        show("关键词检索：HNSW", store.keyword_search("HNSW", top_k=3))
        show("RRF 混合检索：向量 索引", store.hybrid_search("向量 索引", top_k=3))

        removed = store.delete("doc-004")
        print(f"\n删除 doc-004: {removed}，剩余文档: {store.count()}")
        print("\n全链路跑通 ✅  下一步：uvicorn main:app --reload --port 8000")
    finally:
        close_pool()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
