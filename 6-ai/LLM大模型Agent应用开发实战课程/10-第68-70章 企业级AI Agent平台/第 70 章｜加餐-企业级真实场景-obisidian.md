---
title: "第 70 章补充｜企业级真实场景运行手册"
chapter: "70"
source: "第 70 章｜加餐-企业级真实场景.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - 企业级
  - 实战手册
  - 业务数据
---

# 第 70 章补充｜企业级真实场景运行手册

> [!abstract] 本章重点
>
> - ==用一份真实业务规则（售后退款政策）当数据跑通项目== — 比造数据更能暴露权限、检索和工具设计问题。
> - ==按运行手册一步步启动与验证== — 先看 Demo 数据，再走 Chat、RAG、Tool 各条链路。
> - ==加餐重点在「怎么把真实业务接进 Agent」== — 文档怎么进知识库、接口怎么暴露成工具。

> [!note] 大白话
>
> - **运行手册**：把启动命令、示例数据、验证步骤按顺序写成的一份操作清单。

> [!info] 导航与来源
> - 原始讲义：[[第 70 章｜加餐-企业级真实场景|打开原始讲义]]
> - [[第 69 章｜企业级 AI Agent 平台架构设计|上一章｜第 69 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#项目项目]]
- [[#企业级真实 AI Agent 实战项目运行手册]]

代码

[enterprise_ai_agent_platform_real.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605894381-a47da125-7bae-436b-ab00-a3a8c3dcb53e.zip)

## 项目项目
我做了基础验证：

```bash
python -m compileall -q backend/app backend/scripts mcp_servers
cd backend
python scripts/smoke_test.py
```

这个项目包含：

```bash
前端后台：Vue3 + TypeScript + Vite + Pinia + Element Plus
后端服务：FastAPI + SQLAlchemy Async
真实登录：JWT + 密码 Hash + 当前用户接口
真实数据库：PostgreSQL
真实向量库：Qdrant
缓存：Redis
真实模型网关：DeepSeek / Ollama
本地模型：支持 Ollama qwen3.5:0.8b
向量模型：Qwen3-Embedding，可配置 Qwen3-Embedding-0.6B / 4B / 8B 或云端兼容模型
文件上传：Markdown / TXT / PDF / DOCX 解析入口
RAG：文件解析、切分、Embedding、写入 Qdrant、召回测试
Tool：企业业务工具注册与调用
MCP：内置订单 MCP Server 示例 + 后端 MCP Gateway
工作流编排：Agent Workflow Engine
权限：用户、角色、权限点、资源鉴权基础
成本：LLM Token、模型成本、Agent Run 成本统计
可观测：Trace Span、RAG / Tool / MCP / LLM / Cost 链路记录
真实部署：Docker Compose + Nginx + PostgreSQL + Qdrant + Redis + Backend + Frontend
```

DeepSeek API 采用 OpenAI-compatible Chat Completions 接入方式；Ollama 使用 `/api/chat` 本地模型接口；Embedding 部分支持 Qwen3-Embedding 系列或兼容 Embeddings API；MCP 部分包含标准 MCP Server 示例，平台侧通过 MCP Gateway 统一调用和治理。

运行方式：

```bash
unzip enterprise_ai_agent_platform_real.zip
cd enterprise_ai_agent_platform_real

cp .env.example .env
docker compose up -d --build
```

访问：

```http
前端后台：http://127.0.0.1:5173
后端文档：http://127.0.0.1:8000/docs
Nginx 入口：http://127.0.0.1
Qdrant 控制台：http://127.0.0.1:6333/dashboard
```

默认账号：

```text
admin@example.com
admin123456
```

模型配置重点：

```http
LLM_PROVIDER=deepseek
DEEPSEEK_API_KEY=你的 DeepSeek Key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
```

本地 Ollama：

```http
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://host.docker.internal:11434
OLLAMA_MODEL=qwen3.5:0.8b
```

先在本机执行：

```text
ollama pull qwen3.5:0.8b
```

不同机器的 Ollama 模型 tag 可能不同，项目里可以通过 `OLLAMA_MODEL` 改成你本机实际模型名。Ollama 官方 API 文档说明模型名遵循 `model:tag` 格式，并通过本地 HTTP API 生成聊天回复和 embedding。

Qwen3-Embedding：

```http
EMBEDDING_PROVIDER=qwen
QWEN_EMBEDDING_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
QWEN_EMBEDDING_API_KEY=你的 Key
QWEN_EMBEDDING_MODEL=Qwen3-Embedding-0.6B
QWEN_EMBEDDING_DIM=1024
```

没有 Embedding Key 时，先用：

```text
EMBEDDING_PROVIDER=hash
```

这样项目可以先跑通完整流程；接入真实 Qwen3-Embedding（可以切换其他的向量库） 后，就会写入真实向量到 Qdrant。





## 企业级真实 AI Agent 实战项目运行手册
> 项目包：`enterprise_ai_agent_platform_real.zip`  
项目定位：真实企业级 AI Agent 平台生产版雏形  
技术栈：Vue3 + TypeScript + Vite + Element Plus + FastAPI + PostgreSQL + Redis + Qdrant + DeepSeek / Ollama + Qwen Embedding + MCP
>

---

### 1. 项目能力
这个项目不是教学版内存 Demo，而是一套真实企业级 AI Agent 平台雏形，包含：

```latex
前端后台：Vue3 + TypeScript + Vite + Element Plus
后端服务：FastAPI + SQLAlchemy Async + JWT 登录 + RBAC
真实数据库：PostgreSQL
真实向量库：Qdrant
缓存基础设施：Redis
真实模型网关：DeepSeek API / Ollama 本地模型
本地模型：支持 Ollama qwen3.5:0.8b，可通过环境变量改模型名
向量模型：支持 Qwen3-Embedding 兼容 Embeddings API，也支持 Hash Embedding 回退
文件上传：Markdown / TXT / PDF / DOCX 基础解析
RAG：文档解析、Chunk 切分、Embedding、写入 Qdrant、召回测试
Tool：企业业务工具注册与调用，内置 query_order 示例
MCP：内置订单 MCP Server 示例，后端通过 MCP Gateway 调用
工作流：Agent Workflow Engine 串联 RAG、Tool、MCP、LLM、Trace、Cost
成本：记录输入 Token、输出 Token、模型成本、Agent Run 成本
可观测：Trace Span 记录 RAG / Tool / MCP / LLM / Cost 链路
部署：Docker Compose 编排 Nginx、Frontend、Backend、PostgreSQL、Redis、Qdrant
```

---

### 2. 环境要求
推荐环境：

```bash
Docker Desktop / Docker Engine
Docker Compose Plugin
Node.js 20+       # 本地启动前端时需要
Python 3.12+      # 本地启动后端时需要
```

只用 Docker 启动时，宿主机不需要安装 Python 和 Node。

使用 Ollama 本地模型时，需要提前安装 Ollama，并拉取模型：

```bash
ollama pull qwen3.5:0.8b
ollama list
```

如果本机模型名不是 `qwen3.5:0.8b`，把 `.env` 里的 `OLLAMA_MODEL` 改成本机实际模型名。

---

### 3. 解压项目
```bash
unzip enterprise_ai_agent_platform_real.zip
cd enterprise_ai_agent_platform_real
```

项目结构：

```latex
backend/              FastAPI 后端
frontend/             Vue3 管理后台
mcp_servers/          MCP Server 示例
deploy/nginx/         Nginx 配置
.env.example          环境变量模板
docker-compose.yml    一键启动配置
Makefile              常用命令
README.md             项目说明
```

---

### 4. Docker Compose 一键启动
复制环境变量：

```bash
cp .env.example .env
```

启动：

```bash
docker compose up -d --build
```

查看容器：

```bash
docker compose ps
```

正常会看到：

```latex
enterprise-ai-backend
enterprise-ai-frontend
enterprise-ai-postgres
enterprise-ai-redis
enterprise-ai-qdrant
enterprise-ai-nginx
```

访问地址：

```latex
前端后台：http://127.0.0.1:5173
后端文档：http://127.0.0.1:8000/docs
Nginx 入口：http://127.0.0.1
Qdrant 控制台：http://127.0.0.1:6333/dashboard
```

默认账号：

```latex
admin@example.com
admin123456
```

后端启动时会自动建表，并初始化默认租户、管理员、模型、知识库、Tool、MCP Server 和客服 Agent。

---

### 5. 环境变量重点配置
#### 5.1 基础配置
```text
APP_NAME=Enterprise AI Agent Platform Real
APP_ENV=development
APP_DEBUG=true
APP_SECRET_KEY=change-me-please
ACCESS_TOKEN_EXPIRE_MINUTES=1440
```

生产环境必须修改：

```text
APP_SECRET_KEY=换成足够长的随机字符串
APP_DEBUG=false
```

#### 5.2 Docker 模式数据库配置
Docker 容器之间访问数据库，主机名要写 Compose 服务名：

```http
DATABASE_URL=postgresql+asyncpg://agent_user:agent_password@postgres:5432/agent_db
SYNC_DATABASE_URL=postgresql+psycopg://agent_user:agent_password@postgres:5432/agent_db
POSTGRES_DB=agent_db
POSTGRES_USER=agent_user
POSTGRES_PASSWORD=agent_password
REDIS_URL=redis://redis:6379/0
QDRANT_URL=http://qdrant:6333
```

本地非 Docker 启动后端时，要把 `postgres / redis / qdrant` 改成 `localhost`：

```http
DATABASE_URL=postgresql+asyncpg://agent_user:agent_password@localhost:5432/agent_db
SYNC_DATABASE_URL=postgresql+psycopg://agent_user:agent_password@localhost:5432/agent_db
REDIS_URL=redis://localhost:6379/0
QDRANT_URL=http://localhost:6333
```

#### 5.3 DeepSeek 配置
```http
LLM_PROVIDER=deepseek
DEEPSEEK_API_KEY=你的 DeepSeek Key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
```

如果 `DEEPSEEK_API_KEY` 为空，项目会走本地回退回答，便于无 Key 跑通流程，但这不是真实模型效果。

#### 5.4 Ollama 本地模型配置
```http
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://host.docker.internal:11434
OLLAMA_MODEL=qwen3.5:0.8b
```

Mac / Windows Docker Desktop 通常可直接访问 `host.docker.internal`。

Linux Docker 如果访问不到，在 `docker-compose.yml` 的 `backend` 服务下增加：

```yaml
extra_hosts:
  - "host.docker.internal:host-gateway"
```

#### 5.5 Qwen3-Embedding 配置
默认是 Hash Embedding：

```text
EMBEDDING_PROVIDER=hash
VECTOR_DIM=1024
QWEN_EMBEDDING_DIM=1024
```

接入真实 Qwen3-Embedding：

```http
EMBEDDING_PROVIDER=qwen
QWEN_EMBEDDING_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
QWEN_EMBEDDING_API_KEY=你的 Key
QWEN_EMBEDDING_MODEL=Qwen3-Embedding-0.6B
QWEN_EMBEDDING_DIM=1024
VECTOR_DIM=1024
```

注意：`QWEN_EMBEDDING_DIM` 要和 `VECTOR_DIM` 一致。Qdrant collection 首次创建后维度固定，如果改了维度，需要删除 Qdrant 数据卷后重建：

```bash
docker compose down -v
docker compose up -d --build
```

---

### 6. 前端后台使用
打开：

```latex
http://127.0.0.1:5173
```

登录：

```latex
账号：admin@example.com
密码：admin123456
```

登录成功后，前端会保存 JWT Token，并在后续请求里携带：

```http
Authorization: Bearer <token>
```

后台可用于查看 Dashboard、Agent、知识库、Chat、Trace、Cost 等页面。

---

### 7. 后端接口调试流程
#### 7.1 登录获取 Token
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "admin123456"
  }'
```

把返回的 `access_token` 保存到变量：

```bash
export TOKEN="把 access_token 粘贴到这里"
```

#### 7.2 查看当前用户
```bash
curl "http://127.0.0.1:8000/api/v1/auth/me" \
  -H "Authorization: Bearer $TOKEN"
```

#### 7.3 健康检查
```bash
curl "http://127.0.0.1:8000/api/v1/health/health"
```

---

### 8. 推荐完整演示流程
#### 8.1 查看模型配置
```bash
curl "http://127.0.0.1:8000/api/v1/models" \
  -H "Authorization: Bearer $TOKEN"
```

#### 8.2 查看 Agent 列表
```bash
curl "http://127.0.0.1:8000/api/v1/agents" \
  -H "Authorization: Bearer $TOKEN"
```

记录客服 Agent 的 `id`：

```bash
export AGENT_ID="这里填客服 Agent 的 id"
```

#### 8.3 查看知识库列表
```bash
curl "http://127.0.0.1:8000/api/v1/knowledge-bases" \
  -H "Authorization: Bearer $TOKEN"
```

记录售后退款知识库的 `id`：

```bash
export KB_ID="这里填知识库 id"
```

#### 8.4 准备测试文档
```bash
cat > refund_policy.md <<'DOC'
# 售后退款政策

1. 未发货订单可以直接申请退款，系统会在 1 到 3 个工作日内原路退回。
2. 已发货订单需要等待客户拒收或签收后发起售后申请，由客服审核后处理。
3. 物流超过 7 天未更新时，客服可以创建物流异常工单进行人工排查。
4. 生鲜、定制类商品需要根据商品规则判断是否支持退款。
DOC
```

#### 8.5 上传文档
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/knowledge-bases/$KB_ID/documents" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@refund_policy.md"
```

上传后会执行：文件保存、文档解析、Chunk 切分、Embedding、写入 Qdrant、写入 PostgreSQL。

#### 8.6 召回测试
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/knowledge-bases/$KB_ID/retrieval-test" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"query": "订单还没发货，可以退款吗？"}'
```

返回 `results` 有内容，说明 RAG 检索链路跑通。

#### 8.7 查看 Tool
```bash
curl "http://127.0.0.1:8000/api/v1/tools" \
  -H "Authorization: Bearer $TOKEN"
```

默认有 `query_order` 工具。

#### 8.8 查看 MCP Server
```bash
curl "http://127.0.0.1:8000/api/v1/mcp-servers" \
  -H "Authorization: Bearer $TOKEN"
```

默认有订单 MCP Server，对应：

```text
MCP_ORDER_COMMAND=python
MCP_ORDER_ARGS=/app/mcp_servers/order_server.py
```

#### 8.9 执行 Chat
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/chat" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"agent_id\": \"$AGENT_ID\",
    \"message\": \"订单 10001 还没发货，可以退款吗？\"
  }"
```

返回重点看：

```latex
answer：最终回答
sources：RAG 召回来源
tool_results：Tool 调用结果
mcp_results：MCP 调用结果
trace_id：本次运行链路 ID
cost：本次成本
```

#### 8.10 查看 Trace
```bash
export TRACE_ID="这里填 chat 返回的 trace_id"

curl "http://127.0.0.1:8000/api/v1/traces/$TRACE_ID" \
  -H "Authorization: Bearer $TOKEN"
```

查看树形链路：

```bash
curl "http://127.0.0.1:8000/api/v1/traces/$TRACE_ID/tree" \
  -H "Authorization: Bearer $TOKEN"
```

Trace 里会看到：

```latex
agent.config.load
rag.retrieve
tool.call.query_order
mcp.call.订单 MCP Server
llm.call
cost.record
```

#### 8.11 查看成本统计
```bash
curl "http://127.0.0.1:8000/api/v1/costs/summary" \
  -H "Authorization: Bearer $TOKEN"
```

---

### 9. 本地开发模式
只启动基础设施：

```bash
docker compose up -d postgres redis qdrant
```

后端本地启动：

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp ../.env.example .env
```

修改 `backend/.env`：

```http
DATABASE_URL=postgresql+asyncpg://agent_user:agent_password@localhost:5432/agent_db
SYNC_DATABASE_URL=postgresql+psycopg://agent_user:agent_password@localhost:5432/agent_db
REDIS_URL=redis://localhost:6379/0
QDRANT_URL=http://localhost:6333
UPLOAD_DIR=./uploads
MCP_ORDER_COMMAND=python
MCP_ORDER_ARGS=../mcp_servers/order_server.py
```

初始化数据库并启动：

```bash
python scripts/init_db.py
uvicorn app.main:app --reload
```

前端本地启动：

```bash
cd frontend
npm install
npm run dev
```

---

### 10. 常用命令
查看服务：

```bash
docker compose ps
```

查看全部日志：

```bash
docker compose logs -f
```

查看后端日志：

```bash
docker compose logs -f backend
```

进入后端容器：

```bash
docker compose exec backend bash
```

进入数据库：

```bash
docker compose exec postgres psql -U agent_user -d agent_db
```

查看数据库表：

```sql
\dt
```

停止服务：

```bash
docker compose down
```

停止并删除数据卷：

```bash
docker compose down -v
```

重新构建：

```bash
docker compose up -d --build
```

---

### 11. 常见问题排查
#### 11.1 前端登录失败
先检查后端：

```bash
curl http://127.0.0.1:8000/api/v1/health/health
```

再看日志：

```bash
docker compose logs -f backend
```

常见原因：后端没启动、数据库没初始化、账号密码被改、CORS 配置不对。

#### 11.2 数据库连接失败
==Docker 模式下 `.env` 里数据库主机必须是 `postgres`，不是 `localhost`。本地后端模式才使用 `localhost`。==

#### 11.3 Qdrant 维度错误
如果报 vector dimension mismatch，确认：

```text
VECTOR_DIM=1024
QWEN_EMBEDDING_DIM=1024
```

改过维度后，需要清空旧 Qdrant collection 或数据卷：

```bash
docker compose down -v
docker compose up -d --build
```

#### 11.4 DeepSeek 没有真实回答
如果回答出现“本地回退回答”，说明 `DEEPSEEK_API_KEY` 没配置或请求失败。配置后重启：

```bash
docker compose restart backend
```

#### 11.5 Ollama 调用失败
宿主机检查：

```bash
curl http://127.0.0.1:11434/api/tags
```

确认 `.env`：

```http
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://host.docker.internal:11434
OLLAMA_MODEL=qwen3.5:0.8b
```

Linux 环境补充 `extra_hosts`。

#### 11.6 上传 PDF / DOCX 失败
PDF 使用 `pypdf`，DOCX 使用 `python-docx`。扫描版 PDF 没有文字层时，解析可能为空；当前项目没有内置 OCR。

#### 11.7 Chat 没有 RAG 来源
排查：是否上传文档、上传是否 chunks > 0、Qdrant 是否运行、retrieval-test 是否有结果、Agent 是否绑定该知识库。

#### 11.8 MCP 调用失败
检查：

```text
MCP_ORDER_COMMAND=python
MCP_ORDER_ARGS=/app/mcp_servers/order_server.py
```

Docker 模式下已挂载：

```yaml
./mcp_servers:/app/mcp_servers:ro
```

---

### 12. 面试演示讲解顺序
```latex
1. 说明这是企业级 AI Agent 平台，不是单纯 ChatBot。
2. 前端 Vue3，后端 FastAPI，数据库 PostgreSQL，向量库 Qdrant，缓存 Redis。
3. 登录使用 JWT，权限使用 RBAC。
4. 模型网关支持 DeepSeek 和 Ollama。
5. Embedding 支持 Qwen3-Embedding，Hash 用于无 Key 演示。
6. 知识库支持上传、解析、切分、向量化、召回。
7. Workflow 串联 RAG、Tool、MCP、LLM、Trace、Cost。
8. Tool 用 query_order 模拟企业业务工具。
9. MCP 用订单 MCP Server 模拟协议化工具接入。
10. Trace 记录每次 Agent Run 的完整链路。
11. CostRecord 记录 Token 和成本。
12. Docker Compose 一键启动整套服务。
```

---

### 13. 生产升级建议
```latex
1. 自动建表改成 Alembic migration。
2. 上传文件从本地磁盘改成 MinIO / OSS。
3. 接入真实企业 MCP Server，并配置白名单。
4. 增加 approval_requests 和人工审批页面。
5. 接入 OpenTelemetry Collector + Tempo / Loki / Grafana。
6. Redis 接入真实限流、会话缓存和分布式锁。
7. 增加 Agent 版本和 Prompt 版本。
8. 增加 RAG 评测集和安全测试集。
9. 生产环境只暴露 Nginx。
10. CI/CD 增加测试、构建镜像、推送、SSH 部署、健康检查和回滚。
```

---

### 14. 最小验收标准
```latex
1. 可以打开前端后台并登录。
2. 可以打开后端 /docs。
3. 可以查看默认模型配置。
4. 可以查看默认客服 Agent。
5. 可以上传退款政策文档到知识库。
6. 可以做 retrieval-test 召回。
7. 可以在 Chat 中提问“订单 10001 还没发货，可以退款吗？”。
8. 可以根据 trace_id 查看 RAG、Tool、MCP、LLM、Cost 的完整链路。
```

---

> [!success] 一句话带走
> ==真实场景的价值，是让平台跑在像样的业务数据上，而不是只跑通空流程。==

> [!quote] 关于本文档
> 由原始讲义 `第 70 章｜加餐-企业级真实场景.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
