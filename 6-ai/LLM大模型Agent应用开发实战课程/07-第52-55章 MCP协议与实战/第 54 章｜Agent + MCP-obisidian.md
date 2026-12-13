---
title: "第 54 章｜Agent + MCP"
chapter: "54"
source: "第 54 章｜Agent + MCP.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - mcp
  - agent
  - client
---

# 第 54 章｜Agent + MCP

> [!abstract] 本章重点
>
> - ==Agent 通过 MCP Client 先 list_tools 再 call_tool== — 工具不用写死在 Agent 代码里，运行时才发现。
> - ==与直接 Tool Calling 的区别：工具在外部进程== — 跨语言、跨服务复用才是重点。
> - ==整体架构：Agent → Client → Server → 业务系统== — 每一层职责单一，替换任意一层不动其他层。
> - ==教学版实现与真实 MCP Client 要分清== — 教学版帮理解流程，真实项目走官方 SDK。

> [!note] 大白话
>
> - **MCP Client**：Agent 这一侧负责连接 Server、发现工具、发起调用的组件。

> [!info] 导航与来源
> - 原始讲义：[[第 54 章｜Agent + MCP|打开原始讲义]]
> - [[第 53 章｜MCP Server 开发|上一章｜第 53 章]]
> - [[第 55 章｜项目五：企业 MCP Agent|下一章｜第 55 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#Agent 怎么使用 MCP？]]
- [[#二、本章一句话结论]]
- [[#三、为什么 Agent 要接 MCP]]
- [[#四、Agent + MCP 整体架构]]
- [[#五、Agent + MCP 和普通 Tool Calling 的区别]]
- [[#六、本章要做的项目效果]]
- [[#七、本章学习目标]]
- [[#八、真实 MCP Client 怎么调用]]
- [[#九、LangChain 如何接 MCP]]
- [[#十、本章教学版实现说明]]
- [[#十一、本章项目结构]]
- [[#十二、创建目录和文件]]
- [[#十三、定义 Agent + MCP Schema]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

前面两章我们已经进入 MCP 阶段：

```text
第 52 章｜MCP 到底解决什么问题
第 53 章｜MCP Server 开发
```

第 52 章讲的是：

```text
为什么需要 MCP。
```

第 53 章讲的是：

```text
怎么开发 MCP Server。
```

==这一章要解决一个更关键的问题：==

## Agent 怎么使用 MCP？
也就是：

```text
Agent 如何发现 MCP Server 暴露出来的工具？
Agent 如何把 MCP Tool 转成自己能调用的 Tool？
Agent 如何选择工具？
Agent 如何调用工具？
高风险 MCP Tool 如何走人工确认？
工具结果如何进入上下文？
调用过程如何记录 Trace？
```

MCP tools 规范里明确有 `tools/list` 和 `tools/call` 两个核心动作：Client 先发现工具，再发起工具调用；工具结果可以返回结构化内容，工具执行错误也应该放在工具结果里，而不是直接作为协议级错误。([modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools))

---

## 二、本章一句话结论
一句话：

```text
Agent + MCP 的核心，就是让 Agent 不再直接耦合企业系统，而是通过 MCP Client 统一发现和调用 MCP Server 暴露的企业工具。
```

更口语一点：

```text
Agent 不直接写死 query_order、search_kb、refund_order 这些函数；
Agent 先问 MCP Server：你有哪些工具？
然后根据用户问题选择合适工具，再通过 MCP Client 调用。
```

---

## 三、为什么 Agent 要接 MCP
之前我们做 Tool Calling 时，工具通常是写死在 Agent 里的：

```python
tools = [
    query_order_status,
    search_knowledge_base,
    refund_order,
]
```

这样做课程演示没问题。

但企业里会遇到问题：

```text
1. 企业工具很多，手写维护成本高
2. 工具属于不同系统，耦合在 Agent 代码里很乱
3. 不同 Agent 平台复用困难
4. 工具权限和安全控制分散
5. 工具变更需要改 Agent 代码
6. 工具调用日志不统一
```

MCP 让工具提供方和 Agent 使用方解耦：

```text
MCP Server：
负责暴露工具、资源、Prompt。

Agent：
负责理解用户问题、选择工具、调用工具、整合答案。
```

LangChain 的 MCP 适配器文档也说明，`MultiServerMCPClient` 可以从多个 MCP Server 加载 LangChain 兼容的 tools、prompts、resources 和 server info，这样 MCP Server 就能接入 LangChain 应用。([reference.langchain.com](https://reference.langchain.com/python/langchain-mcp-adapters/client/MultiServerMCPClient))

---

### 【重点内容】
大家一定要抓住这一点：

```text
MCP Server 是能力提供方；
Agent 是能力使用方。
```

企业知识库、订单系统、CRM、Git、数据库，都可以做成 MCP Server。

Agent 不用直接知道这些系统内部 API 怎么写。

Agent 只需要通过 MCP Client：

```text
list tools
call tool
read resource
get prompt
```

==这就是 Agent + MCP 的核心。==

---

## 四、Agent + MCP 整体架构
```text
User
 ↓
FastAPI
 ↓
Agent Service
 ↓
MCP Tool Router
 ↓
MCP Client
 ↓
MCP Server
 ↓
Enterprise Systems
```

展开一点：

```text
用户问题
 ↓
Agent 分析意图
 ↓
Agent 从 MCP Client 获取工具列表
 ↓
Agent 选择工具
 ↓
如果工具高风险，先进入 waiting_approval
 ↓
MCP Client 调用 MCP Server
 ↓
MCP Server 调企业系统
 ↓
返回 tool_result
 ↓
Agent 整合最终回答
 ↓
记录 trace / logs
```

---

## 五、Agent + MCP 和普通 Tool Calling 的区别
| 对比项 | 普通 Tool Calling | Agent + MCP |
| --- | --- | --- |
| 工具来源 | Agent 代码里写死 | MCP Server 动态发现 |
| 工具维护 | Agent 项目维护 | 工具系统自己维护 |
| 复用性 | 低 | 高 |
| 跨平台 | 较弱 | 更强 |
| 权限控制 | 容易分散 | 可以集中在 MCP 层 |
| 工具日志 | 各写各的 | 可以统一记录 |
| 资源读取 | 通常不统一 | resources/read |
| Prompt 模板 | 通常写在 Agent | prompts/get |


---

### 【重点内容】
普通 Tool Calling 更像：

```text
我在 Agent 代码里手动写几个函数。
```

Agent + MCP 更像：

```text
我给 Agent 接了一个工具市场。
```

这个工具市场不是随便开放的，而是通过 MCP Server 标准化暴露。

Agent 可以发现工具、选择工具、调用工具。

---

## 六、本章要做的项目效果
用户输入：

```text
帮我查一下订单 10001 到哪了
```

Agent 会：

```text
1. 从 MCP Registry 读取工具列表
2. 判断需要 query_order_status
3. 调用 MCP Tool
4. 返回订单状态
5. 记录 Trace
```

用户输入：

```text
订单未发货可以退款吗？
```

Agent 会：

```text
1. 选择 search_enterprise_policy
2. 检索退款规则
3. 生成客服回复
```

用户输入：

```text
帮订单 10003 发起退款
```

Agent 会：

```text
1. 选择 refund_order
2. 发现它是高风险工具
3. 返回 waiting_approval
4. 用户确认后再执行
```

这就是本章核心。

---

## 七、本章学习目标

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

学完这一章以后，学员需要掌握：

```bash
1. Agent 为什么要接 MCP
2. MCP Tool Discovery 怎么做
3. MCP Tool Router 怎么设计
4. MCP Tool Call 怎么封装
5. MCP Tool Result 怎么进入 Agent 上下文
6. 高风险 MCP Tool 如何 HITL
7. MCP Tool Trace 怎么记录
8. MCP Resource 如何辅助回答
9. MCP Prompt 如何辅助生成
10. LangChain 如何接 MCP
11. LangGraph 如何接 MCP
12. DeepAgent 如何接 MCP
13. FastAPI 如何暴露 Agent + MCP 接口
14. 企业生产环境如何设计 MCP Gateway
15. 面试中如何讲 Agent + MCP
```

---

## 八、真实 MCP Client 怎么调用
真实 MCP Python SDK 中，Client 会通过 session 调用 Server。

典型过程是：

```text
1. 创建 server parameters
2. 建立 stdio_client 连接
3. 创建 ClientSession
4. initialize
5. list_tools
6. call_tool
```

官方示例中使用 `ClientSession`、`StdioServerParameters` 和 `stdio_client`，并通过 `await session.list_tools()` 获取工具列表，通过 `await session.call_tool("add", arguments={"a": 5, "b": 3})` 调用工具。([github.com](https://github.com/modelcontextprotocol/python-sdk/blob/main/examples/snippets/clients/stdio_client.py))

示例：

```python
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


server_params = StdioServerParameters(
    command="uv",
    args=["run", "mcp", "run", "app/mcp_server_dev/enterprise_server.py"],
)


async with stdio_client(server_params) as (read, write):
    async with ClientSession(read, write) as session:
        await session.initialize()

        tools = await session.list_tools()

        result = await session.call_tool(
            "query_order_status",
            arguments={
                "order_id": "10001",
            },
        )
```

---

## 九、LangChain 如何接 MCP
如果你用 LangChain，可以用 MCP Adapter。

`langchain-mcp-adapters` 的 `MultiServerMCPClient` 可以连接多个 MCP Server，并把 MCP 工具转换成 LangChain 可用的 tools；官方 LangChain MCP 文档也展示了从 `langchain_mcp_adapters.client` 导入 `MultiServerMCPClient` 的用法。([docs.langchain.com](https://docs.langchain.com/oss/python/langchain/mcp))

示例：

```python
from langchain_mcp_adapters.client import MultiServerMCPClient


client = MultiServerMCPClient(
    {
        "enterprise": {
            "transport": "stdio",
            "command": "uv",
            "args": [
                "run",
                "mcp",
                "run",
                "app/mcp_server_dev/enterprise_server.py",
            ],
        }
    }
)

tools = await client.get_tools()
```

拿到 `tools` 后，就可以给 LangChain Agent 使用：

```python
agent = create_agent(
    model=model,
    tools=tools,
)
```

---

## 十、本章教学版实现说明
为了保证学员下载后直接运行，本章代码不强依赖真实 MCP Server 进程。

我们使用第 53 章写好的：

```text
EnterpriseMCPLocalRegistry
```

模拟 MCP Client 的工具发现和调用。

也就是说：

```text
真实生产：
Agent -> MCP Client -> MCP Server -> 企业系统

教学版：
Agent -> LocalMCPClient -> EnterpriseMCPLocalRegistry -> Mock 企业系统
```

这样可以直接跑脚本和 FastAPI。

---

## 十一、本章项目结构
新增目录：

```text
ai-agent-course/
├── app/
│   ├── agent_mcp/
│   │   ├── __init__.py
│   │   ├── schemas.py
│   │   ├── mcp_client.py
│   │   ├── tool_router.py
│   │   ├── context_builder.py
│   │   ├── approval.py
│   │   ├── agent.py
│   │   ├── service.py
│   │   ├── demo_01_discover_tools.py
│   │   ├── demo_02_call_mcp_tool.py
│   │   ├── demo_03_agent_route_tool.py
│   │   ├── demo_04_high_risk_approval.py
│   │   ├── demo_05_resource_prompt.py
│   │   └── demo_06_full_agent_mcp_flow.py
│   │
│   ├── api/
│   │   └── v1/
│   │       └── agent_mcp.py
│
├── scripts/
│   ├── test_mcp54_01_discover_tools.py
│   ├── test_mcp54_02_call_mcp_tool.py
│   ├── test_mcp54_03_agent_route_tool.py
│   ├── test_mcp54_04_high_risk_approval.py
│   ├── test_mcp54_05_resource_prompt.py
│   └── test_mcp54_06_full_agent_mcp_flow.py
```

---

## 十二、创建目录和文件
执行：

```bash
mkdir -p app/agent_mcp

touch app/agent_mcp/__init__.py
touch app/agent_mcp/schemas.py
touch app/agent_mcp/mcp_client.py
touch app/agent_mcp/tool_router.py
touch app/agent_mcp/context_builder.py
touch app/agent_mcp/approval.py
touch app/agent_mcp/agent.py
touch app/agent_mcp/service.py
touch app/agent_mcp/demo_01_discover_tools.py
touch app/agent_mcp/demo_02_call_mcp_tool.py
touch app/agent_mcp/demo_03_agent_route_tool.py
touch app/agent_mcp/demo_04_high_risk_approval.py
touch app/agent_mcp/demo_05_resource_prompt.py
touch app/agent_mcp/demo_06_full_agent_mcp_flow.py

touch app/api/v1/agent_mcp.py

touch scripts/test_mcp54_01_discover_tools.py
touch scripts/test_mcp54_02_call_mcp_tool.py
touch scripts/test_mcp54_03_agent_route_tool.py
touch scripts/test_mcp54_04_high_risk_approval.py
touch scripts/test_mcp54_05_resource_prompt.py
touch scripts/test_mcp54_06_full_agent_mcp_flow.py
```

Windows PowerShell：

```powershell
mkdir app\agent_mcp

New-Item app\agent_mcp\__init__.py
New-Item app\agent_mcp\schemas.py
New-Item app\agent_mcp\mcp_client.py
New-Item app\agent_mcp\tool_router.py
New-Item app\agent_mcp\context_builder.py
New-Item app\agent_mcp\approval.py
New-Item app\agent_mcp\agent.py
New-Item app\agent_mcp\service.py
New-Item app\api\v1\agent_mcp.py
```

---

## 十三、定义 Agent + MCP Schema
打开：

```text
app/agent_mcp/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class AgentMCPStatus(str, Enum):
    SUCCESS = "success"
    FAILED = "failed"
    WAITING_APPROVAL = "waiting_approval"
    NO_TOOL_NEEDED = "no_tool_needed"


class AgentMCPIntent(str, Enum):
    QUERY_ORDER = "query_order"
    SEARCH_POLICY = "search_policy"
    QUERY_CUSTOMER = "query_customer"
    REFUND_ORDER = "refund_order"
    GENERAL_CHAT = "general_chat"


@dataclass
class MCPDiscoveredTool:
    name: str
    description: str
    risk_level: str = "low"
    read_only: bool = True
    required_roles: list[str] = field(default_factory=list)


@dataclass
class MCPToolSelection:
    intent: AgentMCPIntent
    tool_name: str | None
    arguments: dict[str, Any]
    reason: str
    confidence: float = 0.8


@dataclass
class MCPToolExecutionResult:
    tool_name: str
    success: bool
    result: Any = None
    error_message: str | None = None
    risk_level: str = "low"
    confirmed: bool = False


@dataclass
class MCPApprovalRequest:
    approval_id: str
    user_id: str
    tenant_id: str
    tool_name: str
    arguments: dict[str, Any]
    reason: str
    risk_level: str = "high"
    status: str = "pending"


@dataclass
class AgentMCPRunRequest:
    user_request: str
    user_id: str = "anonymous"
    tenant_id: str = "tenant_001"
    role: str = "customer_service"
    confirmed_approval_id: str | None = None


@dataclass
class AgentMCPRunResult:
    status: AgentMCPStatus
    user_request: str
    intent: AgentMCPIntent
    selected_tool: MCPToolSelection | None
    tool_result: MCPToolExecutionResult | None
    final_answer: str
    approval_request: MCPApprovalRequest | None = None
    context: str | None = None
    trace: list[str] = field(default_factory=list)
```

---

### 【重点内容】
这里几个对象非常重要。

`MCPDiscoveredTool` 是 Agent 从 MCP Client 发现的工具。

`MCPToolSelection` 是 Agent 对工具的选择结果。

`MCPToolExecutionResult` 是工具执行结果。

`MCPApprovalRequest` 是高风险工具等待人工确认时的对象。

`AgentMCPRunResult` 是最终返回给前端的完整结果。

---

## 十四、实现 Local MCP Client
打开：

```text
app/agent_mcp/mcp_client.py
```

写入：

```python
from app.agent_mcp.schemas import (
    MCPDiscoveredTool,
    MCPToolExecutionResult,
)
from app.mcp_server_dev.service import mcp_server_dev_service


class LocalEnterpriseMCPClient:
    """
    教学版 MCP Client。

    真实项目里这里会换成：
    1. MCP Python SDK ClientSession
    2. langchain-mcp-adapters
    3. 自研 MCP Gateway Client
    """

    def list_tools(
        self,
        role: str,
    ) -> list[MCPDiscoveredTool]:
        tools = mcp_server_dev_service.list_tools(role)

        return [
            MCPDiscoveredTool(
                name=item["name"],
                description=item["description"],
                risk_level=item["risk_level"],
                read_only=item["read_only"],
                required_roles=item["required_roles"],
            )
            for item in tools
        ]

    def call_tool(
        self,
        tool_name: str,
        arguments: dict,
        role: str,
        user_id: str,
        tenant_id: str,
        confirmed: bool = False,
    ) -> MCPToolExecutionResult:
        result = mcp_server_dev_service.call_tool(
            tool_name=tool_name,
            arguments=arguments,
            role=role,
            user_id=user_id,
            tenant_id=tenant_id,
            confirmed=confirmed,
        )

        return MCPToolExecutionResult(
            tool_name=tool_name,
            success=result["success"],
            result=result.get("result"),
            error_message=result.get("error_message"),
            risk_level=self._get_risk_level(
                tool_name=tool_name,
                role=role,
            ),
            confirmed=confirmed,
        )

    def list_resources(
        self,
        role: str,
    ) -> list[dict]:
        return mcp_server_dev_service.list_resources(role)

    def read_resource(
        self,
        uri: str,
        role: str,
    ) -> dict:
        return mcp_server_dev_service.read_resource(
            uri=uri,
            role=role,
        )

    def list_prompts(self) -> list[dict]:
        return mcp_server_dev_service.list_prompts()

    def render_prompt(
        self,
        name: str,
        arguments: dict,
    ) -> str:
        return mcp_server_dev_service.render_prompt(
            name=name,
            arguments=arguments,
        )

    def _get_risk_level(
        self,
        tool_name: str,
        role: str,
    ) -> str:
        for tool in mcp_server_dev_service.list_tools(role):
            if tool["name"] == tool_name:
                return tool["risk_level"]

        if tool_name == "refund_order":
            return "high"

        return "low"
```

---

### 【重点内容】
这一层就是 MCP Client 的抽象。

Agent 不直接调 `mcp_server_dev_service`。

Agent 只依赖 `LocalEnterpriseMCPClient`。

后面要换成真实 MCP Client，只改这一层。

==这就是工程里的隔离层设计。==

---

## 十五、实现 MCP Tool Router
打开：

```text
app/agent_mcp/tool_router.py
```

写入：

```python
from app.agent_mcp.schemas import (
    AgentMCPIntent,
    MCPDiscoveredTool,
    MCPToolSelection,
)


class AgentMCPToolRouter:
    """
    教学版工具路由器。

    生产环境可以替换成：
    1. LLM Structured Output Router
    2. Embedding Similarity Tool Router
    3. Rule + LLM 混合路由
    """

    def route(
        self,
        user_request: str,
        tools: list[MCPDiscoveredTool],
    ) -> MCPToolSelection:
        tool_names = {
            tool.name
            for tool in tools
        }

        if "退款" in user_request and any(word in user_request for word in ["发起", "申请", "帮我退"]):
            return MCPToolSelection(
                intent=AgentMCPIntent.REFUND_ORDER,
                tool_name="refund_order" if "refund_order" in tool_names else None,
                arguments={
                    "order_id": self._extract_order_id(user_request),
                    "reason": "用户申请退款",
                },
                reason="用户请求发起退款，属于写操作。",
                confidence=0.92,
            )

        if "订单" in user_request and any(char.isdigit() for char in user_request):
            return MCPToolSelection(
                intent=AgentMCPIntent.QUERY_ORDER,
                tool_name="query_order_status" if "query_order_status" in tool_names else None,
                arguments={
                    "order_id": self._extract_order_id(user_request),
                },
                reason="用户询问订单状态，需要调用订单查询工具。",
                confidence=0.9,
            )

        if any(word in user_request for word in ["退款", "物流", "售后", "规则", "可以退"]):
            return MCPToolSelection(
                intent=AgentMCPIntent.SEARCH_POLICY,
                tool_name="search_enterprise_policy" if "search_enterprise_policy" in tool_names else None,
                arguments={
                    "query": user_request,
                },
                reason="用户询问规则类问题，需要检索企业政策。",
                confidence=0.88,
            )

        if any(word in user_request for word in ["客户", "手机号", "会员", "VIP"]):
            return MCPToolSelection(
                intent=AgentMCPIntent.QUERY_CUSTOMER,
                tool_name="query_customer_profile" if "query_customer_profile" in tool_names else None,
                arguments={
                    "mobile": self._extract_mobile(user_request),
                },
                reason="用户询问客户信息，需要调用 CRM 工具。",
                confidence=0.86,
            )

        return MCPToolSelection(
            intent=AgentMCPIntent.GENERAL_CHAT,
            tool_name=None,
            arguments={},
            reason="当前问题不需要调用 MCP 工具。",
            confidence=0.6,
        )

    def _extract_order_id(
        self,
        text: str,
    ) -> str:
        digits = "".join(
            char for char in text
            if char.isdigit()
        )

        return digits or "10001"

    def _extract_mobile(
        self,
        text: str,
    ) -> str:
        digits = "".join(
            char for char in text
            if char.isdigit()
        )

        if len(digits) >= 11:
            return digits[:11]

        return "13800000000"
```

---

### 【重点内容】
Tool Router 的作用就是：

```text
根据用户问题和 MCP 工具列表，选择合适工具。
```

注意，它不是只看用户问题。

它还要看：

```text
当前 MCP Server 到底提供了哪些工具。
```

如果用户想退款，但当前角色看不到 `refund_order`，那就不能选。

---

## 十六、实现 Approval Store
打开：

```text
app/agent_mcp/approval.py
```

写入：

```python
import uuid

from app.agent_mcp.schemas import MCPApprovalRequest


class MCPApprovalStore:
    def __init__(self):
        self.approvals: dict[str, MCPApprovalRequest] = {}

    def create_approval(
        self,
        user_id: str,
        tenant_id: str,
        tool_name: str,
        arguments: dict,
        reason: str,
        risk_level: str = "high",
    ) -> MCPApprovalRequest:
        approval = MCPApprovalRequest(
            approval_id=f"approval_{uuid.uuid4().hex[:12]}",
            user_id=user_id,
            tenant_id=tenant_id,
            tool_name=tool_name,
            arguments=arguments,
            reason=reason,
            risk_level=risk_level,
            status="pending",
        )

        self.approvals[approval.approval_id] = approval

        return approval

    def get(
        self,
        approval_id: str,
    ) -> MCPApprovalRequest | None:
        return self.approvals.get(approval_id)

    def approve(
        self,
        approval_id: str,
    ) -> MCPApprovalRequest:
        approval = self.approvals.get(approval_id)

        if not approval:
            raise ValueError(
                f"Approval 不存在：{approval_id}"
            )

        approval.status = "approved"

        return approval

    def reject(
        self,
        approval_id: str,
    ) -> MCPApprovalRequest:
        approval = self.approvals.get(approval_id)

        if not approval:
            raise ValueError(
                f"Approval 不存在：{approval_id}"
            )

        approval.status = "rejected"

        return approval

    def list_all(self) -> list[MCPApprovalRequest]:
        return list(self.approvals.values())


mcp_approval_store = MCPApprovalStore()
```

---

### 【重点内容】
这里是教学版 approval store。

生产环境不能用内存。

要存数据库，字段至少包括：

```text
approval_id
tenant_id
user_id
tool_name
arguments
risk_level
status
created_at
approved_by
approved_at
```

---

## 十七、实现 Context Builder
打开：

```text
app/agent_mcp/context_builder.py
```

写入：

```python
from app.agent_mcp.schemas import (
    MCPToolExecutionResult,
    MCPToolSelection,
)


class AgentMCPContextBuilder:
    def build_context(
        self,
        user_request: str,
        selection: MCPToolSelection,
        tool_result: MCPToolExecutionResult | None,
    ) -> str:
        lines = [
            "# Agent MCP Context",
            "",
            f"用户请求：{user_request}",
            "",
            "## 工具选择",
            f"- intent：{selection.intent.value}",
            f"- tool_name：{selection.tool_name}",
            f"- reason：{selection.reason}",
            f"- confidence：{selection.confidence}",
        ]

        if tool_result:
            lines.extend([
                "",
                "## 工具执行结果",
                f"- tool_name：{tool_result.tool_name}",
                f"- success：{tool_result.success}",
                f"- risk_level：{tool_result.risk_level}",
                f"- confirmed：{tool_result.confirmed}",
                "",
                "### result",
                str(tool_result.result),
                "",
                "### error",
                str(tool_result.error_message or ""),
            ])

        return "\n".join(lines)

    def build_answer(
        self,
        user_request: str,
        selection: MCPToolSelection,
        tool_result: MCPToolExecutionResult | None,
    ) -> str:
        if not selection.tool_name:
            return (
                "这个问题不需要调用企业工具，我可以直接回答。"
                f"\n\n你刚才的问题是：{user_request}"
            )

        if not tool_result:
            return (
                f"我已经判断这个问题需要调用 `{selection.tool_name}`，"
                "但当前还没有执行工具。"
            )

        if not tool_result.success:
            return (
                f"我尝试调用 MCP 工具 `{tool_result.tool_name}`，"
                f"但调用失败：{tool_result.error_message}"
            )

        if selection.intent.value == "query_order":
            data = tool_result.result

            return (
                f"我帮你查了一下订单 `{data.get('order_id')}`。\n\n"
                f"当前状态：{data.get('status')}\n"
                f"物流信息：{data.get('logistics') or '暂无物流信息'}\n"
                f"订单金额：{data.get('amount', '未知')}\n\n"
                "这个结果是通过 MCP 订单工具查询到的。"
            )

        if selection.intent.value == "search_policy":
            return (
                "我查了一下企业规则，结果如下：\n\n"
                f"{tool_result.result}\n\n"
                "你可以基于这些规则再决定是否需要人工客服介入。"
            )

        if selection.intent.value == "query_customer":
            data = tool_result.result

            return (
                f"客户手机号：{data.get('mobile')}\n"
                f"客户等级：{data.get('level')}\n"
                f"客户标签：{', '.join(data.get('tags', []))}\n"
                f"近期订单：{', '.join(data.get('recent_orders', []))}"
            )

        if selection.intent.value == "refund_order":
            return (
                "退款工具已经执行完成。\n\n"
                f"执行结果：{tool_result.result}\n\n"
                "注意：生产环境中这类操作必须保留审批记录和审计日志。"
            )

        return (
            f"MCP 工具 `{tool_result.tool_name}` 调用成功。\n\n"
            f"结果：{tool_result.result}"
        )
```

---

## 十八、实现 Agent
打开：

```text
app/agent_mcp/agent.py
```

写入：

```python
from app.agent_mcp.approval import mcp_approval_store
from app.agent_mcp.context_builder import AgentMCPContextBuilder
from app.agent_mcp.mcp_client import LocalEnterpriseMCPClient
from app.agent_mcp.schemas import (
    AgentMCPRunRequest,
    AgentMCPRunResult,
    AgentMCPStatus,
    MCPToolExecutionResult,
)
from app.agent_mcp.tool_router import AgentMCPToolRouter


class AgentWithMCP:
    def __init__(self):
        self.client = LocalEnterpriseMCPClient()
        self.router = AgentMCPToolRouter()
        self.context_builder = AgentMCPContextBuilder()

    def run(
        self,
        request: AgentMCPRunRequest,
    ) -> AgentMCPRunResult:
        trace: list[str] = []

        trace.append(
            f"收到用户请求：{request.user_request}"
        )

        tools = self.client.list_tools(
            role=request.role
        )

        trace.append(
            f"通过 MCP Client 发现工具数量：{len(tools)}"
        )

        selection = self.router.route(
            user_request=request.user_request,
            tools=tools,
        )

        trace.append(
            f"工具路由结果：intent={selection.intent.value}, tool={selection.tool_name}"
        )

        if not selection.tool_name:
            final_answer = self.context_builder.build_answer(
                user_request=request.user_request,
                selection=selection,
                tool_result=None,
            )

            return AgentMCPRunResult(
                status=AgentMCPStatus.NO_TOOL_NEEDED,
                user_request=request.user_request,
                intent=selection.intent,
                selected_tool=selection,
                tool_result=None,
                final_answer=final_answer,
                approval_request=None,
                context=None,
                trace=trace,
            )

        discovered_tool = self._find_tool(
            tools=tools,
            tool_name=selection.tool_name,
        )

        if discovered_tool and discovered_tool.risk_level == "high":
            if not request.confirmed_approval_id:
                approval = mcp_approval_store.create_approval(
                    user_id=request.user_id,
                    tenant_id=request.tenant_id,
                    tool_name=selection.tool_name,
                    arguments=selection.arguments,
                    reason=selection.reason,
                    risk_level=discovered_tool.risk_level,
                )

                trace.append(
                    f"高风险工具需要人工确认：{approval.approval_id}"
                )

                return AgentMCPRunResult(
                    status=AgentMCPStatus.WAITING_APPROVAL,
                    user_request=request.user_request,
                    intent=selection.intent,
                    selected_tool=selection,
                    tool_result=None,
                    final_answer=(
                        "这个操作属于高风险 MCP 工具调用，需要人工确认后才能执行。"
                    ),
                    approval_request=approval,
                    context=None,
                    trace=trace,
                )

            approval = mcp_approval_store.approve(
                request.confirmed_approval_id
            )

            if approval.tool_name != selection.tool_name:
                raise ValueError(
                    "确认的 approval 与当前工具不匹配。"
                )

            trace.append(
                f"已确认高风险工具：{approval.approval_id}"
            )

        tool_result = self.client.call_tool(
            tool_name=selection.tool_name,
            arguments=selection.arguments,
            role=request.role,
            user_id=request.user_id,
            tenant_id=request.tenant_id,
            confirmed=bool(request.confirmed_approval_id),
        )

        trace.append(
            f"MCP 工具调用完成：success={tool_result.success}"
        )

        context = self.context_builder.build_context(
            user_request=request.user_request,
            selection=selection,
            tool_result=tool_result,
        )

        final_answer = self.context_builder.build_answer(
            user_request=request.user_request,
            selection=selection,
            tool_result=tool_result,
        )

        return AgentMCPRunResult(
            status=AgentMCPStatus.SUCCESS if tool_result.success else AgentMCPStatus.FAILED,
            user_request=request.user_request,
            intent=selection.intent,
            selected_tool=selection,
            tool_result=tool_result,
            final_answer=final_answer,
            approval_request=None,
            context=context,
            trace=trace,
        )

    def _find_tool(
        self,
        tools,
        tool_name: str,
    ):
        for tool in tools:
            if tool.name == tool_name:
                return tool

        return None
```

---

### 【重点内容】
==这里就是 Agent + MCP 的核心代码。==

它做了完整链路：

```text
1. list_tools
2. route
3. 判断是否高风险
4. 等待人工确认
5. call_tool
6. build_context
7. build_answer
8. 返回 trace
```

这个逻辑后面就能升级到 LangGraph。

高风险工具不要直接执行。

LangGraph 的 human-in-the-loop 文档说明，HITL 模式可以让 Agent 暂停执行、把待执行动作展示给用户，并在用户明确批准后再恢复。([docs.langchain.com](https://docs.langchain.com/oss/python/langchain/frontend/human-in-the-loop))

---

## 十九、封装 Service
打开：

```text
app/agent_mcp/service.py
```

写入：

```python
from dataclasses import asdict

from app.agent_mcp.agent import AgentWithMCP
from app.agent_mcp.approval import mcp_approval_store
from app.agent_mcp.mcp_client import LocalEnterpriseMCPClient
from app.agent_mcp.schemas import AgentMCPRunRequest


class AgentMCPService:
    def __init__(self):
        self.agent = AgentWithMCP()
        self.client = LocalEnterpriseMCPClient()

    def list_tools(
        self,
        role: str = "customer_service",
    ) -> list[dict]:
        return [
            asdict(tool)
            for tool in self.client.list_tools(role)
        ]

    def run(
        self,
        user_request: str,
        user_id: str = "anonymous",
        tenant_id: str = "tenant_001",
        role: str = "customer_service",
        confirmed_approval_id: str | None = None,
    ) -> dict:
        result = self.agent.run(
            AgentMCPRunRequest(
                user_request=user_request,
                user_id=user_id,
                tenant_id=tenant_id,
                role=role,
                confirmed_approval_id=confirmed_approval_id,
            )
        )

        return asdict(result)

    def approve(
        self,
        approval_id: str,
    ) -> dict:
        approval = mcp_approval_store.approve(
            approval_id
        )

        return asdict(approval)

    def reject(
        self,
        approval_id: str,
    ) -> dict:
        approval = mcp_approval_store.reject(
            approval_id
        )

        return asdict(approval)

    def list_approvals(self) -> list[dict]:
        return [
            asdict(item)
            for item in mcp_approval_store.list_all()
        ]

    def read_resource(
        self,
        uri: str,
        role: str = "customer_service",
    ) -> dict:
        return self.client.read_resource(
            uri=uri,
            role=role,
        )

    def render_prompt(
        self,
        name: str,
        arguments: dict,
    ) -> str:
        return self.client.render_prompt(
            name=name,
            arguments=arguments,
        )


agent_mcp_service = AgentMCPService()
```

---

## 二十、Demo 01：发现 MCP Tools
打开：

```text
app/agent_mcp/demo_01_discover_tools.py
```

写入：

```python
from app.agent_mcp.service import agent_mcp_service


def main():
    print("customer_service tools:")
    for tool in agent_mcp_service.list_tools("customer_service"):
        print(tool)

    print("=" * 100)

    print("admin tools:")
    for tool in agent_mcp_service.list_tools("admin"):
        print(tool)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp54_01_discover_tools.py
```

写入：

```python
from app.agent_mcp.demo_01_discover_tools import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_mcp54_01_discover_tools.py
```

---

## 二十一、Demo 02：调用 MCP Tool
打开：

```text
app/agent_mcp/demo_02_call_mcp_tool.py
```

写入：

```python
from dataclasses import asdict

from app.agent_mcp.mcp_client import LocalEnterpriseMCPClient


def main():
    client = LocalEnterpriseMCPClient()

    result = client.call_tool(
        tool_name="query_order_status",
        arguments={
            "order_id": "10001",
        },
        role="customer_service",
        user_id="u_10001",
        tenant_id="tenant_001",
    )

    print(asdict(result))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp54_02_call_mcp_tool.py
```

写入：

```python
from app.agent_mcp.demo_02_call_mcp_tool import main


if __name__ == "__main__":
    main()
```

---

## 二十二、Demo 03：Agent 路由 MCP Tool
打开：

```text
app/agent_mcp/demo_03_agent_route_tool.py
```

写入：

```python
from app.agent_mcp.service import agent_mcp_service


def main():
    cases = [
        "帮我查一下订单 10001 到哪了",
        "订单未发货可以退款吗？",
        "帮我查一下手机号 13800000000 的客户信息",
        "你好，介绍一下 MCP 是什么",
    ]

    for case in cases:
        result = agent_mcp_service.run(
            user_request=case,
            user_id="u_10001",
            role="customer_service",
        )

        print("user_request:", case)
        print("status:", result["status"])
        print("intent:", result["intent"])
        print("selected_tool:", result["selected_tool"])
        print("final_answer:")
        print(result["final_answer"])
        print("trace:")
        for item in result["trace"]:
            print("-", item)
        print("=" * 120)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp54_03_agent_route_tool.py
```

写入：

```python
from app.agent_mcp.demo_03_agent_route_tool import main


if __name__ == "__main__":
    main()
```

---

## 二十三、Demo 04：高风险工具审批
打开：

```text
app/agent_mcp/demo_04_high_risk_approval.py
```

写入：

```python
from app.agent_mcp.service import agent_mcp_service


def main():
    user_request = "帮订单 10003 发起退款"

    print("第一次调用：")
    first = agent_mcp_service.run(
        user_request=user_request,
        user_id="admin_001",
        role="admin",
    )

    print("status:", first["status"])
    print("final_answer:", first["final_answer"])
    print("approval_request:", first["approval_request"])

    approval_id = first["approval_request"]["approval_id"]

    print("=" * 120)
    print("确认审批：")
    approved = agent_mcp_service.approve(approval_id)
    print(approved)

    print("=" * 120)
    print("第二次调用，带 confirmed_approval_id：")
    second = agent_mcp_service.run(
        user_request=user_request,
        user_id="admin_001",
        role="admin",
        confirmed_approval_id=approval_id,
    )

    print("status:", second["status"])
    print("tool_result:", second["tool_result"])
    print("final_answer:")
    print(second["final_answer"])
    print("trace:")
    for item in second["trace"]:
        print("-", item)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp54_04_high_risk_approval.py
```

写入：

```python
from app.agent_mcp.demo_04_high_risk_approval import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_mcp54_04_high_risk_approval.py
```

---

### 【重点内容】
这个示例非常关键。

第一次调用：

```text
Agent 识别 refund_order 是高风险工具；
不执行；
返回 waiting_approval。
```

第二次调用：

```text
带 confirmed_approval_id；
才真正执行退款工具。
```

生产环境更推荐用 LangGraph `interrupt()` 和 `Command(resume=...)` 做持久化中断恢复；LangGraph 文档说明，interrupt 会保存图状态并等待恢复，恢复时使用 `Command` 把人工输入传回节点。([docs.langchain.com](https://docs.langchain.com/oss/python/langgraph/interrupts))

---

## 二十四、Demo 05：Resource + Prompt
打开：

```text
app/agent_mcp/demo_05_resource_prompt.py
```

写入：

```python
from app.agent_mcp.service import agent_mcp_service


def main():
    resource = agent_mcp_service.read_resource(
        uri="policy://refund",
        role="customer_service",
    )

    print("resource:")
    print(resource)

    print("=" * 120)

    prompt = agent_mcp_service.render_prompt(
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
scripts/test_mcp54_05_resource_prompt.py
```

写入：

```python
from app.agent_mcp.demo_05_resource_prompt import main


if __name__ == "__main__":
    main()
```

---

## 二十五、Demo 06：完整 Agent + MCP 流程
打开：

```text
app/agent_mcp/demo_06_full_agent_mcp_flow.py
```

写入：

```python
from app.agent_mcp.service import agent_mcp_service


def main():
    cases = [
        {
            "user_request": "帮我查一下订单 10001 到哪了",
            "role": "customer_service",
            "user_id": "u_10001",
        },
        {
            "user_request": "订单未发货可以退款吗？",
            "role": "customer_service",
            "user_id": "u_10001",
        },
        {
            "user_request": "帮订单 10003 发起退款",
            "role": "admin",
            "user_id": "admin_001",
        },
    ]

    for case in cases:
        print("用户问题：", case["user_request"])

        result = agent_mcp_service.run(
            user_request=case["user_request"],
            user_id=case["user_id"],
            role=case["role"],
        )

        print("第一次状态：", result["status"])

        if result["status"] == "waiting_approval":
            approval_id = result["approval_request"]["approval_id"]
            print("需要确认 approval_id：", approval_id)

            agent_mcp_service.approve(approval_id)

            result = agent_mcp_service.run(
                user_request=case["user_request"],
                user_id=case["user_id"],
                role=case["role"],
                confirmed_approval_id=approval_id,
            )

            print("确认后状态：", result["status"])

        print("最终回答：")
        print(result["final_answer"])

        print("Trace:")
        for item in result["trace"]:
            print("-", item)

        print("=" * 120)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp54_06_full_agent_mcp_flow.py
```

写入：

```python
from app.agent_mcp.demo_06_full_agent_mcp_flow import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_mcp54_06_full_agent_mcp_flow.py
```

---

## 二十六、FastAPI Router
本章提供 7 个接口：

```http
GET  /agent-mcp/tools
POST /agent-mcp/run
POST /agent-mcp/approvals/{approval_id}/approve
POST /agent-mcp/approvals/{approval_id}/reject
GET  /agent-mcp/approvals
GET  /agent-mcp/resources/read
POST /agent-mcp/prompts/render
```

---

## 二十七、实现 FastAPI Router
打开：

```text
app/api/v1/agent_mcp.py
```

写入：

```python
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.agent_mcp.service import agent_mcp_service
from app.schemas.response import ApiResponse


router = APIRouter()


class AgentMCPRunApiRequest(BaseModel):
    user_request: str = Field(..., min_length=1)
    user_id: str = Field(default="anonymous")
    tenant_id: str = Field(default="tenant_001")
    role: str = Field(default="customer_service")
    confirmed_approval_id: str | None = None


class AgentMCPPromptRenderApiRequest(BaseModel):
    name: str = Field(..., min_length=1)
    arguments: dict = Field(default_factory=dict)


@router.get(
    "/agent-mcp/tools",
    response_model=ApiResponse[list[dict]],
)
async def list_tools(
    role: str = "customer_service",
) -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=agent_mcp_service.list_tools(role)
    )


@router.post(
    "/agent-mcp/run",
    response_model=ApiResponse[dict],
)
async def run_agent_mcp(
    request: AgentMCPRunApiRequest,
) -> ApiResponse[dict]:
    result = agent_mcp_service.run(
        user_request=request.user_request,
        user_id=request.user_id,
        tenant_id=request.tenant_id,
        role=request.role,
        confirmed_approval_id=request.confirmed_approval_id,
    )

    return ApiResponse[dict](
        data=result
    )


@router.post(
    "/agent-mcp/approvals/{approval_id}/approve",
    response_model=ApiResponse[dict],
)
async def approve(
    approval_id: str,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=agent_mcp_service.approve(approval_id)
    )


@router.post(
    "/agent-mcp/approvals/{approval_id}/reject",
    response_model=ApiResponse[dict],
)
async def reject(
    approval_id: str,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=agent_mcp_service.reject(approval_id)
    )


@router.get(
    "/agent-mcp/approvals",
    response_model=ApiResponse[list[dict]],
)
async def list_approvals() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=agent_mcp_service.list_approvals()
    )


@router.get(
    "/agent-mcp/resources/read",
    response_model=ApiResponse[dict],
)
async def read_resource(
    uri: str,
    role: str = "customer_service",
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=agent_mcp_service.read_resource(
            uri=uri,
            role=role,
        )
    )


@router.post(
    "/agent-mcp/prompts/render",
    response_model=ApiResponse[dict],
)
async def render_prompt(
    request: AgentMCPPromptRenderApiRequest,
) -> ApiResponse[dict]:
    prompt = agent_mcp_service.render_prompt(
        name=request.name,
        arguments=request.arguments,
    )

    return ApiResponse[dict](
        data={
            "name": request.name,
            "prompt": prompt,
        }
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
from app.api.v1.agent_mcp import router as agent_mcp_router
```

注册：

```python
api_router.include_router(
    agent_mcp_router,
    tags=["Agent MCP"],
)
```

---

## 二十九、测试 FastAPI 接口
启动：

```bash
uv run uvicorn app.main:app --reload
```

查看 Agent 可用 MCP 工具：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/agent-mcp/tools?role=customer_service"
```

执行订单查询：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/agent-mcp/run" \
  -H "Content-Type: application/json" \
  -d '{
    "user_request": "帮我查一下订单 10001 到哪了",
    "user_id": "u_10001",
    "role": "customer_service"
  }'
```

执行规则查询：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/agent-mcp/run" \
  -H "Content-Type: application/json" \
  -d '{
    "user_request": "订单未发货可以退款吗？",
    "user_id": "u_10001",
    "role": "customer_service"
  }'
```

发起退款，第一次会等待确认：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/agent-mcp/run" \
  -H "Content-Type: application/json" \
  -d '{
    "user_request": "帮订单 10003 发起退款",
    "user_id": "admin_001",
    "role": "admin"
  }'
```

确认：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/agent-mcp/approvals/approval_xxxxx/approve"
```

确认后再次执行：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/agent-mcp/run" \
  -H "Content-Type: application/json" \
  -d '{
    "user_request": "帮订单 10003 发起退款",
    "user_id": "admin_001",
    "role": "admin",
    "confirmed_approval_id": "approval_xxxxx"
  }'
```

---

## 三十、MCP Tool Result 怎么处理
MCP 工具调用结果不要直接拼到最终答案里。

应该分三层处理：

```text
1. 原始 tool_result
   用于日志、调试、审计。

2. context
   给模型或 Agent 生成答案用。

3. final_answer
   给用户看的自然语言结果。
```

MCP 规范中工具结果可以包含非结构化 `content` 和结构化 `structuredContent`；如果工具内部执行失败，应该通过工具结果中的错误信息表达，让模型有机会看到错误并修正。([modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-06-18/schema))

---

## 三十一、MCP Resource 怎么进入 Agent 上下文
Resource 适合做上下文补充。

比如用户问：

```text
订单未发货可以退款吗？
```

Agent 可以：

```text
1. read_resource("policy://refund")
2. 拿到退款规则
3. render customer_service_reply prompt
4. 生成自然语言客服回复
```

这和 tool call 不一样。

```bash
Tool 是执行动作；
Resource 是读取上下文。
```

---

## 三十二、MCP Prompt 怎么进入 Agent
Prompt 适合沉淀企业标准话术。

比如客服回复模板：

```text
customer_service_reply(question, context)
```

Agent 可以从 MCP Server 获取 Prompt，然后填入：

```text
question
context
```

这样不同 Agent 不需要自己维护一套客服回复 prompt。

MCP Python SDK 文档说明，prompts 是用户控制的模板，Client 可以通过参数渲染 Prompt；它们不是模型自动调用的工具，更适合沉淀可复用工作流和指令模板。([py.sdk.modelcontextprotocol.io](https://py.sdk.modelcontextprotocol.io/servers/prompts/))

---

## 三十三、LangGraph 版本怎么设计
如果用 LangGraph，可以把 Agent + MCP 拆成几个节点：

```text
analyze_intent
 ↓
discover_mcp_tools
 ↓
select_mcp_tool
 ↓
need_approval?
 ↓ yes -> interrupt
 ↓ no
call_mcp_tool
 ↓
build_context
 ↓
generate_answer
```

伪代码：

```python
from langgraph.graph import StateGraph, START, END
from langgraph.types import interrupt, Command


def approval_node(state):
    approval = interrupt({
        "tool_name": state["selected_tool"],
        "arguments": state["arguments"],
        "risk_level": "high",
    })

    if not approval.get("approved"):
        return {
            "final_answer": "用户拒绝执行高风险工具。",
        }

    return {
        "confirmed": True,
    }
```

LangGraph interrupts 文档说明，当触发 interrupt 时，图状态会通过 persistence 保存，并等待后续用 `Command` 恢复执行；这正适合 MCP 高风险工具审批。([docs.langchain.com](https://docs.langchain.com/oss/python/langgraph/interrupts))

---

## 三十四、DeepAgent 版本怎么设计
DeepAgent 使用 MCP 的方式：

```text
DeepAgent
 ↓
Planning
 ↓
某个 PlanStep 需要外部能力
 ↓
选择 MCP Tool
 ↓
调用 MCP Server
 ↓
结果写入 workspace
 ↓
Context Manager 摘要化
 ↓
继续下一步
```

比如 Deep Research Agent：

```text
Research Sub-Agent：
调用 search_web_mcp_server

Knowledge Sub-Agent：
调用 enterprise_kb_mcp_server

Code Sub-Agent：
调用 git_mcp_server

Report Writer：
读取 workspace 文件生成报告
```

---

## 三十五、Agent + MCP 的 Trace 设计
至少记录：

```text
1. user_request
2. discovered_tools
3. selected_tool
4. selection_reason
5. arguments
6. risk_level
7. approval_id
8. confirmed
9. tool_result
10. error_message
11. final_answer
12. latency_ms
```

生产表：

```sql
CREATE TABLE agent_mcp_call_traces (
    id BIGSERIAL PRIMARY KEY,
    trace_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    user_request TEXT NOT NULL,
    intent VARCHAR(64),
    selected_tool VARCHAR(128),
    arguments JSONB,
    risk_level VARCHAR(32),
    approval_id VARCHAR(128),
    confirmed BOOLEAN DEFAULT FALSE,
    success BOOLEAN,
    tool_result JSONB,
    error_message TEXT,
    final_answer TEXT,
    latency_ms INT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 三十六、Agent + MCP 的权限设计
权限至少分三层：

```text
1. Agent 层
   当前用户是否允许触发该意图。

2. MCP Client / Gateway 层
   当前用户是否允许连接该 Server。

3. MCP Server 层
   当前用户是否允许调用该 Tool 或读取该 Resource。
```

不要只在前端拦截。

也不要只靠 Prompt 约束。

==真正的权限一定要在服务端做。==

---

## 三十七、Agent + MCP 的错误处理
常见错误：

```bash
1. MCP Server 不在线
2. Tool 不存在
3. 参数缺失
4. 参数格式错误
5. 权限不足
6. 高风险工具未确认
7. 企业系统超时
8. 工具返回空结果
9. Resource 无权限
10. Prompt 不存在
```

处理原则：

```text
1. 错误进入 tool_result
2. trace 记录错误
3. final_answer 给用户可理解说明
4. 不要编造成功结果
5. 可重试时提供重试建议
```

---

## 三十八、生产环境 MCP Gateway
企业里不建议所有 Agent 直接连所有 MCP Server。

推荐加一层：

```text
MCP Gateway
```

它负责：

```text
1. Server 注册
2. 工具发现缓存
3. 权限校验
4. Token 管理
5. 限流
6. 审计
7. 高风险工具审批
8. 统一错误处理
9. 版本管理
10. 工具灰度
```

架构：

```text
Agent
 ↓
MCP Gateway
 ↓
order-mcp-server
crm-mcp-server
kb-mcp-server
git-mcp-server
database-mcp-server
```

---

## 三十九、前端页面怎么设计
Agent + MCP 相关页面：

```bash
1. Agent 对话页
2. 可用 MCP 工具面板
3. Tool Call Trace 面板
4. 高风险工具确认弹窗
5. Approval 列表页
6. Resource 预览页
7. Prompt 模板选择页
8. 错误详情页
```

高风险确认弹窗要展示：

```text
工具名称
工具描述
参数
风险等级
操作影响
确认按钮
拒绝按钮
```

---

## 四十、常见错误一：Agent 直接调用企业 API

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
Agent -> order_api.query_order()
```

正确：

```text
Agent -> MCP Client -> order-mcp-server -> order_api
```

这样工具边界更清晰。

---

## 四十一、常见错误二：发现工具后不做权限过滤
错误：

```text
所有用户都能看到所有 MCP Tools。
```

正确：

```text
根据 tenant_id、user_id、role 过滤 tools。
```

---

## 四十二、常见错误三：高风险工具直接执行
错误：

```text
用户说退款，Agent 直接调用 refund_order。
```

正确：

```text
refund_order -> waiting_approval -> 用户确认 -> 执行。
```

---

## 四十三、常见错误四：工具结果直接给用户

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
直接返回 {'status': 'shipped', 'amount': 299}
```

正确：

```text
把 tool_result 转成用户能理解的话术。
```

---

## 四十四、常见错误五：不记录 Trace
错误：

```text
工具调用完就结束。
```

正确：

```text
记录 tool selection、arguments、risk、approval、result、error。
```

---

## 四十五、常见错误六：Prompt 替代权限
错误：

```text
Prompt 里写“不要调用危险工具”，就以为安全了。
```

正确：

```text
服务端权限校验 + 审批 + 审计。
```

---

## 四十六、面试回答：Agent + MCP 怎么做
```text
Agent + MCP 的核心是把 Agent 和企业工具解耦。

我会让 Agent 不直接调用企业 API，而是通过 MCP Client 连接 MCP Server。运行时 Agent 先通过 MCP Client 发现当前用户可用的 tools，再根据用户问题做工具路由，生成 tool_name 和 arguments，然后调用 MCP Server 暴露的工具。

调用结果不会直接返回给用户，而是进入 context builder，由 Agent 生成用户能理解的回答。同时整个过程会记录 trace，包括发现了哪些工具、选择了哪个工具、参数是什么、是否高风险、是否经过审批、工具结果和最终回答。
```

---

## 四十七、面试回答：高风险 MCP 工具如何处理
```text
高风险 MCP 工具不能直接执行。

我会在工具元数据里标记 risk_level、read_only、required_roles 和 requires_confirmation。Agent 选择工具后，先判断 risk_level。如果是高风险工具，比如 refund_order、send_email、delete_file、run_sql_write，就先创建 approval request，状态返回 waiting_approval。

用户或管理员确认后，再带 confirmed_approval_id 继续执行工具。生产环境里可以用 LangGraph interrupt + Command resume 做持久化中断和恢复，同时把 approval、参数、执行结果写入审计日志。
```

---

## 四十八、面试回答：MCP Tool 如何转换成 Agent Tool
```text
MCP Tool 本身有 name、description、input schema 等信息。Agent 可以通过 MCP Client 的 list_tools 拿到这些工具描述，然后转成自己框架里的 Tool 格式。

如果是 LangChain，可以用 langchain-mcp-adapters，把 MCP Server 的工具加载成 LangChain-compatible tools。然后这些 tools 就可以交给 LangChain Agent 使用。

如果是自研 Agent，也可以自己做一层 adapter，把 MCP Tool 转成内部 Tool 对象，字段包括 name、description、args_schema、invoke 方法、risk_level、required_roles 等。
```

---

## 四十九、面试回答：MCP 调用结果如何进入上下文
```text
MCP 工具结果不能简单粗暴地拼到最终答案。

我会把它分成三层：第一层是 raw tool_result，用于日志和审计；第二层是 context，由 ContextBuilder 转成模型或 Agent 能理解的结构化上下文；第三层是 final_answer，用自然语言返回给用户。

如果工具结果很长，比如知识库检索结果或日志查询结果，会先写入 workspace 或对象存储，只把摘要和来源指针放进 active context，避免上下文膨胀。
```

---

## 五十、简历亮点怎么写
```text
Agent + MCP 企业工具调用模块：
负责将 MCP Server 接入企业级 AI Agent，设计并实现 AgentMCPService、LocalEnterpriseMCPClient、AgentMCPToolRouter、AgentWithMCP 和 ApprovalStore。Agent 运行时先通过 MCP Client 发现当前角色可用工具，再基于用户问题进行工具路由，选择 query_order_status、search_enterprise_policy、query_customer_profile、refund_order 等 MCP 工具，并将工具结果通过 ContextBuilder 转成用户可读回答。

针对 refund_order 等高风险 MCP 工具，设计 risk_level、role、confirmed_approval_id 和 approval_request 流程，支持 waiting_approval、approve、reject 和确认后继续执行，避免 Agent 直接执行危险操作。同时记录 tool selection、arguments、risk、approval、tool_result、final_answer 等 trace，为后续审计、问题排查和企业级 MCP Gateway 打下基础。
```

---

## 五十一、本章完整复习
这一章我们完成了：

```bash
1. 理解 Agent 为什么要接 MCP
2. 理解 Agent + MCP 整体架构
3. 理解普通 Tool Calling 和 Agent + MCP 的区别
4. 理解真实 MCP Client 调用方式
5. 理解 LangChain MCP Adapter
6. 设计教学版 LocalEnterpriseMCPClient
7. 定义 AgentMCPStatus
8. 定义 AgentMCPIntent
9. 定义 MCPDiscoveredTool
10. 定义 MCPToolSelection
11. 定义 MCPToolExecutionResult
12. 定义 MCPApprovalRequest
13. 定义 AgentMCPRunRequest
14. 定义 AgentMCPRunResult
15. 实现 MCP 工具发现
16. 实现 MCP 工具调用
17. 实现 MCP Tool Router
18. 实现 ApprovalStore
19. 实现 ContextBuilder
20. 实现 AgentWithMCP
21. 实现 AgentMCPService
22. 跑通工具发现 Demo
23. 跑通工具调用 Demo
24. 跑通 Agent 工具路由 Demo
25. 跑通高风险工具审批 Demo
26. 跑通 Resource + Prompt Demo
27. 跑通完整 Agent + MCP 流程
28. 实现 FastAPI Router
29. 理解 MCP Tool Result 处理方式
30. 理解 MCP Resource 如何进上下文
31. 理解 MCP Prompt 如何进 Agent
32. 理解 LangGraph 版本设计
33. 理解 DeepAgent 版本设计
34. 设计 Trace 表
35. 设计权限模型
36. 总结 MCP Gateway
37. 总结前端页面
38. 准备面试话术
39. 准备简历亮点
40. 总结常见错误
```

---

## 五十二、课后任务一：跑通工具发现
要求：

```text
1. 运行 scripts/test_mcp54_01_discover_tools.py
2. 查看 customer_service 可见工具
3. 查看 admin 可见工具
4. 对比 refund_order 是否只对 admin 可见
5. 说明为什么工具发现要做角色过滤
```

---

## 五十三、课后任务二：跑通 MCP 工具调用
要求：

```text
1. 运行 scripts/test_mcp54_02_call_mcp_tool.py
2. 查看 query_order_status 结果
3. 查看 risk_level
4. 查看 confirmed
5. 说明 tool_result 为什么不能直接等于 final_answer
```

---

## 五十四、课后任务三：跑通 Agent 工具路由
要求：

```text
1. 运行 scripts/test_mcp54_03_agent_route_tool.py
2. 输入订单问题
3. 输入规则问题
4. 输入客户问题
5. 查看 selected_tool 和 intent
```

---

## 五十五、课后任务四：跑通高风险审批
要求：

```text
1. 运行 scripts/test_mcp54_04_high_risk_approval.py
2. 第一次调用应该返回 waiting_approval
3. 查看 approval_id
4. approve 后再次调用
5. 查看 refund_order 是否执行成功
```

---

## 五十六、课后任务五：测试 Resource + Prompt
要求：

```text
1. 运行 scripts/test_mcp54_05_resource_prompt.py
2. 读取 policy://refund
3. 渲染 customer_service_reply
4. 思考 Prompt 模板为什么适合放 MCP Server
```

---

## 五十七、课后任务六：完整流程
要求：

```text
1. 运行 scripts/test_mcp54_06_full_agent_mcp_flow.py
2. 查看订单查询流程
3. 查看规则查询流程
4. 查看退款审批流程
5. 查看 trace
```

---

## 五十八、课后任务七：接入真实 MCP Client
要求：

```text
1. 使用 MCP Python SDK ClientSession
2. 连接 app/mcp_server_dev/enterprise_server.py
3. list_tools
4. call_tool query_order_status
5. 把返回结果转成 MCPToolExecutionResult
```

---

## 五十九、课后任务八：接入 LangChain MCP Adapter
要求：

```text
1. 安装 langchain-mcp-adapters
2. 使用 MultiServerMCPClient
3. 连接 enterprise_server.py
4. get_tools
5. 把 tools 交给 LangChain Agent
```

---

## 六十、课后任务九：LangGraph HITL 版本
要求：

```text
1. 创建 LangGraph State
2. 增加 select_tool node
3. 增加 approval node
4. refund_order 触发 interrupt
5. Command(resume={approved: true}) 后继续执行
```

---

## 六十一、课后任务十：增加 MCP Gateway
要求设计：

```text
MCPGatewayService
```

支持：

```text
1. 注册 MCP Server
2. 缓存 tools/list
3. 按 role 过滤工具
4. 统一 call_tool
5. 记录 tool_call_trace
6. 对 high risk tool 创建 approval
```

---

## 六十二、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 54 章我们就讲完了。

这一章我们把 MCP Server 接到了 Agent 里。

大家要记住：

```text
Agent + MCP 的核心，是让 Agent 通过 MCP Client 统一发现和调用企业工具，而不是直接耦合企业系统 API。
```

完整链路是：

```text
用户请求
 ↓
Agent
 ↓
MCP Client list_tools
 ↓
Tool Router 选择工具
 ↓
判断是否高风险
 ↓
普通工具直接 call_tool
 ↓
高风险工具 waiting_approval
 ↓
确认后再 call_tool
 ↓
ContextBuilder 整合结果
 ↓
返回 final_answer
 ↓
记录 trace
```

这一章我们实现了：

```text
LocalEnterpriseMCPClient
AgentMCPToolRouter
MCPApprovalStore
AgentMCPContextBuilder
AgentWithMCP
AgentMCPService
FastAPI Router
```

并跑通了：

```bash
工具发现
工具调用
Agent 工具路由
高风险工具审批
Resource + Prompt
完整 Agent + MCP 流程
```

面试里你可以这样总结：

```text
我做过 Agent + MCP 集成，Agent 通过 MCP Client 发现当前角色可用的 MCP Tools，再根据用户问题选择工具并调用。工具结果会进入 ContextBuilder，由 Agent 转成用户可理解回答。针对 refund_order 这类高风险工具，我设计了 waiting_approval 和 confirmed_approval_id 流程，确保人工确认后才执行，并记录 tool selection、arguments、risk、approval、result 和 final_answer，保证企业工具调用可控、可审计、可追踪。
```

==这就是 Agent + MCP 的核心价值。==

---

---

> [!success] 一句话带走
> ==接上 MCP 之后，Agent 的能力边界由「注册了哪些 Server」决定，而不是由代码决定。==

> [!quote] 关于本文档
> 由原始讲义 `第 54 章｜Agent + MCP.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
