"""Embedding 层：把文本变成向量。

人话：Embedding 就是"把文字变成一串数字"，语义相近的文本数字也相近。
默认 FakeEmbedder 用本地哈希投影，不联网、不需要 API Key 就能跑通全链路；
需要真实语义时把 EMBEDDING_PROVIDER 改成 dashscope。
"""

from __future__ import annotations

import hashlib
import math
import os
import re
import warnings
from typing import Protocol, Sequence, runtime_checkable

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:  # pragma: no cover
    pass


def l2_normalize(vector: Sequence[float]) -> list[float]:
    """L2 归一化；归一化后余弦距离与内积可以互换使用。"""
    norm = math.sqrt(sum(float(x) * float(x) for x in vector))
    if norm == 0.0:
        return [0.0] * len(vector)
    return [float(x) / norm for x in vector]


@runtime_checkable
class Embedder(Protocol):
    dim: int

    def embed(self, texts: Sequence[str]) -> list[list[float]]: ...


def _tokens(text: str) -> list[str]:
    """简易中英文分词：英文按词、中文按单字 + 相邻二元组。"""
    lowered = text.lower()
    pieces = re.findall(r"[a-z0-9]+|[一-鿿]", lowered)
    grams = set(pieces)
    chars = [c for c in lowered if "一" <= c <= "鿿"]
    grams.update("".join(chars[i : i + 2]) for i in range(len(chars) - 1))
    return sorted(grams)


class FakeEmbedder:
    """本地确定性假向量：相同文本一定得到相同向量，共享字词的文本会略微相似。

    人话：只用来验证"写入→检索→返回"这条链路是通的，不代表真实语义质量。
    """

    def __init__(self, dim: int = 1024) -> None:
        if dim <= 0:
            raise ValueError("EMBEDDING_DIM 必须为正整数")
        self.dim = dim

    def embed(self, texts: Sequence[str]) -> list[list[float]]:
        vectors: list[list[float]] = []
        for text in texts:
            vec = [0.0] * self.dim
            for token in _tokens(text):
                digest = hashlib.sha256(token.encode("utf-8")).digest()
                bucket = int.from_bytes(digest[:8], "big") % self.dim
                vec[bucket] += 1.0
            vectors.append(l2_normalize(vec))
        return vectors


class DashScopeEmbedder:
    """DashScope OpenAI 兼容端点；密钥只从环境变量读取，绝不硬编码。"""

    def __init__(
        self,
        dim: int = 1024,
        model: str | None = None,
        api_key: str | None = None,
        base_url: str | None = None,
    ) -> None:
        from openai import OpenAI  # 延迟导入：fake 模式不需要安装 openai

        self.dim = dim
        self.model = model or os.getenv("EMBEDDING_MODEL", "text-embedding-v3")
        key = api_key or os.getenv("DASHSCOPE_API_KEY")
        if not key:
            raise ValueError(
                "EMBEDDING_PROVIDER=dashscope 时必须设置 DASHSCOPE_API_KEY（写在 .env 里）"
            )
        self._client = OpenAI(
            api_key=key,
            base_url=base_url
            or os.getenv(
                "DASHSCOPE_BASE_URL",
                "https://dashscope.aliyuncs.com/compatible-mode/v1",
            ),
            timeout=30.0,
        )

    def embed(self, texts: Sequence[str]) -> list[list[float]]:
        items = list(texts)
        if not items:
            return []
        try:
            response = self._client.embeddings.create(
                model=self.model, input=items, dimensions=self.dim
            )
        except Exception as exc:  # 部分模型不支持 dimensions 参数
            warnings.warn(f"带 dimensions 调用失败（{exc}），去掉该参数重试一次")
            response = self._client.embeddings.create(model=self.model, input=items)

        # 人话：接口返回顺序不保证与输入一致，按 index 排回来
        data = sorted(response.data, key=lambda item: item.index)
        vectors = [l2_normalize(item.embedding) for item in data]
        if vectors and len(vectors[0]) != self.dim:
            raise ValueError(
                f"模型返回 {len(vectors[0])} 维，与 EMBEDDING_DIM={self.dim} 不一致；"
                "请同步修改 env 与 schema.sql 的 vector(n)"
            )
        return vectors


def get_embedder() -> Embedder:
    """按 EMBEDDING_PROVIDER 选择实现：fake（默认）或 dashscope。"""
    dim = int(os.getenv("EMBEDDING_DIM", "1024"))
    provider = os.getenv("EMBEDDING_PROVIDER", "fake").strip().lower()
    if provider in {"dashscope", "openai", "api"}:
        return DashScopeEmbedder(dim=dim)
    if provider != "fake":
        warnings.warn(f"未知 EMBEDDING_PROVIDER={provider}，回退到 fake")
    return FakeEmbedder(dim=dim)


__all__ = ["Embedder", "FakeEmbedder", "DashScopeEmbedder", "get_embedder", "l2_normalize"]
