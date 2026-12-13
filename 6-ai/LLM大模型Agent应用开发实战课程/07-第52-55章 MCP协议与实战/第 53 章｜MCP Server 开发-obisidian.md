---
title: "第 53 章｜MCP Server 开发"
chapter: "53"
source: "第 53 章｜MCP Server 开发.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - mcp
  - server
  - python-sdk
---

# 第 53 章｜MCP Server 开发

> [!abstract] 本章重点
>
> - ==用官方 MCP Python SDK 写最小 Server== — 装饰器 + 函数就能暴露一个工具。
> - ==type hint 和 docstring 就是工具说明书== — 模型靠这些知道参数是什么、这个工具干什么。
> - ==工具要声明入参 schema 并做权限判断== — 角色、用户、租户都在调用上下文里带着。
> - ==敏感操作加确认机制== — 退款、删除这类动作不能让模型一句话就直接执行。

> [!note] 大白话
>
> - **MCP Server**：工具与数据的提供方；Client 是发起调用的一方。
> - **Schema**：描述工具入参长什么样的一份结构化说明。

> [!info] 导航与来源
> - 原始讲义：[[第 53 章｜MCP Server 开发|打开原始讲义]]
> - [[第 52 章｜MCP 到底解决什么问题|上一章｜第 52 章]]
> - [[第 54 章｜Agent + MCP|下一章｜第 54 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#二、本章一句话结论]]
- [[#三、MCP Server 开发要掌握什么]]
- [[#四、本章学习目标]]
- [[#五、MCP Server 开发路线]]
- [[#六、安装 MCP Python SDK]]
- [[#七、最小 MCP Server]]
- [[#八、为什么 type hint 和 docstring 很重要]]
- [[#九、本章项目结构]]
- [[#十、创建目录和文件]]
- [[#十一、准备示例数据]]
- [[#十二、定义本地 Schema]]
- [[#十三、模拟企业系统]]
- [[#十四、真实 MCP Server：enterprise_server.py]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

上一章我们讲了：

```text
第 52 章｜MCP 到底解决什么问题
```

一句话总结：

```text
MCP 解决的是 Agent 连接企业工具、资源和提示词时缺少统一协议的问题。
```

这一章开始写代码。

本章要完成：

```text
1. 搭建 MCP Server 项目结构
2. 安装 MCP Python SDK
3. 使用 MCPServer 暴露 tools
4. 使用 MCPServer 暴露 resources
5. 使用 MCPServer 暴露 prompts
6. 用 mcp dev + Inspector 调试
7. 模拟企业知识库 MCP Server
8. 模拟订单系统 MCP Server
9. 做工具权限和危险操作标记
10. 给 FastAPI 提供一个本地调试入口
```

MCP Python SDK 当前文档说明，它可以用来构建暴露 tools、resources、prompts 的 MCP Server，也可以构建连接任意 MCP Server 的 Client，并支持 stdio、Streamable HTTP 和 SSE 等 transport；安装方式可以使用 `uv add "mcp[cli]"` 或 `pip install "mcp[cli]"`。

---

## 二、本章一句话结论
一句话：

```text
MCP Server 就是把企业系统能力包装成标准 tools、resources、prompts，让不同 Agent Host 可以统一发现和调用。
```

口语一点：

```text
以前你写一个订单查询接口，只能后端调用；
现在你把它包成 MCP Tool，AI Agent 就能按统一协议发现它、理解它、调用它。
```

---

## 三、MCP Server 开发要掌握什么
一个企业 MCP Server 至少要会暴露三类能力：

```text
Tools：
可执行动作，比如查订单、查客户、搜索知识库、创建工单。

Resources：
可读取资源，比如退款规则文档、物流规则文档、数据库 schema、日志文件。

Prompts：
可复用提示词模板，比如客服回复模板、退款审核模板、代码 Review 模板。
```

官方 MCP tools 规范说明，Server 可以暴露能被语言模型调用的 tools，每个 tool 有唯一名称和 schema 描述；Client 通过 `tools/list` 发现工具，通过 `tools/call` 调用工具。

---

## 四、本章学习目标

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

学完这一章以后，学员需要掌握：

```bash
1. MCP Server 的工程结构
2. MCP Python SDK 怎么安装
3. MCPServer 怎么创建
4. @mcp.tool 怎么暴露工具
5. @mcp.resource 怎么暴露资源
6. @mcp.prompt 怎么暴露 Prompt 模板
7. mcp dev 怎么调试 Server
8. MCP Inspector 怎么测试工具
9. stdio transport 适合什么场景
10. Streamable HTTP 适合什么场景
11. 企业知识库 MCP Server 怎么写
12. 订单系统 MCP Server 怎么写
13. 高风险工具怎么处理
14. Tool 参数怎么设计
15. Tool 返回结果怎么设计
16. Resource URI 怎么设计
17. Prompt 模板怎么设计
18. FastAPI 项目怎么集成 MCP Server
19. 生产环境 MCP Server 怎么落地
20. 面试中怎么讲 MCP Server 开发
```

---

## 五、MCP Server 开发路线
本章用两条线讲。

### 第一条：真实 MCP SDK 线
```bash
mcp.server.MCPServer
@mcp.tool()
@mcp.resource()
@mcp.prompt()
uv run mcp dev server.py
```

这条线用于真正理解官方 MCP Server。

---

### 第二条：课程项目集成线
```text
FastAPI
 ↓
MCPServerService
 ↓
企业知识库工具
订单系统工具
资源读取
Prompt 模板
```

这条线用于继续我们的课程项目，方便后续第 54 章 Agent + MCP 使用。

---

### 【重点内容】
大家不要只会写一个 demo。

企业项目里你要能回答：

```text
这个 MCP Server 暴露哪些工具？
工具参数 schema 是什么？
哪些工具是只读的？
哪些工具是高风险的？
资源 URI 怎么设计？
调用日志怎么记录？
怎么调试？
怎么接到 Agent？
```

==所以本章会同时讲官方写法和企业工程写法。==

---

## 六、安装 MCP Python SDK
推荐：

```bash
uv add "mcp[cli]"
```

或者：

```bash
pip install "mcp[cli]"
```

官方文档说明 `[cli]` extra 会安装 `mcp` 命令，开发时会用到 `mcp dev`、`mcp run`、`mcp install` 这类命令。

---

## 七、最小 MCP Server
新建：

```text
app/mcp_server_dev/simple_server.py
```

写入：

```python
from mcp.server import MCPServer


mcp = MCPServer("Simple MCP Server")


@mcp.tool()
def add(a: int, b: int) -> int:
    """两个数字相加。"""
    return a + b


@mcp.resource("greeting://{name}")
def greeting(name: str) -> str:
    """根据姓名生成问候语。"""
    return f"Hello, {name}!"
```

启动调试：

```bash
uv run mcp dev app/mcp_server_dev/simple_server.py
```

官方 Python SDK 示例也采用 `from mcp.server import MCPServer` 创建 Server，并用 `@mcp.tool()` 和 `@mcp.resource(...)` 暴露工具和资源；`mcp dev server.py` 会启动 MCP Inspector 进行交互式调试。

---

### 【重点内容】
这个例子非常小，但它已经是一个完整 MCP Server。

它暴露了：

```text
一个 tool：
add

一个 resource：
greeting://{name}
```

你没有手写 JSON Schema。

因为 SDK 会根据函数类型标注和 docstring 生成工具描述。

---

## 八、为什么 type hint 和 docstring 很重要
比如：

```python
@mcp.tool()
def query_order(order_id: str) -> dict:
    """根据订单号查询订单状态和物流信息。"""
    ...
```

这里有三个关键信息：

```text
query_order：
工具名称

order_id: str：
参数 schema

docstring：
工具描述
```

MCP SDK 文档说明，Inspector 会根据 Python type hints 构建工具参数表单；SDK 也会从类型标注、函数参数和 docstring 中推导工具元信息。

---

## 九、本章项目结构
新增目录：

```text
ai-agent-course/
├── app/
│   ├── mcp_server_dev/
│   │   ├── __init__.py
│   │   ├── simple_server.py
│   │   ├── enterprise_server.py
│   │   ├── mock_systems.py
│   │   ├── schemas.py
│   │   ├── local_registry.py
│   │   ├── service.py
│   │   ├── demo_01_simple_server.py
│   │   ├── demo_02_enterprise_tools.py
│   │   ├── demo_03_resources.py
│   │   ├── demo_04_prompts.py
│   │   ├── demo_05_security.py
│   │   └── demo_06_local_registry.py
│   │
│   ├── api/
│   │   └── v1/
│   │       └── mcp_server_dev.py
│
├── data/
│   └── mcp_server_dev/
│       ├── refund_policy.md
│       ├── logistics_policy.md
│       └── customer_service_prompt.md
│
├── scripts/
│   ├── test_mcp53_01_simple.py
│   ├── test_mcp53_02_enterprise_tools.py
│   ├── test_mcp53_03_resources.py
│   ├── test_mcp53_04_prompts.py
│   ├── test_mcp53_05_security.py
│   └── test_mcp53_06_local_registry.py
```

---

## 十、创建目录和文件
执行：

```bash
mkdir -p app/mcp_server_dev
mkdir -p data/mcp_server_dev

touch app/mcp_server_dev/__init__.py
touch app/mcp_server_dev/simple_server.py
touch app/mcp_server_dev/enterprise_server.py
touch app/mcp_server_dev/mock_systems.py
touch app/mcp_server_dev/schemas.py
touch app/mcp_server_dev/local_registry.py
touch app/mcp_server_dev/service.py
touch app/mcp_server_dev/demo_01_simple_server.py
touch app/mcp_server_dev/demo_02_enterprise_tools.py
touch app/mcp_server_dev/demo_03_resources.py
touch app/mcp_server_dev/demo_04_prompts.py
touch app/mcp_server_dev/demo_05_security.py
touch app/mcp_server_dev/demo_06_local_registry.py

touch app/api/v1/mcp_server_dev.py

touch data/mcp_server_dev/refund_policy.md
touch data/mcp_server_dev/logistics_policy.md
touch data/mcp_server_dev/customer_service_prompt.md

touch scripts/test_mcp53_01_simple.py
touch scripts/test_mcp53_02_enterprise_tools.py
touch scripts/test_mcp53_03_resources.py
touch scripts/test_mcp53_04_prompts.py
touch scripts/test_mcp53_05_security.py
touch scripts/test_mcp53_06_local_registry.py
```

Windows PowerShell：

```powershell
mkdir app\mcp_server_dev
mkdir data\mcp_server_dev

New-Item app\mcp_server_dev\__init__.py
New-Item app\mcp_server_dev\simple_server.py
New-Item app\mcp_server_dev\enterprise_server.py
New-Item app\mcp_server_dev\mock_systems.py
New-Item app\mcp_server_dev\schemas.py
New-Item app\mcp_server_dev\local_registry.py
New-Item app\mcp_server_dev\service.py
New-Item app\api\v1\mcp_server_dev.py
```

---

## 十一、准备示例数据
打开：

```text
data/mcp_server_dev/refund_policy.md
```

写入：

```markdown
# 退款规则

1. 订单未发货时，用户可以申请取消订单并退款。
2. 订单已发货时，用户需要收到货后走售后退货流程。
3. 生鲜、定制类商品需要根据商品规则判断。
4. 超过售后期限的订单，需要人工客服介入。
```

打开：

```text
data/mcp_server_dev/logistics_policy.md
```

写入：

```markdown
# 物流规则

1. 物流超过 7 天没有更新，可以联系人工客服排查。
2. 偏远地区配送时效可能延长。
3. 如果物流显示签收但用户未收到，需要发起快递核查。
4. 高价值订单需要优先处理。
```

打开：

```text
data/mcp_server_dev/customer_service_prompt.md
```

写入：

```markdown
你是电商客服助手。

回答规则：
1. 语气要自然、口语化。
2. 只能根据参考资料回答。
3. 资料不足时要说明“我这边暂时无法确认”。
4. 高风险操作不能直接承诺，需要提示人工处理。
```

---

## 十二、定义本地 Schema
打开：

```text
app/mcp_server_dev/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class MCPToolRiskLevel(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


@dataclass
class EnterpriseToolMeta:
    name: str
    description: str
    risk_level: MCPToolRiskLevel = MCPToolRiskLevel.LOW
    read_only: bool = True
    required_roles: list[str] = field(default_factory=list)


@dataclass
class EnterpriseToolCallLog:
    tool_name: str
    arguments: dict[str, Any]
    success: bool
    result: Any = None
    error_message: str | None = None
    user_id: str = "anonymous"
    tenant_id: str = "tenant_001"
    confirmed: bool = False


@dataclass
class EnterpriseResourceMeta:
    uri: str
    title: str
    description: str
    mime_type: str = "text/markdown"
    required_roles: list[str] = field(default_factory=list)


@dataclass
class EnterprisePromptMeta:
    name: str
    title: str
    description: str
    arguments: list[str] = field(default_factory=list)
```

---

## 十三、模拟企业系统
打开：

```text
app/mcp_server_dev/mock_systems.py
```

写入：

```python
from pathlib import Path


class MockOrderSystem:
    def query_order_status(
        self,
        order_id: str,
    ) -> dict:
        orders = {
            "10001": {
                "order_id": "10001",
                "status": "shipped",
                "amount": 299,
                "logistics": "顺丰快递，运输中",
                "can_refund": False,
            },
            "10002": {
                "order_id": "10002",
                "status": "pending_payment",
                "amount": 99,
                "logistics": None,
                "can_refund": True,
            },
            "10003": {
                "order_id": "10003",
                "status": "not_shipped",
                "amount": 168,
                "logistics": None,
                "can_refund": True,
            },
        }

        return orders.get(
            order_id,
            {
                "order_id": order_id,
                "status": "not_found",
                "message": "未找到该订单。",
            },
        )

    def refund_order(
        self,
        order_id: str,
        reason: str,
    ) -> dict:
        order = self.query_order_status(order_id)

        if order.get("status") == "not_found":
            return {
                "success": False,
                "message": "订单不存在，无法退款。",
            }

        if not order.get("can_refund"):
            return {
                "success": False,
                "message": "当前订单状态不支持直接退款，需要走售后流程。",
            }

        return {
            "success": True,
            "order_id": order_id,
            "refund_status": "refund_requested",
            "reason": reason,
        }


class MockCRMSystem:
    def query_customer(
        self,
        mobile: str,
    ) -> dict:
        return {
            "mobile": mobile,
            "level": "VIP",
            "tags": ["高价值客户", "售后敏感"],
            "recent_orders": ["10001", "10003"],
        }


class MockKnowledgeBaseSystem:
    def __init__(
        self,
        data_dir: str = "data/mcp_server_dev",
    ):
        self.data_dir = Path(data_dir)

    def search_policy(
        self,
        query: str,
    ) -> list[dict]:
        docs = [
            {
                "title": "退款规则",
                "file": "refund_policy.md",
                "keywords": ["退款", "售后", "取消订单"],
            },
            {
                "title": "物流规则",
                "file": "logistics_policy.md",
                "keywords": ["物流", "快递", "签收"],
            },
        ]

        results = []

        for doc in docs:
            if any(keyword in query for keyword in doc["keywords"]):
                path = self.data_dir / doc["file"]
                content = path.read_text(encoding="utf-8")

                results.append(
                    {
                        "title": doc["title"],
                        "content": content,
                        "source_path": str(path),
                    }
                )

        if not results:
            results.append(
                {
                    "title": "默认规则",
                    "content": "暂时没有找到完全匹配的规则，需要人工客服进一步确认。",
                    "source_path": None,
                }
            )

        return results

    def read_policy(
        self,
        name: str,
    ) -> str:
        file_map = {
            "refund": "refund_policy.md",
            "logistics": "logistics_policy.md",
        }

        file_name = file_map.get(name)

        if not file_name:
            raise FileNotFoundError(
                f"政策文档不存在：{name}"
            )

        return (self.data_dir / file_name).read_text(
            encoding="utf-8"
        )
```

---

## 十四、真实 MCP Server：enterprise_server.py
打开：

```text
app/mcp_server_dev/enterprise_server.py
```

写入：

```python
from typing import Annotated

from pydantic import Field
from mcp.server import MCPServer

from app.mcp_server_dev.mock_systems import (
    MockCRMSystem,
    MockKnowledgeBaseSystem,
    MockOrderSystem,
)


mcp = MCPServer("Enterprise MCP Server")

order_system = MockOrderSystem()
crm_system = MockCRMSystem()
kb_system = MockKnowledgeBaseSystem()


@mcp.tool(title="查询订单状态")
def query_order_status(
    order_id: Annotated[str, Field(description="订单号，例如 10001")],
) -> dict:
    """根据订单号查询订单状态、金额、物流和是否可退款。"""
    return order_system.query_order_status(order_id)


@mcp.tool(title="搜索企业规则")
def search_enterprise_policy(
    query: Annotated[str, Field(description="用户问题或检索关键词")],
) -> list[dict]:
    """检索企业内部退款、物流、售后规则。"""
    return kb_system.search_policy(query)


@mcp.tool(title="查询客户信息")
def query_customer_profile(
    mobile: Annotated[str, Field(description="客户手机号")],
) -> dict:
    """根据手机号查询客户等级、标签和近期订单。"""
    return crm_system.query_customer(mobile)


@mcp.tool(title="发起订单退款")
def refund_order(
    order_id: Annotated[str, Field(description="订单号")],
    reason: Annotated[str, Field(description="退款原因")],
) -> dict:
    """
    为订单发起退款申请。

    注意：
    这是高风险写操作。
    生产环境必须接入权限校验、人工确认和审计日志。
    """
    return order_system.refund_order(
        order_id=order_id,
        reason=reason,
    )


@mcp.resource("policy://refund")
def refund_policy() -> str:
    """读取退款规则文档。"""
    return kb_system.read_policy("refund")


@mcp.resource("policy://logistics")
def logistics_policy() -> str:
    """读取物流规则文档。"""
    return kb_system.read_policy("logistics")


@mcp.resource("order://{order_id}")
def order_resource(order_id: str) -> str:
    """把订单信息作为 Resource 暴露。"""
    return str(
        order_system.query_order_status(order_id)
    )


@mcp.prompt(title="客服回复模板")
def customer_service_reply(
    question: Annotated[str, Field(description="用户问题")],
    context: Annotated[str, Field(description="参考资料")],
) -> str:
    """根据参考资料生成客服回复。"""
    return f"""
你是电商客服助手。

用户问题：
{question}

参考资料：
{context}

回答要求：
1. 语气自然、口语化。
2. 只能基于参考资料回答。
3. 资料不足时说明“我这边暂时无法确认”。
4. 涉及退款、赔付、修改订单等高风险动作时，不要直接承诺。
""".strip()


@mcp.prompt(title="退款审核模板")
def refund_review_prompt(
    order_info: Annotated[str, Field(description="订单信息")],
    policy: Annotated[str, Field(description="退款规则")],
) -> str:
    """根据订单信息和退款规则生成退款审核判断。"""
    return f"""
请根据订单信息和退款规则判断是否可以退款。

订单信息：
{order_info}

退款规则：
{policy}

输出格式：
- 是否可退
- 判断依据
- 是否需要人工确认
- 给客服的建议话术
""".strip()
```

---

### 【重点内容】
这个文件就是本章真正的 MCP Server。

它暴露了四个 tools：

```text
query_order_status
search_enterprise_policy
query_customer_profile
refund_order
```

暴露了三个 resources：

```text
policy://refund
policy://logistics
order://{order_id}
```

暴露了两个 prompts：

```text
customer_service_reply
refund_review_prompt
```

这已经是一个典型企业 MCP Server 雏形。

---

## 十五、启动 MCP Inspector 调试
运行：

```bash
uv run mcp dev app/mcp_server_dev/enterprise_server.py
```

打开 Inspector 后测试：

```text
Tools:
- query_order_status
- search_enterprise_policy
- query_customer_profile
- refund_order

Resources:
- policy://refund
- policy://logistics
- order://10001

Prompts:
- customer_service_reply
- refund_review_prompt
```

官方文档说明，`mcp dev server.py` 会启动 MCP Inspector，Inspector 可以在 Tools tab 调用工具，也可以读取 Resources、渲染 Prompts；Inspector 是 Node.js 应用，所以需要本地有 `npx`。

---

## 十六、Tools 设计重点

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

一个好 MCP Tool 要满足：

```text
1. 名称清晰
2. 描述明确
3. 参数类型准确
4. 参数说明完整
5. 返回结构稳定
6. 错误信息可理解
7. 高风险工具有安全策略
```

错误示例：

```python
@mcp.tool()
def query(input: str) -> str:
    """查询。"""
    ...
```

正确示例：

```python
@mcp.tool(title="查询订单状态")
def query_order_status(
    order_id: Annotated[str, Field(description="订单号，例如 10001")],
) -> dict:
    """根据订单号查询订单状态、金额、物流和是否可退款。"""
    ...
```

MCP schema 规范中，Tool 的 `description` 可以帮助 Client 提升模型对工具的理解，`inputSchema` 是定义工具参数的 JSON Schema 对象。

---

## 十七、Resources 设计重点
Resource 更适合暴露：

```text
1. 文档
2. 配置
3. schema
4. 日志
5. 只读业务对象
6. 可被模型引用的上下文
```

URI 要有清晰业务含义：

```text
policy://refund
policy://logistics
order://10001
kb://document/employee-handbook
db-schema://crm/customers
log://order-api/latest
```

Resource 不是工具调用。

它更像：

```text
给模型读取上下文资料。
```

MCP schema 规范说明，Resource 包含 URI、描述、mimeType、annotations、size 等字段，这些信息可以帮助 Host 展示资源，并估计上下文使用。

---

## 十八、Prompts 设计重点

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

Prompt 是用户可选择的模板。

比如：

```text
客服回复模板
退款审核模板
故障排查模板
代码 Review 模板
日报生成模板
```

官方 Python SDK 文档说明，`@mcp.prompt()` 会把函数注册成 prompt，函数名会成为 prompt 名称，docstring 会成为描述，参数会变成用户在 Client 中填写的表单项；prompts 由用户选择和填写，而不是模型自己调用。

---

## 十九、本地 Registry：给 FastAPI 和脚本测试用
真实 MCP Server 用 Inspector 调。

但为了课程项目可以通过脚本和 FastAPI 测试，我们再写一个本地 Registry。

打开：

```text
app/mcp_server_dev/local_registry.py
```

写入：

```python
from dataclasses import asdict

from app.mcp_server_dev.mock_systems import (
    MockCRMSystem,
    MockKnowledgeBaseSystem,
    MockOrderSystem,
)
from app.mcp_server_dev.schemas import (
    EnterprisePromptMeta,
    EnterpriseResourceMeta,
    EnterpriseToolCallLog,
    EnterpriseToolMeta,
    MCPToolRiskLevel,
)


class EnterpriseMCPLocalRegistry:
    """
    教学版本地 MCP Registry。

    说明：
    真实 MCP Server 通过 MCP 协议暴露能力。
    这个 Registry 是为了让 FastAPI 和脚本可以本地测试同样的业务能力。
    """

    def __init__(self):
        self.order_system = MockOrderSystem()
        self.crm_system = MockCRMSystem()
        self.kb_system = MockKnowledgeBaseSystem()
        self.logs: list[EnterpriseToolCallLog] = []

        self.tools = {
            "query_order_status": EnterpriseToolMeta(
                name="query_order_status",
                description="根据订单号查询订单状态、金额、物流和是否可退款。",
                risk_level=MCPToolRiskLevel.LOW,
                read_only=True,
                required_roles=["customer_service", "admin"],
            ),
            "search_enterprise_policy": EnterpriseToolMeta(
                name="search_enterprise_policy",
                description="检索企业内部退款、物流、售后规则。",
                risk_level=MCPToolRiskLevel.LOW,
                read_only=True,
                required_roles=["customer_service", "admin"],
            ),
            "query_customer_profile": EnterpriseToolMeta(
                name="query_customer_profile",
                description="根据手机号查询客户等级、标签和近期订单。",
                risk_level=MCPToolRiskLevel.MEDIUM,
                read_only=True,
                required_roles=["customer_service", "admin"],
            ),
            "refund_order": EnterpriseToolMeta(
                name="refund_order",
                description="为订单发起退款申请。",
                risk_level=MCPToolRiskLevel.HIGH,
                read_only=False,
                required_roles=["admin"],
            ),
        }

        self.resources = {
            "policy://refund": EnterpriseResourceMeta(
                uri="policy://refund",
                title="退款规则",
                description="企业内部退款规则文档。",
                required_roles=["customer_service", "admin"],
            ),
            "policy://logistics": EnterpriseResourceMeta(
                uri="policy://logistics",
                title="物流规则",
                description="企业内部物流规则文档。",
                required_roles=["customer_service", "admin"],
            ),
        }

        self.prompts = {
            "customer_service_reply": EnterprisePromptMeta(
                name="customer_service_reply",
                title="客服回复模板",
                description="根据问题和参考资料生成客服回复。",
                arguments=["question", "context"],
            ),
            "refund_review_prompt": EnterprisePromptMeta(
                name="refund_review_prompt",
                title="退款审核模板",
                description="根据订单信息和退款规则做退款审核。",
                arguments=["order_info", "policy"],
            ),
        }

    def list_tools(
        self,
        role: str,
    ) -> list[dict]:
        return [
            asdict(meta)
            for meta in self.tools.values()
            if role in meta.required_roles
        ]

    def call_tool(
        self,
        tool_name: str,
        arguments: dict,
        role: str,
        user_id: str = "anonymous",
        tenant_id: str = "tenant_001",
        confirmed: bool = False,
    ) -> dict:
        meta = self.tools.get(tool_name)

        if not meta:
            return self._log_and_return(
                tool_name=tool_name,
                arguments=arguments,
                success=False,
                error_message=f"工具不存在：{tool_name}",
                user_id=user_id,
                tenant_id=tenant_id,
                confirmed=confirmed,
            )

        if role not in meta.required_roles:
            return self._log_and_return(
                tool_name=tool_name,
                arguments=arguments,
                success=False,
                error_message=f"角色 {role} 无权调用工具 {tool_name}",
                user_id=user_id,
                tenant_id=tenant_id,
                confirmed=confirmed,
            )

        if meta.risk_level == MCPToolRiskLevel.HIGH and not confirmed:
            return self._log_and_return(
                tool_name=tool_name,
                arguments=arguments,
                success=False,
                error_message=f"高风险工具 {tool_name} 需要人工确认。",
                user_id=user_id,
                tenant_id=tenant_id,
                confirmed=confirmed,
            )

        try:
            result = self._execute_tool(tool_name, arguments)

            return self._log_and_return(
                tool_name=tool_name,
                arguments=arguments,
                success=True,
                result=result,
                user_id=user_id,
                tenant_id=tenant_id,
                confirmed=confirmed,
            )
        except Exception as exc:
            return self._log_and_return(
                tool_name=tool_name,
                arguments=arguments,
                success=False,
                error_message=str(exc),
                user_id=user_id,
                tenant_id=tenant_id,
                confirmed=confirmed,
            )

    def list_resources(
        self,
        role: str,
    ) -> list[dict]:
        return [
            asdict(meta)
            for meta in self.resources.values()
            if role in meta.required_roles
        ]

    def read_resource(
        self,
        uri: str,
        role: str,
    ) -> dict:
        meta = self.resources.get(uri)

        if not meta:
            raise FileNotFoundError(
                f"资源不存在：{uri}"
            )

        if role not in meta.required_roles:
            raise PermissionError(
                f"角色 {role} 无权读取资源 {uri}"
            )

        if uri == "policy://refund":
            content = self.kb_system.read_policy("refund")
        elif uri == "policy://logistics":
            content = self.kb_system.read_policy("logistics")
        else:
            content = ""

        return {
            **asdict(meta),
            "content": content,
        }

    def list_prompts(self) -> list[dict]:
        return [
            asdict(meta)
            for meta in self.prompts.values()
        ]

    def render_prompt(
        self,
        name: str,
        arguments: dict,
    ) -> str:
        if name == "customer_service_reply":
            return f"""
你是电商客服助手。

用户问题：
{arguments.get("question", "")}

参考资料：
{arguments.get("context", "")}

请用自然、口语化方式回答。
资料不足时说明“我这边暂时无法确认”。
""".strip()

        if name == "refund_review_prompt":
            return f"""
请根据订单信息和退款规则判断是否可以退款。

订单信息：
{arguments.get("order_info", "")}

退款规则：
{arguments.get("policy", "")}

输出：
1. 是否可退
2. 判断依据
3. 是否需要人工确认
4. 客服回复建议
""".strip()

        raise ValueError(
            f"Prompt 不存在：{name}"
        )

    def list_logs(self) -> list[dict]:
        return [
            asdict(log)
            for log in self.logs
        ]

    def _execute_tool(
        self,
        tool_name: str,
        arguments: dict,
    ):
        if tool_name == "query_order_status":
            return self.order_system.query_order_status(
                arguments["order_id"]
            )

        if tool_name == "search_enterprise_policy":
            return self.kb_system.search_policy(
                arguments["query"]
            )

        if tool_name == "query_customer_profile":
            return self.crm_system.query_customer(
                arguments["mobile"]
            )

        if tool_name == "refund_order":
            return self.order_system.refund_order(
                order_id=arguments["order_id"],
                reason=arguments["reason"],
            )

        raise ValueError(
            f"未实现工具：{tool_name}"
        )

    def _log_and_return(
        self,
        tool_name: str,
        arguments: dict,
        success: bool,
        result=None,
        error_message: str | None = None,
        user_id: str = "anonymous",
        tenant_id: str = "tenant_001",
        confirmed: bool = False,
    ) -> dict:
        log = EnterpriseToolCallLog(
            tool_name=tool_name,
            arguments=arguments,
            success=success,
            result=result,
            error_message=error_message,
            user_id=user_id,
            tenant_id=tenant_id,
            confirmed=confirmed,
        )

        self.logs.append(log)

        return asdict(log)


enterprise_mcp_registry = EnterpriseMCPLocalRegistry()
```

---

## 二十、封装 Service
打开：

```text
app/mcp_server_dev/service.py
```

写入：

```python
from app.mcp_server_dev.local_registry import enterprise_mcp_registry


class MCPServerDevService:
    def list_tools(
        self,
        role: str = "customer_service",
    ) -> list[dict]:
        return enterprise_mcp_registry.list_tools(role)

    def call_tool(
        self,
        tool_name: str,
        arguments: dict,
        role: str = "customer_service",
        user_id: str = "anonymous",
        tenant_id: str = "tenant_001",
        confirmed: bool = False,
    ) -> dict:
        return enterprise_mcp_registry.call_tool(
            tool_name=tool_name,
            arguments=arguments,
            role=role,
            user_id=user_id,
            tenant_id=tenant_id,
            confirmed=confirmed,
        )

    def list_resources(
        self,
        role: str = "customer_service",
    ) -> list[dict]:
        return enterprise_mcp_registry.list_resources(role)

    def read_resource(
        self,
        uri: str,
        role: str = "customer_service",
    ) -> dict:
        return enterprise_mcp_registry.read_resource(
            uri=uri,
            role=role,
        )

    def list_prompts(self) -> list[dict]:
        return enterprise_mcp_registry.list_prompts()

    def render_prompt(
        self,
        name: str,
        arguments: dict,
    ) -> str:
        return enterprise_mcp_registry.render_prompt(
            name=name,
            arguments=arguments,
        )

    def list_logs(self) -> list[dict]:
        return enterprise_mcp_registry.list_logs()


mcp_server_dev_service = MCPServerDevService()
```

---

## 二十一、Demo 01：最小 Server 文件说明
打开：

```text
app/mcp_server_dev/demo_01_simple_server.py
```

写入：

```python
def main():
    print("最小 MCP Server 文件：app/mcp_server_dev/simple_server.py")
    print("运行方式：")
    print("uv run mcp dev app/mcp_server_dev/simple_server.py")
    print()
    print("进入 Inspector 后测试：")
    print("1. Tools -> add")
    print("2. Resources -> greeting://World")


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp53_01_simple.py
```

写入：

```python
from app.mcp_server_dev.demo_01_simple_server import main


if __name__ == "__main__":
    main()
```

---

## 二十二、Demo 02：企业 Tools
打开：

```text
app/mcp_server_dev/demo_02_enterprise_tools.py
```

写入：

```python
from app.mcp_server_dev.service import mcp_server_dev_service


def main():
    print("customer_service 可见工具：")
    for tool in mcp_server_dev_service.list_tools("customer_service"):
        print(tool)

    print("=" * 100)

    result = mcp_server_dev_service.call_tool(
        tool_name="query_order_status",
        arguments={
            "order_id": "10001"
        },
        role="customer_service",
        user_id="u_10001",
    )

    print("query_order_status result:")
    print(result)

    print("=" * 100)

    result = mcp_server_dev_service.call_tool(
        tool_name="search_enterprise_policy",
        arguments={
            "query": "订单未发货可以退款吗？"
        },
        role="customer_service",
        user_id="u_10001",
    )

    print("search_enterprise_policy result:")
    print(result)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp53_02_enterprise_tools.py
```

写入：

```python
from app.mcp_server_dev.demo_02_enterprise_tools import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_mcp53_02_enterprise_tools.py
```

---

## 二十三、Demo 03：Resources
打开：

```text
app/mcp_server_dev/demo_03_resources.py
```

写入：

```python
from app.mcp_server_dev.service import mcp_server_dev_service


def main():
    print("resources:")
    for resource in mcp_server_dev_service.list_resources("customer_service"):
        print(resource)

    print("=" * 100)

    refund = mcp_server_dev_service.read_resource(
        uri="policy://refund",
        role="customer_service",
    )

    print("policy://refund:")
    print(refund)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp53_03_resources.py
```

写入：

```python
from app.mcp_server_dev.demo_03_resources import main


if __name__ == "__main__":
    main()
```

---

## 二十四、Demo 04：Prompts
打开：

```text
app/mcp_server_dev/demo_04_prompts.py
```

写入：

```python
from app.mcp_server_dev.service import mcp_server_dev_service


def main():
    print("prompts:")
    for prompt in mcp_server_dev_service.list_prompts():
        print(prompt)

    print("=" * 100)

    resource = mcp_server_dev_service.read_resource(
        uri="policy://refund",
        role="customer_service",
    )

    prompt = mcp_server_dev_service.render_prompt(
        name="customer_service_reply",
        arguments={
            "question": "订单未发货可以退款吗？",
            "context": resource["content"],
        },
    )

    print("rendered prompt:")
    print(prompt)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp53_04_prompts.py
```

写入：

```python
from app.mcp_server_dev.demo_04_prompts import main


if __name__ == "__main__":
    main()
```

---

## 二十五、Demo 05：高风险工具安全
打开：

```text
app/mcp_server_dev/demo_05_security.py
```

写入：

```python
from app.mcp_server_dev.service import mcp_server_dev_service


def main():
    print("customer_service 尝试调用 refund_order:")
    result = mcp_server_dev_service.call_tool(
        tool_name="refund_order",
        arguments={
            "order_id": "10003",
            "reason": "用户取消订单",
        },
        role="customer_service",
        user_id="u_10001",
        confirmed=True,
    )
    print(result)

    print("=" * 100)

    print("admin 调用 refund_order，但未确认:")
    result = mcp_server_dev_service.call_tool(
        tool_name="refund_order",
        arguments={
            "order_id": "10003",
            "reason": "用户取消订单",
        },
        role="admin",
        user_id="admin_001",
        confirmed=False,
    )
    print(result)

    print("=" * 100)

    print("admin 调用 refund_order，已确认:")
    result = mcp_server_dev_service.call_tool(
        tool_name="refund_order",
        arguments={
            "order_id": "10003",
            "reason": "用户取消订单",
        },
        role="admin",
        user_id="admin_001",
        confirmed=True,
    )
    print(result)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp53_05_security.py
```

写入：

```python
from app.mcp_server_dev.demo_05_security import main


if __name__ == "__main__":
    main()
```

---

### 【重点内容】
这里非常适合讲企业级安全。

同样是 `refund_order`：

```text
customer_service：
没有权限。

admin：
有权限，但没 confirmed，也不能执行。

admin + confirmed：
才允许执行。
```

==这就是 MCP Server 层必须做的安全控制。==

---

## 二十六、Demo 06：调用日志
打开：

```text
app/mcp_server_dev/demo_06_local_registry.py
```

写入：

```python
from app.mcp_server_dev.service import mcp_server_dev_service


def main():
    mcp_server_dev_service.call_tool(
        tool_name="query_order_status",
        arguments={
            "order_id": "10001",
        },
        role="customer_service",
        user_id="u_10001",
    )

    mcp_server_dev_service.call_tool(
        tool_name="query_customer_profile",
        arguments={
            "mobile": "13800000000",
        },
        role="customer_service",
        user_id="u_10001",
    )

    logs = mcp_server_dev_service.list_logs()

    print("tool call logs:")
    for log in logs:
        print(log)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp53_06_local_registry.py
```

写入：

```python
from app.mcp_server_dev.demo_06_local_registry import main


if __name__ == "__main__":
    main()
```

---

## 二十七、FastAPI Router
打开：

```text
app/api/v1/mcp_server_dev.py
```

写入：

```python
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.mcp_server_dev.service import mcp_server_dev_service
from app.schemas.response import ApiResponse


router = APIRouter()


class MCPServerToolCallApiRequest(BaseModel):
    tool_name: str = Field(..., min_length=1)
    arguments: dict = Field(default_factory=dict)
    role: str = Field(default="customer_service")
    user_id: str = Field(default="anonymous")
    tenant_id: str = Field(default="tenant_001")
    confirmed: bool = False


class MCPPromptRenderApiRequest(BaseModel):
    name: str = Field(..., min_length=1)
    arguments: dict = Field(default_factory=dict)


@router.get(
    "/mcp-server-dev/tools",
    response_model=ApiResponse[list[dict]],
)
async def list_tools(
    role: str = "customer_service",
) -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=mcp_server_dev_service.list_tools(role)
    )


@router.post(
    "/mcp-server-dev/tools/call",
    response_model=ApiResponse[dict],
)
async def call_tool(
    request: MCPServerToolCallApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=mcp_server_dev_service.call_tool(
            tool_name=request.tool_name,
            arguments=request.arguments,
            role=request.role,
            user_id=request.user_id,
            tenant_id=request.tenant_id,
            confirmed=request.confirmed,
        )
    )


@router.get(
    "/mcp-server-dev/resources",
    response_model=ApiResponse[list[dict]],
)
async def list_resources(
    role: str = "customer_service",
) -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=mcp_server_dev_service.list_resources(role)
    )


@router.get(
    "/mcp-server-dev/resources/read",
    response_model=ApiResponse[dict],
)
async def read_resource(
    uri: str,
    role: str = "customer_service",
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=mcp_server_dev_service.read_resource(
            uri=uri,
            role=role,
        )
    )


@router.get(
    "/mcp-server-dev/prompts",
    response_model=ApiResponse[list[dict]],
)
async def list_prompts() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=mcp_server_dev_service.list_prompts()
    )


@router.post(
    "/mcp-server-dev/prompts/render",
    response_model=ApiResponse[dict],
)
async def render_prompt(
    request: MCPPromptRenderApiRequest,
) -> ApiResponse[dict]:
    prompt = mcp_server_dev_service.render_prompt(
        name=request.name,
        arguments=request.arguments,
    )

    return ApiResponse[dict](
        data={
            "name": request.name,
            "prompt": prompt,
        }
    )


@router.get(
    "/mcp-server-dev/logs",
    response_model=ApiResponse[list[dict]],
)
async def list_logs() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=mcp_server_dev_service.list_logs()
    )
```

---

## 二十八、注册 Router
打开：

```text
app/api/v1/api.py
```

增加：

```python
from app.api.v1.mcp_server_dev import router as mcp_server_dev_router
```

注册：

```python
api_router.include_router(
    mcp_server_dev_router,
    tags=["MCP Server Dev"],
)
```

---

## 二十九、测试 FastAPI 接口
启动：

```bash
uv run uvicorn app.main:app --reload
```

查看工具：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/mcp-server-dev/tools?role=customer_service"
```

调用订单查询：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/mcp-server-dev/tools/call" \
  -H "Content-Type: application/json" \
  -d '{
    "tool_name": "query_order_status",
    "arguments": {
      "order_id": "10001"
    },
    "role": "customer_service",
    "user_id": "u_10001",
    "confirmed": false
  }'
```

调用高风险退款：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/mcp-server-dev/tools/call" \
  -H "Content-Type: application/json" \
  -d '{
    "tool_name": "refund_order",
    "arguments": {
      "order_id": "10003",
      "reason": "用户取消订单"
    },
    "role": "admin",
    "user_id": "admin_001",
    "confirmed": false
  }'
```

读取资源：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/mcp-server-dev/resources/read?uri=policy://refund&role=customer_service"
```

渲染 Prompt：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/mcp-server-dev/prompts/render" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "customer_service_reply",
    "arguments": {
      "question": "订单未发货可以退款吗？",
      "context": "订单未发货可以申请取消订单并退款。"
    }
  }'
```

查看调用日志：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/mcp-server-dev/logs"
```

---

## 三十、stdio 和 Streamable HTTP 怎么选
### stdio
适合：

```text
1. 本地工具
2. 本地文件系统
3. IDE 插件
4. 命令行工具
5. 单用户本地开发
```

MCP transport 规范说明，stdio 模式下 Client 会把 MCP Server 作为子进程启动，Server 从 stdin 读取 JSON-RPC 消息，并把响应写到 stdout。

---

### Streamable HTTP
适合：

```text
1. 远程企业服务
2. 多用户访问
3. 云端部署
4. 企业知识库
5. 订单系统
6. CRM 系统
```

MCP transport 规范说明，Streamable HTTP 使用 HTTP POST 和 GET 请求，并要求 Server 提供一个同时支持 POST 和 GET 的 MCP endpoint；该规范还提醒实现 HTTP transport 时应校验 Origin、本地运行时绑定 localhost，并实现认证。

---

## 三十一、生产环境 MCP Server 架构
推荐架构：

```text
MCP Host
  ↓
MCP Client
  ↓
MCP Gateway
  ↓
Domain MCP Servers
  ├── order-mcp-server
  ├── crm-mcp-server
  ├── kb-mcp-server
  ├── git-mcp-server
  └── database-mcp-server
  ↓
Enterprise Systems
```

---

## 三十二、企业 MCP Server 分层
```text
mcp_server/
├── transport/
│   ├── stdio.py
│   └── http.py
├── auth/
│   ├── permissions.py
│   └── tenant.py
├── tools/
│   ├── order_tools.py
│   ├── crm_tools.py
│   └── kb_tools.py
├── resources/
│   ├── policy_resources.py
│   └── schema_resources.py
├── prompts/
│   └── customer_service_prompts.py
├── audit/
│   └── tool_call_logger.py
└── server.py
```

---

## 三十三、MCP Server 安全设计
==企业 MCP Server 必须做：==

```text
1. 工具白名单
2. 用户鉴权
3. 租户隔离
4. 角色权限
5. 高风险工具确认
6. 参数校验
7. 返回脱敏
8. 调用日志
9. 失败审计
10. 速率限制
```

工具层面建议标记：

```text
read_only
risk_level
required_roles
requires_confirmation
rate_limit_key
audit_required
```

---

## 三十四、高风险工具怎么设计
高风险工具包括：

```text
1. refund_order
2. send_email
3. delete_file
4. run_sql_write
5. deploy_service
6. update_user_permission
```

策略：

```text
第一层：tool meta 标记 high risk
第二层：角色权限校验
第三层：人工确认 confirmed
第四层：审计日志
第五层：必要时支持回滚
```

---

## 三十五、Tool 返回结果怎么设计
不要随便返回字符串。

推荐返回结构：

```json
{
  "success": true,
  "data": {
    "order_id": "10001",
    "status": "shipped"
  },
  "message": "查询成功",
  "source": "order-system",
  "trace_id": "trace_xxx"
}
```

MCP schema 规范中，工具结果可以包含 `structuredContent`；如果工具执行本身失败，应在 result 内设置 `isError`，而不是一律当成协议级错误，因为这样模型才能看到错误并自我修正。

---

## 三十六、资源 URI 设计规范
推荐：

```text
业务域://资源类型/资源ID
```

示例：

```text
policy://refund
policy://logistics
order://10001
customer://13800000000
kb://document/employee-handbook
db-schema://order/orders
log://order-api/error/latest
```

原则：

```text
1. 可读
2. 稳定
3. 不暴露敏感路径
4. 能做权限判断
5. 能映射到底层数据源
```

---

## 三十七、Prompt 模板设计规范
好的 MCP Prompt 要说明：

```text
1. 用途
2. 参数
3. 输出格式
4. 约束
5. 不能做什么
```

示例：

```text
customer_service_reply(question, context)

用途：
根据客服问题和参考资料生成回复。

参数：
question：用户问题
context：参考资料

约束：
只能根据资料回答，不得编造。
```

---

## 三十八、MCP Server 和 FastAPI 的关系
MCP Server 和 FastAPI 可以并存。

两种方式：

```text
方式一：
MCP Server 单独进程运行。

方式二：
在 FastAPI / Starlette 应用中挂载 MCP Server。
```

官方 Python SDK 文档也提示，已有 FastAPI 或 Starlette 应用时，可以把 MCP Server 挂载到现有应用中；不过本课程第 53 章先把 MCP Server 和 FastAPI 调试接口分开，降低学习复杂度。

---

## 三十九、生产数据库表设计
### MCP Server 表
```sql
CREATE TABLE mcp_servers (
    id BIGSERIAL PRIMARY KEY,
    server_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    name VARCHAR(128) NOT NULL,
    description TEXT,
    transport VARCHAR(64) NOT NULL,
    endpoint TEXT,
    status VARCHAR(32) NOT NULL,
    auth_type VARCHAR(64),
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### MCP Tool 表
```sql
CREATE TABLE mcp_tools (
    id BIGSERIAL PRIMARY KEY,
    tool_id VARCHAR(128) NOT NULL UNIQUE,
    server_id VARCHAR(128) NOT NULL,
    name VARCHAR(128) NOT NULL,
    title VARCHAR(255),
    description TEXT,
    input_schema JSONB,
    output_schema JSONB,
    read_only BOOLEAN DEFAULT TRUE,
    risk_level VARCHAR(32) DEFAULT 'low',
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### MCP Tool Call Log 表
```sql
CREATE TABLE mcp_tool_call_logs (
    id BIGSERIAL PRIMARY KEY,
    call_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    server_id VARCHAR(128) NOT NULL,
    tool_name VARCHAR(128) NOT NULL,
    arguments JSONB,
    result JSONB,
    success BOOLEAN,
    error_message TEXT,
    risk_level VARCHAR(32),
    confirmed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 四十、面试回答：MCP Server 怎么开发
```bash
MCP Server 开发的核心，是把企业内部系统能力标准化暴露成 tools、resources 和 prompts。

我一般会先按业务域拆 Server，比如 order-mcp-server、crm-mcp-server、kb-mcp-server。每个 Server 内部封装对应的企业 API，然后通过 MCP SDK 的 @mcp.tool 暴露可执行动作，通过 @mcp.resource 暴露只读上下文，通过 @mcp.prompt 暴露可复用提示词模板。

工具设计时会重点关注名称、描述、参数 schema、返回结构和安全等级。只读查询工具可以直接调用，高风险工具比如退款、发邮件、删除文件、执行 SQL，必须增加角色权限、人工确认和审计日志。
```

---

## 四十一、面试回答：stdio 和 HTTP 怎么选
```text
stdio 更适合本地场景，比如 IDE 插件、本地文件系统、本地 Git 仓库，因为 Client 可以直接把 Server 作为子进程启动，通过标准输入输出传 JSON-RPC 消息。

Streamable HTTP 更适合企业远程服务，比如知识库、订单系统、CRM、数据库查询服务。它可以独立部署，支持多用户访问，也更容易接入企业鉴权、网关、日志和限流。

所以本地工具优先 stdio，远程企业服务优先 Streamable HTTP。
```

---

## 四十二、面试回答：MCP Server 安全怎么做
```text
企业 MCP Server 一定要做安全控制。

第一，按业务域暴露工具，不要把内部所有接口都暴露出去。第二，所有工具都要有 read_only、risk_level、required_roles 等元数据。第三，高风险工具必须走人工确认，比如退款、发邮件、删文件、执行 SQL、部署服务。第四，资源读取要按 tenant_id、user_id、role 做 ACL，避免越权读取。第五，所有工具调用都要记录日志，包括参数、结果、用户、租户、是否确认和错误信息。
```

---

## 四十三、面试回答：MCP Tool 和普通 API 有什么区别
```text
普通 API 是给程序调用的接口，调用方通常是前端或后端服务。

MCP Tool 是面向 AI Agent 暴露的工具，它不只是一个接口地址，还包含工具名称、自然语言描述、参数 schema、返回结构和安全语义。Agent Host 可以通过 MCP Client 发现工具，并把工具描述提供给模型，让模型知道什么时候调用、怎么传参数。

所以 MCP Tool 底层可能还是调用 HTTP API，但它比普通 API 多了一层面向模型和 Agent 的标准描述与调用协议。
```

---

## 四十四、简历亮点怎么写
```bash
MCP Server 开发与企业工具标准化接入：
负责设计并实现企业级 MCP Server，将订单系统、CRM 系统和企业知识库能力标准化暴露为 MCP tools、resources 和 prompts。基于 MCP Python SDK 编写 query_order_status、search_enterprise_policy、query_customer_profile、refund_order 等工具，并通过 policy://refund、policy://logistics、order://{order_id} 等 Resource URI 暴露企业规则和业务对象。

在工程实现上，抽象 EnterpriseToolMeta、EnterpriseResourceMeta、EnterprisePromptMeta 和 EnterpriseToolCallLog，支持工具发现、工具调用、资源读取、Prompt 渲染、权限校验、高风险工具确认和调用日志。针对 refund_order 等写操作设计 risk_level、read_only、required_roles、confirmed 等安全控制字段，保证 Agent 调用企业工具时可控、可审计、可追踪。该模块为后续 Agent + MCP 和企业 MCP Agent 项目提供统一工具接入层。
```

---

## 四十五、常见错误

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

### 1. 工具名太模糊
错误：

```text
query
run
process
```

正确：

```text
query_order_status
search_enterprise_policy
refund_order
```

---

### 2. 参数没有描述
错误：

```python
def query_order_status(order_id: str):
    ...
```

更好：

```python
def query_order_status(
    order_id: Annotated[str, Field(description="订单号，例如 10001")],
):
    ...
```

---

### 3. 高风险工具没有确认
错误：

```text
Agent 直接调用 refund_order。
```

正确：

```text
角色权限 + confirmed + audit log。
```

---

### 4. Resource 暴露真实文件路径
错误：

```text
/home/prod/secrets/refund_policy.md
```

正确：

```text
policy://refund
```

---

### 5. Tool 返回纯字符串
错误：

```text
"成功"
```

正确：

```json
{
  "success": true,
  "data": {},
  "message": "查询成功",
  "trace_id": "trace_xxx"
}
```

---

## 四十六、本章完整复习
这一章我们完成了：

```text
1. 理解 MCP Server 开发定位
2. 安装 MCP Python SDK
3. 写最小 MCP Server
4. 理解 MCPServer
5. 理解 @mcp.tool
6. 理解 @mcp.resource
7. 理解 @mcp.prompt
8. 使用 mcp dev 调试
9. 理解 MCP Inspector
10. 设计企业 MCP Server
11. 模拟订单系统
12. 模拟 CRM 系统
13. 模拟企业知识库系统
14. 暴露 query_order_status 工具
15. 暴露 search_enterprise_policy 工具
16. 暴露 query_customer_profile 工具
17. 暴露 refund_order 高风险工具
18. 暴露 policy://refund Resource
19. 暴露 policy://logistics Resource
20. 暴露 order://{order_id} Resource
21. 暴露 customer_service_reply Prompt
22. 暴露 refund_review_prompt Prompt
23. 实现本地 Registry
24. 实现角色权限校验
25. 实现高风险工具 confirmed 校验
26. 实现工具调用日志
27. 实现 FastAPI Router
28. 理解 stdio 和 Streamable HTTP 的选择
29. 理解生产 MCP Server 架构
30. 总结安全设计
31. 设计生产数据库表
32. 准备面试话术
33. 准备简历亮点
34. 总结常见错误
```

---

## 四十七、课后任务一：跑通最小 MCP Server
要求：

```bash
1. 安装 mcp[cli]
2. 运行 uv run mcp dev app/mcp_server_dev/simple_server.py
3. 打开 Inspector
4. 调用 add
5. 读取 greeting://World
```

---

## 四十八、课后任务二：跑通企业 MCP Server
要求：

```bash
1. 运行 uv run mcp dev app/mcp_server_dev/enterprise_server.py
2. 查看 Tools 列表
3. 调用 query_order_status
4. 调用 search_enterprise_policy
5. 读取 policy://refund
6. 渲染 customer_service_reply
```

---

## 四十九、课后任务三：测试高风险工具
要求：

```text
1. 运行 scripts/test_mcp53_05_security.py
2. customer_service 调 refund_order 应该失败
3. admin 未 confirmed 调 refund_order 应该失败
4. admin confirmed=True 调 refund_order 可以成功
5. 查看日志
```

---

## 五十、课后任务四：新增一个 create_ticket 工具
要求：

```text
1. 在 mock_systems.py 新增 MockTicketSystem
2. 在 enterprise_server.py 增加 create_ticket tool
3. 参数包含 title、description、priority
4. 在 local_registry 中增加工具元数据
5. FastAPI 能调用 create_ticket
```

---

## 五十一、课后任务五：新增一个数据库 Schema Resource
要求：

```bash
1. 新增 resource：db-schema://orders
2. 返回订单表结构说明
3. 设置 mime_type 为 text/markdown
4. list_resources 能看到
5. read_resource 能读取
```

---

## 五十二、课后任务六：新增代码 Review Prompt
要求：

```text
1. 新增 prompt：code_review_prompt
2. 参数包含 code 和 language
3. 输出代码 Review 指令
4. Inspector 中能渲染
5. FastAPI 中能渲染
```

---

## 五十三、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 53 章我们就讲完了。

这一章我们正式写了 MCP Server。

大家要记住：

```text
MCP Server 的核心就是把企业系统能力标准化暴露成 tools、resources 和 prompts。
```

Tools 是可执行动作。

Resources 是可读取上下文。

Prompts 是可复用提示模板。

这一章我们写了：

```text
simple_server.py
enterprise_server.py
MockOrderSystem
MockCRMSystem
MockKnowledgeBaseSystem
EnterpriseMCPLocalRegistry
MCPServerDevService
FastAPI Router
```

我们还实现了：

```text
query_order_status
search_enterprise_policy
query_customer_profile
refund_order
policy://refund
policy://logistics
order://{order_id}
customer_service_reply
refund_review_prompt
```

面试里你可以这样总结：

```text
我做过 MCP Server 开发，把企业内部订单系统、CRM 和知识库能力封装成标准 MCP tools、resources 和 prompts。工具层支持参数 schema、自然语言描述、只读/高风险标记、角色权限、人工确认和调用日志。资源层通过 policy://refund、policy://logistics 这类 URI 暴露企业规则，Prompt 层沉淀客服回复和退款审核模板，方便不同 Agent Host 统一发现和调用。
```

==这就是 MCP Server 开发的核心。==

---

---

> [!success] 一句话带走
> ==写 MCP Server 的重点不在协议，而在「工具描述得够不够清楚、权限卡得够不够严」。==

> [!quote] 关于本文档
> 由原始讲义 `第 53 章｜MCP Server 开发.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
