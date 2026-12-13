"""FastAPI REST 接口：把 PgVectorStore 包成 HTTP 服务。

人话：路由层只做参数校验和转发，业务逻辑全在 vector_store.py，
以后换 Java / Spring AI 调用同一张表也不用改数据库设计。

启动：uvicorn main:app --reload --port 8000
文档：http://127.0.0.1:8000/docs
"""

from __future__ import annotations

from contextlib import asynccontextmanager
from dataclasses import asdict
from typing import Any

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from db import close_pool, init_schema
from vector_store import Document, PgVectorStore

_store: PgVectorStore | None = None


def get_store() -> PgVectorStore:
    """懒加载：缺密钥时只有真正用到 Embedding 才会报错。"""
    global _store
    if _store is None:
        _store = PgVectorStore()
    return _store


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_schema()  # 启动时确保扩展与表存在
    try:
        yield
    finally:
        close_pool()


app = FastAPI(
    title="pgvector 文档检索 API",
    version="1.0.0",
    description="PostgreSQL + pgvector 的文档写入与相似度检索服务",
    lifespan=lifespan,
)


class DocumentIn(BaseModel):
    doc_key: str = Field(..., min_length=1, max_length=512, description="业务唯一键")
    content: str = Field(..., min_length=1, description="文档正文")
    source: str | None = Field(default=None, description="来源，可用于过滤")
    metadata: dict[str, Any] = Field(default_factory=dict, description="扩展元数据")


class DocumentsIn(BaseModel):
    documents: list[DocumentIn] = Field(..., min_length=1, max_length=500)


class SearchIn(BaseModel):
    query: str = Field(..., min_length=1, description="查询文本")
    top_k: int = Field(default=5, ge=1, le=100)
    source: str | None = None
    metadata: dict[str, Any] | None = Field(default=None, description="jsonb 包含过滤")
    hybrid: bool = Field(default=False, description="true 时启用 RRF 混合检索")
    ef_search: int | None = Field(default=None, ge=10, le=1000, description="HNSW 查询期召回参数")


@app.get("/health")
def health() -> dict[str, Any]:
    try:
        return {"status": "ok", "documents": get_store().count()}
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"数据库不可用: {exc}") from exc


@app.post("/documents")
def add_documents(payload: DocumentsIn) -> dict[str, Any]:
    docs = [
        Document(
            doc_key=item.doc_key,
            content=item.content,
            source=item.source,
            metadata=item.metadata,
        )
        for item in payload.documents
    ]
    return {"upserted": get_store().upsert(docs)}


@app.post("/search")
def search(payload: SearchIn) -> dict[str, Any]:
    store = get_store()
    if payload.hybrid:
        hits = store.hybrid_search(
            payload.query,
            top_k=payload.top_k,
            source=payload.source,
            metadata_filter=payload.metadata,
        )
        mode = "hybrid"
    else:
        hits = store.search(
            payload.query,
            top_k=payload.top_k,
            source=payload.source,
            metadata_filter=payload.metadata,
            ef_search=payload.ef_search,
        )
        mode = "vector"
    return {"mode": mode, "count": len(hits), "hits": [asdict(hit) for hit in hits]}


@app.delete("/documents/{doc_key}")
def delete_document(doc_key: str) -> dict[str, Any]:
    if not get_store().delete(doc_key):
        raise HTTPException(status_code=404, detail=f"文档不存在: {doc_key}")
    return {"deleted": True, "doc_key": doc_key}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=False)
