---
title: "第 54 章补充｜从真实 MCP Client 到企业业务系统"
chapter: "54"
source: "第 54 章｜Agent + MCP：从真实 MCP Client 到企业业务系统.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - mcp
  - 企业集成
  - client
---

# 第 54 章补充｜从真实 MCP Client 到企业业务系统

> [!abstract] 本章重点
>
> - ==用官方 MCP Python SDK 创建 Server== — 把业务接口逐个包装成工具。
> - ==配置分三块：大模型、MCP Server 地址、企业系统地址== — 环境相关参数集中放 .env。
> - ==模拟数据覆盖员工 / 订单 / 发票 / 部门预算== — 典型企业查询场景，练的是权限和路由。
> - ==真实 Client 与 Server 是进程间调用== — 和教学版「同进程函数调用」的执行路径不同。

> [!note] 大白话
>
> - **企业业务系统**：已经存在的订单、财务、HR 等接口，MCP 只做包装不重写。

> [!info] 导航与来源
> - 原始讲义：[[第 54 章｜Agent + MCP：从真实 MCP Client 到企业业务系统|打开原始讲义]]
> - [[第 53 章｜MCP Server 开发|上一章｜第 53 章]]
> - [[第 55 章｜项目五：企业 MCP Agent|下一章｜第 55 章]]
> - 本章所有内容均保留，未删改原文。

### 一、本章目标
本章不再使用本地模拟的 MCP 调用流程，而是基于官方 `modelcontextprotocol/python-sdk`，实现一个真正通过 MCP 协议访问企业业务系统的 Agent。

完成本章后，能够掌握：

1. 使用官方 Python SDK 开发 MCP Server。
2. 使用官方 Python SDK 的 MCP Client 连接独立部署的 MCP Server。
3. 通过 MCP 协议发现工具、获取工具 Schema、调用工具。
4. 将 MCP Server 暴露的工具接入大模型的 Tool Calling 流程。
5. 让 MCP Server 通过 HTTP 请求访问企业业务系统。
6. 使用 FastAPI 模拟员工、订单、发票、部门预算等企业接口。
7. 理解 Agent、MCP Client、MCP Server 和企业系统之间的职责边界。

### 二、本章架构设计
#### 2.1 真实架构
```markdown
                         用户
                          |
                          v
                  +----------------+
                  |     Agent      |
                  |   大模型决策      |
                  | Tool Calling   |
                  +----------------+
                          |
                          v
                  +----------------+
                  |   MCP Client   |
                  | 官方 Python SDK |
                  | Client         |
                  +----------------+
                          |
                          | MCP Protocol
                          | Streamable HTTP
                          v
                  +----------------+
                  |   MCP Server   |
                  | 官方 Python SDK |
                  | MCPServer      |
                  +----------------+
                          |
                          | HTTP / REST
                          v
                  +----------------+
                  |  企业业务系统    |
                  | FastAPI 模拟接口 |
                  +----------------+
                          |
                          v
                  +----------------+
                  |   假数据存储     |
                  | 员工/订单/发票   |
                  | 部门预算         |
                  +----------------+
```

#### 2.2 各层的职责
| 层级 | 本章实现 | 主要职责 |
| --- | --- | --- |
| Agent | `agent.py` | 理解用户需求、选择工具、组织最终回答 |
| MCP Client | 官方 `mcp.Client` | 连接 MCP Server、发现工具、发起工具调用 |
| MCP Server | 官方 `MCPServer` | 注册工具、接收 MCP 请求、调用企业接口 |
| 企业系统 | FastAPI | 提供员工、订单、发票、预算等业务 REST API |
| 数据层 | Python 字典 | 提供本章演示所需的假数据 |


需要特别注意：

+ MCP Client 不直接访问企业数据库。
+ MCP Server 不负责大模型的推理和决策。
+ MCP Server 通过企业系统提供的业务接口执行操作。
+ Agent 不再通过 `LocalMCPClient` 或 `EnterpriseMCPLocalRegistry` 调用工具。
+ 企业系统的数据可以是假的，但 HTTP 请求和 MCP 协议通信都是真实运行的。

#### 2.3 为什么使用 Streamable HTTP？
==本章需要体现独立服务之间的通信，因此使用 Streamable HTTP。==

地址规划如下：

```markdown
企业业务 API：
http://127.0.0.1:9000

MCP Server：
http://127.0.0.1:8001/mcp

Agent：
独立 Python 进程
```

Agent 通过 MCP Client 请求 MCP Server，MCP Server 再通过 REST API 请求企业业务系统。

这与把 MCP Server 对象直接传给 Client 的进程内测试方式不同。

### 三、项目目录
项目目录如下：

```markdown
chapter54-agent-mcp/
├── .env
├── .python-version
├── pyproject.toml
├── uv.lock
├── enterprise_api.py
├── mcp_server.py
└── agent.py
```

文件说明：

+ `pyproject.toml`：项目元数据和依赖声明。
+ `uv.lock`：锁定依赖解析结果，方便复现环境。
+ `.python-version`：指定项目使用的 Python 版本。
+ `enterprise_api.py`：模拟企业业务系统。
+ `mcp_server.py`：基于官方 SDK 开发 MCP Server。
+ `agent.py`：基于官方 MCP Client 和大模型 Tool Calling 实现 Agent。
+ `.env`：保存本地开发所需的环境变量。

**本章使用 uv 管理项目，不使用 **`**requirements.txt**`** 作为依赖管理文件，也不使用 pip 安装依赖。**

### 四、使用 uv 创建项目和管理依赖
#### 4.1 检查 uv 是否已经安装
执行：

```bash
uv --version
```

如果能够输出版本号，说明 uv 已经安装。

如果尚未安装，可以参考官方安装文档：

[https://docs.astral.sh/uv/getting-started/installation/](https://docs.astral.sh/uv/getting-started/installation/)

安装完成后重新打开终端，检查：

```bash
uv --version
```

#### 4.2 创建项目
进入课程代码所在目录，执行：

```bash
mkdir chapter54-agent-mcp
cd chapter54-agent-mcp
uv init --python 3.12
```

这里指定 Python 3.12，作为本章的统一教学环境。

初始化后，uv 会创建项目配置文件，并根据当前环境生成相应的项目文件。

#### 4.3 添加项目依赖
执行：

```bash
uv add "mcp[cli]>=2,<3" fastapi "uvicorn[standard]" httpx langchain-openai python-dotenv
```

各依赖的作用如下：

| 依赖 | 用途 |
| --- | --- |
| `mcp[cli]` | 官方 MCP Python SDK，包含开发 CLI |
| `fastapi` | 开发模拟企业业务 API |
| `uvicorn[standard]` | 启动 FastAPI 服务 |
| `httpx` | MCP Server 请求企业 REST API |
| `langchain-openai` | 接入支持 OpenAI 兼容接口的大模型 |
| `python-dotenv` | 读取 `.env`<br/> 环境变量 |


这里通过 `mcp[cli]>=2,<3` 将本章依赖限定在 SDK v2 主版本范围内，避免自动升级到不兼容的后续主版本。

`uv add` 会更新 `pyproject.toml`，并维护 `uv.lock`。

#### 4.4 同步项目环境
执行：

```bash
uv lock
uv sync
```

其中：

+ `uv lock`：解析并锁定依赖版本。
+ `uv sync`：根据项目配置和锁文件同步虚拟环境。

查看 Python 版本：

```bash
uv run python --version
```

查看当前项目的依赖：

```bash
uv tree
```

后续运行项目命令时，统一使用 `uv run`，不需要手动激活虚拟环境。

#### 4.5 后续如何复现项目环境？
如果其他学员拿到了本章完整代码，并且项目中包含 `pyproject.toml`、`uv.lock` 和 `.python-version`，那么只需要进入项目目录执行：

```bash
uv sync
```

即可根据项目配置同步依赖。

这比要求每位学员手动安装一组不同版本的依赖，更容易保证教学环境一致。

### 五、配置环境变量
在项目根目录创建 `.env` 文件：

```bash
# 大模型配置：以 OpenAI 兼容接口为例
LLM_API_KEY=替换成你自己的API_KEY
LLM_BASE_URL=https://api.deepseek.com
LLM_MODEL=deepseek-chat

# MCP Server 地址
MCP_SERVER_URL=http://127.0.0.1:8001/mcp

# 企业业务系统地址
ENTERPRISE_API_BASE_URL=http://127.0.0.1:9000
```

注意：

1. `LLM_API_KEY` 必须替换为真实可用的 API Key。
2. `LLM_BASE_URL` 和 `LLM_MODEL` 应与你实际使用的模型服务商一致。
3. 模型必须支持 Tool Calling。
4. 如果模型服务商调整了模型名称，需要使用该服务商当前支持的名称。
5. 本章的企业系统使用模拟数据，不需要真实企业系统的账号或密钥。

不要将包含真实 API Key 的 `.env` 文件提交到 Git 仓库。

==建议在 `.gitignore` 中加入：==

```bash
.env
.venv/
__pycache__/
*.py[cod]
```

### 六、第一步：开发模拟企业业务系统
首先开发企业系统本身。

本章通过 FastAPI 提供四类业务接口：

| 接口 | 功能 | 示例 |
| --- | --- | --- |
| `GET /api/employees/{employee_id}` | 查询员工档案 | `E1001` |
| `GET /api/orders/{order_id}` | 查询订单信息 | `ORD20261001` |
| `GET /api/invoices/{invoice_id}` | 查询发票信息 | `INV202610001` |
| `GET /api/departments/{department}/budget` | 查询部门预算 | `销售部` |


#### 6.1 创建 enterprise_api.py
```python
from fastapi import FastAPI, HTTPException

app = FastAPI(
    title="Enterprise Business API",
    description="本章使用的模拟企业业务系统",
    version="1.0.0",
)


# 模拟员工数据
EMPLOYEES = {
    "E1001": {
        "employee_id": "E1001",
        "name": "张伟",
        "department": "销售部",
        "position": "销售经理",
        "email": "zhangwei@example.com",
        "status": "在职",
    },
    "E1002": {
        "employee_id": "E1002",
        "name": "李雷",
        "department": "研发部",
        "position": "后端开发工程师",
        "email": "lilei@example.com",
        "status": "在职",
    },
}


# 模拟订单数据
ORDERS = {
    "ORD20261001": {
        "order_id": "ORD20261001",
        "customer": "星河科技",
        "product": "企业数据分析平台",
        "amount": 128000,
        "status": "已发货",
        "created_at": "2026-10-12",
    },
    "ORD20261002": {
        "order_id": "ORD20261002",
        "customer": "远山制造",
        "product": "智能业务管理系统",
        "amount": 86000,
        "status": "处理中",
        "created_at": "2026-10-15",
    },
}


# 模拟发票数据
INVOICES = {
    "INV202610001": {
        "invoice_id": "INV202610001",
        "supplier": "上海云启科技有限公司",
        "amount": 26800,
        "department": "研发部",
        "status": "待审核",
        "invoice_date": "2026-10-16",
    },
}


# 模拟部门预算
DEPARTMENT_BUDGETS = {
    "销售部": {
        "department": "销售部",
        "total_budget": 500000,
        "used_budget": 218000,
        "remaining_budget": 282000,
    },
    "研发部": {
        "department": "研发部",
        "total_budget": 800000,
        "used_budget": 516000,
        "remaining_budget": 284000,
    },
}


@app.get("/health")
def health_check():
    """检查企业业务系统是否正常运行。"""
    return {
        "status": "ok",
        "service": "enterprise-business-api",
    }


@app.get("/api/employees/{employee_id}")
def get_employee(employee_id: str):
    """查询员工档案。"""
    employee = EMPLOYEES.get(employee_id)

    if employee is None:
        raise HTTPException(
            status_code=404,
            detail=f"没有找到员工：{employee_id}",
        )

    return employee


@app.get("/api/orders/{order_id}")
def get_order(order_id: str):
    """查询订单信息。"""
    order = ORDERS.get(order_id)

    if order is None:
        raise HTTPException(
            status_code=404,
            detail=f"没有找到订单：{order_id}",
        )

    return order


@app.get("/api/invoices/{invoice_id}")
def get_invoice(invoice_id: str):
    """查询发票详情。"""
    invoice = INVOICES.get(invoice_id)

    if invoice is None:
        raise HTTPException(
            status_code=404,
            detail=f"没有找到发票：{invoice_id}",
        )

    return invoice


@app.get("/api/departments/{department}/budget")
def get_department_budget(department: str):
    """查询部门预算。"""
    budget = DEPARTMENT_BUDGETS.get(department)

    if budget is None:
        raise HTTPException(
            status_code=404,
            detail=f"没有找到部门预算：{department}",
        )

    return budget
```

#### 6.2 启动企业业务系统
在第一个终端中，进入项目根目录，执行：

```bash
uv run uvicorn enterprise_api:app --reload --port 9000
```

访问：

```bash
http://127.0.0.1:9000/docs
```

可以看到 FastAPI 自动生成的接口文档。

测试员工接口：

```bash
curl http://127.0.0.1:9000/api/employees/E1001
```

预期返回：

```json
{
  "employee_id": "E1001",
  "name": "张伟",
  "department": "销售部",
  "position": "销售经理",
  "email": "zhangwei@example.com",
  "status": "在职"
}
```

到这里，企业业务系统已经作为独立服务运行起来。

### 七、第二步：基于官方 SDK 开发 MCP Server
MCP Server 的作用是把企业系统的业务能力封装成 MCP Tool。

例如，企业系统原本提供：

```http
GET /api/employees/E1001
```

我们可以将它封装为 MCP Tool：

```text
get_employee_profile(employee_id="E1001")
```

Agent 不需要了解企业系统内部的 HTTP 接口细节，只需要知道工具名称、参数和描述。

#### 7.1 创建 mcp_server.py
```python
import os
from typing import Any
from urllib.parse import quote

import httpx
from dotenv import load_dotenv
from mcp.server.mcpserver import MCPServer


load_dotenv()

ENTERPRISE_API_BASE_URL = os.getenv(
    "ENTERPRISE_API_BASE_URL",
    "http://127.0.0.1:9000",
)


# 使用官方 MCP Python SDK 创建 MCP Server
mcp = MCPServer(
    "enterprise-business-mcp",
    instructions=(
        "这是企业业务 MCP Server。"
        "提供员工档案、订单、发票和部门预算查询工具。"
        "所有业务数据来自企业业务 API。"
    ),
)


async def enterprise_get(path: str) -> dict[str, Any]:
    """通过 HTTP 请求独立的企业业务系统。"""

    try:
        async with httpx.AsyncClient(
            base_url=ENTERPRISE_API_BASE_URL,
            timeout=5.0,
        ) as client:
            response = await client.get(path)

            if response.status_code == 404:
                try:
                    detail = response.json().get(
                        "detail",
                        "没有找到对应的业务记录",
                    )
                except ValueError:
                    detail = "没有找到对应的业务记录"

                return {
                    "ok": False,
                    "error": detail,
                }

            response.raise_for_status()

            return {
                "ok": True,
                "data": response.json(),
            }

    except httpx.RequestError:
        return {
            "ok": False,
            "error": (
                "无法连接企业业务系统，"
                "请检查企业业务 API 是否已经启动"
            ),
        }

    except httpx.HTTPStatusError as exc:
        return {
            "ok": False,
            "error": (
                "企业业务系统请求失败，"
                f"HTTP 状态码：{exc.response.status_code}"
            ),
        }


@mcp.tool()
async def get_employee_profile(
    employee_id: str,
) -> dict[str, Any]:
    """查询企业员工档案。参数示例：E1001。"""

    encoded_id = quote(employee_id, safe="")

    return await enterprise_get(
        f"/api/employees/{encoded_id}"
    )


@mcp.tool()
async def get_order_status(
    order_id: str,
) -> dict[str, Any]:
    """查询企业订单信息和当前状态。参数示例：ORD20261001。"""

    encoded_id = quote(order_id, safe="")

    return await enterprise_get(
        f"/api/orders/{encoded_id}"
    )


@mcp.tool()
async def get_invoice_detail(
    invoice_id: str,
) -> dict[str, Any]:
    """查询企业发票详情、金额和审核状态。"""

    encoded_id = quote(invoice_id, safe="")

    return await enterprise_get(
        f"/api/invoices/{encoded_id}"
    )


@mcp.tool()
async def get_department_budget(
    department: str,
) -> dict[str, Any]:
    """查询部门预算。参数示例：销售部、研发部。"""

    encoded_department = quote(department, safe="")

    return await enterprise_get(
        f"/api/departments/{encoded_department}/budget"
    )


if __name__ == "__main__":
    mcp.run(
        transport="streamable-http",
        host="127.0.0.1",
        port=8001,
        streamable_http_path="/mcp",
        stateless_http=True,
        json_response=True,
    )
```

#### 7.2 这段代码做了什么？
第一，创建官方 MCP Server：

```python
from mcp.server.mcpserver import MCPServer

mcp = MCPServer("enterprise-business-mcp")
```

第二，使用装饰器注册工具：

```python
@mcp.tool()
async def get_employee_profile(
    employee_id: str,
) -> dict[str, Any]:
    ...
```

SDK 会根据函数定义、类型注解和文档字符串生成工具描述和参数 Schema。

第三，通过 `httpx` 请求企业系统：

```python
async with httpx.AsyncClient(
    base_url=ENTERPRISE_API_BASE_URL,
    timeout=5.0,
) as client:
    response = await client.get(path)
```

这里不是直接读取 MCP Server 内部的员工字典，而是发起真实的 HTTP 请求。

后续即使将企业系统换成 Java Spring Boot、PostgreSQL 或真实 ERP 系统，也可以通过调整业务接口适配逻辑继续使用 MCP Server。

#### 7.3 启动 MCP Server
在第二个终端中执行：

```bash
uv run python mcp_server.py
```

MCP Server 将通过以下地址提供服务：

```http
http://127.0.0.1:8001/mcp
```

注意：`/mcp` 是 MCP 协议端点，不是前面企业系统的 REST API 地址。

### 八、第三步：使用官方 MCP Client 连接 MCP Server
接下来开发 Agent 侧的 MCP Client。

它需要完成三件事：

1. 连接 MCP Server。
2. 获取 MCP Server 提供的工具列表。
3. 根据 Agent 的工具调用请求，将参数发送给 MCP Server。

本章直接使用官方 SDK 的 `Client`，不再自己实现一个本地模拟客户端。

官方 SDK Client 文档：

[https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/client/index.md](https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/client/index.md)

### 九、第四步：让 Agent 使用 MCP 工具
本章使用 LangChain 的 `ChatOpenAI` 接入支持 OpenAI 兼容接口的大模型。

整体执行流程：

```markdown
用户提出问题
    |
    v
Agent 连接 MCP Server
    |
    v
MCP Client 调用 list_tools()
    |
    v
获取工具名称、描述和参数 Schema
    |
    v
将工具 Schema 提供给大模型
    |
    v
大模型选择要调用的工具
    |
    v
Agent 通过 MCP Client 调用工具
    |
    v
MCP Server 请求企业业务 API
    |
    v
企业业务 API 返回假数据
    |
    v
Agent 将工具结果交给大模型
    |
    v
大模型生成最终回答
```

#### 9.1 创建 agent.py
```python
import asyncio
import json
import os
from typing import Any

from dotenv import load_dotenv
from langchain_core.messages import (
    HumanMessage,
    SystemMessage,
    ToolMessage,
)
from langchain_openai import ChatOpenAI
from mcp import Client


load_dotenv()

MCP_SERVER_URL = os.getenv(
    "MCP_SERVER_URL",
    "http://127.0.0.1:8001/mcp",
)

SYSTEM_PROMPT = """
你是一个企业业务助手。

你可以通过 MCP 工具查询员工、订单、发票和部门预算。

请遵守以下规则：

1. 当用户询问具体员工、订单、发票或预算信息时，
   应优先调用相应的 MCP 工具。
2. 不要编造员工信息、订单状态、发票金额或预算数字。
3. 只能依据工具返回的业务数据回答具体业务事实。
4. 如果工具返回错误，应该如实告知用户。
5. 如果用户的问题需要多个业务信息，
   可以连续调用多个工具后再进行汇总。
6. 查询预算只用于信息查询，不代表审批通过。
7. 最终使用清晰、自然的中文回答用户。
"""


def create_llm() -> ChatOpenAI:
    """创建支持工具调用的大模型客户端。"""

    api_key = os.getenv("LLM_API_KEY")

    if not api_key:
        raise RuntimeError(
            "请先在 .env 中配置 LLM_API_KEY"
        )

    return ChatOpenAI(
        api_key=api_key,
        base_url=os.getenv(
            "LLM_BASE_URL",
            "https://api.deepseek.com",
        ),
        model=os.getenv(
            "LLM_MODEL",
            "deepseek-chat",
        ),
        temperature=0,
    )


def convert_mcp_tool_to_model_tool(
    tool: Any,
) -> dict[str, Any]:
    """将 MCP 工具 Schema 转换为大模型 Tool Calling 格式。"""

    parameters = tool.input_schema or {
        "type": "object",
        "properties": {},
    }

    return {
        "type": "function",
        "function": {
            "name": tool.name,
            "description": tool.description or tool.name,
            "parameters": parameters,
        },
    }


def mcp_result_to_payload(result: Any) -> Any:
    """提取 MCP 工具调用结果。"""

    text_blocks = [
        block_text
        for block in result.content
        if (block_text := getattr(block, "text", None))
    ]

    if result.is_error:
        return {
            "ok": False,
            "error": text_blocks or ["MCP 工具调用失败"],
        }

    if result.structured_content is not None:
        return result.structured_content

    return {
        "content": "\n".join(text_blocks),
    }


async def run_agent(question: str) -> str:
    """Agent 主流程：发现工具、调用工具、汇总结果。"""

    llm = create_llm()

    # 通过官方 MCP Client 连接独立 MCP Server。
    async with Client(MCP_SERVER_URL) as mcp_client:

        # 第一步：动态发现 MCP Server 提供的工具。
        tool_result = await mcp_client.list_tools()

        mcp_tools = tool_result.tools

        if not mcp_tools:
            return "MCP Server 没有提供可用工具。"

        print("\n已发现 MCP 工具：")

        for tool in mcp_tools:
            print(f"- {tool.name}: {tool.description}")

        # 第二步：将工具 Schema 提供给大模型。
        model_tools = [
            convert_mcp_tool_to_model_tool(tool)
            for tool in mcp_tools
        ]

        tool_names = {
            tool.name
            for tool in mcp_tools
        }

        llm_with_tools = llm.bind_tools(model_tools)

        messages = [
            SystemMessage(content=SYSTEM_PROMPT),
            HumanMessage(content=question),
        ]

        # 限制工具调用轮数，避免无限循环。
        max_tool_rounds = 8

        for _ in range(max_tool_rounds):
            ai_message = await llm_with_tools.ainvoke(
                messages
            )

            messages.append(ai_message)

            tool_calls = ai_message.tool_calls

            # 模型没有继续请求工具时，返回最终回答。
            if not tool_calls:
                if isinstance(ai_message.content, str):
                    return ai_message.content

                return json.dumps(
                    ai_message.content,
                    ensure_ascii=False,
                    default=str,
                )

            # 一个模型响应可能包含多个工具调用。
            for tool_call in tool_calls:
                tool_name = tool_call["name"]
                tool_args = tool_call.get("args") or {}
                tool_call_id = tool_call["id"]

                print(
                    f"\n正在调用 MCP 工具：{tool_name}"
                )
                print(
                    "调用参数：",
                    json.dumps(
                        tool_args,
                        ensure_ascii=False,
                    ),
                )

                # 只允许调用本次发现的 MCP 工具。
                if tool_name not in tool_names:
                    payload = {
                        "ok": False,
                        "error": "请求的工具不在当前 MCP 工具列表中",
                    }
                else:
                    try:
                        # 第三步：通过真实 MCP Client 调用工具。
                        result = await mcp_client.call_tool(
                            tool_name,
                            arguments=tool_args,
                        )

                        payload = mcp_result_to_payload(
                            result
                        )

                    except Exception as exc:
                        payload = {
                            "ok": False,
                            "error": (
                                "MCP 工具调用失败："
                                f"{type(exc).__name__}"
                            ),
                        }

                # 第四步：把工具结果交回大模型。
                messages.append(
                    ToolMessage(
                        content=json.dumps(
                            payload,
                            ensure_ascii=False,
                            default=str,
                        ),
                        tool_call_id=tool_call_id,
                    )
                )

        return (
            "本次任务超过最大工具调用轮数，"
            "请缩小查询范围后重试。"
        )


async def main():
    question = input(
        "请输入企业业务问题："
    ).strip()

    if not question:
        print("问题不能为空。")
        return

    answer = await run_agent(question)

    print("\n========== Agent 回答 ==========")
    print(answer)


if __name__ == "__main__":
    asyncio.run(main())
```

#### 9.2 为什么不需要 LocalMCPClient？
因为客户端直接使用官方 SDK：

```python
from mcp import Client
```

连接 MCP Server：

```python
async with Client(MCP_SERVER_URL) as mcp_client:
```

发现工具：

```text
tool_result = await mcp_client.list_tools()
```

调用工具：

```python
result = await mcp_client.call_tool(
    tool_name,
    arguments=tool_args,
)
```

这些步骤都会通过 MCP 协议与独立的 MCP Server 交互。

`convert_mcp_tool_to_model_tool()` 只负责转换工具 Schema，以适配大模型的 Tool Calling 格式。它不是本地工具注册中心，也不负责模拟 MCP 协议。

#### 9.3 为什么需要工具调用循环？
大模型提出工具调用请求，并不代表工具已经执行。

一次完整调用包括：

1. 大模型提出工具调用请求。
2. Agent 读取工具名称和参数。
3. Agent 通过 MCP Client 发送请求。
4. MCP Server 执行业务工具。
5. 企业业务 API 返回数据。
6. MCP Server 将结果返回给 MCP Client。
7. Agent 将结果交回大模型。
8. 大模型决定是否继续调用工具，或者生成最终回答。

==因此，Agent 需要处理模型响应、工具调用和工具结果，而不是只调用一次模型就结束。==

### 十、第五步：运行并验证完整链路
现在需要启动三个独立进程。

#### 10.1 启动企业业务系统
第一个终端：

```bash
uv run uvicorn enterprise_api:app --reload --port 9000
```

验证：

```bash
curl http://127.0.0.1:9000/health
```

预期返回：

```json
{
  "status": "ok",
  "service": "enterprise-business-api"
}
```

#### 10.2 启动 MCP Server
第二个终端：

```bash
uv run python mcp_server.py
```

MCP Server 地址：

```http
http://127.0.0.1:8001/mcp
```

#### 10.3 启动 Agent
第三个终端：

```bash
uv run python agent.py
```

输入：

```text
帮我查询员工 E1001 的档案、订单 ORD20261001 的状态，
以及销售部的预算余额，最后汇总给我。
```

Agent 会先连接 MCP Server 并发现工具，再由大模型根据用户问题决定调用哪些工具。

可能涉及的工具调用：

```text
get_employee_profile
    employee_id = E1001

get_order_status
    order_id = ORD20261001

get_department_budget
    department = 销售部
```

这些参数由大模型生成，但工具的实际执行由 Agent 通过 MCP Client 发起，再由 MCP Server 转发至企业业务 API。

#### 10.4 预期业务结果
本章使用固定假数据，查询结果应当对应以下信息：

| 查询项 | 预置数据 |
| --- | --- |
| 员工 | 张伟，销售部，销售经理 |
| 订单 | `ORD20261001`<br/>，状态为已发货 |
| 订单金额 | 128000 元 |
| 销售部总预算 | 500000 元 |
| 销售部已使用预算 | 218000 元 |
| 销售部剩余预算 | 282000 元 |


大模型最终会把工具返回的数据组织成自然语言。回答的具体表述可能不同，但不能自行编造业务数字。

### 十一、本章常见问题
#### 11.1 为什么项目使用 uv，而不是 pip？
因为本课程统一使用 uv 管理 Python 项目。

本章使用：

```bash
uv add 包名
uv sync
uv run python agent.py
```

依赖声明保存在 `pyproject.toml`，解析后的版本保存在 `uv.lock`。

其他学员拿到完整代码后，只需要执行：

```bash
uv sync
```

即可同步项目环境。

#### 11.2 MCP Client 和 MCP Server 必须在同一个项目中吗？
不需要。

本章为了教学方便，把三个 Python 文件放在同一个目录中，但运行时它们是三个独立进程。

真实部署时，可以分别部署在不同服务器、容器或 Kubernetes Service 中。

```text
Agent 服务
    |
    | MCP / HTTPS
    v
MCP Server 服务
    |
    | REST / HTTPS
    v
企业 ERP / CRM / OA
```

#### 11.3 企业系统使用假数据，为什么还算真实 MCP 实现？
==因为这里的“真实”指的是 MCP 连接和调用链路真实运行，而不是业务数据必须来自真实公司。==

本章真实执行了：

+ MCP Client 与 MCP Server 之间的协议通信。
+ MCP 工具列表发现。
+ 工具参数 Schema 获取。
+ MCP 工具调用。
+ MCP Server 向独立企业 API 发起 HTTP 请求。
+ 企业 API 返回业务结果。
+ Agent 将工具结果交给大模型继续处理。

只有企业业务数据是预先编写的假数据。后续接入真实企业系统时，可以替换企业接口，不需要重新实现整个 MCP 协议链路。

#### 11.4 MCP Server 为什么不直接连接大模型？
MCP Server 的核心职责是暴露能力，而不是自主进行大模型推理。

它负责注册工具、处理请求和执行相应业务逻辑。

至于选择哪个工具、何时调用工具、调用后是否继续推理，这些决策由 Agent 和大模型负责。

#### 11.5 为什么不直接让 Agent 调用企业 REST API？
当然可以。但当企业系统越来越多时，Agent 就需要分别处理不同系统的 API、认证方式、参数格式和工具描述。

MCP 将这些能力封装成统一的工具协议，使支持 MCP 的客户端能够通过一致的方式发现和调用工具。

例如，未来可以增加：

```text
企业员工 MCP Server
企业订单 MCP Server
企业财务 MCP Server
企业知识库 MCP Server
```

Agent 可以连接这些 MCP Server，并根据权限和业务需求选择可用工具。

#### 11.6 本章是否已经具备完整的生产安全能力？
还没有。

它是一份使用真实 MCP 协议和独立服务通信的教学实现。投入生产前还需要补充：

+ MCP Server 身份认证和 HTTPS 传输安全。
+ 用户身份、租户与部门权限传递。
+ 工具级授权和参数校验。
+ 敏感数据脱敏与审计日志。
+ 请求超时、重试、限流与并发控制。
+ 企业 API 的认证、授权和异常处理。
+ 高风险业务操作的人工确认机制。

尤其要注意：**MCP Server 暴露某个工具，并不意味着所有用户都应该有权调用这个工具。** 权限必须在服务端校验，不能只依赖 Prompt 或大模型的自觉性。

### 十二、本章交付物
完成本章后，项目应当包含：

+ 一个由 uv 管理依赖的 Python 项目。
+ 一个独立运行的 FastAPI 企业业务系统。
+ 一个基于官方 Python SDK v2 的 MCP Server。
+ 一个基于官方 Python SDK 的 MCP Client。
+ 一个支持工具调用循环的 Agent。
+ 员工、订单、发票、部门预算四类业务工具。
+ 从 Agent 到企业业务 API 的完整调用链路。

本章最终采用的架构：

```text
Agent
  |
  v
官方 MCP Client
  |
  | Streamable HTTP
  v
官方 MCP Server
  |
  | HTTP / REST
  v
企业业务系统
  |
  v
模拟企业数据
```

**本章的核心不是模拟一个 MCP 调用，而是让 Agent 通过真正的 MCP Client 与独立 MCP Server 通信，再由 MCP Server 访问企业业务系统。**

同时，整个项目通过 `uv` 管理依赖、锁定版本和运行代码，保持与课程其他章节一致的开发环境。

### 十三、官方参考资料
+ Python SDK 仓库：[https://github.com/modelcontextprotocol/python-sdk](https://github.com/modelcontextprotocol/python-sdk)
+ Client 使用文档：[https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/client/index.md](https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/client/index.md)
+ SDK 安装文档：[https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/get-started/installation.md](https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/get-started/installation.md)
+ SDK 迁移文档：[https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/migration.md](https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/migration.md)
+ uv 官方文档：[https://docs.astral.sh/uv/](https://docs.astral.sh/uv/)

---

> [!success] 一句话带走
> ==企业接 MCP 时，真正要设计的是「哪些业务能力暴露成工具、按什么权限暴露」。==

> [!quote] 关于本文档
> 由原始讲义 `第 54 章｜Agent + MCP：从真实 MCP Client 到企业业务系统.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
