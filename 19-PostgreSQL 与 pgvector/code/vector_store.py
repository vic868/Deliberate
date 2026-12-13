"""向量存储层：文档写入、向量检索、关键词检索、RRF 混合检索。

人话：这一层把 [[02-pgvector 向量数据库操作教程]] 里的 SQL 封装成 Python 方法，
业务代码只管传文本，不用碰 SQL 和向量转换。
"""

from __future__ import annotations

import json
from collections import defaultdict
from dataclasses import dataclass, replace
from typing import Any, Mapping, Sequence

from pgvector import Vector

from db import connection
from embeddings import Embedder, get_embedder


@dataclass(frozen=True)
class Document:
    """一条待写入的文档块。doc_key 用 `文件路径#chunk序号` 之类稳定值。"""

    doc_key: str
    content: str
    source: str | None = None
    metadata: dict[str, Any] | None = None


@dataclass(frozen=True)
class SearchHit:
    id: int
    doc_key: str
    content: str
    source: str | None
    metadata: dict[str, Any]
    score: float


_UPSERT_SQL = """
INSERT INTO documents (doc_key, content, embedding, source, metadata)
VALUES (%(doc_key)s, %(content)s, %(embedding)s::vector, %(source)s, %(metadata)s::jsonb)
ON CONFLICT (doc_key) DO UPDATE SET
    content    = EXCLUDED.content,
    embedding  = EXCLUDED.embedding,
    source     = EXCLUDED.source,
    metadata   = EXCLUDED.metadata,
    updated_at = now()
"""

# ORDER BY 必须是距离算子本身且 ASC + LIMIT，否则用不上 HNSW 索引
# 相似度只放在 SELECT 里计算，这是 pgvector 最容易踩的坑
_SEARCH_SQL = """
SELECT id, doc_key, content, source, metadata,
       1 - (embedding <=> %(q)s::vector) AS score
FROM documents
WHERE (%(source)s::text IS NULL OR source = %(source)s)
  AND (%(meta)s::jsonb IS NULL OR metadata @> %(meta)s::jsonb)
ORDER BY embedding <=> %(q)s::vector
LIMIT %(top_k)s
"""

_KEYWORD_SQL = """
SELECT id, doc_key, content, source, metadata,
       ts_rank_cd(content_tsv, q) AS score
FROM documents, plainto_tsquery('simple', %(text)s) AS q
WHERE content_tsv @@ q
ORDER BY score DESC
LIMIT %(top_k)s
"""

_DELETE_SQL = "DELETE FROM documents WHERE doc_key = %(doc_key)s RETURNING id"
_COUNT_SQL = "SELECT count(*) FROM documents"


def _as_dict(value: Any) -> dict[str, Any]:
    """兼容不同驱动对 jsonb 的解码结果。"""
    if isinstance(value, dict):
        return value
    if value is None:
        return {}
    return json.loads(value)


def _to_hit(row: Sequence[Any]) -> SearchHit:
    # 人话：把数据库返回的一行元组，转成有名字的对象
    return SearchHit(
        id=int(row[0]),
        doc_key=row[1],
        content=row[2],
        source=row[3],
        metadata=_as_dict(row[4]),
        score=float(row[5]),
    )


class PgVectorStore:
    def __init__(self, embedder: Embedder | None = None) -> None:
        self.embedder = embedder or get_embedder()

    # ---------- 写入 ----------
    def upsert(self, documents: Sequence[Document]) -> int:
        """批量幂等写入；重复 doc_key 会更新而不是插入重复行。"""
        docs = list(documents)
        if not docs:
            return 0
        vectors = self.embedder.embed([doc.content for doc in docs])
        if len(vectors) != len(docs):
            raise RuntimeError("Embedding 返回数量与输入文档数量不一致")

        params = [
            {
                "doc_key": doc.doc_key,
                "content": doc.content,
                "embedding": Vector(vec),
                "source": doc.source,
                "metadata": json.dumps(doc.metadata or {}, ensure_ascii=False),
            }
            for doc, vec in zip(docs, vectors)
        ]
        with connection() as conn:
            with conn.cursor() as cur:
                cur.executemany(_UPSERT_SQL, params)
        return len(params)

    # ---------- 检索 ----------
    def search(
        self,
        query: str,
        top_k: int = 5,
        *,
        source: str | None = None,
        metadata_filter: Mapping[str, Any] | None = None,
        ef_search: int | None = None,
    ) -> list[SearchHit]:
        """余弦相似度最近邻；支持 source / metadata 过滤与查询级 ef_search。"""
        vector = Vector(self.embedder.embed([query])[0])
        meta = json.dumps(dict(metadata_filter), ensure_ascii=False) if metadata_filter else None
        params = {
            "q": vector,
            "source": source,
            "meta": meta,
            "top_k": int(top_k),
        }
        with connection() as conn:
            # 显式事务，保证 SET LOCAL 类设置在本事务内生效并于查询后失效
            with conn.transaction():
                if ef_search is not None:
                    # SET 不支持占位符；set_config 第三个参数 true 等价于 SET LOCAL
                    conn.execute(
                        "SELECT set_config('hnsw.ef_search', %(v)s, true)",
                        {"v": str(int(ef_search))},
                    )
                rows = conn.execute(_SEARCH_SQL, params).fetchall()
        return [_to_hit(row) for row in rows]

    def keyword_search(self, query: str, top_k: int = 5) -> list[SearchHit]:
        """PG 全文检索，作为向量召回的补充（中文需换 zhparser 才有好效果）。"""
        with connection() as conn:
            rows = conn.execute(
                _KEYWORD_SQL, {"text": query, "top_k": int(top_k)}
            ).fetchall()
        return [_to_hit(row) for row in rows]

    def hybrid_search(
        self,
        query: str,
        top_k: int = 5,
        *,
        candidate_k: int = 20,
        rrf_k: int = 60,
        source: str | None = None,
        metadata_filter: Mapping[str, Any] | None = None,
    ) -> list[SearchHit]:
        """RRF 融合：不比分数、只比两路结果各自的排名。

        人话：向量分和关键词分单位不同没法直接加，改成"排第几名就给多少分"。
        """
        vector_hits = self.search(
            query, candidate_k, source=source, metadata_filter=metadata_filter
        )
        keyword_hits = self.keyword_search(query, candidate_k)

        scores: dict[int, float] = defaultdict(float)
        hits: dict[int, SearchHit] = {}
        for rank, hit in enumerate(vector_hits, start=1):
            scores[hit.id] += 1.0 / (rrf_k + rank)
            hits[hit.id] = hit
        for rank, hit in enumerate(keyword_hits, start=1):
            scores[hit.id] += 1.0 / (rrf_k + rank)
            hits.setdefault(hit.id, hit)

        ranked = sorted(scores.items(), key=lambda item: item[1], reverse=True)[:top_k]
        return [replace(hits[doc_id], score=round(score, 6)) for doc_id, score in ranked]

    # ---------- 维护 ----------
    def delete(self, doc_key: str) -> bool:
        with connection() as conn:
            row = conn.execute(_DELETE_SQL, {"doc_key": doc_key}).fetchone()
        return row is not None

    def count(self) -> int:
        with connection() as conn:
            row = conn.execute(_COUNT_SQL).fetchone()
        return int(row[0]) if row else 0


__all__ = ["Document", "SearchHit", "PgVectorStore"]
