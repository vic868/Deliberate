---
title: "第 54 章补充｜stdio 传输模式实战"
chapter: "54"
source: "第 54 章补充｜Agent + MCP：stdio 传输模式实战.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - mcp
  - stdio
  - 传输模式
---

# 第 54 章补充｜stdio 传输模式实战

> [!abstract] 本章重点
>
> - ==stdio 通过标准输入输出通信== — Client 拉起 Server 子进程，不走网络端口。
> - ==两种启动方式：Client 传环境变量 / Inspector 直连== — 前者用于集成，后者用于调试单个 Server。
> - ==环境变量承载大模型与企业 API 配置== — 密钥不写进代码，也不进工具描述。

> [!note] 大白话
>
> - **stdio**：两个进程用「管道」说话，一方写、一方读，适合同机本地工具。
> - **MCP Inspector**：官方调试工具，可以不接 Agent 直接试 Server 的工具。

> [!info] 导航与来源
> - 原始讲义：[[第 54 章补充｜Agent + MCP：stdio 传输模式实战|打开原始讲义]]
> - [[第 53 章｜MCP Server 开发|上一章｜第 53 章]]
> - [[第 55 章｜项目五：企业 MCP Agent|下一章｜第 55 章]]
> - 本章所有内容均保留，未删改原文。

### 一、为什么还需要学习 stdio？
上一节我们使用的是 **Streamable HTTP** 通讯方式：

```markdown
Agent
  │
  ▼
MCP Client
  │
  │ HTTP 请求
  ▼
MCP Server（监听 HTTP 端口）
  │
  │ HTTP 请求
  ▼
企业业务 API
  │
  ▼
企业业务数据
```

这种方式下，MCP Server 是一个可以通过 HTTP 访问的服务。通常需要先启动 MCP Server，再让 Agent 连接对应的 URL。

但在实际开发中，还有一种常见场景：

**MCP Client 直接启动 MCP Server，将它作为一个子进程运行，通过标准输入和标准输出完成通讯。**

这种方式叫作 **stdio Transport**。

例如，桌面 AI 助手需要查询本机文件、调用本地脚本、访问开发环境中的工具时，可以让宿主程序启动对应的 MCP Server，而不需要专门为 MCP Server 开放一个 HTTP 端口。

本节使用官方 `modelcontextprotocol/python-sdk`，基于 `uv` 构建一个完整案例。

### 二、stdio 与 Streamable HTTP 有什么区别？
| 对比项 | stdio | Streamable HTTP |
| --- | --- | --- |
| 通讯方式 | 标准输入、标准输出 | HTTP |
| MCP Server 如何启动 | 通常由 MCP Client 启动子进程 | 通常由独立服务进程启动 |
| 是否需要 MCP HTTP 端口 | 不需要 | 需要 |
| 是否适合远程调用 | 不适合直接跨机器调用 | 适合 |
| 是否适合本地工具 | 非常适合 | 可以，但通常没必要 |
| 多用户共享服务 | 不太适合直接共享 | 更适合 |
| 常见场景 | 桌面 AI、IDE、本地脚本、个人开发工具 | 企业统一 MCP 服务、远程业务系统、多用户访问 |


这里需要特别注意：

**stdio 和 Streamable HTTP 是两种通讯方式，不是两套不同的 MCP 协议。**

只要 MCP Server 对外提供的工具定义相同，Agent 就可以通过不同的 Transport 调用相同的业务能力。

### 三、本节要实现的完整架构
本节继续沿用企业业务系统的案例，模拟员工、订单、发票和部门预算等业务数据。

整体架构如下：

```markdown
┌─────────────────────────────────┐
│              Agent              │
│                                 │
│  大模型 + 工具选择 + 执行循环   │
└────────────────┬────────────────┘
                 │
                 ▼
┌─────────────────────────────────┐
│       官方 MCP Python Client    │
│                                 │
│  Client(StdioServerParameters)  │
└────────────────┬────────────────┘
                 │
                 │ stdio
                 │ stdin / stdout
                 ▼
┌─────────────────────────────────┐
│         MCP Server 子进程        │
│                                 │
│  get_employee                   │
│  get_order                      │
│  get_invoice                    │
│  get_department_budget          │
└────────────────┬────────────────┘
                 │
                 │ HTTP
                 ▼
┌─────────────────────────────────┐
│       企业业务 API（FastAPI）    │
│                                 │
│  员工、订单、发票、预算查询      │
└────────────────┬────────────────┘
                 │
                 ▼
             模拟业务数据
```

这里有一个关键点：

**Agent 启动后，MCP Client 会自动拉起 MCP Server 子进程。我们不需要再单独打开一个终端来启动 MCP Server。**

不过，企业业务 API 仍然是一个独立的 HTTP 服务，需要单独运行。

### 四、创建项目并安装依赖
#### 1. 初始化项目
确保本机已经安装 Python 3.12 和 `uv`。

```bash
uv init --python 3.12 mcp-stdio-demo
cd mcp-stdio-demo
```

#### 2. 安装依赖
```bash
uv add "mcp[cli]>=2,<3" fastapi "uvicorn[standard]" httpx langchain-openai python-dotenv
```

同步依赖：

```bash
uv lock
uv sync
```

本项目使用 `uv` 统一管理 Python 版本、依赖和运行环境，不需要使用 `pip install` 或手动维护 `requirements.txt`。

#### 3. 项目目录
```text
mcp-stdio-demo/
├── .env
├── enterprise_api.py
├── mcp_server.py
├── test_stdio.py
└── agent.py
```

各文件的作用：

+ `enterprise_api.py`：模拟企业业务系统。
+ `mcp_server.py`：使用官方 MCP SDK 暴露业务工具，通过 stdio 运行。
+ `test_stdio.py`：不调用大模型，直接测试 MCP Client 与 Server 的通讯。
+ `agent.py`：接入大模型，演示 Agent 自动调用 MCP 工具。

### 五、配置环境变量
在项目根目录创建 `.env`：

```json
# 企业业务 API
ENTERPRISE_API_BASE_URL=http://127.0.0.1:8001

# 大模型配置
OPENAI_API_KEY=替换成你的API_KEY
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
```

如果使用兼容 OpenAI API 的其他模型服务，请根据服务商的文档修改 `OPENAI_BASE_URL`、`OPENAI_MODEL` 和 API Key。

注意：本案例中，只有 Agent 需要使用大模型 API Key。MCP Server 只需要知道企业业务 API 的地址，不需要拿到大模型的密钥。

### 六、第一步：创建企业业务 API
文件：`enterprise_api.py`

我们先模拟一个企业业务系统。真实项目中，这一层可能是企业内部的 Java 服务、ERP、CRM、财务系统，或者其他已有业务 API。

```python
from fastapi import FastAPI, HTTPException

app = FastAPI(title="Enterprise Business API")

EMPLOYEES = {
    "E1001": {
        "employee_id": "E1001",
        "name": "张三",
        "department_id": "D001",
        "department_name": "研发部",
        "role": "后端工程师",
    },
    "E1002": {
        "employee_id": "E1002",
        "name": "李四",
        "department_id": "D002",
        "department_name": "财务部",
        "role": "财务专员",
    },
}

ORDERS = {
    "O2026001": {
        "order_id": "O2026001",
        "customer": "星河科技",
        "amount": 26800,
        "status": "已发货",
    }
}

INVOICES = {
    "I2026001": {
        "invoice_id": "I2026001",
        "order_id": "O2026001",
        "amount": 26800,
        "status": "已开票",
    }
}

DEPARTMENT_BUDGETS = {
    "D001": {
        "department_id": "D001",
        "department_name": "研发部",
        "monthly_budget": 500000,
        "used_budget": 328000,
        "currency": "CNY",
    },
    "D002": {
        "department_id": "D002",
        "department_name": "财务部",
        "monthly_budget": 200000,
        "used_budget": 126000,
        "currency": "CNY",
    },
}


@app.get("/employees/{employee_id}")
def get_employee(employee_id: str):
    employee = EMPLOYEES.get(employee_id)

    if employee is None:
        raise HTTPException(
            status_code=404,
            detail=f"员工 {employee_id} 不存在",
        )

    return employee


@app.get("/orders/{order_id}")
def get_order(order_id: str):
    order = ORDERS.get(order_id)

    if order is None:
        raise HTTPException(
            status_code=404,
            detail=f"订单 {order_id} 不存在",
        )

    return order


@app.get("/invoices/{invoice_id}")
def get_invoice(invoice_id: str):
    invoice = INVOICES.get(invoice_id)

    if invoice is None:
        raise HTTPException(
            status_code=404,
            detail=f"发票 {invoice_id} 不存在",
        )

    return invoice


@app.get("/departments/{department_id}/budget")
def get_department_budget(department_id: str):
    budget = DEPARTMENT_BUDGETS.get(department_id)

    if budget is None:
        raise HTTPException(
            status_code=404,
            detail=f"部门 {department_id} 的预算信息不存在",
        )

    return budget
```

这层只负责业务数据和业务 API，与 MCP 使用哪一种 Transport 没有直接关系。

### 七、第二步：创建支持 stdio 的 MCP Server
文件：`mcp_server.py`

这是本节最重要的代码。

我们使用官方 Python SDK 中的 `MCPServer`，把企业业务 API 包装为 MCP 工具。

```python
import json
import os
from pathlib import Path
from typing import Any

import httpx
from dotenv import dotenv_values
from mcp.server.mcpserver import MCPServer


PROJECT_DIR = Path(__file__).resolve().parent

# 支持两种启动方式：
# 1. MCP Client 显式传入环境变量
# 2. 使用 MCP Inspector 等工具直接启动时，从 .env 读取
file_env = dotenv_values(PROJECT_DIR / ".env")

ENTERPRISE_API_BASE_URL = (
    os.getenv("ENTERPRISE_API_BASE_URL")
    or file_env.get("ENTERPRISE_API_BASE_URL")
    or "http://127.0.0.1:8001"
).rstrip("/")


# 创建 MCP Server
mcp = MCPServer(
    "enterprise-business-tools",
    instructions=(
        "这是企业业务查询 MCP Server。"
        "可以查询员工、订单、发票和部门预算信息。"
    ),
)


async def request_enterprise_api(path: str) -> dict[str, Any]:
    """调用企业业务 API。"""

    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.get(
            f"{ENTERPRISE_API_BASE_URL}{path}"
        )
        response.raise_for_status()

        return response.json()


@mcp.tool()
async def get_employee(employee_id: str) -> str:
    """根据员工编号查询员工基本信息。"""

    data = await request_enterprise_api(
        f"/employees/{employee_id}"
    )

    return json.dumps(data, ensure_ascii=False)


@mcp.tool()
async def get_order(order_id: str) -> str:
    """根据订单编号查询订单信息。"""

    data = await request_enterprise_api(
        f"/orders/{order_id}"
    )

    return json.dumps(data, ensure_ascii=False)


@mcp.tool()
async def get_invoice(invoice_id: str) -> str:
    """根据发票编号查询发票信息。"""

    data = await request_enterprise_api(
        f"/invoices/{invoice_id}"
    )

    return json.dumps(data, ensure_ascii=False)


@mcp.tool()
async def get_department_budget(
    department_id: str,
) -> str:
    """查询指定部门的月度预算和已使用预算。"""

    data = await request_enterprise_api(
        f"/departments/{department_id}/budget"
    )

    return json.dumps(data, ensure_ascii=False)


if __name__ == "__main__":
    # 不指定 transport 时，官方 SDK 默认使用 stdio。
    # MCP Client 启动这个文件后，会通过 stdin/stdout 与它通讯。
    mcp.run()
```

#### 重点理解：为什么最后只写 `mcp.run()`？
如果采用 Streamable HTTP，通常需要指定 HTTP 传输方式，例如：

```python
if __name__ == "__main__":
    mcp.run(transport="streamable-http")
```

而 stdio 模式下：

```python
if __name__ == "__main__":
    mcp.run()
```

官方 SDK 默认使用 stdio。

此时，MCP Server 不需要监听 `8000` 这样的 MCP 专用端口。MCP Client 会启动它，并通过子进程的标准输入输出发送和接收 MCP 消息。

注意，**stdout 是通讯通道，不能随意向其中输出调试信息**。MCP Server 内部需要记录日志时，建议使用 `logging`，而不是在协议通讯期间用 `print()` 输出调试文本。

### 八、第三步：先不调用大模型，直接测试 stdio
==在正式接入 Agent 前，建议先验证 MCP Client 是否能成功启动 MCP Server、发现工具并调用工具。==

文件：`test_stdio.py`

```python
import asyncio
import json
from pathlib import Path

from dotenv import dotenv_values
from mcp import Client, StdioServerParameters


PROJECT_DIR = Path(__file__).resolve().parent
file_env = dotenv_values(PROJECT_DIR / ".env")

API_BASE_URL = (
    file_env.get("ENTERPRISE_API_BASE_URL")
    or "http://127.0.0.1:8001"
)


def build_server_params():
    return StdioServerParameters(
        command="uv",
        args=[
            "run",
            "--project",
            str(PROJECT_DIR),
            "python",
            str(PROJECT_DIR / "mcp_server.py"),
        ],
        env={
            "ENTERPRISE_API_BASE_URL": API_BASE_URL,
        },
    )


def result_to_text(result) -> str:
    if result.structured_content is not None:
        return json.dumps(
            result.structured_content,
            ensure_ascii=False,
        )

    texts = [
        block.text
        for block in result.content
        if getattr(block, "text", None) is not None
    ]

    return "\n".join(texts)


async def main():
    server_params = build_server_params()

    # Client 进入上下文时会启动 MCP Server 子进程
    async with Client(server_params) as client:
        # 发现 MCP Server 提供的工具
        tools_result = await client.list_tools()

        print("发现的 MCP 工具：")
        for tool in tools_result.tools:
            print(f"- {tool.name}: {tool.description}")

        # 直接调用 MCP 工具
        result = await client.call_tool(
            "get_employee",
            {"employee_id": "E1001"},
        )

        print("\n员工查询结果：")
        print(result_to_text(result))

        if result.is_error:
            raise RuntimeError("MCP 工具调用失败")


if __name__ == "__main__":
    asyncio.run(main())
```

#### 1. 启动企业业务 API
先打开第一个终端，在项目根目录运行：

```bash
uv run uvicorn enterprise_api:app \
  --host 127.0.0.1 \
  --port 8001 \
  --reload
```

Windows PowerShell 可以直接写成一行：

```bash
uv run uvicorn enterprise_api:app --host 127.0.0.1 --port 8001 --reload
```

此时，企业业务 API 已经启动。

#### 2. 测试 MCP Client 和 Server
再打开第二个终端：

```bash
uv run python test_stdio.py
```

如果一切正常，你会看到类似输出：

```json
发现的 MCP 工具：
- get_employee: 根据员工编号查询员工基本信息。
- get_order: 根据订单编号查询订单信息。
- get_invoice: 根据发票编号查询发票信息。
- get_department_budget: 查询指定部门的月度预算和已使用预算。

员工查询结果：
{"employee_id": "E1001", "name": "张三", ...}
```

实际输出内容以运行结果为准。

这个过程已经验证了：

1. MCP Client 成功启动了 MCP Server 子进程。
2. MCP Client 通过 stdio 完成了 MCP 通讯。
3. Client 可以发现 Server 暴露的工具。
4. 工具能够继续通过 HTTP 调用企业业务 API。

注意：这里没有启动 MCP HTTP 服务，也没有为 MCP Server 配置端口。

### 九、第四步：把 MCP 工具接入 Agent
前面的 `test_stdio.py` 证明了通讯链路可以正常工作。

现在接入大模型，让 Agent 根据用户的问题自动选择工具。

文件：`agent.py`

```python
import asyncio
import json
import os
from pathlib import Path

from dotenv import load_dotenv
from langchain_core.messages import (
    HumanMessage,
    SystemMessage,
    ToolMessage,
)
from langchain_openai import ChatOpenAI
from mcp import Client, StdioServerParameters


PROJECT_DIR = Path(__file__).resolve().parent

load_dotenv(PROJECT_DIR / ".env")


def build_server_params():
    """构造 stdio MCP Server 的启动参数。"""

    api_base_url = os.getenv(
        "ENTERPRISE_API_BASE_URL",
        "http://127.0.0.1:8001",
    )

    return StdioServerParameters(
        command="uv",
        args=[
            "run",
            "--project",
            str(PROJECT_DIR),
            "python",
            str(PROJECT_DIR / "mcp_server.py"),
        ],
        env={
            # 子进程只获得本案例需要的 API 地址
            "ENTERPRISE_API_BASE_URL": api_base_url,
        },
    )


def convert_mcp_tool_to_llm_tool(tool):
    """将 MCP 工具定义转换为 OpenAI 兼容的工具格式。"""

    return {
        "type": "function",
        "function": {
            "name": tool.name,
            "description": tool.description or "",
            "parameters": tool.input_schema,
        },
    }


def result_to_text(result) -> str:
    """把 MCP 工具结果转换为大模型可以读取的文本。"""

    if result.structured_content is not None:
        return json.dumps(
            result.structured_content,
            ensure_ascii=False,
        )

    texts = [
        block.text
        for block in result.content
        if getattr(block, "text", None) is not None
    ]

    return "\n".join(texts) or "工具没有返回文本。"


async def run_agent(question: str):
    api_key = os.getenv("OPENAI_API_KEY")

    if not api_key:
        raise RuntimeError(
            "请先在 .env 中配置 OPENAI_API_KEY"
        )

    llm = ChatOpenAI(
        model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
        api_key=api_key,
        base_url=os.getenv("OPENAI_BASE_URL") or None,
        temperature=0,
    )

    server_params = build_server_params()

    # 进入上下文后，Client 会启动 MCP Server 子进程
    async with Client(server_params) as client:

        # 第一步：从 MCP Server 动态发现工具
        tools_result = await client.list_tools()
        mcp_tools = tools_result.tools

        if not mcp_tools:
            raise RuntimeError("MCP Server 没有提供任何工具")

        # 第二步：把 MCP 工具描述提供给大模型
        llm_tools = [
            convert_mcp_tool_to_llm_tool(tool)
            for tool in mcp_tools
        ]

        llm_with_tools = llm.bind_tools(llm_tools)

        messages = [
            SystemMessage(
                content=(
                    "你是一个企业数据分析 Agent。"
                    "当用户询问员工、订单、发票或部门预算时，"
                    "应根据问题选择合适的工具。"
                    "必须根据工具实际返回的数据回答，"
                    "不能编造查询结果。"
                )
            ),
            HumanMessage(content=question),
        ]

        # 第三步：执行 Agent 工具调用循环
        max_rounds = 8

        for _ in range(max_rounds):
            response = await llm_with_tools.ainvoke(messages)

            messages.append(response)

            # 大模型不再请求调用工具，说明本轮可以输出最终回答
            if not response.tool_calls:
                print("\nAgent 回答：")
                print(response.content)
                return

            # 第四步：由 MCP Client 执行大模型选择的工具
            for tool_call in response.tool_calls:
                tool_name = tool_call["name"]
                tool_args = tool_call["args"]

                print(
                    f"\n调用 MCP 工具：{tool_name}"
                    f"\n参数：{tool_args}"
                )

                try:
                    result = await client.call_tool(
                        tool_name,
                        tool_args,
                    )

                    tool_output = result_to_text(result)

                    if result.is_error:
                        tool_output = f"工具执行失败：{tool_output}"

                except Exception as exc:
                    tool_output = (
                        f"工具调用异常："
                        f"{type(exc).__name__}: {exc}"
                    )

                messages.append(
                    ToolMessage(
                        content=tool_output,
                        tool_call_id=tool_call["id"],
                    )
                )

        print("已达到最大工具调用轮数，请尝试简化问题。")


if __name__ == "__main__":
    question = input("请输入你的问题：").strip()

    if question:
        asyncio.run(run_agent(question))
```

#### 代码的核心逻辑
这段代码不是让大模型直接访问企业 API，而是把每一层的职责分开。

**第一步：发现工具。**

```text
tools_result = await client.list_tools()
```

Agent 通过 MCP Client 获取 MCP Server 暴露的工具定义，包括名称、描述和参数结构。

**第二步：告诉大模型可以使用哪些工具。**

```text
llm_with_tools = llm.bind_tools(llm_tools)
```

大模型根据工具描述和用户问题，决定是否需要调用工具，以及调用哪个工具。

**第三步：真正执行工具调用。**

```text
result = await client.call_tool(
    tool_name,
    tool_args,
)
```

工具调用由 MCP Client 发起，通过 stdio 发送到 MCP Server。

MCP Server 收到请求后，再通过 HTTP 调用企业业务 API。

**第四步：把结果交给大模型。**

```text
messages.append(
    ToolMessage(
        content=tool_output,
        tool_call_id=tool_call["id"],
    )
)
```

大模型根据真实工具返回结果，组织最终回答。

==这就是一个完整的 Agent 工具调用循环。==

### 十、运行完整项目
#### 1. 启动企业业务 API
```bash
uv run uvicorn enterprise_api:app --host 127.0.0.1 --port 9000 --reload
```

保持这个终端运行。

#### 2. 启动 Agent
打开另一个终端：

```bash
uv run python stido_mcp_server.py
uv run python mcp_agent.py

```

输入：

```text
请查询员工 E1001 的基本信息，并查询他所在的 D001 部门月度预算使用情况，计算预算使用率。
```

Agent 可能先调用 `get_employee`，获得员工所在部门，再调用 `get_department_budget`，获得部门预算数据，最后根据真实返回值计算预算使用率。

也可以测试：

```text
查询订单 O2026001 的状态，以及发票 I2026001 是否已开具。
```

此时，Agent 可以分别调用订单和发票查询工具，再汇总结果。

以上是预期的调用过程，实际调用顺序和最终回答由大模型决定。

#### 3. 运行时发生了什么？
```markdown
用户输入问题
    │
    ▼
Agent 调用大模型
    │
    ▼
大模型选择 MCP 工具
    │
    ▼
MCP Client.call_tool()
    │
    │ stdio
    ▼
MCP Server 执行工具函数
    │
    │ HTTP
    ▼
企业业务 API
    │
    ▼
返回业务数据
    │
    ▼
MCP Client 把结果交给 Agent
    │
    ▼
大模型生成最终回答
```

当 `async with Client(...)` 退出时，SDK 会负责关闭对应的 MCP 连接并结束它管理的子进程。

### 十一、如何用 MCP Inspector 调试 stdio Server？
除了编写 Python Client，也可以使用 MCP Inspector 检查 Server 暴露的工具。

在项目根目录执行：

```bash
uv run mcp dev stido_mcp_server.py
```

Inspector 会启动并连接 MCP Server。你可以在界面中检查工具定义、输入参数并直接执行工具。

本案例中的 `mcp_server.py` 会优先读取进程环境变量中的 `ENTERPRISE_API_BASE_URL`，如果没有该变量，再尝试读取项目 `.env` 文件。

使用 Inspector 测试业务工具前，仍需保证企业业务 API 已经启动。

### 十二、stdio 的实际使用场景
#### 场景一：桌面 AI 助手调用本地工具
例如，桌面 AI 应用需要调用本机脚本、读取特定目录中的文件，或者访问用户本地的开发环境。

宿主应用可以通过配置命令启动 MCP Server：

```text
桌面 AI 应用
    │
    ▼
MCP Client
    │ stdio
    ▼
本地 MCP Server
    │
    ▼
本地脚本 / 文件 / 其他工具
```

整个过程中，不需要为 MCP Server 开放一个 HTTP 端口。

#### 场景二：IDE 中的 AI 编程助手
例如，开发者希望 AI 助手调用本机封装的工具，获取项目元数据、执行受控的构建任务，或读取本地开发环境信息。

MCP Server 可以作为 IDE 或相关宿主程序启动的子进程运行。

需要注意：实际能否接入，取决于 IDE 是否支持配置或连接相应的 MCP Server。

#### 场景三：单机运行的 Agent 程序
例如，开发者正在构建一个个人数据分析 Agent。

Agent 运行时需要使用一个本地 MCP Server 来查询本机数据库，或者调用已有的本地工具程序。使用 stdio 可以省去部署独立 MCP HTTP 服务的步骤。

#### 场景四：企业内部工具的本地封装
例如，企业已经提供内部业务 API，希望开发者在本机开发 Agent 时，可以把这些 API 封装成 MCP 工具。

本案例就是这种思路：

```text
本地 Agent
    │
    ▼
stdio MCP Server
    │
    ▼
企业业务 API
```

需要注意，stdio 只解决 Agent 与 MCP Server 之间的通讯问题，并不会自动解决企业 API 的身份认证、权限校验或数据隔离问题。这些仍然需要在业务服务和 MCP 工具层设计。

### 十三、什么情况下应该选择 Streamable HTTP？
如果企业要建设统一的 MCP 服务，让多个用户、多个 Agent 或多个应用共享同一组业务工具，通常更适合考虑 Streamable HTTP。

例如：

```text
总部 Agent ───────┐
                  │
分公司 Agent ─────┼── HTTP ──► 企业 MCP Server
                  │                    │
财务分析 Agent ───┘                    ▼
                                 企业业务系统
```

这类架构可以集中部署服务，并根据需要设计认证、授权、审计、限流、监控和扩容机制。

不过，**Streamable HTTP 本身并不等于已经实现企业级权限控制**。这些能力仍然需要开发者在服务端落地。

简单记忆：

+ **本地、单机、由宿主程序启动的工具：优先考虑 stdio。**
+ **远程访问、多用户共享、需要独立部署的服务：优先考虑 Streamable HTTP。**

### 十四、两种模式的代码差异
同一个 MCP Server，切换 Transport 时，业务工具通常不需要重写。

#### Streamable HTTP Server
```python
if __name__ == "__main__":
    mcp.run(transport="streamable-http")
```

Client：

```python
from mcp import Client

async with Client("http://127.0.0.1:8000/mcp") as client:
    tools = await client.list_tools()
```

#### stdio Server
```python
if __name__ == "__main__":
    mcp.run()
```

Client：

```python
from mcp import Client, StdioServerParameters

server_params = StdioServerParameters(
    command="uv",
    args=["run", "python", "mcp_server.py"],
)

async with Client(server_params) as client:
    tools = await client.list_tools()
```

这里的 `StdioServerParameters` 只是示意最小启动参数。本案例使用了绝对项目路径和 `--project` 参数，以降低启动目录不同导致的路径问题。

### 十五、开发中需要注意的几个问题
#### 1. 子进程不会自动继承全部环境变量
stdio Client 启动子进程时，SDK 使用受限的环境变量集合，避免把调用方的所有敏感环境信息都交给子进程。

==所以，如果 MCP Server 需要某个环境变量，应该明确传入：==

```json
server_params = StdioServerParameters(
    command="uv",
    args=["run", "python", "mcp_server.py"],
    env={
        "ENTERPRISE_API_BASE_URL": "http://127.0.0.1:8001",
    },
)
```

实际项目中，应只传递必要的环境变量，不要无条件复制所有密钥。

#### 2. MCP Server 不需要单独启动
运行：

```bash
uv run python agent.py
```

时，Agent 中的 `Client(server_params)` 会负责启动 MCP Server。

如果同时手动启动一个相同的 stdio MCP Server，通常并不能让当前 Client 自动复用那个进程，因为 stdio 通讯依赖的是 Client 管理的子进程管道。

#### 3. stdio 不等于安全认证
stdio 没有 HTTP 请求头，因此不能直接依赖 HTTP Bearer Token 机制保护这一段连接。

它的主要安全边界是启动它的宿主进程、操作系统权限以及进程所能访问的资源。

如果 MCP Server 能够读取本地文件、执行脚本或修改企业数据，就必须限制它的工具能力、文件访问范围和业务操作权限。

#### 4. 不要把模拟数据直接当作生产实现
本案例使用假数据，目的是演示 MCP 通讯链路。

接入真实企业系统时，还应当处理：

+ API 身份认证和授权。
+ 用户身份向业务服务的安全传递。
+ 总部、分公司、部门和岗位级数据权限。
+ 参数校验和输入限制。
+ 超时、重试、异常处理。
+ 敏感信息脱敏和审计日志。
+ 写操作的二次确认、幂等和风险控制。

#### 5. 如果宿主程序找不到 uv
部分桌面应用的进程环境可能没有包含 `uv` 的安装目录。

此时可以将 `StdioServerParameters` 中的 `command="uv"` 改成 `uv` 的绝对路径，并确认宿主进程有权限执行它。

### 十六、本节总结
这节课的重点不是重新编写一套业务工具，而是理解 MCP 的两种常见通讯方式。

第一，stdio 通过标准输入和标准输出完成通讯，适合本地 MCP Server 和由宿主程序启动的工具进程。

第二，官方 Python SDK 的 `Client(StdioServerParameters(...))` 可以启动 MCP Server 子进程，不需要为这段 MCP 通讯单独开放 HTTP 端口。

第三，MCP Server 仍然可以通过 HTTP 调用企业已有的业务 API。stdio 只改变 Agent 与 MCP Server 之间的通讯方式，不改变企业 API 的调用方式。

第四，真正的 Agent 工作流仍然是：

**用户提出问题 → 大模型选择工具 → MCP Client 调用 MCP Server → 企业业务 API 返回数据 → 大模型整理结果。**

==最后要记住一个架构原则：==

**Transport 是通讯层的选择，不是业务能力的选择。**

理解这一点，后续无论是开发本地 MCP 工具、接入桌面 AI 应用，还是构建企业级远程 MCP 服务，都能更清晰地选择合适的架构。

### 官方参考资料
1. MCP Python SDK 官方仓库：[https://github.com/modelcontextprotocol/python-sdk](https://github.com/modelcontextprotocol/python-sdk)
2. 官方 Client 文档：[https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/client/index.md](https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/client/index.md)
3. 官方 Client Transports 文档：[https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/client/transports.md](https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/client/transports.md)
4. 官方 Server 运行文档：[https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/run/index.md](https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/run/index.md)
5. MCP Inspector 相关工具与开发流程：[https://github.com/modelcontextprotocol/python-sdk](https://github.com/modelcontextprotocol/python-sdk)

---

> [!success] 一句话带走
> ==本地工具用 stdio 最省事，跨机服务再考虑 HTTP / SSE 传输。==

> [!quote] 关于本文档
> 由原始讲义 `第 54 章补充｜Agent + MCP：stdio 传输模式实战.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
