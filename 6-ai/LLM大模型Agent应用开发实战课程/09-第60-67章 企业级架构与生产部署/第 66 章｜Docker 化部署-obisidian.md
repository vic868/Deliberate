---
title: "第 66 章｜Docker 化部署"
chapter: "66"
source: "第 66 章｜Docker 化部署.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - 企业级
  - docker
  - 部署
---

# 第 66 章｜Docker 化部署

> [!abstract] 本章重点
>
> - ==把环境和代码一起打包，换机器也能一样地跑== — 依赖版本、系统库、启动命令都写进镜像。
> - ==几个文件各司其职：requirements / .dockerignore / .env.example / Dockerfile / compose== — 少一个，部署时就会踩一次坑。
> - ==多服务编排：app + PostgreSQL + Redis== — 服务间用服务名通信，端口和卷提前规划。
> - ==健康检查与启动报告便于排障== — 容器起来了不等于服务可用。
> - ==密钥走环境变量，不进镜像== — 镜像会被分发，写死等于泄露。

> [!note] 大白话
>
> - **docker compose**：一条命令把多个容器按依赖关系一起拉起来。

> [!info] 导航与来源
> - 原始讲义：[[第 66 章｜Docker 化部署|打开原始讲义]]
> - [[第 65 章｜AI 应用性能优化|上一章｜第 65 章]]
> - `第 67 章｜CI | CD 与生产部署.md`
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#Docker 化部署]]
- [[#二、本章一句话结论]]
- [[#三、为什么 AI Agent 项目必须 Docker 化]]
- [[#四、本章最终效果]]
- [[#五、企业级 AI Agent Docker 架构]]
- [[#六、本章项目结构]]
- [[#七、Docker 化部署包含哪些东西]]
- [[#八、准备 requirements.txt]]
- [[#九、编写 .dockerignore]]
- [[#十、编写 .env.example]]
- [[#十一、编写配置文件 config.py]]
- [[#十二、编写健康检查模块]]
- [[#十三、编写健康检查 API]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

上一章我们讲了：

```text
第 65 章｜AI 应用性能优化
```

到这里，企业级 AI Agent 平台已经具备：

```text
1. 整体架构
2. 权限体系
3. 限流与成本控制
4. 安全防护
5. 可观测性
6. 性能优化
```

接下来就进入真正部署阶段：

## Docker 化部署
这一章要解决的是：

```text
本地能跑的 FastAPI AI Agent 项目，怎么打包成镜像？
PostgreSQL、Redis、pgvector 怎么一起启动？
环境变量怎么管理？
健康检查怎么做？
Nginx 怎么反向代理？
日志和数据怎么持久化？
下载代码后怎么一条命令跑起来？
```

FastAPI 官方部署文档推荐在容器里运行 FastAPI 应用，并展示了基于 Dockerfile 构建镜像、运行 Uvicorn 服务的方式；Uvicorn 官方 Docker 文档也给出了容器里用 `uvicorn main:app --host 0.0.0.0 --port 8000` 启动 ASGI 应用的示例。

---

## 二、本章一句话结论
一句话：

```bash
Docker 化部署，就是把 AI Agent 项目的运行环境、依赖、配置、数据库、缓存、反向代理和启动方式全部标准化，让项目可以在任何机器上一键启动。
```

口语化一点：

```bash
本地开发的时候，你可以手动装 Python、PostgreSQL、Redis、pgvector。

但是交付给别人、部署到服务器、给学员下载运行的时候，不能让别人一步一步手装。

企业级项目要做到：
clone 下来，
配置 .env，
docker compose up -d，
直接访问 /docs。
```

---

## 三、为什么 AI Agent 项目必须 Docker 化
AI Agent 项目比普通 FastAPI 项目依赖更多。

普通项目可能只需要：

```text
FastAPI
PostgreSQL
Redis
```

AI Agent 项目可能还需要：

```text
1. FastAPI API 服务
2. PostgreSQL 业务数据库
3. pgvector 向量扩展
4. Redis 缓存 / 限流 / 会话
5. Nginx 反向代理
6. Object Storage 或本地文件卷
7. Worker 异步任务
8. 环境变量
9. 日志目录
10. 健康检查
```

如果不用 Docker，部署成本会很高：

```text
Python 版本不一致
依赖版本不一致
PostgreSQL 插件装不上
Redis 没启动
环境变量缺失
路径不一致
服务启动顺序不稳定
```

Docker 化以后，这些问题会收敛成：

```text
镜像
Compose
环境变量
数据卷
网络
健康检查
```

---

## 四、本章最终效果
最终我们要做到：

```bash
cd enterprise-ai-agent-platform
cp .env.example .env
docker compose up -d --build
```

然后打开：

```http
http://127.0.0.1:8000/docs
```

可以看到：

```text
FastAPI Swagger UI
AI Agent API
RAG API
MCP API
Permission API
Cost API
Security API
Observability API
Performance API
Health Check
```

查看服务：

```bash
docker compose ps
```

查看日志：

```bash
docker compose logs -f api
```

进入数据库：

```bash
docker compose exec postgres psql -U agent_user -d agent_db
```

---

## 五、企业级 AI Agent Docker 架构
```http
┌──────────────────────────────────────────────┐
│                 Browser                      │
│        http://127.0.0.1:8000/docs             │
└─────────────────────┬────────────────────────┘
                      │
┌─────────────────────▼────────────────────────┐
│                  Nginx                       │
│        Reverse Proxy / Static / TLS           │
└─────────────────────┬────────────────────────┘
                      │
┌─────────────────────▼────────────────────────┐
│                 FastAPI API                  │
│       Uvicorn / AI Agent / RAG / MCP          │
└──────────────┬─────────────────┬─────────────┘
               │                 │
┌──────────────▼───────┐ ┌───────▼─────────────┐
│ PostgreSQL + pgvector│ │        Redis         │
│ Business DB / Vector │ │ Cache / Rate Limit   │
└──────────────────────┘ └─────────────────────┘
```

Docker Compose 的服务定义以 `services` 作为顶层元素，不同服务可以通过同一个 Compose 项目的网络互相访问；Compose 官方也说明，服务可以通过服务名互相引用，例如应用服务可以通过 `postgres` 或 `redis` 作为主机名访问对应容器。

---

## 六、本章项目结构
本章新增部署相关文件：

```text
enterprise-ai-agent-platform/
├── app/
│   ├── main.py
│   ├── core/
│   │   ├── config.py
│   │   └── health.py
│   └── api/
│       └── v1/
│           └── docker_deploy.py
│
├── deploy/
│   ├── nginx/
│   │   └── default.conf
│   ├── postgres/
│   │   └── init.sql
│   └── scripts/
│       └── docker-healthcheck.py
│
├── logs/
│   └── .gitkeep
│
├── storage/
│   └── .gitkeep
│
├── Dockerfile
├── docker-compose.yml
├── docker-compose.prod.yml
├── .dockerignore
├── .env.example
├── requirements.txt
└── Makefile
```

---

## 七、Docker 化部署包含哪些东西
本章要完成：

```text
1. 编写 requirements.txt
2. 编写 Dockerfile
3. 编写 .dockerignore
4. 编写 .env.example
5. 编写 docker-compose.yml
6. 编写 PostgreSQL 初始化 SQL
7. 配置 pgvector
8. 配置 Redis
9. 配置 Nginx
10. 配置 Health Check
11. 配置日志和存储目录
12. 配置生产 compose 覆盖文件
13. 编写 Makefile
14. 编写 FastAPI 健康检查接口
15. 编写启动和排查命令
```

---

## 八、准备 requirements.txt
打开：

```text
requirements.txt
```

写入：

```text
fastapi==0.115.6
uvicorn[standard]==0.34.0
pydantic==2.10.4
pydantic-settings==2.7.1

sqlalchemy==2.0.36
asyncpg==0.30.0
psycopg[binary]==3.2.3
alembic==1.14.0

redis==5.2.1
python-dotenv==1.0.1
httpx==0.28.1

orjson==3.10.12
python-multipart==0.0.20
```

说明：

```text
fastapi：API 框架
uvicorn：ASGI Server
pydantic-settings：环境变量配置
sqlalchemy / asyncpg：数据库访问
psycopg：同步数据库工具和健康检查
alembic：数据库迁移
redis：缓存、限流、会话
httpx：调用外部模型、MCP、工具服务
orjson：更快 JSON 序列化
python-multipart：文件上传
```

---

## 九、编写 .dockerignore
打开：

```text
.dockerignore
```

写入：

```bash
.git
.gitignore

__pycache__
*.pyc
*.pyo
*.pyd
.pytest_cache
.mypy_cache
.ruff_cache

.venv
venv
env

.env
.env.*
!.env.example

logs/*
!logs/.gitkeep

storage/*
!storage/.gitkeep

node_modules
dist
build

.DS_Store
.idea
.vscode

*.sqlite3
*.db
```

为什么要写 `.dockerignore`？

```bash
1. 减少镜像构建上下文
2. 避免把 .env 打进镜像
3. 避免把日志、缓存、虚拟环境打进镜像
4. 提升 docker build 速度
```

---

## 十、编写 .env.example
打开：

```text
.env.example
```

写入：

```text
APP_NAME=Enterprise AI Agent Platform
APP_ENV=development
APP_DEBUG=true
APP_HOST=0.0.0.0
APP_PORT=8000

LOG_LEVEL=INFO

POSTGRES_HOST=postgres
POSTGRES_PORT=5432
POSTGRES_DB=agent_db
POSTGRES_USER=agent_user
POSTGRES_PASSWORD=agent_password

DATABASE_URL=postgresql+asyncpg://agent_user:agent_password@postgres:5432/agent_db
SYNC_DATABASE_URL=postgresql+psycopg://agent_user:agent_password@postgres:5432/agent_db

REDIS_HOST=redis
REDIS_PORT=6379
REDIS_DB=0
REDIS_URL=redis://redis:6379/0

STORAGE_DIR=/app/storage
LOG_DIR=/app/logs

OPENAI_API_KEY=
ANTHROPIC_API_KEY=
DEEPSEEK_API_KEY=

DEFAULT_LLM_PROVIDER=demo
DEFAULT_LLM_MODEL=demo-fast-model
```

注意：

```bash
容器内部访问 PostgreSQL，不要写 localhost。
要写 docker compose 里的服务名 postgres。
Redis 也是一样，写 redis。
```

---

## 十一、编写配置文件 config.py
创建：

```text
app/core/config.py
```

写入：

```python
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Enterprise AI Agent Platform"
    app_env: str = "development"
    app_debug: bool = True
    app_host: str = "0.0.0.0"
    app_port: int = 8000

    log_level: str = "INFO"

    postgres_host: str = "postgres"
    postgres_port: int = 5432
    postgres_db: str = "agent_db"
    postgres_user: str = "agent_user"
    postgres_password: str = "agent_password"

    database_url: str = (
        "postgresql+asyncpg://agent_user:agent_password@postgres:5432/agent_db"
    )
    sync_database_url: str = (
        "postgresql+psycopg://agent_user:agent_password@postgres:5432/agent_db"
    )

    redis_host: str = "redis"
    redis_port: int = 6379
    redis_db: int = 0
    redis_url: str = "redis://redis:6379/0"

    storage_dir: str = "/app/storage"
    log_dir: str = "/app/logs"

    openai_api_key: str = ""
    anthropic_api_key: str = ""
    deepseek_api_key: str = ""

    default_llm_provider: str = "demo"
    default_llm_model: str = "demo-fast-model"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
```

---

## 十二、编写健康检查模块
创建：

```text
app/core/health.py
```

写入：

```python
import redis
import psycopg

from app.core.config import get_settings


def check_database() -> dict:
    settings = get_settings()

    try:
        with psycopg.connect(
            settings.sync_database_url,
            connect_timeout=3,
        ) as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 1")
                result = cur.fetchone()

        return {
            "status": "ok",
            "result": result[0],
        }
    except Exception as exc:
        return {
            "status": "error",
            "error": str(exc),
        }


def check_redis() -> dict:
    settings = get_settings()

    try:
        client = redis.Redis.from_url(
            settings.redis_url,
            socket_connect_timeout=3,
            socket_timeout=3,
        )
        pong = client.ping()

        return {
            "status": "ok" if pong else "error",
        }
    except Exception as exc:
        return {
            "status": "error",
            "error": str(exc),
        }


def build_health_report() -> dict:
    db = check_database()
    cache = check_redis()

    healthy = (
        db["status"] == "ok"
        and cache["status"] == "ok"
    )

    return {
        "status": "ok" if healthy else "error",
        "database": db,
        "redis": cache,
    }
```

---

## 十三、编写健康检查 API
创建：

```text
app/api/v1/docker_deploy.py
```

写入：

```python
from fastapi import APIRouter

from app.core.config import get_settings
from app.core.health import build_health_report
from app.schemas.response import ApiResponse


router = APIRouter()


@router.get(
    "/docker-deploy/health",
    response_model=ApiResponse[dict],
)
async def health() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=build_health_report()
    )


@router.get(
    "/docker-deploy/config",
    response_model=ApiResponse[dict],
)
async def config() -> ApiResponse[dict]:
    settings = get_settings()

    return ApiResponse[dict](
        data={
            "app_name": settings.app_name,
            "app_env": settings.app_env,
            "app_debug": settings.app_debug,
            "postgres_host": settings.postgres_host,
            "postgres_port": settings.postgres_port,
            "postgres_db": settings.postgres_db,
            "redis_host": settings.redis_host,
            "redis_port": settings.redis_port,
            "default_llm_provider": settings.default_llm_provider,
            "default_llm_model": settings.default_llm_model,
        }
    )
```

注册：

```python
from app.api.v1.docker_deploy import router as docker_deploy_router

api_router.include_router(
    docker_deploy_router,
    tags=["Docker Deploy"],
)
```

---

## 十四、编写 Dockerfile
打开：

```text
Dockerfile
```

写入：

```dockerfile
FROM python:3.12-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PIP_NO_CACHE_DIR=1

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        curl \
        netcat-openbsd \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

RUN pip install --upgrade pip \
    && pip install -r requirements.txt

COPY app ./app
COPY deploy ./deploy

RUN mkdir -p /app/logs /app/storage

RUN adduser --disabled-password --gecos "" appuser \
    && chown -R appuser:appuser /app

USER appuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD python /app/deploy/scripts/docker-healthcheck.py || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

说明：

```bash
python:3.12-slim：基础镜像
WORKDIR /app：容器工作目录
COPY requirements.txt：先复制依赖文件，利用 Docker 层缓存
pip install：安装依赖
COPY app ./app：复制业务代码
USER appuser：使用非 root 用户运行
HEALTHCHECK：容器健康检查
CMD：启动 FastAPI
```

Uvicorn 官方 Docker 文档建议生产容器中创建非 root 用户运行应用；FastAPI 官方 Docker 文档也强调合理组织 Dockerfile 层，先复制依赖文件再安装依赖，可以利用 Docker 构建缓存。

---

## 十五、编写容器健康检查脚本
创建：

```text
deploy/scripts/docker-healthcheck.py
```

写入：

```python
import os
import sys
import urllib.request


host = os.getenv("APP_HOST", "127.0.0.1")
port = os.getenv("APP_PORT", "8000")

# 容器内部检查自己时，使用 127.0.0.1 更稳。
url = f"http://127.0.0.1:{port}/api/v1/docker-deploy/health"

try:
    with urllib.request.urlopen(url, timeout=3) as response:
        if response.status != 200:
            sys.exit(1)

        body = response.read().decode("utf-8")

        if '"status":"ok"' not in body and '"status": "ok"' not in body:
            sys.exit(1)

        sys.exit(0)
except Exception:
    sys.exit(1)
```

---

## 十六、编写 PostgreSQL 初始化 SQL
创建：

```text
deploy/postgres/init.sql
```

写入：

```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS docker_deploy_health (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

INSERT INTO docker_deploy_health (name)
VALUES ('docker_init_ok')
ON CONFLICT DO NOTHING;
```

说明：

```text
CREATE EXTENSION vector 用来启用 pgvector。
docker_deploy_health 用来确认 init.sql 是否执行成功。
```

pgvector 官方仓库说明，pgvector 可以通过 Docker 安装，并提供了按 PostgreSQL 版本区分的镜像标签；当前可用示例包括 `pg16-trixie`、`0.8.6-pg16-trixie` 等。

---

## 十七、pgvector 镜像标签注意事项

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

很多同学会写：

```yaml
image: pgvector/pgvector:pg16-alpine
```

然后报错：

```text
manifest for pgvector/pgvector:pg16-alpine not found
```

更稳的写法是使用当前存在的 tag，例如：

```yaml
image: pgvector/pgvector:0.8.6-pg16-bookworm
```

或者：

```yaml
image: pgvector/pgvector:0.8.6-pg16-trixie
```

Docker Hub 的 pgvector 标签页显示了 `0.8.6-pg16-bookworm` 和 `0.8.6-pg16-trixie` 等标签；所以课程里不要随手写一个不存在的 `pg16-alpine`。

---

## 十八、编写 docker-compose.yml
打开：

```text
docker-compose.yml
```

写入：

```yaml
services:
  api:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: ai-agent-api
    env_file:
      - .env
    ports:
      - "${APP_PORT:-8000}:8000"
    volumes:
      - ./logs:/app/logs
      - ./storage:/app/storage
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    networks:
      - ai-agent-network
    restart: unless-stopped

  postgres:
    image: pgvector/pgvector:0.8.6-pg16-bookworm
    container_name: ai-agent-postgres
    environment:
      POSTGRES_DB: ${POSTGRES_DB:-agent_db}
      POSTGRES_USER: ${POSTGRES_USER:-agent_user}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-agent_password}
    ports:
      - "5432:5432"
    volumes:
      - postgres-data:/var/lib/postgresql/data
      - ./deploy/postgres/init.sql:/docker-entrypoint-initdb.d/01-init.sql:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-agent_user} -d ${POSTGRES_DB:-agent_db}"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - ai-agent-network
    restart: unless-stopped

  redis:
    image: redis:7.4-alpine
    container_name: ai-agent-redis
    ports:
      - "6379:6379"
    command: ["redis-server", "--appendonly", "yes"]
    volumes:
      - redis-data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - ai-agent-network
    restart: unless-stopped

  nginx:
    image: nginx:1.27-alpine
    container_name: ai-agent-nginx
    ports:
      - "8080:80"
    volumes:
      - ./deploy/nginx/default.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:
      api:
        condition: service_healthy
    networks:
      - ai-agent-network
    restart: unless-stopped

volumes:
  postgres-data:
  redis-data:

networks:
  ai-agent-network:
    driver: bridge
```

Docker Compose 官方文档说明，`depends_on` 可以控制服务启动和关闭顺序；当依赖配置为 `condition: service_healthy` 时，Compose 会等待依赖服务的 healthcheck 通过后再创建依赖它的服务。

---

## 十九、docker-compose.yml 讲解
### 1. api 服务
```yaml
api:
  build:
    context: .
    dockerfile: Dockerfile
```

表示：

```text
从当前目录构建 FastAPI 镜像。
```

---

### 2. env_file
```yaml
env_file:
  - .env
```

表示：

```text
容器启动时读取 .env 文件里的环境变量。
```

---

### 3. volumes
```yaml
volumes:
  - ./logs:/app/logs
  - ./storage:/app/storage
```

表示：

```text
容器里的日志和文件存储映射到宿主机。
容器删除后，日志和上传文件还在。
```

---

### 4. depends_on + service_healthy
```yaml
depends_on:
  postgres:
    condition: service_healthy
  redis:
    condition: service_healthy
```

表示：

```text
PostgreSQL 和 Redis 健康后，api 再启动。
```

---

### 5. networks
```yaml
networks:
  - ai-agent-network
```

表示：

```bash
api、postgres、redis、nginx 在同一个 Docker 网络里。
api 可以用 postgres:5432 访问数据库，用 redis:6379 访问 Redis。
```

---

## 二十、编写 Nginx 配置
创建：

```text
deploy/nginx/default.conf
```

写入：

```nginx
server {
    listen 80;
    server_name _;

    client_max_body_size 50m;

    access_log /var/log/nginx/access.log;
    error_log  /var/log/nginx/error.log;

    location / {
        proxy_pass http://api:8000;

        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
    }

    location /api/v1/chat/stream {
        proxy_pass http://api:8000;

        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_buffering off;
        proxy_cache off;

        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }

    location /api/v1/ai-performance {
        proxy_pass http://api:8000;

        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_buffering off;
    }
}
```

注意：

```text
AI 流式输出接口要关闭 proxy_buffering。
否则 SSE 可能会被 Nginx 缓冲，前端收不到实时 token。
```

---

## 二十一、编写生产 compose 覆盖文件
打开：

```text
docker-compose.prod.yml
```

写入：

```yaml
services:
  api:
    command:
      [
        "uvicorn",
        "app.main:app",
        "--host",
        "0.0.0.0",
        "--port",
        "8000",
        "--workers",
        "2"
      ]
    environment:
      APP_ENV: production
      APP_DEBUG: "false"
      LOG_LEVEL: INFO
    ports: []

  postgres:
    ports: []

  redis:
    ports: []

  nginx:
    ports:
      - "80:80"
```

生产启动：

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

说明：

```text
开发环境可以暴露 api、postgres、redis 端口，方便调试。
生产环境只暴露 nginx 的 80 端口。
```

---

## 二十二、编写 Makefile
打开：

```text
Makefile
```

写入：

```makefile
.PHONY: init build up down restart logs ps api-logs db-shell redis-shell health clean prod-up prod-down

init:
	cp .env.example .env
	mkdir -p logs storage

build:
	docker compose build

up:
	docker compose up -d --build

down:
	docker compose down

restart:
	docker compose restart

logs:
	docker compose logs -f

api-logs:
	docker compose logs -f api

ps:
	docker compose ps

db-shell:
	docker compose exec postgres psql -U agent_user -d agent_db

redis-shell:
	docker compose exec redis redis-cli

health:
	curl -s http://127.0.0.1:8000/api/v1/docker-deploy/health | python -m json.tool

nginx-health:
	curl -s http://127.0.0.1:8080/api/v1/docker-deploy/health | python -m json.tool

clean:
	docker compose down -v
	rm -rf logs/* storage/*

prod-up:
	docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build

prod-down:
	docker compose -f docker-compose.yml -f docker-compose.prod.yml down
```

使用：

```bash
make init
make up
make ps
make health
make api-logs
```

---

## 二十三、本地一键启动
第一次启动：

```bash
cp .env.example .env
mkdir -p logs storage
docker compose up -d --build
```

或者：

```bash
make init
make up
```

查看容器：

```bash
docker compose ps
```

期望看到：

```text
ai-agent-api        healthy
ai-agent-postgres   healthy
ai-agent-redis      healthy
ai-agent-nginx      running
```

访问：

```http
http://127.0.0.1:8000/docs
http://127.0.0.1:8080/docs
```

---

## 二十四、验证 PostgreSQL + pgvector
进入数据库：

```bash
docker compose exec postgres psql -U agent_user -d agent_db
```

执行：

```sql
SELECT extname, extversion
FROM pg_extension
WHERE extname = 'vector';
```

再执行：

```sql
SELECT * FROM docker_deploy_health;
```

能看到：

```text
vector
docker_init_ok
```

说明：

```text
PostgreSQL 启动成功。
pgvector 扩展启用成功。
init.sql 执行成功。
```

---

## 二十五、验证 Redis
执行：

```bash
docker compose exec redis redis-cli ping
```

期望：

```text
PONG
```

写入测试：

```bash
docker compose exec redis redis-cli set ai_agent_hello world
docker compose exec redis redis-cli get ai_agent_hello
```

---

## 二十六、验证 FastAPI
健康检查：

```bash
curl http://127.0.0.1:8000/api/v1/docker-deploy/health
```

期望：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "status": "ok",
    "database": {
      "status": "ok",
      "result": 1
    },
    "redis": {
      "status": "ok"
    }
  }
}
```

查看配置：

```bash
curl http://127.0.0.1:8000/api/v1/docker-deploy/config
```

---

## 二十七、验证 Nginx
通过 Nginx 访问：

```bash
curl http://127.0.0.1:8080/api/v1/docker-deploy/health
```

打开：

```http
http://127.0.0.1:8080/docs
```

说明：

```text
浏览器 -> Nginx -> FastAPI 链路正常。
```

---

## 二十八、常用 Docker 命令
### 查看服务
```bash
docker compose ps
```

### 查看日志
```bash
docker compose logs -f api
docker compose logs -f postgres
docker compose logs -f redis
docker compose logs -f nginx
```

### 重启服务
```bash
docker compose restart api
```

### 重新构建
```bash
docker compose up -d --build api
```

### 停止
```bash
docker compose down
```

### 删除数据卷
```bash
docker compose down -v
```

注意：

```text
down -v 会删除数据库和 Redis 数据卷。
生产环境慎用。
```

---

## 二十九、常见问题一：api 连不上 postgres
报错：

```text
connection refused
could not translate host name
```

排查：

```text
1. .env 里 POSTGRES_HOST 是否写成 postgres
2. DATABASE_URL 是否写成 postgres:5432
3. postgres 容器是否 healthy
4. api 和 postgres 是否在同一个 network
5. 是否误写成 localhost
```

错误：

```text
DATABASE_URL=postgresql+asyncpg://agent_user:agent_password@localhost:5432/agent_db
```

正确：

```text
DATABASE_URL=postgresql+asyncpg://agent_user:agent_password@postgres:5432/agent_db
```

---

## 三十、常见问题二：pgvector 镜像拉取失败
报错：

```text
manifest for pgvector/pgvector:pg16-alpine not found
```

解决：

```yaml
image: pgvector/pgvector:0.8.6-pg16-bookworm
```

或者：

```yaml
image: pgvector/pgvector:0.8.6-pg16-trixie
```

原因：

```text
你使用的 tag 不存在。
```

---

## 三十一、常见问题三：端口被占用
报错：

```text
Bind for 0.0.0.0:8000 failed: port is already allocated
```

排查：

```bash
lsof -i :8000
```

解决：

```text
APP_PORT=8010
```

或者修改：

```yaml
ports:
  - "8010:8000"
```

---

## 三十二、常见问题四：修改代码后没生效
开发环境可以重新构建：

```bash
docker compose up -d --build api
```

或者临时加开发 volume：

```yaml
volumes:
  - ./app:/app/app
```

但要注意：

```text
生产环境不要挂载源码目录。
生产环境应该重新构建镜像。
```

---

## 三十三、常见问题五：SSE 不流式返回
现象：

```text
前端等很久，最后一次性收到完整回答。
```

排查：

```bash
1. FastAPI 是否使用 StreamingResponse
2. 响应头是否是 text/event-stream
3. Nginx 是否关闭 proxy_buffering
4. 前端是否使用 EventSource 或 fetch reader
```

Nginx 配置：

```nginx
proxy_buffering off;
proxy_cache off;
```

---

## 三十四、生产环境建议
### 1. 不要在镜像里放 .env
```text
.env 只在部署环境提供。
不要 COPY .env 到镜像里。
```

---

### 2. 不要暴露数据库端口
生产环境：

```yaml
postgres:
  ports: []
redis:
  ports: []
```

只让内部服务访问。

---

### 3. 使用非 root 用户
Dockerfile 里：

```dockerfile
USER appuser
```

---

### 4. 日志输出到 stdout
容器最佳实践是：

```bash
应用日志输出到 stdout / stderr。
docker logs 或日志采集系统统一收集。
```

---

### 5. 加健康检查
至少检查：

```text
api
postgres
redis
```

---

### 6. 数据卷要备份
重要数据：

```text
postgres-data
redis-data
storage
```

都要有备份策略。

---

## 三十五、生产环境镜像优化
### 1. 利用 Docker 层缓存
把：

```dockerfile
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY app ./app
```

放在一起，而不是先复制全部代码。

原因：

```text
业务代码经常变，requirements 不一定变。
这样依赖层可以复用缓存。
```

---

### 2. 使用 slim 镜像
```dockerfile
FROM python:3.12-slim
```

减少镜像体积。

---

### 3. 清理 apt 缓存
```dockerfile
rm -rf /var/lib/apt/lists/*
```

---

### 4. 不安装无用依赖
```text
不要把测试工具、开发工具、node_modules 放进生产镜像。
```

---

## 三十六、生产环境部署链路
推荐流程：

```bash
1. 开发提交代码
2. CI 执行测试
3. 构建 Docker 镜像
4. 镜像推送到 Registry
5. 服务器拉取镜像
6. docker compose pull
7. docker compose up -d
8. 健康检查
9. Nginx 切流
10. 失败回滚
```

---

## 三十七、Docker 化后的 AI Agent 部署清单
上线前检查：

```text
1. Dockerfile 是否能构建成功
2. .dockerignore 是否排除 .env
3. docker-compose.yml 是否能一键启动
4. PostgreSQL 是否 healthy
5. pgvector 是否启用
6. Redis 是否 healthy
7. FastAPI /docs 是否可访问
8. Nginx 是否能反代
9. SSE 是否能流式输出
10. logs / storage 是否挂载
11. 生产环境是否只暴露 Nginx
12. 数据卷是否有备份策略
13. API Key 是否通过环境变量传入
14. healthcheck 是否可用
15. 容器是否非 root 运行
```

---

## 三十八、项目难点一：服务启动顺序
面试可以这样讲：

```bash
Docker 化部署时，第一个难点是服务启动顺序。

FastAPI 依赖 PostgreSQL 和 Redis，如果数据库还没 ready，API 启动时就会连接失败。所以我在 docker-compose 里给 PostgreSQL 和 Redis 配置 healthcheck，然后 API 通过 depends_on condition: service_healthy 等待依赖服务健康后再启动。

这比单纯 depends_on 更稳，因为 depends_on 只表示容器创建顺序，不代表服务已经可用。
```

---

## 三十九、项目难点二：容器网络
可以这样讲：

```bash
第二个难点是容器网络。

很多人本地连数据库习惯写 localhost，但在 Docker Compose 里，api 容器里的 localhost 指的是 api 自己，不是 postgres 容器。所以 DATABASE_URL 里必须写 postgres:5432，Redis 也要写 redis:6379。

我把服务都放到同一个 Docker network 里，服务之间通过 service name 互相访问。
```

---

## 四十、项目难点三：pgvector 初始化
可以这样讲：

```bash
第三个难点是 pgvector 初始化。

RAG 项目需要向量检索，所以 PostgreSQL 里必须启用 vector 扩展。我使用 pgvector 官方镜像，并在 docker-entrypoint-initdb.d 里挂载 init.sql，首次初始化数据库时执行 CREATE EXTENSION IF NOT EXISTS vector。

这样项目第一次 docker compose up 后，数据库就具备向量能力。
```

---

## 四十一、项目难点四：环境变量管理
可以这样讲：

```text
第四个难点是环境变量管理。

AI Agent 项目会有数据库地址、Redis 地址、模型 API Key、默认模型、日志目录等配置。我的做法是提供 .env.example 作为模板，真实 .env 不提交到 Git，也不打进镜像。容器启动时通过 env_file 注入环境变量。

这样可以避免密钥泄露，也方便不同环境使用不同配置。
```

---

## 四十二、项目难点五：SSE 和 Nginx
可以这样讲：

```text
第五个难点是 SSE 流式输出。

AI 应用通常需要 token 流式返回。如果通过 Nginx 反向代理，要关闭 proxy_buffering，否则 Nginx 可能会把流式内容缓冲起来，导致前端最后一次性收到完整回答。

所以我会给流式接口单独配置 proxy_buffering off、proxy_cache off，并把 proxy_read_timeout 调大。
```

---

## 四十三、简历亮点怎么写
```bash
AI Agent 平台 Docker 化部署：
负责企业级 AI Agent 平台容器化部署方案设计与落地，基于 Docker / Docker Compose 将 FastAPI API、PostgreSQL + pgvector、Redis、Nginx 等服务统一编排，实现本地和服务器环境的一键启动。

在工程实现上，编写生产可用 Dockerfile，采用 python:3.12-slim 基础镜像、非 root 用户运行、HEALTHCHECK 健康检查、.dockerignore 构建优化和环境变量注入。通过 docker-compose.yml 编排 api、postgres、redis、nginx 服务，使用 service_healthy 控制服务启动顺序，挂载 postgres-data、redis-data、logs、storage 等数据卷，保证数据库、缓存、日志和上传文件持久化。

针对 AI Agent 场景，集成 pgvector 初始化脚本支持 RAG 向量检索，配置 Redis 用于缓存、限流和会话状态，配置 Nginx 反向代理和 SSE 流式输出关闭 proxy_buffering，保证聊天流式响应实时返回。
```

---

## 四十四、面试回答：你怎么做 Docker 化部署
```bash
我会把企业级 AI Agent 平台拆成 api、postgres、redis、nginx 几个服务，用 Docker Compose 统一编排。

api 服务基于 python:3.12-slim 构建镜像，安装 FastAPI、Uvicorn、SQLAlchemy、Redis 等依赖，使用非 root 用户运行，并暴露 8000 端口。PostgreSQL 使用 pgvector 镜像，初始化时执行 CREATE EXTENSION vector，用于 RAG 向量检索。Redis 用于缓存、限流和会话状态。Nginx 负责反向代理 API，并对 SSE 流式接口关闭 proxy_buffering。

同时我会配置 .env.example 管理环境变量，配置 healthcheck 检查 api、postgres、redis 状态，配置 volumes 持久化数据库、Redis、日志和文件存储。最终做到 docker compose up -d --build 一键启动。
```

---

## 四十五、面试回答：Docker Compose 里为什么不能写 localhost
```bash
因为在 Docker Compose 里，每个服务都运行在自己的容器里。

api 容器里的 localhost 指的是 api 容器自己，不是宿主机，也不是 postgres 容器。所以 api 连接数据库时不能写 localhost:5432，而要写 docker-compose.yml 里的服务名 postgres:5432。

Redis 也是一样，要写 redis:6379。Compose 会把这些服务放到同一个网络里，服务名会自动解析到对应容器。
```

---

## 四十六、面试回答：怎么保证数据库 ready 后 API 再启动
```bash
我会给 PostgreSQL 配置 healthcheck，比如用 pg_isready 检查数据库是否可连接。Redis 用 redis-cli ping 检查。

然后 api 服务通过 depends_on 配置 condition: service_healthy，等待 postgres 和 redis 都健康以后再启动。这样比单纯 depends_on 更稳定，因为容器启动不代表服务已经 ready。
```

---

## 四十七、面试回答：RAG 项目怎么部署 pgvector
```bash
RAG 项目如果使用 PostgreSQL 做向量库，就需要 pgvector 扩展。

我会直接使用 pgvector 官方 Docker 镜像，比如 pgvector/pgvector:0.8.6-pg16-bookworm，然后把 init.sql 挂载到 /docker-entrypoint-initdb.d/，里面执行 CREATE EXTENSION IF NOT EXISTS vector。这样数据库首次初始化时就会自动启用 vector 扩展。

同时要注意 pgvector 镜像 tag 必须真实存在，不能随手写 pg16-alpine 这种可能不存在的 tag。
```

---

## 四十八、面试回答：AI 流式接口部署要注意什么

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

```text
AI 流式接口一般基于 SSE 或 WebSocket。通过 Nginx 反向代理时，要注意关闭缓冲。

如果 Nginx 开启 proxy_buffering，后端虽然在持续输出 token，但 Nginx 可能会先缓存，最后一次性返回给前端，用户就看不到流式效果。

所以我会给 SSE 接口单独配置 proxy_buffering off、proxy_cache off，并适当调大 proxy_read_timeout。
```

---

## 四十九、常见错误一：把 .env 打进镜像
错误：

```dockerfile
COPY . .
```

但 `.dockerignore` 没有排除 `.env`。

正确：

```text
.env
.env.*
!.env.example
```

---

## 五十、常见错误二：容器里使用 localhost 连接数据库
错误：

```text
DATABASE_URL=postgresql+asyncpg://agent_user:agent_password@localhost:5432/agent_db
```

正确：

```text
DATABASE_URL=postgresql+asyncpg://agent_user:agent_password@postgres:5432/agent_db
```

---

## 五十一、常见错误三：pgvector tag 写错

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```yaml
image: pgvector/pgvector:pg16-alpine
```

正确：

```yaml
image: pgvector/pgvector:0.8.6-pg16-bookworm
```

---

## 五十二、常见错误四：没有 healthcheck
错误：

```text
api 和 postgres 同时启动。
api 先起来，数据库没 ready，连接失败。
```

正确：

```yaml
depends_on:
  postgres:
    condition: service_healthy
```

---

## 五十三、常见错误五：Nginx 缓冲 SSE
错误：

```nginx
location /api/v1/chat/stream {
    proxy_pass http://api:8000;
}
```

正确：

```nginx
location /api/v1/chat/stream {
    proxy_pass http://api:8000;
    proxy_buffering off;
    proxy_cache off;
}
```

---

## 五十四、本章完整复习
这一章我们完成了：

```bash
1. 理解为什么 AI Agent 项目必须 Docker 化
2. 设计 Docker 部署总体架构
3. 设计 api / postgres / redis / nginx 服务
4. 编写 requirements.txt
5. 编写 .dockerignore
6. 编写 .env.example
7. 编写 Settings 配置类
8. 编写数据库健康检查
9. 编写 Redis 健康检查
10. 编写 FastAPI 健康检查接口
11. 编写 Dockerfile
12. 使用非 root 用户运行容器
13. 配置 Docker HEALTHCHECK
14. 编写 PostgreSQL init.sql
15. 启用 pgvector 扩展
16. 编写 docker-compose.yml
17. 配置 api 服务
18. 配置 PostgreSQL + pgvector
19. 配置 Redis
20. 配置 Nginx
21. 配置 volumes
22. 配置 networks
23. 配置 depends_on service_healthy
24. 编写 docker-compose.prod.yml
25. 编写 Makefile
26. 跑通一键启动
27. 验证 PostgreSQL
28. 验证 Redis
29. 验证 FastAPI
30. 验证 Nginx
31. 排查常见 Docker 问题
32. 设计生产部署建议
33. 总结 Docker 化部署面试话术
34. 准备简历亮点
35. 总结常见错误
```

---

## 五十五、课后任务一：跑通 Docker Compose
要求：

```bash
1. 执行 cp .env.example .env
2. 执行 docker compose up -d --build
3. 执行 docker compose ps
4. 确认 api、postgres、redis、nginx 正常
5. 打开 http://127.0.0.1:8000/docs
```

---

## 五十六、课后任务二：验证 pgvector
要求：

```sql
1. 进入 PostgreSQL 容器
2. 执行 SELECT extname FROM pg_extension WHERE extname='vector';
3. 确认 vector 扩展存在
4. 创建一张带 vector 字段的测试表
```

示例：

```sql
CREATE TABLE IF NOT EXISTS embedding_test (
    id BIGSERIAL PRIMARY KEY,
    content TEXT,
    embedding vector(3)
);

INSERT INTO embedding_test (content, embedding)
VALUES ('hello', '[0.1,0.2,0.3]');

SELECT * FROM embedding_test;
```

---

## 五十七、课后任务三：验证 Redis
要求：

```bash
1. docker compose exec redis redis-cli ping
2. 写入一个 key
3. 读取这个 key
4. 删除这个 key
```

---

## 五十八、课后任务四：验证健康检查
要求：

```bash
1. curl /api/v1/docker-deploy/health
2. 停掉 Redis
3. 再次 curl health
4. 查看 health 状态变化
5. 重启 Redis
```

---

## 五十九、课后任务五：验证 Nginx 反向代理
要求：

```bash
1. 打开 http://127.0.0.1:8080/docs
2. curl http://127.0.0.1:8080/api/v1/docker-deploy/health
3. 查看 nginx 日志
4. 理解 browser -> nginx -> api 的链路
```

---

## 六十、课后任务六：模拟端口冲突
要求：

```bash
1. 本地启动一个占用 8000 的服务
2. 再启动 docker compose
3. 观察报错
4. 修改 APP_PORT=8010
5. 重新启动
```

---

## 六十一、课后任务七：生产环境启动
要求：

```bash
1. 执行 docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
2. 确认只有 nginx 暴露 80
3. 确认 postgres / redis 未暴露到宿主机
4. 通过 nginx 访问 /docs
```

---

## 六十二、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 66 章我们就讲完了。

这一章正式进入生产部署阶段：

## Docker 化部署
大家要记住：

```bash
Docker 化部署的目标，不是单纯写一个 Dockerfile。
而是把 FastAPI、PostgreSQL、pgvector、Redis、Nginx、环境变量、健康检查、日志、存储和启动方式统一标准化。
```

一个企业级 AI Agent 项目，至少要包含：

```text
api 服务
postgres 服务
pgvector 扩展
redis 服务
nginx 服务
.env 配置
volumes 数据卷
networks 网络
healthcheck 健康检查
Makefile 一键命令
```

面试里你可以这样总结：

```bash
我做 AI Agent 平台 Docker 化部署时，会用 Docker Compose 编排 api、postgres、redis、nginx。api 基于 python:3.12-slim 构建镜像，使用非 root 用户运行，并配置健康检查；postgres 使用 pgvector 镜像并通过 init.sql 启用 vector 扩展；redis 用于缓存、限流和会话；nginx 做反向代理，并对 SSE 流式接口关闭 proxy_buffering。服务之间通过 Compose network 使用服务名访问，比如 api 连接 postgres:5432 和 redis:6379。最终做到 docker compose up -d --build 一键启动。
```

==这就是 Docker 化部署的核心。==

---

---

> [!success] 一句话带走
> ==Docker 化不是写个 Dockerfile，而是把配置、依赖、密钥和多服务关系一次说清。==

> [!quote] 关于本文档
> 由原始讲义 `第 66 章｜Docker 化部署.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
