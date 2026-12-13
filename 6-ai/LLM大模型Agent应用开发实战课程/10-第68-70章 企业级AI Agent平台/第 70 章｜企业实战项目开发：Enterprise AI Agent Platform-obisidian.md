---
title: "第 70 章｜毕业项目：Enterprise AI Agent Platform"
chapter: "70"
source: "第 70 章｜企业实战项目开发：Enterprise AI Agent Platform.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - 企业级
  - 毕业项目
  - 全链路
---

# 第 70 章｜毕业项目：Enterprise AI Agent Platform

> [!abstract] 本章重点
>
> - ==把前十个阶段的能力收进一个可演示的平台== — Chat、RAG、Tool、MCP、Trace、Cost 都在同一条链路里。
> - ==统一响应结构 + 基础配置 + 运行时 Schema 先打底== — 骨架稳了，后面加模块才不会互相打架。
> - ==业务闭环要能从头跑到尾== — 从发起请求到拿到带来源、带调用记录的结果。
> - ==test_project_all.py 覆盖 Demo 数据、Chat、RAG、Tool、MCP、Trace、Cost== — 一条命令验收整个平台。

> [!note] 大白话
>
> - **毕业项目**：课程最终的综合实战，把前面所有分层与治理能力接成一个系统。

> [!info] 导航与来源
> - 原始讲义：[[第 70 章｜企业实战项目开发：Enterprise AI Agent Platform|打开原始讲义]]
> - [[第 69 章｜企业级 AI Agent 平台架构设计|上一章｜第 69 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#实战项目开发]]
- [[#二、本章一句话结论]]
- [[#三、毕业项目最终效果]]
- [[#四、为什么项目先做这个？]]
- [[#五、项目业务闭环]]
- [[#六、本章项目结构]]
- [[#七、创建项目目录]]
- [[#八、准备 requirements.txt]]
- [[#九、统一响应结构]]
- [[#十、基础配置]]
- [[#十一、定义运行时 Schema]]
- [[#十二、内存 Store]]
- [[#十三、初始化 Demo 数据]]

课程名称：AI Agent 全栈开发实战  
本章主题：Enterprise AI Agent Platform  
使用版本：Python 3 / FastAPI / Pydantic / PostgreSQL / Redis / LangGraph / RAG / MCP / SSE / Docker  
本章目标：把前面 69 章的知识收束成一个完整毕业项目，完成企业级 AI Agent 平台的后端框架、Agent 管理、模型管理、知识库、Tool、MCP、Chat 调试、Agent Runtime、Trace、成本统计、Docker 启动和项目包装。

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

上一章我们讲了：

```text
第 69 章｜企业级 AI Agent 平台架构设计
```

上一章解决的是：

```text
这个平台怎么设计？
前端怎么拆？
后端怎么拆？
Agent Runtime 怎么抽象？
Model Gateway 怎么统一？
RAG、Tool、MCP、权限、成本、安全、Trace 怎么串起来？
```

这一章是整门课最后一章：

## 实战项目开发
这一章的目标不是再讲一个概念，而是把前面所有内容收束成一个可以演示、可以打包、可以写进简历、可以用于面试讲解的项目。

项目名称：

```text
Enterprise AI Agent Platform
```

中文名：

```text
企业级 AI Agent 平台
```

---

## 二、本章一句话结论
一句话：

```bash
毕业项目的核心，不是再写一个聊天接口，而是做一个支持 Agent 创建、模型配置、知识库绑定、Tool / MCP 接入、Chat 调试、Trace 追踪、成本统计和 Docker 一键启动的企业级 AI Agent 平台 MVP。
```

口语化一点：

```markdown
前面我们学了 Python、FastAPI、RAG、Tool Calling、
LangChain、LangGraph、DeepAgents、MCP、Multi-Agent、
权限、成本、安全、可观测、性能和部署。

这一章要把这些能力合到一个项目里。

面试的时候你不能只说：
我会 RAG。
我会 MCP。
我会 LangGraph。

你要能说：
我做过一个企业级 AI Agent 平台，里面有 Agent 管理、知识库管理、Tool / MCP 接入、Agent Runtime、Trace、成本、安全和部署闭环。
```

---

## 三、毕业项目最终效果
最终项目要能做到：

```bash
1. 可以创建 Agent
2. 可以配置 Agent 的 Prompt、模型、知识库、Tool、MCP
3. 可以查看 Agent 列表
4. 可以调试 Agent
5. 可以执行 Chat
6. Chat 过程里可以模拟 RAG 检索
7. 可以模拟 Tool 调用
8. 可以模拟 MCP 调用
9. 可以生成 Trace Tree
10. 可以统计 Token 和成本
11. 可以查看会话记录
12. 可以 Docker 一键启动
13. 可以作为简历项目讲解
```

本章教学版先做：

```text
内存数据库 + Demo LLM + Demo RAG + Demo Tool + Demo MCP + Trace + Cost
```

后续升级版可以替换成：

```text
PostgreSQL + pgvector + Redis + 真实 LLM + 真实 MCP + Vue3 前端
```

---

## 四、为什么项目先做这个？
很多同学毕业项目容易一上来就做太大：

```text
前端后台
真实登录
真实数据库
真实向量库
真实模型
真实 MCP
真实文件上传
真实工作流编排
真实权限
真实成本
真实部署
```

结果很容易：

```text
项目卡住
代码跑不起来
接口没打通
演示不完整
最后只能讲概念
```

所以第一版要先做这个。

核心目标是：

```text
架构完整
流程完整
接口完整
演示完整
代码可运行
```

而不是一开始就追求生产所有细节。

FastAPI 官方建议把大型应用拆成多个文件和 `APIRouter`，再统一注册到主应用里；所以毕业项目后端会按 Agent、模型、知识库、Tool、MCP、Chat、Trace、Cost 等模块拆分，而不是写在一个 `main.py` 里。

---

## 五、项目业务闭环
本章先跑通一个客服 Agent 闭环：

```text
平台管理员创建模型配置
 ↓
Agent 创建者创建客服 Agent
 ↓
绑定售后知识库
 ↓
绑定订单查询 Tool
 ↓
绑定订单 MCP Server
 ↓
业务用户进入 Chat 页面提问
 ↓
Agent Runtime 加载配置
 ↓
执行 RAG 检索
 ↓
执行 Tool / MCP
 ↓
调用 Demo LLM 生成回答
 ↓
记录 Trace
 ↓
记录 Cost
 ↓
返回最终答案
```

==这个闭环跑通以后，再扩展销售 Agent、HR Agent、数据分析 Agent，本质上就是配置不同。==

---

## 六、本章项目结构
项目名称：

```text
enterprise_ai_agent_platform
```

后端目录：

```text
enterprise_ai_agent_platform/
├── app/
│   ├── __init__.py
│   ├── main.py
│   │
│   ├── api/
│   │   ├── __init__.py
│   │   └── v1/
│   │       ├── __init__.py
│   │       ├── api.py
│   │       ├── agents.py
│   │       ├── models.py
│   │       ├── knowledge_bases.py
│   │       ├── tools.py
│   │       ├── mcp_servers.py
│   │       ├── chat.py
│   │       ├── traces.py
│   │       ├── costs.py
│   │       └── health.py
│   │
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py
│   │   └── store.py
│   │
│   ├── shared/
│   │   ├── __init__.py
│   │   ├── response.py
│   │   └── utils.py
│   │
│   ├── modules/
│   │   ├── agents/
│   │   ├── models/
│   │   ├── knowledge_bases/
│   │   ├── tools/
│   │   ├── mcp/
│   │   ├── conversations/
│   │   ├── traces/
│   │   └── costs/
│   │
│   ├── runtime/
│   │   ├── __init__.py
│   │   ├── schemas.py
│   │   ├── model_gateway.py
│   │   ├── rag_service.py
│   │   ├── tool_gateway.py
│   │   ├── mcp_gateway.py
│   │   ├── trace_recorder.py
│   │   └── agent_runtime.py
│   │
│   └── seed.py
│
├── scripts/
│   ├── test_project_01_seed.py
│   ├── test_project_02_agent.py
│   ├── test_project_03_chat.py
│   ├── test_project_04_trace.py
│   └── test_project_all.py
│
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 七、创建项目目录
执行：

```bash
mkdir -p enterprise_ai_agent_platform
cd enterprise_ai_agent_platform

mkdir -p app/api/v1
mkdir -p app/core
mkdir -p app/shared

mkdir -p app/modules/agents
mkdir -p app/modules/models
mkdir -p app/modules/knowledge_bases
mkdir -p app/modules/tools
mkdir -p app/modules/mcp
mkdir -p app/modules/conversations
mkdir -p app/modules/traces
mkdir -p app/modules/costs

mkdir -p app/runtime
mkdir -p scripts

touch app/__init__.py
touch app/api/__init__.py
touch app/api/v1/__init__.py
touch app/core/__init__.py
touch app/shared/__init__.py
touch app/runtime/__init__.py

touch app/main.py
touch app/api/v1/api.py
touch app/api/v1/agents.py
touch app/api/v1/models.py
touch app/api/v1/knowledge_bases.py
touch app/api/v1/tools.py
touch app/api/v1/mcp_servers.py
touch app/api/v1/chat.py
touch app/api/v1/traces.py
touch app/api/v1/costs.py
touch app/api/v1/health.py

touch app/core/config.py
touch app/core/store.py
touch app/shared/response.py
touch app/shared/utils.py

touch app/seed.py

touch app/runtime/schemas.py
touch app/runtime/model_gateway.py
touch app/runtime/rag_service.py
touch app/runtime/tool_gateway.py
touch app/runtime/mcp_gateway.py
touch app/runtime/trace_recorder.py
touch app/runtime/agent_runtime.py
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
python-dotenv==1.0.1
orjson==3.10.12
```

教学版先只用最少依赖。

后面升级数据库版再加：

```text
sqlalchemy
asyncpg
psycopg
alembic
redis
```

---

## 九、统一响应结构
打开：

```text
app/shared/response.py
```

写入：

```python
from typing import Generic, TypeVar

from pydantic import BaseModel


T = TypeVar("T")


class ApiResponse(BaseModel, Generic[T]):
    code: int = 0
    message: str = "success"
    data: T | None = None


def success(data=None) -> ApiResponse:
    return ApiResponse(data=data)
```

统一响应的好处：

```text
1. 前端处理简单
2. 错误结构统一
3. 接口风格统一
4. 便于后续加 request_id / trace_id
```

---

## 十、基础配置
打开：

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
    app_version: str = "0.1.0"

    default_tenant_id: str = "tenant_demo"
    default_user_id: str = "user_demo"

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

## 十一、定义运行时 Schema
打开：

```text
app/runtime/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from time import time
from typing import Any


class AgentStatus(str, Enum):
    DRAFT = "draft"
    PUBLISHED = "published"
    OFFLINE = "offline"


class AgentMode(str, Enum):
    SIMPLE_CHAT = "simple_chat"
    RAG = "rag"
    TOOL_CALLING = "tool_calling"
    MCP = "mcp"
    RAG_TOOL_MCP = "rag_tool_mcp"


class RunStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"


@dataclass
class ModelConfig:
    model_id: str
    provider: str
    model_name: str
    display_name: str
    input_price_per_1k: float = 0.0
    output_price_per_1k: float = 0.0
    supports_streaming: bool = True
    supports_tool_calling: bool = True


@dataclass
class KnowledgeBase:
    kb_id: str
    name: str
    description: str
    tenant_id: str
    documents: list[str] = field(default_factory=list)


@dataclass
class KnowledgeChunk:
    chunk_id: str
    kb_id: str
    content: str
    source: str
    score: float = 0.0


@dataclass
class ToolDefinition:
    tool_id: str
    name: str
    description: str
    risk_level: str = "low"
    requires_approval: bool = False


@dataclass
class MCPServerDefinition:
    server_id: str
    name: str
    description: str
    tools: list[str] = field(default_factory=list)
    resources: list[str] = field(default_factory=list)


@dataclass
class AgentDefinition:
    agent_id: str
    tenant_id: str
    name: str
    description: str
    mode: AgentMode
    system_prompt: str
    model_id: str
    knowledge_base_ids: list[str] = field(default_factory=list)
    tool_ids: list[str] = field(default_factory=list)
    mcp_server_ids: list[str] = field(default_factory=list)
    status: AgentStatus = AgentStatus.DRAFT
    version: str = "v1"


@dataclass
class Conversation:
    conversation_id: str
    tenant_id: str
    user_id: str
    agent_id: str
    title: str
    created_at: float = field(default_factory=time)


@dataclass
class Message:
    message_id: str
    conversation_id: str
    role: str
    content: str
    created_at: float = field(default_factory=time)


@dataclass
class TraceSpan:
    span_id: str
    trace_id: str
    name: str
    kind: str
    parent_span_id: str | None = None
    input: dict[str, Any] = field(default_factory=dict)
    output: dict[str, Any] = field(default_factory=dict)
    status: str = "success"
    latency_ms: int = 0


@dataclass
class Trace:
    trace_id: str
    run_id: str
    tenant_id: str
    user_id: str
    agent_id: str
    status: str = "running"
    spans: list[TraceSpan] = field(default_factory=list)
    final_answer: str | None = None
    total_tokens: int = 0
    total_cost: float = 0.0
    created_at: float = field(default_factory=time)


@dataclass
class CostRecord:
    cost_id: str
    tenant_id: str
    user_id: str
    agent_id: str
    run_id: str
    model_id: str
    input_tokens: int
    output_tokens: int
    total_cost: float
    created_at: float = field(default_factory=time)


@dataclass
class ChatRequest:
    tenant_id: str
    user_id: str
    agent_id: str
    message: str
    conversation_id: str | None = None


@dataclass
class ChatResult:
    run_id: str
    trace_id: str
    conversation_id: str
    answer: str
    sources: list[KnowledgeChunk]
    tool_results: list[dict[str, Any]]
    mcp_results: list[dict[str, Any]]
    input_tokens: int
    output_tokens: int
    cost: float
```

---

## 十二、内存 Store
教学版使用内存存储。

打开：

```text
app/core/store.py
```

写入：

```python
from app.runtime.schemas import (
    AgentDefinition,
    Conversation,
    CostRecord,
    KnowledgeBase,
    KnowledgeChunk,
    MCPServerDefinition,
    Message,
    ModelConfig,
    ToolDefinition,
    Trace,
)


class InMemoryStore:
    def __init__(self):
        self.models: dict[str, ModelConfig] = {}
        self.agents: dict[str, AgentDefinition] = {}
        self.knowledge_bases: dict[str, KnowledgeBase] = {}
        self.chunks: dict[str, KnowledgeChunk] = {}
        self.tools: dict[str, ToolDefinition] = {}
        self.mcp_servers: dict[str, MCPServerDefinition] = {}
        self.conversations: dict[str, Conversation] = {}
        self.messages: dict[str, Message] = {}
        self.traces: dict[str, Trace] = {}
        self.costs: dict[str, CostRecord] = {}

    def clear(self) -> None:
        self.__init__()


store = InMemoryStore()
```

面试时可以说：

```text
教学版用内存 Store 跑通架构闭环，生产版替换成 Repository + PostgreSQL。
```

---

## 十三、初始化 Demo 数据
打开：

```text
app/seed.py
```

写入：

```python
from app.core.store import store
from app.runtime.schemas import (
    AgentDefinition,
    AgentMode,
    AgentStatus,
    KnowledgeBase,
    KnowledgeChunk,
    MCPServerDefinition,
    ModelConfig,
    ToolDefinition,
)


def seed_demo_data() -> dict:
    if store.models:
        return {
            "seeded": False,
            "message": "demo data already exists",
        }

    model = ModelConfig(
        model_id="model_demo_fast",
        provider="demo",
        model_name="demo-fast-model",
        display_name="Demo Fast Model",
        input_price_per_1k=0.001,
        output_price_per_1k=0.002,
    )
    store.models[model.model_id] = model

    kb = KnowledgeBase(
        kb_id="kb_refund_policy",
        name="售后退款知识库",
        description="用于回答退款、退货、售后政策问题。",
        tenant_id="tenant_demo",
        documents=["售后政策.md"],
    )
    store.knowledge_bases[kb.kb_id] = kb

    chunks = [
        KnowledgeChunk(
            chunk_id="chunk_refund_001",
            kb_id=kb.kb_id,
            content="未发货订单可以直接申请退款，系统会在 1 到 3 个工作日内原路退回。",
            source="售后政策.md#未发货退款",
            score=0.95,
        ),
        KnowledgeChunk(
            chunk_id="chunk_refund_002",
            kb_id=kb.kb_id,
            content="已发货订单需要等待客户拒收或签收后发起售后申请，由客服审核后处理。",
            source="售后政策.md#已发货售后",
            score=0.88,
        ),
        KnowledgeChunk(
            chunk_id="chunk_logistics_001",
            kb_id=kb.kb_id,
            content="物流超过 7 天未更新时，客服可以创建物流异常工单进行人工排查。",
            source="售后政策.md#物流异常",
            score=0.82,
        ),
    ]

    for chunk in chunks:
        store.chunks[chunk.chunk_id] = chunk

    query_order_tool = ToolDefinition(
        tool_id="tool_query_order",
        name="query_order",
        description="查询订单状态。",
        risk_level="low",
        requires_approval=False,
    )
    store.tools[query_order_tool.tool_id] = query_order_tool

    create_ticket_tool = ToolDefinition(
        tool_id="tool_create_ticket",
        name="create_ticket",
        description="创建售后工单。",
        risk_level="medium",
        requires_approval=False,
    )
    store.tools[create_ticket_tool.tool_id] = create_ticket_tool

    mcp_server = MCPServerDefinition(
        server_id="mcp_order_server",
        name="订单 MCP Server",
        description="模拟订单系统 MCP Server。",
        tools=["query_order_status"],
        resources=["policy://refund"],
    )
    store.mcp_servers[mcp_server.server_id] = mcp_server

    agent = AgentDefinition(
        agent_id="agent_customer_service",
        tenant_id="tenant_demo",
        name="电商客服 Agent",
        description="面向售后、退款、物流问题的企业客服 Agent。",
        mode=AgentMode.RAG_TOOL_MCP,
        system_prompt=(
            "你是企业电商客服 Agent。"
            "回答要简洁、准确。"
            "优先基于知识库和工具结果回答。"
            "不确定时提示转人工。"
        ),
        model_id=model.model_id,
        knowledge_base_ids=[kb.kb_id],
        tool_ids=[query_order_tool.tool_id, create_ticket_tool.tool_id],
        mcp_server_ids=[mcp_server.server_id],
        status=AgentStatus.PUBLISHED,
        version="v1",
    )
    store.agents[agent.agent_id] = agent

    return {
        "seeded": True,
        "models": len(store.models),
        "agents": len(store.agents),
        "knowledge_bases": len(store.knowledge_bases),
        "chunks": len(store.chunks),
        "tools": len(store.tools),
        "mcp_servers": len(store.mcp_servers),
    }
```

---

## 十四、Model Gateway
打开：

```text
app/runtime/model_gateway.py
```

写入：

```python
from app.runtime.schemas import ModelConfig


class DemoModelGateway:
    def estimate_tokens(
        self,
        text: str,
    ) -> int:
        if not text:
            return 0

        chinese_chars = sum(
            1 for char in text
            if "\u4e00" <= char <= "\u9fff"
        )
        other_chars = len(text) - chinese_chars

        return chinese_chars + max(1, other_chars // 4)

    def chat(
        self,
        model: ModelConfig,
        system_prompt: str,
        user_message: str,
        rag_context: str,
        tool_results: list[dict],
        mcp_results: list[dict],
    ) -> dict:
        input_text = "\n".join([
            system_prompt,
            user_message,
            rag_context,
            str(tool_results),
            str(mcp_results),
        ])

        input_tokens = self.estimate_tokens(input_text)

        answer_parts = [
            "根据当前信息，我给你一个简洁结论：",
        ]

        if rag_context:
            answer_parts.append("知识库显示：未发货订单可以申请退款，已发货订单需要走售后流程。")

        if tool_results:
            status = tool_results[0].get("status", "未知")
            answer_parts.append(f"订单工具查询结果显示：当前订单状态为「{status}」。")

        if mcp_results:
            answer_parts.append("MCP 订单服务也返回了订单状态，可作为辅助依据。")

        answer_parts.append("所以，如果订单还未发货，可以直接申请退款；如果已发货，建议创建售后工单或转人工处理。")

        answer = "\n".join(answer_parts)
        output_tokens = self.estimate_tokens(answer)

        cost = (
            input_tokens / 1000 * model.input_price_per_1k
            + output_tokens / 1000 * model.output_price_per_1k
        )

        return {
            "answer": answer,
            "input_tokens": input_tokens,
            "output_tokens": output_tokens,
            "cost": round(cost, 6),
        }


model_gateway = DemoModelGateway()
```

生产版升级：

```text
DemoModelGateway -> OpenAIAdapter / DeepSeekAdapter / QwenAdapter / LocalModelAdapter
```

---

## 十五、RAG Service
打开：

```text
app/runtime/rag_service.py
```

写入：

```python
from app.core.store import store
from app.runtime.schemas import AgentDefinition, KnowledgeChunk


class DemoRAGService:
    def retrieve(
        self,
        agent: AgentDefinition,
        query: str,
        top_k: int = 3,
    ) -> list[KnowledgeChunk]:
        keywords = [
            word
            for word in ["退款", "退货", "售后", "物流", "发货", "订单"]
            if word in query
        ]

        candidates: list[KnowledgeChunk] = []

        for chunk in store.chunks.values():
            if chunk.kb_id not in agent.knowledge_base_ids:
                continue

            hit_score = chunk.score

            for keyword in keywords:
                if keyword in chunk.content:
                    hit_score += 0.1

            candidates.append(
                KnowledgeChunk(
                    chunk_id=chunk.chunk_id,
                    kb_id=chunk.kb_id,
                    content=chunk.content,
                    source=chunk.source,
                    score=round(hit_score, 4),
                )
            )

        candidates.sort(key=lambda item: item.score, reverse=True)

        return candidates[:top_k]

    def build_context(
        self,
        chunks: list[KnowledgeChunk],
    ) -> str:
        if not chunks:
            return ""

        lines = []

        for index, chunk in enumerate(chunks, start=1):
            lines.append(
                f"[资料 {index}] {chunk.content}\n来源：{chunk.source}"
            )

        return "\n\n".join(lines)


rag_service = DemoRAGService()
```

==RAG Service 的生产版要支持文档解析、Embedding、向量检索、权限过滤、Rerank 和 ContextBuilder；本章教学版先用关键词和内存 Chunk 模拟。==

---

## 十六、Tool Gateway
打开：

```text
app/runtime/tool_gateway.py
```

写入：

```python
from app.core.store import store
from app.runtime.schemas import AgentDefinition


class DemoToolGateway:
    def call_tools(
        self,
        agent: AgentDefinition,
        user_message: str,
    ) -> list[dict]:
        results: list[dict] = []

        if "tool_query_order" not in agent.tool_ids:
            return results

        if "订单" not in user_message and "退款" not in user_message:
            return results

        tool = store.tools["tool_query_order"]

        results.append(
            {
                "tool_id": tool.tool_id,
                "tool_name": tool.name,
                "status": "未发货",
                "order_id": "10001",
                "risk_level": tool.risk_level,
                "requires_approval": tool.requires_approval,
                "success": True,
            }
        )

        return results


tool_gateway = DemoToolGateway()
```

生产版升级：

```text
ToolGateway -> ToolRegistry -> PermissionGuard -> ApprovalGuard -> ToolExecutor -> Trace
```

---

## 十七、MCP Gateway
打开：

```text
app/runtime/mcp_gateway.py
```

写入：

```python
from app.core.store import store
from app.runtime.schemas import AgentDefinition


class DemoMCPGateway:
    def call_mcp(
        self,
        agent: AgentDefinition,
        user_message: str,
    ) -> list[dict]:
        results: list[dict] = []

        if "订单" not in user_message and "退款" not in user_message:
            return results

        for server_id in agent.mcp_server_ids:
            server = store.mcp_servers.get(server_id)

            if not server:
                continue

            if "query_order_status" in server.tools:
                results.append(
                    {
                        "server_id": server.server_id,
                        "server_name": server.name,
                        "tool_name": "query_order_status",
                        "result": {
                            "order_id": "10001",
                            "status": "未发货",
                            "can_refund": True,
                        },
                        "success": True,
                    }
                )

        return results


mcp_gateway = DemoMCPGateway()
```

MCP 规范里，Server 可以暴露 tools、resources、prompts 等能力，tools 是让模型可以发现并调用的功能；所以平台中要通过 MCP Gateway 统一接入和治理这些外部能力，而不是让业务 Agent 直接裸连 MCP Server。

---

## 十八、Trace Recorder
打开：

```text
app/runtime/trace_recorder.py
```

写入：

```python
import uuid
from time import time

from app.core.store import store
from app.runtime.schemas import Trace, TraceSpan


class TraceRecorder:
    def start_trace(
        self,
        tenant_id: str,
        user_id: str,
        agent_id: str,
        run_id: str,
    ) -> Trace:
        trace = Trace(
            trace_id=f"trace_{uuid.uuid4().hex[:12]}",
            run_id=run_id,
            tenant_id=tenant_id,
            user_id=user_id,
            agent_id=agent_id,
        )
        store.traces[trace.trace_id] = trace

        return trace

    def add_span(
        self,
        trace_id: str,
        name: str,
        kind: str,
        input: dict | None = None,
        output: dict | None = None,
        parent_span_id: str | None = None,
        status: str = "success",
        latency_ms: int = 0,
    ) -> TraceSpan:
        trace = store.traces[trace_id]

        span = TraceSpan(
            span_id=f"span_{uuid.uuid4().hex[:12]}",
            trace_id=trace_id,
            name=name,
            kind=kind,
            parent_span_id=parent_span_id,
            input=input or {},
            output=output or {},
            status=status,
            latency_ms=latency_ms,
        )

        trace.spans.append(span)

        return span

    def finish_trace(
        self,
        trace_id: str,
        final_answer: str,
        total_tokens: int,
        total_cost: float,
        status: str = "success",
    ) -> Trace:
        trace = store.traces[trace_id]
        trace.status = status
        trace.final_answer = final_answer
        trace.total_tokens = total_tokens
        trace.total_cost = total_cost

        return trace

    def render_tree(
        self,
        trace_id: str,
    ) -> str:
        trace = store.traces[trace_id]

        lines = [
            f"Trace {trace.trace_id}｜run_id={trace.run_id}｜status={trace.status}",
            "",
        ]

        for span in trace.spans:
            lines.append(
                f"├── {span.name} [{span.kind}] {span.status} {span.latency_ms}ms"
            )

        return "\n".join(lines)


trace_recorder = TraceRecorder()
```

OpenTelemetry 中 Trace 通常由多个 Span 组成，Span 记录一次操作的名称、时间、属性和父子关系；这个模型非常适合表达一次 Agent Run 里的 RAG、LLM、Tool、MCP 和输出检查。

---

## 十九、Agent Runtime
打开：

```text
app/runtime/agent_runtime.py
```

写入：

```python
import uuid
from time import time

from app.core.store import store
from app.runtime.mcp_gateway import mcp_gateway
from app.runtime.model_gateway import model_gateway
from app.runtime.rag_service import rag_service
from app.runtime.schemas import (
    ChatRequest,
    ChatResult,
    Conversation,
    CostRecord,
    Message,
    RunStatus,
)
from app.runtime.tool_gateway import tool_gateway
from app.runtime.trace_recorder import trace_recorder


class AgentRuntime:
    def run_chat(
        self,
        request: ChatRequest,
    ) -> ChatResult:
        run_id = f"run_{uuid.uuid4().hex[:12]}"

        agent = store.agents.get(request.agent_id)

        if not agent:
            raise ValueError(f"Agent 不存在：{request.agent_id}")

        if agent.status.value != "published":
            raise ValueError(f"Agent 未发布：{request.agent_id}")

        model = store.models.get(agent.model_id)

        if not model:
            raise ValueError(f"模型不存在：{agent.model_id}")

        trace = trace_recorder.start_trace(
            tenant_id=request.tenant_id,
            user_id=request.user_id,
            agent_id=request.agent_id,
            run_id=run_id,
        )

        trace_recorder.add_span(
            trace_id=trace.trace_id,
            name="agent.config.load",
            kind="runtime",
            input={
                "agent_id": agent.agent_id,
            },
            output={
                "agent_name": agent.name,
                "mode": agent.mode.value,
                "model_id": agent.model_id,
            },
            latency_ms=5,
        )

        conversation_id = self._ensure_conversation(request)
        self._save_user_message(conversation_id, request.message)

        trace_recorder.add_span(
            trace_id=trace.trace_id,
            name="conversation.message.save",
            kind="conversation",
            input={
                "conversation_id": conversation_id,
            },
            output={
                "message_saved": True,
            },
            latency_ms=3,
        )

        start = time()
        chunks = rag_service.retrieve(agent, request.message)
        rag_context = rag_service.build_context(chunks)
        rag_latency = int((time() - start) * 1000)

        trace_recorder.add_span(
            trace_id=trace.trace_id,
            name="rag.retrieve",
            kind="rag",
            input={
                "query": request.message,
                "knowledge_base_ids": agent.knowledge_base_ids,
            },
            output={
                "chunk_ids": [chunk.chunk_id for chunk in chunks],
                "sources": [chunk.source for chunk in chunks],
            },
            latency_ms=rag_latency,
        )

        start = time()
        tool_results = tool_gateway.call_tools(agent, request.message)
        tool_latency = int((time() - start) * 1000)

        trace_recorder.add_span(
            trace_id=trace.trace_id,
            name="tool.call",
            kind="tool",
            input={
                "tool_ids": agent.tool_ids,
            },
            output={
                "tool_results": tool_results,
            },
            latency_ms=tool_latency,
        )

        start = time()
        mcp_results = mcp_gateway.call_mcp(agent, request.message)
        mcp_latency = int((time() - start) * 1000)

        trace_recorder.add_span(
            trace_id=trace.trace_id,
            name="mcp.call",
            kind="mcp",
            input={
                "mcp_server_ids": agent.mcp_server_ids,
            },
            output={
                "mcp_results": mcp_results,
            },
            latency_ms=mcp_latency,
        )

        start = time()
        llm_result = model_gateway.chat(
            model=model,
            system_prompt=agent.system_prompt,
            user_message=request.message,
            rag_context=rag_context,
            tool_results=tool_results,
            mcp_results=mcp_results,
        )
        llm_latency = int((time() - start) * 1000)

        trace_recorder.add_span(
            trace_id=trace.trace_id,
            name="llm.call",
            kind="llm",
            input={
                "provider": model.provider,
                "model": model.model_name,
            },
            output={
                "input_tokens": llm_result["input_tokens"],
                "output_tokens": llm_result["output_tokens"],
                "cost": llm_result["cost"],
            },
            latency_ms=llm_latency,
        )

        answer = llm_result["answer"]
        self._save_assistant_message(conversation_id, answer)

        total_tokens = llm_result["input_tokens"] + llm_result["output_tokens"]
        cost = llm_result["cost"]

        cost_record = CostRecord(
            cost_id=f"cost_{uuid.uuid4().hex[:12]}",
            tenant_id=request.tenant_id,
            user_id=request.user_id,
            agent_id=request.agent_id,
            run_id=run_id,
            model_id=model.model_id,
            input_tokens=llm_result["input_tokens"],
            output_tokens=llm_result["output_tokens"],
            total_cost=cost,
        )
        store.costs[cost_record.cost_id] = cost_record

        trace_recorder.add_span(
            trace_id=trace.trace_id,
            name="cost.record",
            kind="cost",
            output={
                "total_tokens": total_tokens,
                "total_cost": cost,
            },
            latency_ms=2,
        )

        trace_recorder.finish_trace(
            trace_id=trace.trace_id,
            final_answer=answer,
            total_tokens=total_tokens,
            total_cost=cost,
            status=RunStatus.SUCCESS.value,
        )

        return ChatResult(
            run_id=run_id,
            trace_id=trace.trace_id,
            conversation_id=conversation_id,
            answer=answer,
            sources=chunks,
            tool_results=tool_results,
            mcp_results=mcp_results,
            input_tokens=llm_result["input_tokens"],
            output_tokens=llm_result["output_tokens"],
            cost=cost,
        )

    def _ensure_conversation(
        self,
        request: ChatRequest,
    ) -> str:
        if request.conversation_id and request.conversation_id in store.conversations:
            return request.conversation_id

        conversation_id = f"conv_{uuid.uuid4().hex[:12]}"

        conversation = Conversation(
            conversation_id=conversation_id,
            tenant_id=request.tenant_id,
            user_id=request.user_id,
            agent_id=request.agent_id,
            title=request.message[:30] or "新会话",
        )

        store.conversations[conversation_id] = conversation

        return conversation_id

    def _save_user_message(
        self,
        conversation_id: str,
        content: str,
    ) -> None:
        message = Message(
            message_id=f"msg_{uuid.uuid4().hex[:12]}",
            conversation_id=conversation_id,
            role="user",
            content=content,
        )
        store.messages[message.message_id] = message

    def _save_assistant_message(
        self,
        conversation_id: str,
        content: str,
    ) -> None:
        message = Message(
            message_id=f"msg_{uuid.uuid4().hex[:12]}",
            conversation_id=conversation_id,
            role="assistant",
            content=content,
        )
        store.messages[message.message_id] = message


agent_runtime = AgentRuntime()
```

LangGraph 提供持久执行、流式输出、human-in-the-loop 和 persistence 等能力；本章教学版先用自研 Runtime 模拟执行链路，生产版可以把 `AgentRuntime` 的 Graph 执行部分升级为 LangGraph。

---

## 二十、Agent API
打开：

```text
app/api/v1/agents.py
```

写入：

```python
from dataclasses import asdict

from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.core.store import store
from app.runtime.schemas import AgentDefinition, AgentMode, AgentStatus
from app.shared.response import ApiResponse


router = APIRouter()


class CreateAgentRequest(BaseModel):
    agent_id: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    description: str = ""
    system_prompt: str = Field(..., min_length=1)
    model_id: str
    mode: AgentMode = AgentMode.RAG_TOOL_MCP
    knowledge_base_ids: list[str] = []
    tool_ids: list[str] = []
    mcp_server_ids: list[str] = []


@router.get(
    "/agents",
    response_model=ApiResponse[list[dict]],
)
async def list_agents() -> ApiResponse[list[dict]]:
    return ApiResponse(
        data=[
            asdict(agent)
            for agent in store.agents.values()
        ]
    )


@router.post(
    "/agents",
    response_model=ApiResponse[dict],
)
async def create_agent(
    request: CreateAgentRequest,
) -> ApiResponse[dict]:
    agent = AgentDefinition(
        agent_id=request.agent_id,
        tenant_id="tenant_demo",
        name=request.name,
        description=request.description,
        mode=request.mode,
        system_prompt=request.system_prompt,
        model_id=request.model_id,
        knowledge_base_ids=request.knowledge_base_ids,
        tool_ids=request.tool_ids,
        mcp_server_ids=request.mcp_server_ids,
        status=AgentStatus.DRAFT,
    )

    store.agents[agent.agent_id] = agent

    return ApiResponse(data=asdict(agent))


@router.get(
    "/agents/{agent_id}",
    response_model=ApiResponse[dict],
)
async def get_agent(
    agent_id: str,
) -> ApiResponse[dict]:
    agent = store.agents.get(agent_id)

    if not agent:
        return ApiResponse(code=404, message="agent not found", data=None)

    return ApiResponse(data=asdict(agent))


@router.post(
    "/agents/{agent_id}/publish",
    response_model=ApiResponse[dict],
)
async def publish_agent(
    agent_id: str,
) -> ApiResponse[dict]:
    agent = store.agents.get(agent_id)

    if not agent:
        return ApiResponse(code=404, message="agent not found", data=None)

    agent.status = AgentStatus.PUBLISHED

    return ApiResponse(data=asdict(agent))
```

---

## 二十一、Model API
打开：

```text
app/api/v1/models.py
```

写入：

```python
from dataclasses import asdict

from fastapi import APIRouter
from pydantic import BaseModel

from app.core.store import store
from app.runtime.schemas import ModelConfig
from app.shared.response import ApiResponse


router = APIRouter()


class CreateModelRequest(BaseModel):
    model_id: str
    provider: str
    model_name: str
    display_name: str
    input_price_per_1k: float = 0.0
    output_price_per_1k: float = 0.0


@router.get(
    "/models",
    response_model=ApiResponse[list[dict]],
)
async def list_models() -> ApiResponse[list[dict]]:
    return ApiResponse(
        data=[
            asdict(model)
            for model in store.models.values()
        ]
    )


@router.post(
    "/models",
    response_model=ApiResponse[dict],
)
async def create_model(
    request: CreateModelRequest,
) -> ApiResponse[dict]:
    model = ModelConfig(
        model_id=request.model_id,
        provider=request.provider,
        model_name=request.model_name,
        display_name=request.display_name,
        input_price_per_1k=request.input_price_per_1k,
        output_price_per_1k=request.output_price_per_1k,
    )

    store.models[model.model_id] = model

    return ApiResponse(data=asdict(model))
```

---

## 二十二、Knowledge Base API
打开：

```text
app/api/v1/knowledge_bases.py
```

写入：

```python
from dataclasses import asdict

from fastapi import APIRouter
from pydantic import BaseModel

from app.core.store import store
from app.runtime.schemas import KnowledgeBase, KnowledgeChunk
from app.shared.response import ApiResponse


router = APIRouter()


class CreateKnowledgeBaseRequest(BaseModel):
    kb_id: str
    name: str
    description: str = ""


class AddChunkRequest(BaseModel):
    chunk_id: str
    content: str
    source: str = "manual"


@router.get(
    "/knowledge-bases",
    response_model=ApiResponse[list[dict]],
)
async def list_knowledge_bases() -> ApiResponse[list[dict]]:
    return ApiResponse(
        data=[
            asdict(kb)
            for kb in store.knowledge_bases.values()
        ]
    )


@router.post(
    "/knowledge-bases",
    response_model=ApiResponse[dict],
)
async def create_knowledge_base(
    request: CreateKnowledgeBaseRequest,
) -> ApiResponse[dict]:
    kb = KnowledgeBase(
        kb_id=request.kb_id,
        name=request.name,
        description=request.description,
        tenant_id="tenant_demo",
    )

    store.knowledge_bases[kb.kb_id] = kb

    return ApiResponse(data=asdict(kb))


@router.get(
    "/knowledge-bases/{kb_id}/chunks",
    response_model=ApiResponse[list[dict]],
)
async def list_chunks(
    kb_id: str,
) -> ApiResponse[list[dict]]:
    chunks = [
        asdict(chunk)
        for chunk in store.chunks.values()
        if chunk.kb_id == kb_id
    ]

    return ApiResponse(data=chunks)


@router.post(
    "/knowledge-bases/{kb_id}/chunks",
    response_model=ApiResponse[dict],
)
async def add_chunk(
    kb_id: str,
    request: AddChunkRequest,
) -> ApiResponse[dict]:
    if kb_id not in store.knowledge_bases:
        return ApiResponse(code=404, message="knowledge base not found", data=None)

    chunk = KnowledgeChunk(
        chunk_id=request.chunk_id,
        kb_id=kb_id,
        content=request.content,
        source=request.source,
        score=0.8,
    )

    store.chunks[chunk.chunk_id] = chunk

    return ApiResponse(data=asdict(chunk))
```

---

## 二十三、Tool API
打开：

```text
app/api/v1/tools.py
```

写入：

```python
from dataclasses import asdict

from fastapi import APIRouter
from pydantic import BaseModel

from app.core.store import store
from app.runtime.schemas import ToolDefinition
from app.shared.response import ApiResponse


router = APIRouter()


class CreateToolRequest(BaseModel):
    tool_id: str
    name: str
    description: str = ""
    risk_level: str = "low"
    requires_approval: bool = False


@router.get(
    "/tools",
    response_model=ApiResponse[list[dict]],
)
async def list_tools() -> ApiResponse[list[dict]]:
    return ApiResponse(
        data=[
            asdict(tool)
            for tool in store.tools.values()
        ]
    )


@router.post(
    "/tools",
    response_model=ApiResponse[dict],
)
async def create_tool(
    request: CreateToolRequest,
) -> ApiResponse[dict]:
    tool = ToolDefinition(
        tool_id=request.tool_id,
        name=request.name,
        description=request.description,
        risk_level=request.risk_level,
        requires_approval=request.requires_approval,
    )

    store.tools[tool.tool_id] = tool

    return ApiResponse(data=asdict(tool))


@router.post(
    "/tools/{tool_id}/test",
    response_model=ApiResponse[dict],
)
async def test_tool(
    tool_id: str,
) -> ApiResponse[dict]:
    tool = store.tools.get(tool_id)

    if not tool:
        return ApiResponse(code=404, message="tool not found", data=None)

    return ApiResponse(
        data={
            "tool_id": tool.tool_id,
            "tool_name": tool.name,
            "success": True,
            "result": {
                "order_id": "10001",
                "status": "未发货",
            },
        }
    )
```

---

## 二十四、MCP Server API
打开：

```text
app/api/v1/mcp_servers.py
```

写入：

```python
from dataclasses import asdict

from fastapi import APIRouter
from pydantic import BaseModel

from app.core.store import store
from app.runtime.schemas import MCPServerDefinition
from app.shared.response import ApiResponse


router = APIRouter()


class CreateMCPServerRequest(BaseModel):
    server_id: str
    name: str
    description: str = ""
    tools: list[str] = []
    resources: list[str] = []


@router.get(
    "/mcp-servers",
    response_model=ApiResponse[list[dict]],
)
async def list_mcp_servers() -> ApiResponse[list[dict]]:
    return ApiResponse(
        data=[
            asdict(server)
            for server in store.mcp_servers.values()
        ]
    )


@router.post(
    "/mcp-servers",
    response_model=ApiResponse[dict],
)
async def create_mcp_server(
    request: CreateMCPServerRequest,
) -> ApiResponse[dict]:
    server = MCPServerDefinition(
        server_id=request.server_id,
        name=request.name,
        description=request.description,
        tools=request.tools,
        resources=request.resources,
    )

    store.mcp_servers[server.server_id] = server

    return ApiResponse(data=asdict(server))


@router.post(
    "/mcp-servers/{server_id}/connect-test",
    response_model=ApiResponse[dict],
)
async def connect_test(
    server_id: str,
) -> ApiResponse[dict]:
    server = store.mcp_servers.get(server_id)

    if not server:
        return ApiResponse(code=404, message="mcp server not found", data=None)

    return ApiResponse(
        data={
            "server_id": server.server_id,
            "connected": True,
            "tools": server.tools,
            "resources": server.resources,
        }
    )
```

---

## 二十五、Chat API
打开：

```text
app/api/v1/chat.py
```

写入：

```python
from dataclasses import asdict

from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.core.config import get_settings
from app.runtime.agent_runtime import agent_runtime
from app.runtime.schemas import ChatRequest
from app.shared.response import ApiResponse


router = APIRouter()


class ChatApiRequest(BaseModel):
    agent_id: str = Field(default="agent_customer_service")
    message: str = Field(..., min_length=1)
    conversation_id: str | None = None


@router.post(
    "/chat",
    response_model=ApiResponse[dict],
)
async def chat(
    request: ChatApiRequest,
) -> ApiResponse[dict]:
    settings = get_settings()

    result = agent_runtime.run_chat(
        ChatRequest(
            tenant_id=settings.default_tenant_id,
            user_id=settings.default_user_id,
            agent_id=request.agent_id,
            message=request.message,
            conversation_id=request.conversation_id,
        )
    )

    return ApiResponse(data=asdict(result))
```

---

## 二十六、Trace API
打开：

```text
app/api/v1/traces.py
```

写入：

```python
from dataclasses import asdict

from fastapi import APIRouter

from app.core.store import store
from app.runtime.trace_recorder import trace_recorder
from app.shared.response import ApiResponse


router = APIRouter()


@router.get(
    "/traces",
    response_model=ApiResponse[list[dict]],
)
async def list_traces() -> ApiResponse[list[dict]]:
    return ApiResponse(
        data=[
            asdict(trace)
            for trace in store.traces.values()
        ]
    )


@router.get(
    "/traces/{trace_id}",
    response_model=ApiResponse[dict],
)
async def get_trace(
    trace_id: str,
) -> ApiResponse[dict]:
    trace = store.traces.get(trace_id)

    if not trace:
        return ApiResponse(code=404, message="trace not found", data=None)

    return ApiResponse(data=asdict(trace))


@router.get(
    "/traces/{trace_id}/tree",
    response_model=ApiResponse[dict],
)
async def get_trace_tree(
    trace_id: str,
) -> ApiResponse[dict]:
    if trace_id not in store.traces:
        return ApiResponse(code=404, message="trace not found", data=None)

    return ApiResponse(
        data={
            "tree": trace_recorder.render_tree(trace_id)
        }
    )
```

---

## 二十七、Cost API
打开：

```text
app/api/v1/costs.py
```

写入：

```python
from dataclasses import asdict
from collections import defaultdict

from fastapi import APIRouter

from app.core.store import store
from app.shared.response import ApiResponse


router = APIRouter()


@router.get(
    "/costs",
    response_model=ApiResponse[list[dict]],
)
async def list_costs() -> ApiResponse[list[dict]]:
    return ApiResponse(
        data=[
            asdict(cost)
            for cost in store.costs.values()
        ]
    )


@router.get(
    "/costs/summary",
    response_model=ApiResponse[dict],
)
async def cost_summary() -> ApiResponse[dict]:
    total_cost = 0.0
    total_input_tokens = 0
    total_output_tokens = 0
    by_agent = defaultdict(float)

    for cost in store.costs.values():
        total_cost += cost.total_cost
        total_input_tokens += cost.input_tokens
        total_output_tokens += cost.output_tokens
        by_agent[cost.agent_id] += cost.total_cost

    return ApiResponse(
        data={
            "total_cost": round(total_cost, 6),
            "total_input_tokens": total_input_tokens,
            "total_output_tokens": total_output_tokens,
            "by_agent": {
                key: round(value, 6)
                for key, value in by_agent.items()
            },
        }
    )
```

---

## 二十八、Health API
打开：

```text
app/api/v1/health.py
```

写入：

```python
from fastapi import APIRouter

from app.core.config import get_settings
from app.core.store import store
from app.shared.response import ApiResponse


router = APIRouter()


@router.get(
    "/health",
    response_model=ApiResponse[dict],
)
async def health() -> ApiResponse[dict]:
    settings = get_settings()

    return ApiResponse(
        data={
            "status": "ok",
            "app_name": settings.app_name,
            "app_version": settings.app_version,
            "models": len(store.models),
            "agents": len(store.agents),
            "knowledge_bases": len(store.knowledge_bases),
            "tools": len(store.tools),
            "mcp_servers": len(store.mcp_servers),
            "traces": len(store.traces),
            "costs": len(store.costs),
        }
    )
```

---

## 二十九、注册 API Router
打开：

```text
app/api/v1/api.py
```

写入：

```python
from fastapi import APIRouter

from app.api.v1.agents import router as agents_router
from app.api.v1.chat import router as chat_router
from app.api.v1.costs import router as costs_router
from app.api.v1.health import router as health_router
from app.api.v1.knowledge_bases import router as knowledge_bases_router
from app.api.v1.mcp_servers import router as mcp_servers_router
from app.api.v1.models import router as models_router
from app.api.v1.tools import router as tools_router
from app.api.v1.traces import router as traces_router


api_router = APIRouter()

api_router.include_router(health_router, tags=["Health"])
api_router.include_router(models_router, tags=["Models"])
api_router.include_router(agents_router, tags=["Agents"])
api_router.include_router(knowledge_bases_router, tags=["Knowledge Bases"])
api_router.include_router(tools_router, tags=["Tools"])
api_router.include_router(mcp_servers_router, tags=["MCP Servers"])
api_router.include_router(chat_router, tags=["Chat"])
api_router.include_router(traces_router, tags=["Traces"])
api_router.include_router(costs_router, tags=["Costs"])
```

---

## 三十、FastAPI 入口
打开：

```text
app/main.py
```

写入：

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.api import api_router
from app.core.config import get_settings
from app.seed import seed_demo_data


settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    debug=settings.app_debug,
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    seed_demo_data()


app.include_router(
    api_router,
    prefix="/api/v1",
)


@app.get("/")
async def root():
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "docs": "/docs",
    }
```

---

## 三十一、运行项目
启动：

```bash
uvicorn app.main:app --reload
```

打开：

```http
http://127.0.0.1:8000/docs
```

测试健康检查：

```bash
curl http://127.0.0.1:8000/api/v1/health
```

查看 Agent：

```bash
curl http://127.0.0.1:8000/api/v1/agents
```

Chat 测试：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/chat" \
  -H "Content-Type: application/json" \
  -d '{
    "agent_id": "agent_customer_service",
    "message": "订单 10001 还没发货，可以退款吗？"
  }'
```

查看 Trace：

```bash
curl http://127.0.0.1:8000/api/v1/traces
```

查看成本：

```bash
curl http://127.0.0.1:8000/api/v1/costs/summary
```

---

## 三十二、测试脚本 01：Seed
创建：

```text
scripts/test_project_01_seed.py
```

写入：

```python
from app.core.store import store
from app.seed import seed_demo_data


def main():
    store.clear()
    result = seed_demo_data()

    print(result)
    print("agents:", list(store.agents.keys()))
    print("models:", list(store.models.keys()))
    print("tools:", list(store.tools.keys()))
    print("mcp_servers:", list(store.mcp_servers.keys()))


if __name__ == "__main__":
    main()
```

---

## 三十三、测试脚本 02：Agent
创建：

```text
scripts/test_project_02_agent.py
```

写入：

```python
from app.core.store import store
from app.seed import seed_demo_data


def main():
    store.clear()
    seed_demo_data()

    agent = store.agents["agent_customer_service"]

    print(agent.name)
    print(agent.mode)
    print(agent.knowledge_base_ids)
    print(agent.tool_ids)
    print(agent.mcp_server_ids)


if __name__ == "__main__":
    main()
```

---

## 三十四、测试脚本 03：Chat
创建：

```text
scripts/test_project_03_chat.py
```

写入：

```python
from dataclasses import asdict

from app.core.store import store
from app.runtime.agent_runtime import agent_runtime
from app.runtime.schemas import ChatRequest
from app.seed import seed_demo_data


def main():
    store.clear()
    seed_demo_data()

    result = agent_runtime.run_chat(
        ChatRequest(
            tenant_id="tenant_demo",
            user_id="user_demo",
            agent_id="agent_customer_service",
            message="订单 10001 还没发货，可以退款吗？",
        )
    )

    print(asdict(result))


if __name__ == "__main__":
    main()
```

---

## 三十五、测试脚本 04：Trace
创建：

```text
scripts/test_project_04_trace.py
```

写入：

```python
from app.core.store import store
from app.runtime.agent_runtime import agent_runtime
from app.runtime.schemas import ChatRequest
from app.runtime.trace_recorder import trace_recorder
from app.seed import seed_demo_data


def main():
    store.clear()
    seed_demo_data()

    result = agent_runtime.run_chat(
        ChatRequest(
            tenant_id="tenant_demo",
            user_id="user_demo",
            agent_id="agent_customer_service",
            message="订单可以退款吗？",
        )
    )

    print("trace_id:", result.trace_id)
    print(trace_recorder.render_tree(result.trace_id))


if __name__ == "__main__":
    main()
```

---

## 三十六、测试脚本 All
创建：

```text
scripts/test_project_all.py
```

写入：

```python
from app.core.store import store
from app.runtime.agent_runtime import agent_runtime
from app.runtime.schemas import ChatRequest
from app.runtime.trace_recorder import trace_recorder
from app.seed import seed_demo_data


def main():
    store.clear()

    print("1. 初始化数据")
    print(seed_demo_data())

    print("=" * 100)
    print("2. 查看 Agent")
    for agent in store.agents.values():
        print(agent.agent_id, agent.name, agent.status)

    print("=" * 100)
    print("3. 执行 Chat")
    result = agent_runtime.run_chat(
        ChatRequest(
            tenant_id="tenant_demo",
            user_id="user_demo",
            agent_id="agent_customer_service",
            message="订单 10001 还没发货，可以退款吗？",
        )
    )
    print("answer:")
    print(result.answer)

    print("=" * 100)
    print("4. 来源")
    for source in result.sources:
        print(source.chunk_id, source.source, source.score)

    print("=" * 100)
    print("5. Tool")
    print(result.tool_results)

    print("=" * 100)
    print("6. MCP")
    print(result.mcp_results)

    print("=" * 100)
    print("7. Trace")
    print(trace_recorder.render_tree(result.trace_id))

    print("=" * 100)
    print("8. Cost")
    for cost in store.costs.values():
        print(cost)


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_project_all.py
```

---

## 三十七、Dockerfile
创建：

```text
Dockerfile
```

写入：

```dockerfile
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .

RUN pip install --upgrade pip \
    && pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY scripts ./scripts

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

---

## 三十八、docker-compose.yml
创建：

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
    container_name: enterprise-ai-agent-platform-api
    ports:
      - "8000:8000"
    env_file:
      - .env
    restart: unless-stopped
```

---

## 三十九、.env.example
创建：

```text
.env.example
```

写入：

```text
APP_NAME=Enterprise AI Agent Platform
APP_ENV=development
APP_DEBUG=true
APP_VERSION=0.1.0

DEFAULT_TENANT_ID=tenant_demo
DEFAULT_USER_ID=user_demo

DEFAULT_LLM_PROVIDER=demo
DEFAULT_LLM_MODEL=demo-fast-model
```

---

## 四十、README.md
创建：

```text
README.md
```

写入：

```markdown
# Enterprise AI Agent Platform

企业级 AI Agent 平台教学版。

## 功能

- Agent 管理
- 模型管理
- 知识库管理
- Tool 管理
- MCP Server 管理
- Chat 调试
- RAG 检索模拟
- Tool 调用模拟
- MCP 调用模拟
- Trace 追踪
- 成本统计

## 本地运行

```
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```text

打开：

```
http://127.0.0.1:8000/docs
```text

## 测试
```
python scripts/test_project_all.py
```bash

## Docker 运行
```
cp .env.example .env
docker compose up -d --build
```text

打开：

```
http://127.0.0.1:8000/docs
```text

## 演示问题
```
订单 10001 还没发货，可以退款吗？
```text

```
---

## 四十一、前端页面设计

教学版可以先只做后端。

==完整毕业项目前端建议做 6 个核心页面：==

```text id="k8gkx3"
1. Dashboard
2. Agent 列表
3. Agent 编辑
4. 知识库管理
5. Chat 调试
6. Trace 详情
```

MVP 前端菜单：

```text
Enterprise AI Agent Platform
├── 工作台
├── Agent 管理
├── 知识库
├── Tool / MCP
├── Chat 调试
├── Trace
└── 成本统计
```

---

## 四十二、前端 Chat 调试页设计
页面布局：

```bash
┌──────────────────────────────────────────────┐
│ Agent 选择器                                  │
├───────────────────────┬──────────────────────┤
│ Chat 消息区            │ Trace / Tool / Source │
│                       │                      │
│ 用户问题               │ Sources              │
│ AI 回答                │ Tool Calls           │
│                       │ MCP Calls            │
│ 输入框                 │ Trace Tree           │
└───────────────────────┴──────────────────────┘
```

核心状态：

```json
type ChatState = {
  agentId: string
  conversationId?: string
  messages: Array<{
    role: 'user' | 'assistant'
    content: string
  }>
  sources: Array<{
    chunk_id: string
    source: string
    score: number
  }>
  toolResults: any[]
  mcpResults: any[]
  traceId?: string
  loading: boolean
}
```

---

## 四十三、前端请求示例
```json
export async function sendChat(message: string, agentId: string) {
  const response = await fetch('/api/v1/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      agent_id: agentId,
      message,
    }),
  })

  const result = await response.json()

  if (result.code !== 0) {
    throw new Error(result.message)
  }

  return result.data
}
```

---

## 四十四、前端 Trace 展示示例
```tsx
type TraceSpan = {
  span_id: string
  name: string
  kind: string
  status: string
  latency_ms: number
}

export function TracePanel({ spans }: { spans: TraceSpan[] }) {
  return (
    <div>
      <h3>执行链路</h3>
      <ol>
        {spans.map((span) => (
          <li key={span.span_id}>
            <strong>{span.name}</strong>
            <span>｜{span.kind}</span>
            <span>｜{span.status}</span>
            <span>｜{span.latency_ms}ms</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
```

---

## 四十五、从教学版升级到生产版
教学版：

```text
InMemoryStore
DemoModelGateway
DemoRAGService
DemoToolGateway
DemoMCPGateway
```

生产版：

```text
PostgreSQL Repository
OpenAI / DeepSeek / Qwen Adapter
pgvector RAGService
HTTP Tool Executor
真实 MCP Client
Redis Cache
PermissionGuard
CostGuard
SecurityGuard
OpenTelemetry Trace
```

升级路径：

```bash
1. Store 替换成 Repository
2. Demo LLM 替换成真实 ModelGateway
3. Demo RAG 替换成 pgvector
4. Demo Tool 替换成 HTTP Tool
5. Demo MCP 替换成真实 MCP Client
6. Trace 落库
7. Cost 落库
8. 增加登录和权限
9. 增加前端页面
10. 增加 Docker Compose 全家桶
```

---

## 四十六、毕业项目演示脚本
录课或者面试时，可以按这个顺序演示：

```text
1. 打开 /docs
2. 调用 /api/v1/health，说明平台数据初始化完成
3. 调用 /api/v1/models，说明模型统一管理
4. 调用 /api/v1/agents，说明 Agent 配置化管理
5. 调用 /api/v1/knowledge-bases，说明知识库绑定
6. 调用 /api/v1/tools，说明业务 Tool 管理
7. 调用 /api/v1/mcp-servers，说明 MCP 接入
8. 调用 /api/v1/chat，输入退款问题
9. 查看返回里的 answer、sources、tool_results、mcp_results
10. 调用 /api/v1/traces/{trace_id}/tree，查看执行链路
11. 调用 /api/v1/costs/summary，查看成本统计
12. 讲解项目架构和升级路径
```

---

## 四十七、面试项目介绍话术
```text
这个项目是我做的一个企业级 AI Agent 平台 MVP，目标不是单纯做一个聊天机器人，而是把企业内部做 Agent 所需要的通用能力平台化。

平台主要包括 Agent 管理、模型管理、知识库管理、Tool 管理、MCP Server 管理、Chat 调试、Agent Runtime、Trace 追踪和成本统计几个模块。

业务上我以电商客服 Agent 为例，创建了一个客服 Agent，绑定售后退款知识库、订单查询 Tool 和订单 MCP Server。用户在 Chat 页面提问“订单还没发货能不能退款”，Agent Runtime 会加载 Agent 配置，先做 RAG 检索，再调用订单查询 Tool 和 MCP Server，然后通过统一 ModelGateway 生成回答。整个过程会记录 Trace，包括 agent.config.load、rag.retrieve、tool.call、mcp.call、llm.call 和 cost.record，同时会记录 token 和成本。

这个项目的重点是架构设计。模型、RAG、Tool、MCP 都通过 Gateway 抽象，Agent Runtime 和业务 Agent 配置解耦，后续新增销售 Agent、HR Agent、研发 Agent，不需要重写底层能力，只需要新增配置和业务工具。
```

---

## 四十八、简历亮点怎么写
```bash
Enterprise AI Agent Platform 企业级智能体平台：
独立设计并实现企业级 AI Agent 平台 MVP，覆盖 Agent 管理、模型配置、知识库管理、Tool 管理、MCP Server 管理、Chat 调试、Agent Runtime、Trace 可观测和成本统计等核心模块，支持企业按业务场景快速创建和调试 AI Agent。

在架构设计上，将 Agent 配置与执行逻辑解耦，通过 AgentDefinition 保存 Prompt、模型、知识库、Tool、MCP 和运行参数，由 AgentRuntime 根据配置动态执行 RAG 检索、Tool 调用、MCP 调用和模型生成。抽象 ModelGateway、RAGService、ToolGateway、MCPGateway，统一屏蔽底层模型供应商、知识库检索、业务工具和 MCP Server 的差异，方便后续扩展真实 OpenAI / DeepSeek / Qwen 模型、pgvector 向量库和企业内部系统。

在可观测和治理上，为每次 Agent Run 生成 trace_id，记录 agent.config.load、rag.retrieve、tool.call、mcp.call、llm.call、cost.record 等执行 Span，并记录 input_tokens、output_tokens、total_cost、sources、tool_results 和 mcp_results，支持从 trace_id 反查一次回答的完整执行链路，方便排查回答错误、工具异常和成本问题。项目支持 FastAPI API 文档和 Docker 一键启动，可作为企业级 Agent 平台的教学版和生产版雏形。
```

---

## 四十九、面试回答：毕业项目整体怎么介绍
```text
我这个毕业项目叫 Enterprise AI Agent Platform，是一个企业级 AI Agent 平台 MVP。

它不是单纯的 ChatBot，而是把 Agent 创建、模型配置、知识库、Tool、MCP、Chat 调试、Trace 和成本统计做成一个平台。业务上我以电商客服 Agent 为例，Agent 绑定售后知识库、订单查询 Tool 和订单 MCP Server。用户提问后，Agent Runtime 会加载配置，执行 RAG 检索、Tool 调用、MCP 调用，再通过 ModelGateway 生成回答，最后记录 Trace 和成本。

这个项目的核心亮点是平台化和可扩展。模型接入通过 ModelGateway，知识库通过 RAGService，业务工具通过 ToolGateway，MCP 通过 MCPGateway，Agent Runtime 只依赖这些抽象，所以后续新增销售 Agent、HR Agent 或数据分析 Agent，不需要重写底层能力。
```

---

## 五十、面试回答：这个项目难点在哪里
```text
这个项目的难点不在于调一个模型接口，而在于怎么把企业级 Agent 的通用能力抽象出来。

第一个难点是 Agent 配置和 Runtime 解耦。Agent 不是写死的 Python 类，而是通过 AgentDefinition 配置 Prompt、模型、知识库、Tool、MCP 和运行参数，Runtime 根据配置执行。

第二个难点是 Gateway 化。ModelGateway 屏蔽不同模型差异，RAGService 屏蔽知识库检索细节，ToolGateway 和 MCPGateway 统一做工具调用入口。

第三个难点是可观测性。每次 Agent Run 都要记录 Trace，能看到 RAG 查了什么、Tool 调了什么、MCP 返回什么、LLM 消耗多少 token 和成本是多少。

第四个难点是后续演进。教学版用内存和 Demo 能力跑通闭环，生产版可以替换成 PostgreSQL、pgvector、Redis、真实 LLM 和真实 MCP。
```

---

## 五十一、面试回答：为什么要有 Agent Runtime
```text
如果没有 Agent Runtime，每个业务 Agent 都会写一套自己的执行逻辑，比如客服 Agent 一套、销售 Agent 一套、HR Agent 一套，后面会非常难维护。

我把 Runtime 独立出来，让它负责加载 Agent 配置、构建上下文、执行 RAG、调用 Tool / MCP、调用模型、记录 Trace 和成本。业务 Agent 只负责保存配置，比如 Prompt、模型、知识库和工具绑定。

这样新增 Agent 时，不需要重写执行框架，只需要新增配置和少量业务工具。
```

---

## 五十二、面试回答：Trace 怎么设计
```text
我把一次 Agent 调用设计成一个 Trace，每个关键步骤设计成 Span。

比如一次客服 Agent 回答会有 agent.config.load、conversation.message.save、rag.retrieve、tool.call、mcp.call、llm.call、cost.record 这些 Span。每个 Span 记录 input、output、status、latency_ms。

这样用户反馈回答错了，我可以通过 trace_id 查到当时检索了哪些 Chunk、调用了哪些工具、MCP 返回了什么、模型消耗了多少 token，以及最终答案是什么。
```

---

## 五十三、面试回答：教学版和生产版有什么区别
```text
教学版主要是为了跑通架构闭环，所以用了 InMemoryStore、DemoModelGateway、DemoRAGService、DemoToolGateway 和 DemoMCPGateway。

生产版会把 InMemoryStore 替换成 PostgreSQL Repository，把 DemoRAGService 替换成 pgvector 检索，把 DemoModelGateway 替换成 OpenAI / DeepSeek / Qwen 等真实模型适配器，把 DemoToolGateway 替换成真实 HTTP Tool Executor，把 DemoMCPGateway 替换成真实 MCP Client，同时补上 Redis 缓存、权限、成本、安全、审计和 OpenTelemetry Trace。
```

---

## 五十四、常见错误一：毕业项目只做一个 ChatBot

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
只做一个 /chat 接口，调用模型返回答案。
```

正确：

```text
做 Agent 管理、模型、知识库、Tool、MCP、Runtime、Trace、Cost 的平台闭环。
```

---

## 五十五、常见错误二：所有逻辑写在一个文件里
错误：

```text
main.py 里写所有接口、模型、RAG、Tool、Trace。
```

正确：

```text
按 API、core、modules、runtime、shared 拆分。
```

---

## 五十六、常见错误三：Agent 写死
错误：

```text
客服 Agent 写一个类，销售 Agent 再写一个类。
```

正确：

```text
Agent 配置化，Runtime 通用化。
```

---

## 五十七、常见错误四：没有 Trace

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
只返回 answer。
```

正确：

```text
返回 answer，同时保存 trace_id、sources、tool_results、mcp_results、cost。
```

---

## 五十八、常见错误五：没有升级路径
错误：

```text
教学版跑通后不知道怎么变成生产版。
```

正确：

```text
提前设计 InMemory -> PostgreSQL、DemoRAG -> pgvector、DemoLLM -> ModelAdapter、DemoTool -> ToolExecutor 的替换路径。
```

---

## 五十九、本章完整复习
这一章我们完成了：

```text
1. 明确毕业项目定位
2. 明确 Enterprise AI Agent Platform 最终效果
3. 定义教学版 MVP 边界
4. 设计客服 Agent 业务闭环
5. 设计项目目录结构
6. 创建 FastAPI 项目
7. 编写统一响应结构
8. 编写 Settings 配置
9. 定义运行时 Schema
10. 定义 AgentDefinition
11. 定义 ModelConfig
12. 定义 KnowledgeBase / KnowledgeChunk
13. 定义 ToolDefinition
14. 定义 MCPServerDefinition
15. 定义 Conversation / Message
16. 定义 Trace / Span / CostRecord
17. 实现 InMemoryStore
18. 实现 Demo 数据初始化
19. 实现 DemoModelGateway
20. 实现 DemoRAGService
21. 实现 DemoToolGateway
22. 实现 DemoMCPGateway
23. 实现 TraceRecorder
24. 实现 AgentRuntime
25. 实现 Agent API
26. 实现 Model API
27. 实现 Knowledge Base API
28. 实现 Tool API
29. 实现 MCP Server API
30. 实现 Chat API
31. 实现 Trace API
32. 实现 Cost API
33. 实现 Health API
34. 注册 FastAPI Router
35. 编写测试脚本
36. 编写 Dockerfile
37. 编写 docker-compose.yml
38. 编写 README
39. 设计前端页面
40. 设计演示流程
41. 设计生产升级路线
42. 准备简历亮点
43. 准备面试话术
44. 总结常见错误
```

---

## 六十、课后任务一：跑通毕业项目
要求：

```text
1. 创建项目目录
2. 安装 requirements.txt
3. 运行 uvicorn app.main:app --reload
4. 打开 /docs
5. 调用 /api/v1/health
6. 确认 demo 数据已初始化
```

---

## 六十一、课后任务二：跑通 Chat 闭环
要求：

```text
1. 调用 /api/v1/chat
2. 输入“订单 10001 还没发货，可以退款吗？”
3. 查看 answer
4. 查看 sources
5. 查看 tool_results
6. 查看 mcp_results
7. 记录 trace_id
```

---

## 六十二、课后任务三：查看 Trace
要求：

```text
1. 使用 chat 返回的 trace_id
2. 调用 /api/v1/traces/{trace_id}
3. 调用 /api/v1/traces/{trace_id}/tree
4. 查看 rag.retrieve
5. 查看 tool.call
6. 查看 mcp.call
7. 查看 llm.call
8. 查看 cost.record
```

---

## 六十三、课后任务四：新增一个销售 Agent
要求：

```text
1. 新增 sales_knowledge_base
2. 新增 sales_script_chunk
3. 新增 query_customer_tool
4. 创建 sales_agent
5. 调用 /api/v1/chat 测试销售话术
```

---

## 六十四、课后任务五：新增一个高风险 Tool
要求：

```text
1. 创建 refund_order Tool
2. risk_level=high
3. requires_approval=true
4. 在 ToolGateway 中识别高风险工具
5. 返回 waiting_approval
6. Trace 里记录 approval.required
```

---

## 六十五、课后任务六：升级 SSE Streaming
要求：

```text
1. 新增 /api/v1/chat/stream
2. 使用 StreamingResponse
3. 输出 run.started
4. 输出 rag.finished
5. 输出 tool.finished
6. 输出 mcp.finished
7. 输出 message.delta
8. 输出 run.finished
```

---

## 六十六、课后任务七：升级 PostgreSQL
要求：

```text
1. 引入 SQLAlchemy
2. 创建 agents 表
3. 创建 knowledge_bases 表
4. 创建 tools 表
5. 创建 mcp_servers 表
6. 创建 traces 表
7. 把 InMemoryStore 替换成 Repository
```

---

## 六十七、课后任务八：升级真实模型
要求：

```text
1. 新增 OpenAIAdapter
2. 新增 DeepSeekAdapter
3. ModelGateway 根据 provider 路由
4. 记录真实 input_tokens
5. 记录真实 output_tokens
6. 计算真实成本
```

---

## 六十八、课后任务九：做前端页面
要求：

```text
1. 创建 Vue3 / React 前端项目
2. 实现 Agent 列表页
3. 实现 Chat 调试页
4. 实现知识库列表页
5. 实现 Trace 详情页
6. 实现成本统计页
```

---

## 六十九、课后任务十：打包成简历项目
要求：

```text
整理项目说明文档：

1. 项目背景
2. 技术栈
3. 系统架构
4. 核心模块
5. 业务流程
6. 技术难点
7. 项目亮点
8. 可观测和成本
9. 部署方式
10. 后续规划
```

---

## 七十、全课总结

> [!success] 复盘要点
> 复盘时重点看这一节。

这一章是第 70 章，也是整门课最后一章。

我们从第 1 章开始：

```text
Python
FastAPI
Pydantic
异步编程
数据库
Redis
LLM API
Prompt
Streaming
Structured Output
Tool Calling
LangChain
LangGraph
RAG
DeepAgents
MCP
Multi-Agent
企业级架构
权限
成本
安全
可观测
性能
Docker
CI/CD
需求分析
架构设计
毕业项目
```

最后收束成：

```text
Enterprise AI Agent Platform
```

==这就是这门课的完整闭环。==

---

## 七十一、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 70 章我们就讲完了。

这也是整门《AI Agent 全栈开发实战》课程的最后一章。

这一章我们完成了毕业项目：

## Enterprise AI Agent Platform
大家一定要记住：

```text
毕业项目不要只做一个聊天机器人。
要做一个企业级 AI Agent 平台的最小闭环。
```

这个闭环包括：

```bash
Agent 管理
模型管理
知识库管理
Tool 管理
MCP Server 管理
Chat 调试
Agent Runtime
RAG 检索
Tool 调用
MCP 调用
Trace 追踪
成本统计
Docker 启动
```

本章我们用教学版代码跑通了一个电商客服 Agent：

```text
用户问：订单还没发货，可以退款吗？
Agent 加载配置
检索退款知识库
调用订单查询 Tool
调用订单 MCP Server
生成回答
记录 Trace
统计成本
返回结果
```

面试里你可以这样总结：

```text
我做过一个企业级 AI Agent 平台 MVP，目标不是单纯做 ChatBot，而是把企业内部创建和治理 Agent 的通用能力平台化。平台支持 Agent 管理、模型配置、知识库绑定、Tool / MCP 接入、Chat 调试、Agent Runtime、Trace 追踪和成本统计。技术上通过 ModelGateway、RAGService、ToolGateway、MCPGateway 屏蔽底层能力差异，通过 AgentRuntime 按配置动态执行 RAG、Tool、MCP 和模型调用，并为每次 Agent Run 记录 Trace 和 Cost。教学版用内存和 Demo 能力跑通闭环，生产版可以升级为 PostgreSQL、pgvector、Redis、真实模型和真实 MCP。
```

==这就是本门课程最终要交付给学员的项目能力：==

```text
能讲清楚架构，
能写出代码，
能跑出演示，
能包装简历，
能应对面试。
```

到这里，全课结束。

---

> [!success] 一句话带走
> ==平台级项目的完成标志，是能用一个脚本跑通全链路并留下可查的 Trace。==

> [!quote] 关于本文档
> 由原始讲义 `第 70 章｜企业实战项目开发：Enterprise AI Agent Platform.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
