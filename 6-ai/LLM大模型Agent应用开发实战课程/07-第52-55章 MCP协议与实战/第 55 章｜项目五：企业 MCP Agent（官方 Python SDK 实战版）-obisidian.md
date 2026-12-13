---
title: "第 55 章补充｜项目五官方 Python SDK 实战版"
chapter: "55"
source: "第 55 章｜项目五：企业 MCP Agent（官方 Python SDK 实战版）.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - mcp
  - python-sdk
  - 项目实战
---

# 第 55 章补充｜项目五官方 Python SDK 实战版

> [!abstract] 本章重点
>
> - ==用官方 SDK 重写同一项目== — 对照教学版，能看清协议层到底替你做了什么。
> - ==真实 Server / Client 进程与教学版模拟不同== — 传输、错误处理、生命周期都要真处理。
> - ==重点看工具注册与调用返回结构== — 两边数据结构对齐，迁移成本才低。

> [!note] 大白话
>
> - **官方 SDK**：MCP 协议的标准实现库，负责传输、握手、消息格式。

> [!info] 导航与来源
> - 原始讲义：[[第 55 章｜项目五：企业 MCP Agent（官方 Python SDK 实战版）|打开原始讲义]]
> - [[第 54 章｜Agent + MCP|上一章｜第 54 章]]
> - [[第 56 章｜Multi-Agent 为什么出现|下一章｜第 56 章]]
> - 本章所有内容均保留，未删改原文。

### 一、项目目标
前面第 52～54 章，我们已经学习了 MCP 的基本概念、MCP Server 开发、MCP Client 通讯，以及 stdio 和 Streamable HTTP 两种传输方式。

本章不再停留在单个工具的 Demo，而是把这些能力组合起来，开发一个企业级 MCP Agent。

项目围绕企业常见的三个业务领域展开：

1. 订单系统：查询订单、查询订单状态。
2. CRM 系统：查询客户信息、客户跟进记录。
3. 企业知识库：查询退款规则、订单处理规范等知识。

同时，在 Agent 和 MCP Server 之间增加企业级控制能力：

+ MCP Server 注册与管理。
+ 动态工具发现。
+ 根据用户角色过滤工具。
+ Agent 自动选择工具。
+ 高风险退款操作审批。
+ 工具调用记录与 Trace。
+ FastAPI 对外提供统一入口。

==本章的重点不是重复实现 MCP 协议，而是使用官方 SDK 完成通讯，把精力放在企业业务架构上。==

### 二、整体架构
```markdown
                        用户
                         │
                         ▼
                  FastAPI API
                         │
                         ▼
                 Enterprise Agent
                         │
                 ┌───────┴────────┐
                 ▼                ▼
             LLM Provider     Intent Router
                 │                │
                 └───────┬────────┘
                         ▼
                     MCP Gateway
                         │
              ┌──────────┼──────────┐
              ▼          ▼          ▼
          Order MCP   CRM MCP     KB MCP
           Server     Server     Server
              │          │          │
              ▼          ▼          ▼
           订单数据    客户数据    知识数据

        Gateway 同时负责权限校验、审批和 Trace
```

这里需要明确一个边界：

**官方 MCP SDK 负责协议通讯和工具调用，企业 MCP Gateway 负责业务治理。**

例如：

+ `Client` 负责连接 MCP Server、发现工具和调用工具。
+ `MCPServer` 负责将 Python 函数注册成 MCP 工具。
+ `MCPGateway` 负责工具目录、角色权限、审批和调用日志。
+ `EnterpriseAgent` 负责调用大模型，并根据模型返回的工具调用请求执行相应操作。

不要把用户权限全部交给大模型判断。权限校验必须在工具实际执行前由业务代码完成。

### 三、项目技术栈
| 模块 | 技术 |
| --- | --- |
| Python 环境与依赖 | uv |
| MCP Server | 官方 `modelcontextprotocol/python-sdk` |
| MCP Client | 官方 SDK `Client` |
| 传输方式 | stdio |
| API 服务 | FastAPI |
| 大模型 | OpenAI 兼容 API |
| Agent 工具调用 | LangChain `ChatOpenAI` |
| 业务数据 | 教学用模拟数据 |
| 审计 | Python 日志与内存 Trace |


本章先实现可运行的教学版。订单、客户和知识库使用模拟数据，目的是把 MCP 通讯链路跑通。后续可以将这些数据访问函数替换成真实的数据库或企业内部 API。

### 四、创建项目
#### 4.1 初始化
```bash
uv init --python 3.13 chapter55-enterprise-mcp-agent
cd chapter55-enterprise-mcp-agent
```

如果你已经有项目目录，不要重复执行 `uv init`，直接进入原项目目录即可。

#### 4.2 安装依赖
```bash
uv add "mcp[cli]>=2,<3" fastapi "uvicorn[standard]" httpx langchain-openai python-dotenv
```

同步依赖：

```bash
uv lock
uv sync
```

项目统一使用 `uv`，不需要手动执行 `pip install`。

#### 4.3 创建目录
```text
chapter55-enterprise-mcp-agent/
├── .env
├── .gitignore
├── pyproject.toml
├── uv.lock
├── app/
│   ├── __init__.py
│   ├── main.py
│   ├── agent.py
│   ├── gateway.py
│   ├── schemas.py
│   ├── mock_systems.py
│   └── servers/
│       ├── __init__.py
│       ├── order_server.py
│       ├── crm_server.py
│       └── kb_server.py
└── scripts/
    └── test_api.py
```

各模块职责：

+ `mock_systems.py`：模拟企业业务数据。
+ `servers/`：三个独立的 MCP Server。
+ `gateway.py`：MCP Client、工具发现、角色权限、审批和 Trace。
+ `agent.py`：大模型工具调用循环。
+ `main.py`：FastAPI 入口。
+ `schemas.py`：API 请求与响应结构。

### 五、配置环境变量
在项目根目录创建 `.env`：

```http
OPENAI_API_KEY=替换成你的真实API_KEY
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
```

如果使用 DeepSeek 或其他兼容 OpenAI API 的模型，请修改对应的地址、模型名称和 API Key。

`.env` 不应提交到 Git 仓库。

`.gitignore`：

```bash
.env
.venv/
__pycache__/
*.py[cod]
```

### 六、模拟企业业务系统
文件：`app/mock_systems.py`

真实企业架构中，MCP Server 通常只是业务能力的适配层，不应该把全部业务数据和业务规则写死在 Server 内部。

这里用模拟数据演示。实际接入企业系统时，可以把这些函数替换成数据库查询或 HTTP API 调用。

```python
ORDERS = {
    "O1001": {
        "order_id": "O1001",
        "customer_id": "C1001",
        "amount": 26800,
        "status": "shipped",
        "status_text": "已发货",
    },
    "O1002": {
        "order_id": "O1002",
        "customer_id": "C1002",
        "amount": 6800,
        "status": "pending",
        "status_text": "待发货",
    },
}

CUSTOMERS = {
    "C1001": {
        "customer_id": "C1001",
        "name": "星河科技",
        "level": "VIP",
        "owner": "张三",
        "last_contact": "2026-10-18",
    },
    "C1002": {
        "customer_id": "C1002",
        "name": "云帆科技",
        "level": "普通客户",
        "owner": "李四",
        "last_contact": "2026-10-16",
    },
}

KNOWLEDGE = {
    "refund_policy": (
        "退款申请需要验证订单状态、退款金额和申请原因。"
        "高风险退款必须由有权限的人员审批。"
    ),
    "shipping_policy": (
        "待发货订单由仓储系统处理。"
        "已经发货的订单需要先查询物流状态。"
    ),
}


def query_order(order_id: str) -> dict:
    order = ORDERS.get(order_id)

    if order is None:
        return {
            "success": False,
            "message": f"订单 {order_id} 不存在",
        }

    return {
        "success": True,
        "data": order,
    }


def query_customer(customer_id: str) -> dict:
    customer = CUSTOMERS.get(customer_id)

    if customer is None:
        return {
            "success": False,
            "message": f"客户 {customer_id} 不存在",
        }

    return {
        "success": True,
        "data": customer,
    }


def query_knowledge(topic: str) -> dict:
    content = KNOWLEDGE.get(topic)

    if content is None:
        return {
            "success": False,
            "message": f"知识主题 {topic} 不存在",
        }

    return {
        "success": True,
        "data": {
            "topic": topic,
            "content": content,
        },
    }


def request_refund(
    order_id: str,
    reason: str,
) -> dict:
    """教学用退款操作模拟，不会真正执行退款。"""

    order = ORDERS.get(order_id)

    if order is None:
        return {
            "success": False,
            "message": f"订单 {order_id} 不存在",
        }

    return {
        "success": True,
        "message": "退款申请已提交至模拟审批流程",
        "order_id": order_id,
        "reason": reason,
        "status": "pending_approval",
    }
```

### 七、创建三个 MCP Server
三个 Server 都使用官方 Python SDK。每个 Server 暴露自己的业务工具，Agent 不需要知道底层业务数据具体存储在哪里。

#### 7.1 订单 MCP Server
文件：`app/servers/order_server.py`

```python
from mcp.server import MCPServer

from app.mock_systems import query_order, request_refund

mcp = MCPServer(
    "order-server",
    instructions="提供企业订单查询和退款申请工具。",
)


@mcp.tool()
def get_order(order_id: str) -> dict:
    """根据订单编号查询订单信息。"""

    return query_order(order_id)


@mcp.tool()
def refund_order(
    order_id: str,
    reason: str,
) -> dict:
    """提交退款申请。此工具会创建待审批申请，不会直接退款。"""

    return request_refund(order_id, reason)


if __name__ == "__main__":
    mcp.run()
```

这里的 `@mcp.tool()` 是官方 SDK 提供的工具注册方式。

SDK 会根据函数名、类型注解和 docstring 生成工具定义，Client 可以通过 `list_tools()` 获取这些定义。

==注意：这里的 `refund_order` 只是一个模拟业务工具。真正的退款执行必须放在受权限保护的审批流程之后。==

#### 7.2 CRM MCP Server
文件：`app/servers/crm_server.py`

```python
from mcp.server import MCPServer

from app.mock_systems import query_customer

mcp = MCPServer(
    "crm-server",
    instructions="提供企业客户信息查询能力。",
)


@mcp.tool()
def get_customer(customer_id: str) -> dict:
    """根据客户编号查询客户信息。"""

    return query_customer(customer_id)


if __name__ == "__main__":
    mcp.run()
```

#### 7.3 知识库 MCP Server
文件：`app/servers/kb_server.py`

```python
from mcp.server import MCPServer

from app.mock_systems import query_knowledge

mcp = MCPServer(
    "knowledge-server",
    instructions="提供企业制度和业务规则查询能力。",
)


@mcp.tool()
def search_knowledge(topic: str) -> dict:
    """根据主题查询企业知识库内容。"""

    return query_knowledge(topic)


if __name__ == "__main__":
    mcp.run()
```

目前知识库使用字典模拟。真实项目可以进一步接入 RAG 检索服务，但 MCP 工具的调用方式不需要因此改变。

### 八、实现企业 MCP Gateway
文件：`app/gateway.py`

==这是本章最核心的企业级代码。==

Gateway 通过官方 MCP Client 启动并连接三个 MCP Server，动态发现工具，然后在调用工具前执行权限检查、退款审批检查和 Trace 记录。

#### 8.1 用户角色与权限规则
本案例定义三个角色：

| 角色 | 允许的业务工具 |
| --- | --- |
| `sales` | 查询订单、查询客户、查询知识 |
| `support` | 查询订单、查询客户、查询知识、提交退款申请 |
| `finance` | 查询订单、查询客户、查询知识、提交退款申请 |


这里将“提交退款申请”和“执行退款”区分开。即使用户有提交申请的权限，也不代表他有权直接执行退款。

文件 `app/gateway.py`：

```python
import logging
import time
import uuid

from mcp import Client, StdioServerParameters

logger = logging.getLogger(__name__)

SERVER_CONFIG = {
    "order": {
        "command": "uv",
        "args": [
            "run",
            "--project",
            ".",
            "python",
            "-m",
            "app.servers.order_server",
        ],
        "tools": {"get_order", "refund_order"},
    },
    "crm": {
        "command": "uv",
        "args": [
            "run",
            "--project",
            ".",
            "python",
            "-m",
            "app.servers.crm_server",
        ],
        "tools": {"get_customer"},
    },
    "knowledge": {
        "command": "uv",
        "args": [
            "run",
            "--project",
            ".",
            "python",
            "-m",
            "app.servers.kb_server",
        ],
        "tools": {"search_knowledge"},
    },
}

ROLE_TOOLS = {
    "sales": {
        "get_order",
        "get_customer",
        "search_knowledge",
    },
    "support": {
        "get_order",
        "get_customer",
        "search_knowledge",
        "refund_order",
    },
    "finance": {
        "get_order",
        "get_customer",
        "search_knowledge",
        "refund_order",
    },
}


class MCPGateway:
    def __init__(self):
        self.traces: list[dict] = []
        self.approvals: list[dict] = []

    def get_allowed_tools(self, role: str) -> set[str]:
        return ROLE_TOOLS.get(role, set())

    async def discover_tools(self, role: str) -> list[dict]:
        """动态发现工具，并根据角色过滤。"""

        allowed = self.get_allowed_tools(role)
        discovered = []

        for server_name, config in SERVER_CONFIG.items():
            params = StdioServerParameters(
                command=config["command"],
                args=config["args"],
            )

            async with Client(params) as client:
                result = await client.list_tools()

                for tool in result.tools:
                    if tool.name not in config["tools"]:
                        continue

                    if tool.name not in allowed:
                        continue

                    discovered.append({
                        "server": server_name,
                        "name": tool.name,
                        "description": tool.description or "",
                        "input_schema": tool.input_schema,
                    })

        return discovered

    async def call_tool(
        self,
        role: str,
        tool_name: str,
        arguments: dict,
        approved: bool = False,
    ) -> dict:
        """执行权限校验、审批检查、MCP 工具调用和 Trace。"""

        trace_id = str(uuid.uuid4())
        started_at = time.perf_counter()

        allowed = self.get_allowed_tools(role)

        if tool_name not in allowed:
            return self._record_trace({
                "trace_id": trace_id,
                "tool": tool_name,
                "role": role,
                "status": "permission_denied",
                "duration_ms": 0,
                "result": {
                    "success": False,
                    "message": "当前用户没有权限调用该工具",
                },
            })

        if tool_name == "refund_order":
            approval = {
                "approval_id": str(uuid.uuid4()),
                "trace_id": trace_id,
                "tool": tool_name,
                "role": role,
                "arguments": arguments,
                "status": "approved" if approved else "pending",
            }

            self.approvals.append(approval)

            if not approved:
                return self._record_trace({
                    "trace_id": trace_id,
                    "tool": tool_name,
                    "role": role,
                    "status": "pending_approval",
                    "duration_ms": 0,
                    "result": {
                        "success": False,
                        "approval_id": approval["approval_id"],
                        "message": "退款申请需要人工审批，尚未调用业务工具",
                    },
                })

        server_name = next(
            (
                name
                for name, config in SERVER_CONFIG.items()
                if tool_name in config["tools"]
            ),
            None,
        )

        if server_name is None:
            return self._record_trace({
                "trace_id": trace_id,
                "tool": tool_name,
                "role": role,
                "status": "tool_not_found",
                "duration_ms": 0,
                "result": {
                    "success": False,
                    "message": "没有找到对应的 MCP Server",
                },
            })

        config = SERVER_CONFIG[server_name]

        params = StdioServerParameters(
            command=config["command"],
            args=config["args"],
        )

        try:
            async with Client(params) as client:
                result = await client.call_tool(
                    tool_name,
                    arguments,
                )

                payload = {
                    "structured_content": result.structured_content,
                    "content": [
                        getattr(item, "text", "")
                        for item in result.content
                    ],
                    "is_error": result.is_error,
                }

                status = "tool_error" if result.is_error else "success"

        except Exception as exc:
            logger.exception(
                "MCP tool call failed: %s",
                tool_name,
            )

            payload = {
                "success": False,
                "message": f"{type(exc).__name__}: {exc}",
            }
            status = "exception"

        duration_ms = round(
            (time.perf_counter() - started_at) * 1000,
            2,
        )

        return self._record_trace({
            "trace_id": trace_id,
            "tool": tool_name,
            "server": server_name,
            "role": role,
            "status": status,
            "duration_ms": duration_ms,
            "result": payload,
        })

    def _record_trace(self, trace: dict) -> dict:
        self.traces.append(trace)

        logger.info(
            "mcp_trace=%s",
            trace,
        )

        return trace


gateway = MCPGateway()
```

#### 8.2 这里为什么使用官方 Client？
最关键的代码是：

```python
async with Client(params) as client:
    result = await client.list_tools()
```

以及：

```python
async with Client(params) as client:
    result = await client.call_tool(
        tool_name,
        arguments,
    )
```

`Client` 接收 `StdioServerParameters` 时，会通过 stdio 启动 MCP Server 子进程。

==因此，Gateway 不需要自己实现 JSON-RPC 消息解析、工具协议和标准输入输出处理。==

#### 8.3 为什么权限必须在 Gateway 检查？
假设销售人员询问：

帮我提交订单 O1001 的退款申请。

大模型可能决定调用 `refund_order`。

但大模型的工具选择不等于授权。Gateway 必须再次检查当前用户是否有权限，并判断是否需要审批。

这可以避免用户通过自然语言诱导模型调用不应该使用的工具。

#### 8.4 本章审批功能的边界
本案例使用内存列表模拟审批记录，主要用于演示流程。

当前实现中，`approved=True` 只是内部调用参数，并不是完整的生产审批系统。真实项目不能让普通 API 请求直接传入这个参数就获得审批权限。

生产环境需要：

+ 持久化审批记录。
+ 使用独立的审批接口。
+ 校验审批人的身份和角色。
+ 绑定审批记录与具体业务参数。
+ 防止重复审批和重复执行。
+ 在真正执行退款前再次校验订单状态与权限。

### 九、实现 Agent 工具调用
文件：`app/agent.py`

这里使用 LangChain 的 `ChatOpenAI` 调用兼容 OpenAI API 的模型。

Agent 先通过 Gateway 获取当前角色可用的工具，再把工具定义传给大模型。大模型决定是否调用工具，实际调用仍然由 Gateway 完成。

```python
import json
import os

from langchain_core.messages import (
HumanMessage,
SystemMessage,
ToolMessage,
)
from langchain_openai import ChatOpenAI

from app.gateway import gateway


def to_llm_tool(tool: dict) -> dict:
    return {
        "type": "function",
        "function": {
            "name": tool["name"],
            "description": tool["description"],
            "parameters": tool["input_schema"],
        },
    }


async def run_agent(
    question: str,
    role: str,
) -> dict:
    if not os.getenv("OPENAI_API_KEY"):
        raise RuntimeError(
            "请先在 .env 中配置 OPENAI_API_KEY"
        )

    model = ChatOpenAI(
        model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
        api_key=os.getenv("OPENAI_API_KEY"),
        base_url=os.getenv("OPENAI_BASE_URL") or None,
        temperature=0,
    )

    # 第一步：发现当前角色有权限使用的工具
    tools = await gateway.discover_tools(role)

    if not tools:
        return {
            "success": False,
            "message": "当前角色没有可用的 MCP 工具",
        }

    llm = model.bind_tools([
        to_llm_tool(tool)
        for tool in tools
    ])

    messages = [
        SystemMessage(
            content=(
                "你是企业业务 Agent。"
                "必须根据 MCP 工具的实际结果回答问题，"
                "不能编造订单、客户或知识库数据。"
                "涉及退款时，只能提交退款申请，"
                "不得声称退款已经实际完成。"
            )
        ),
        HumanMessage(content=question),
    ]

    # 第二步：执行大模型工具调用循环
    max_rounds = 6

    for _ in range(max_rounds):
        response = await llm.ainvoke(messages)
        messages.append(response)

        if not response.tool_calls:
            return {
                "success": True,
                "role": role,
                "answer": response.content,
                "traces": gateway.traces[-10:],
            }

        for call in response.tool_calls:
            tool_name = call["name"]
            arguments = call["args"]

            # 第三步：Gateway 重新校验权限并调用 MCP Server
            result = await gateway.call_tool(
                role=role,
                tool_name=tool_name,
                arguments=arguments,
            )

            # 第四步：把真实工具结果返回给大模型
            messages.append(
                ToolMessage(
                    content=json.dumps(
                        result,
                        ensure_ascii=False,
                        default=str,
                    ),
                    tool_call_id=call["id"],
                )
            )

    return {
        "success": False,
        "message": "Agent 已达到最大工具调用轮数",
        "traces": gateway.traces[-10:],
    }
```

注意，这个教学版在同一个进程中保存了 Trace。生产环境应使用请求级上下文和持久化审计记录，避免多个并发请求互相混淆。

### 十、实现 FastAPI 接口
文件：`app/schemas.py`

```python
from pydantic import BaseModel, Field


class AgentRequest(BaseModel):
    question: str = Field(min_length=1, max_length=4000)
    role: str = Field(default="sales")
```

文件：`app/main.py`

```python
from contextlib import asynccontextmanager
import logging
import os

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException

from app.agent import run_agent
from app.gateway import gateway
from app.schemas import AgentRequest

load_dotenv()

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


app = FastAPI(
    title="Enterprise MCP Agent",
    version="1.0.0",
    lifespan=lifespan,
)


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "service": "enterprise-mcp-agent",
    }


@app.get("/api/v1/mcp/tools")
async def list_tools(role: str = "sales"):
    tools = await gateway.discover_tools(role)

    return {
        "role": role,
        "tools": tools,
    }


@app.post("/api/v1/agent/chat")
async def chat(request: AgentRequest):
    try:
        return await run_agent(
            question=request.question,
            role=request.role,
        )
    except RuntimeError as exc:
        raise HTTPException(
            status_code=500,
            detail=str(exc),
        ) from exc


@app.get("/api/v1/mcp/traces")
async def list_traces():
    return {
        "items": gateway.traces[-100:],
    }


@app.get("/api/v1/mcp/approvals")
async def list_approvals():
    return {
        "items": gateway.approvals[-100:],
    }
```

这里的 `role` 只是教学用请求参数。真实企业项目不能相信客户端自行声明的角色，应该从经过认证的用户身份中解析角色，并在服务端完成授权。

### 十一、启动与测试
#### 11.1 启动 FastAPI
在项目根目录执行：

```bash
uv run uvicorn app.main:app --reload --port 8000
```

这里不需要提前手动启动三个 MCP Server。Gateway 会在执行工具发现或工具调用时启动对应的 stdio MCP Server 子进程。

#### 11.2 测试健康检查
```bash
curl http://127.0.0.1:8000/health
```

预期返回：

```json
{
  "status": "ok",
  "service": "enterprise-mcp-agent"
}
```

#### 11.3 查看销售人员可以使用的工具
```bash
curl "http://127.0.0.1:8000/api/v1/mcp/tools?role=sales"
```

应该只能看到查询订单、查询客户、查询知识库等允许的工具，不应包含 `refund_order`。

#### 11.4 查询订单
```bash
curl -X POST \
  "http://127.0.0.1:8000/api/v1/agent/chat" \
  -H "Content-Type: application/json" \
  -d '{
    "role": "sales",
    "question": "帮我查询订单 O1001 的金额和当前状态"
  }'
```

预期执行流程：

```markdown
用户问题
   ↓
FastAPI
   ↓
Agent 获取 sales 角色可用工具
   ↓
大模型选择 get_order
   ↓
MCP Gateway 权限校验
   ↓
官方 MCP Client 启动 Order MCP Server
   ↓
Client.call_tool("get_order", ...)
   ↓
MCP Server 查询模拟业务数据
   ↓
返回订单信息
   ↓
大模型生成最终回答
```

#### 11.5 查询客户信息
```bash
curl -X POST \
  "http://127.0.0.1:8000/api/v1/agent/chat" \
  -H "Content-Type: application/json" \
  -d '{
    "role": "sales",
    "question": "查询客户 C1001 的等级、负责人和最近联系时间"
  }'
```

Agent 应当调用 `get_customer`，再根据工具返回结果回答。

#### 11.6 查询企业知识
```bash
curl -X POST \
  "http://127.0.0.1:8000/api/v1/agent/chat" \
  -H "Content-Type: application/json" \
  -d '{
    "role": "support",
    "question": "请查询公司的退款规则，并总结申请退款需要注意什么"
  }'
```

Agent 应当调用 `search_knowledge`，再根据真实返回的知识内容生成回答。

### 十二、退款审批演示
退款是高风险业务操作。本项目将其设计为“提交申请”和“实际执行退款”两个不同阶段。

销售角色没有提交退款申请的权限。如果模型尝试调用 `refund_order`，Gateway 仍会拒绝执行。

支持角色可以提交退款申请，但当前版本会在调用业务工具之前创建待审批记录，并返回 `pending_approval`。

#### 12.1 通过 Gateway 测试权限和审批
可以在 `scripts/test_api.py` 中写一个直接调用 Gateway 的测试：

```python
import asyncio

from app.gateway import gateway


async def main():
    # 销售角色没有退款申请权限
    denied = await gateway.call_tool(
        role="sales",
        tool_name="refund_order",
        arguments={
            "order_id": "O1001",
            "reason": "客户申请退款",
        },
    )

    print("销售角色：", denied)

    # 支持角色有提交申请权限，但仍需审批
    pending = await gateway.call_tool(
        role="support",
        tool_name="refund_order",
        arguments={
            "order_id": "O1001",
            "reason": "客户申请退款",
        },
    )

    print("支持角色：", pending)


if __name__ == "__main__":
    asyncio.run(main())
```

运行：

```bash
uv run python scripts/test_api.py
```

==注意：此脚本的执行环境必须能够从项目根目录导入 `app` 包。建议始终在项目根目录运行。==

预期结果：

+ 销售角色：`permission_denied`。
+ 支持角色：`pending_approval`。
+ 在待审批状态下，不应调用 `refund_order` MCP 工具。

这个设计体现了企业级 Agent 的一个重要原则：

**大模型可以建议调用工具，但不能绕过业务系统的权限和审批。**

本章暂不实现真正的审批人认证和审批执行接口。不要通过简单地把 `approved=True` 传给普通 API 来模拟生产审批。

### 十三、查看 Trace 和审批记录
查看最近的工具调用记录：

```bash
curl http://127.0.0.1:8000/api/v1/mcp/traces
```

查看待审批记录：

```bash
curl http://127.0.0.1:8000/api/v1/mcp/approvals
```

Trace 用于排查以下问题：

+ 用户的问题触发了哪些工具？
+ 哪个 MCP Server 被调用？
+ 工具调用成功还是失败？
+ 是否发生权限拒绝？
+ 调用耗时是多少？
+ 退款申请是否进入审批流程？

本章使用内存列表保存记录，服务重启后会丢失。生产环境应把 Trace、审批记录和工具调用结果写入数据库，并配置日志脱敏、保留期限和访问权限。

### 十四、进一步升级到企业生产架构
当前项目已经使用官方 MCP SDK 完成了真实协议通讯，但它仍然是教学版。要用于生产，还需要补齐以下内容。

#### 14.1 Server 注册中心
当前使用 `SERVER_CONFIG` 配置 MCP Server。

后续可以改为数据库注册中心，保存：

+ Server 名称和地址。
+ Transport 类型。
+ 工具清单和版本。
+ 健康状态。
+ 认证方式。
+ 超时和重试策略。

#### 14.2 持久化权限系统
当前的 `ROLE_TOOLS` 是静态字典。

生产环境可以设计：

```text
users
roles
permissions
role_permissions
mcp_servers
mcp_tools
```

权限判断应同时考虑用户身份、租户、部门、岗位和业务数据范围，而不是只看工具名称。

#### 14.3 高风险操作审批
退款等操作应拆成：

```markdown
提交退款申请
      ↓
持久化审批记录
      ↓
审批人身份认证
      ↓
审批权限校验
      ↓
审批通过
      ↓
业务参数与订单状态复核
      ↓
幂等执行退款
      ↓
记录执行结果与审计日志
```

#### 14.4 从 stdio 升级到 Streamable HTTP
当多个 Agent 或多个应用需要共享企业 MCP 服务时，可以把 MCP Server 独立部署为 HTTP 服务。

此时 Gateway 的 Client 连接方式从：

```python
from mcp import Client, StdioServerParameters

params = StdioServerParameters(
    command="uv",
    args=["run", "python", "-m", "app.servers.order_server"],
)

async with Client(params) as client:
    tools = await client.list_tools()
```

调整为：

```python
from mcp import Client

async with Client("http://127.0.0.1:8101/mcp") as client:
    tools = await client.list_tools()
```

Server 端则需要以 Streamable HTTP 模式启动，并正确配置服务端口、认证、网络访问和部署方式。

==注意：只替换 Client URL 不会自动把 stdio Server 变成 HTTP Server；Server 本身也必须配置并启动为对应的 Transport。==

### 十五、本章总结
本章完成了一个基于官方 `modelcontextprotocol/python-sdk` 的企业 MCP Agent 教学项目。

核心知识点：

1. 使用 `MCPServer` 和 `@mcp.tool()` 创建真正的 MCP Server。
2. 使用 `Client` 和 `StdioServerParameters` 连接多个 MCP Server。
3. 通过 `list_tools()` 动态发现工具。
4. 通过 `call_tool()` 调用工具。
5. 使用 Gateway 在工具执行前进行角色权限检查。
6. 将高风险退款操作设计为待审批流程。
7. 使用 FastAPI 暴露 Agent、工具发现和审计接口。
8. 理解 stdio 与 Streamable HTTP 的架构差异。

需要特别强调：本章已经采用真实 MCP 协议，但业务数据、审批持久化和权限体系仍是教学实现。真正的企业级项目还需要补齐身份认证、数据权限、审批执行、幂等、数据库持久化、异常治理和可观测性。

最终要建立的工程思维是：

**不要自己重复造 MCP 协议轮子，而是使用官方 SDK 处理通讯，把企业级能力放在权限、审批、业务编排和审计这些真正需要业务设计的地方。**

### 官方参考资料
+ 官方 Python SDK：[https://github.com/modelcontextprotocol/python-sdk](https://github.com/modelcontextprotocol/python-sdk)
+ 官方 Client 文档：[https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/client/index.md](https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/client/index.md)
+ 官方 Client Transports 文档：[https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/client/transports.md](https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/client/transports.md)
+ 官方 Server 入门文档：[https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/get-started/first-steps.md](https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/get-started/first-steps.md)

---

> [!success] 一句话带走
> ==教学版解决「看得懂」，官方 SDK 版解决「上得了生产」。==

> [!quote] 关于本文档
> 由原始讲义 `第 55 章｜项目五：企业 MCP Agent（官方 Python SDK 实战版）.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
