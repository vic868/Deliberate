"""数据库连接层：建库 → 建扩展/表 → 连接池 → pgvector 类型注册。

人话：PostgreSQL 是「实例 → 数据库 → 表」三层，连不上库就建不了表。
所以先连维护库 postgres 把目标库建出来，再连进目标库执行 schema.sql。
"""

from __future__ import annotations

import os
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterator

try:  # .env 是可选的，没装 python-dotenv 时直接读系统环境变量
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:  # pragma: no cover
    pass

import psycopg
from psycopg import conninfo, sql
from psycopg_pool import ConnectionPool
from pgvector.psycopg import register_vector

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:Leihen2000.@192.168.0.106:5432/pgvector-demo",
)

ADMIN_DATABASE = "postgres"  # 维护库，建库时必须连它
_pool: ConnectionPool | None = None


# ---------- 第一层：确保数据库存在 ----------

def _params() -> dict[str, Any]:
    """把连接串拆成参数字典，便于替换 dbname。"""
    return {
        key: value
        for key, value in conninfo.conninfo_to_dict(DATABASE_URL).items()
        if value is not None
    }


def database_name() -> str:
    """从 DATABASE_URL 里取目标库名。"""
    params = _params()
    return str(params.get("dbname") or params.get("user") or "pgvector_demo")


def admin_conninfo() -> str:
    """把 DATABASE_URL 的库名换成 postgres 维护库。"""
    params = _params()
    params["dbname"] = ADMIN_DATABASE
    return conninfo.make_conninfo(**params)


def ensure_database() -> None:
    """目标库不存在时创建它。

    人话：CREATE DATABASE 不能在事务里执行，也不能"连着目标库创建它自己"，
    所以必须单独连到 postgres 维护库、开 autocommit 执行。
    需要账号具备 CREATEDB 权限（官方 docker 镜像里默认的 postgres 用户有）。
    """
    dbname = database_name()
    if dbname == ADMIN_DATABASE:
        return
    with psycopg.connect(admin_conninfo(), autocommit=True) as conn:
        exists = conn.execute(
            "SELECT 1 FROM pg_database WHERE datname = %s", (dbname,)
        ).fetchone()
        if exists:
            return
        # 库名是标识符，不能参数化，用 sql.Identifier 安全引用
        conn.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(dbname)))


# ---------- 第二层：连接池与类型注册 ----------

def _configure(conn: psycopg.Connection) -> None:
    # 人话：告诉驱动如何把 Python 的 Vector 翻译成 PG 的 vector 类型
    register_vector(conn)


def get_pool() -> ConnectionPool:
    """懒加载连接池；configure 会在每条新连接上执行。"""
    global _pool
    if _pool is None:
        _pool = ConnectionPool(
            conninfo=DATABASE_URL,
            min_size=1,
            max_size=8,
            configure=_configure,
            open=True,
        )
    return _pool


@contextmanager
def connection() -> Iterator[psycopg.Connection]:
    """借一条连接；正常退出自动提交，抛异常自动回滚。"""
    with get_pool().connection() as conn:
        yield conn


def _contains_sql(chunk: str) -> bool:
    """过滤掉只有注释的分片，避免执行空语句。"""
    return any(
        line.strip() and not line.strip().startswith("--")
        for line in chunk.splitlines()
    )


def init_schema() -> None:
    """完整初始化：确保数据库 → 建扩展 / 表 / 索引。

    人话：建表阶段故意用一条"裸连接"而不是连接池。
    因为连接池的 configure 会调用 register_vector，而它要求 vector 类型已经存在；
    全新数据库上扩展还没建，先用池就会陷入"先有鸡还是先有蛋"的报错。
    """
    ensure_database()  # ① 实例里先有库

    # ② 连进目标库，按分号拆分 schema.sql 逐条执行（单条语句协议更稳）
    schema = Path(__file__).with_name("schema.sql").read_text(encoding="utf-8")
    statements = [
        chunk.strip()
        for chunk in schema.split(";")
        if chunk.strip() and _contains_sql(chunk)
    ]
    with psycopg.connect(DATABASE_URL) as conn:  # 整个建表过程在一个事务里
        for statement in statements:
            conn.execute(statement)


def close_pool() -> None:
    """服务退出时归还全部连接。"""
    global _pool
    if _pool is not None:
        _pool.close()
        _pool = None
