---
title: "第 55 章｜项目五：企业 MCP Agent"
chapter: "55"
source: "第 55 章｜项目五：企业 MCP Agent.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - mcp
  - 项目实战
  - gateway
---

# 第 55 章｜项目五：企业 MCP Agent

> [!abstract] 本章重点
>
> - ==引入 MCP Gateway 统一管工具== — 注册、发现、鉴权、路由、审计集中在一层。
> - ==核心模块围绕 Schema 与 Service 分层== — 请求响应结构先定好，再接业务服务。
> - ==工具调用前必须过权限与确认== — 企业场景里「能不能调」比「会不会调」更重要。
> - ==项目五把第 52～54 章串成完整闭环== — 从协议认知到 Server 开发再到 Agent 集成。

> [!note] 大白话
>
> - **MCP Gateway**：所有 MCP 工具的统一前台，先查身份和权限，再决定放不放行。

> [!info] 导航与来源
> - 原始讲义：[[第 55 章｜项目五：企业 MCP Agent|打开原始讲义]]
> - [[第 54 章｜Agent + MCP|上一章｜第 54 章]]
> - [[第 56 章｜Multi-Agent 为什么出现|下一章｜第 56 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#项目五：企业 MCP Agent]]
- [[#二、项目最终效果]]
- [[#三、项目一句话介绍]]
- [[#四、项目整体架构]]
- [[#五、本章学习目标]]
- [[#六、为什么要加 MCP Gateway]]
- [[#MCP Gateway]]
- [[#七、企业 MCP Agent 的核心模块]]
- [[#八、项目结构]]
- [[#九、创建目录和文件]]
- [[#十、定义项目 Schema]]
- [[#十一、模拟企业系统]]
- [[#十二、实现 Domain MCP Servers]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

前面我们已经完成 MCP 阶段的三章：

```text
第 52 章｜MCP 到底解决什么问题
第 53 章｜MCP Server 开发
第 54 章｜Agent + MCP
```

第 52 章解决：

```text
为什么需要 MCP。
```

第 53 章解决：

```text
怎么开发 MCP Server。
```

第 54 章解决：

```text
Agent 怎么调用 MCP Server。
```

这一章是 MCP 阶段的项目整合章：

## 项目五：企业 MCP Agent
它要把前面三章串起来，完成一个可以写进简历的企业级项目。

MCP 官方规范中，Server 可以暴露 `tools`、`resources` 和 `prompts`；其中工具用于模型可调用动作，资源用于提供上下文数据，Prompt 用于沉淀可复用模板。企业 MCP Agent 的核心就是把这些 MCP 能力接入 Agent 编排层。

---

## 二、项目最终效果
用户问：

```text
帮我查一下订单 10001 到哪了
```

系统会：

```text
1. 识别意图：订单查询
2. 从 MCP Gateway 发现可用工具
3. 选择 order-mcp-server.query_order_status
4. 调用 MCP Tool
5. 返回订单状态和物流信息
6. 记录 Tool Call Trace
```

用户问：

```text
订单未发货可以退款吗？
```

系统会：

```text
1. 识别意图：规则查询
2. 调用 kb-mcp-server.search_policy
3. 读取 policy://refund 资源
4. 渲染 customer_service_reply Prompt
5. 生成客服回复
```

用户说：

```text
帮订单 10003 发起退款
```

系统会：

```text
1. 识别意图：退款操作
2. 选择 order-mcp-server.refund_order
3. 判断这是 high risk 工具
4. 返回 waiting_approval
5. 用户确认后继续执行
6. 记录审批和审计日志
```

---

## 三、项目一句话介绍
可以这样说：

```text
企业 MCP Agent 是一个面向企业内部系统的智能体工具调用平台，通过 MCP Gateway 统一管理订单、CRM、知识库等 MCP Server，让 Agent 可以动态发现工具、按权限调用工具、读取资源、使用 Prompt 模板，并对高风险操作进行人工审批和审计追踪。
```

面试里更项目化一点：

```text
我做过一个企业 MCP Agent 项目，主要解决企业 Agent 调用内部系统时工具接入不统一、权限分散、高风险操作不可控、调用链路不可追踪的问题。系统通过 MCP Gateway 统一注册多个业务 MCP Server，包括订单、CRM、企业知识库。Agent 运行时先根据当前用户角色发现可用 tools，再进行 intent routing 和 tool selection，普通只读工具直接调用，高风险工具进入 approval 流程，确认后再执行。整个过程会记录 trace、tool call log、approval log，并支持 resources/read 和 prompts/render，用于生成更标准的业务回复。
```

---

## 四、项目整体架构
```text
User
 ↓
FastAPI
 ↓
EnterpriseMCPAgentService
 ↓
EnterpriseMCPAgent
 ↓
IntentRouter
 ↓
MCPGateway
 ↓
┌───────────────────────────────────────┐
│ Domain MCP Servers                     │
│  order-mcp-server                      │
│  crm-mcp-server                        │
│  kb-mcp-server                         │
└───────────────────────────────────────┘
 ↓
Mock Enterprise Systems
```

更完整一点：

```bash
用户请求
 ↓
Agent 识别意图
 ↓
Gateway 根据 role 发现可用 MCP Tools
 ↓
Agent 选择工具和参数
 ↓
Gateway 做权限校验 / 风险校验 / 审批校验
 ↓
MCP Server 执行业务能力
 ↓
Agent 构造业务上下文
 ↓
读取 Resource / 渲染 Prompt
 ↓
生成最终回答
 ↓
保存 Trace / Tool Call Log / Approval Log
```

---

## 五、本章学习目标

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

学完这一章以后，学员要掌握：

```bash
1. 企业 MCP Agent 的整体架构
2. MCP Gateway 为什么需要
3. MCP Server 怎么按业务域拆分
4. Agent 如何发现多个 Server 的工具
5. 工具权限如何按 role 过滤
6. 工具选择路由怎么设计
7. 高风险工具 approval 怎么设计
8. Resource 怎么辅助 Agent 回答
9. Prompt 模板怎么复用
10. Tool Call Trace 怎么记录
11. FastAPI 接口怎么设计
12. 生产环境如何接真实 MCP Server
13. 前端页面如何设计
14. 简历怎么包装这个项目
15. 面试怎么讲项目难点和亮点
```

---

## 六、为什么要加 MCP Gateway
第 54 章里，我们是：

```text
Agent -> MCP Client -> MCP Server
```

==但企业里通常不建议 Agent 直接连所有 MCP Server。==

因为会有很多问题：

```text
1. MCP Server 很多
2. 工具数量很多
3. 不同 Server 鉴权方式不同
4. 工具权限需要统一过滤
5. 高风险工具需要统一审批
6. 调用日志需要统一记录
7. 工具列表需要缓存
8. Server 版本需要管理
```

所以企业里建议加一层：

## MCP Gateway
```text
Agent
 ↓
MCP Gateway
 ↓
order-mcp-server
crm-mcp-server
kb-mcp-server
database-mcp-server
git-mcp-server
```

---

### 【重点内容】
大家要记住：

```text
MCP Gateway 不是 MCP 协议里必须有的角色。
```

它是企业工程里的治理层。

它解决的是：

```text
多个 MCP Server 如何统一接入、统一权限、统一审计、统一审批。
```

真实企业项目里，这一层非常有价值。

---

## 七、企业 MCP Agent 的核心模块

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

本项目会实现这些模块：

```bash
1. Domain MCP Server
2. MCP Gateway
3. Tool Discovery
4. Permission Filter
5. Intent Router
6. Tool Selector
7. Approval Workflow
8. Resource Reader
9. Prompt Renderer
10. Context Builder
11. Trace Logger
12. Agent Service
13. FastAPI Router
```

---

## 八、项目结构
新增目录：

```text
ai-agent-course/
├── app/
│   ├── enterprise_mcp_agent/
│   │   ├── __init__.py
│   │   ├── schemas.py
│   │   ├── mock_systems.py
│   │   ├── domain_servers.py
│   │   ├── gateway.py
│   │   ├── intent_router.py
│   │   ├── context_builder.py
│   │   ├── agent.py
│   │   ├── service.py
│   │   ├── demo_01_gateway_discovery.py
│   │   ├── demo_02_order_query.py
│   │   ├── demo_03_policy_reply.py
│   │   ├── demo_04_customer_query.py
│   │   ├── demo_05_refund_approval.py
│   │   ├── demo_06_resources_prompts.py
│   │   └── demo_07_full_flow.py
│   │
│   ├── api/
│   │   └── v1/
│   │       └── enterprise_mcp_agent.py
│
├── scripts/
│   ├── test_mcp55_01_gateway_discovery.py
│   ├── test_mcp55_02_order_query.py
│   ├── test_mcp55_03_policy_reply.py
│   ├── test_mcp55_04_customer_query.py
│   ├── test_mcp55_05_refund_approval.py
│   ├── test_mcp55_06_resources_prompts.py
│   └── test_mcp55_07_full_flow.py
```

---

## 九、创建目录和文件
执行：

```bash
mkdir -p app/enterprise_mcp_agent

touch app/enterprise_mcp_agent/__init__.py
touch app/enterprise_mcp_agent/schemas.py
touch app/enterprise_mcp_agent/mock_systems.py
touch app/enterprise_mcp_agent/domain_servers.py
touch app/enterprise_mcp_agent/gateway.py
touch app/enterprise_mcp_agent/intent_router.py
touch app/enterprise_mcp_agent/context_builder.py
touch app/enterprise_mcp_agent/agent.py
touch app/enterprise_mcp_agent/service.py
touch app/enterprise_mcp_agent/demo_01_gateway_discovery.py
touch app/enterprise_mcp_agent/demo_02_order_query.py
touch app/enterprise_mcp_agent/demo_03_policy_reply.py
touch app/enterprise_mcp_agent/demo_04_customer_query.py
touch app/enterprise_mcp_agent/demo_05_refund_approval.py
touch app/enterprise_mcp_agent/demo_06_resources_prompts.py
touch app/enterprise_mcp_agent/demo_07_full_flow.py

touch app/api/v1/enterprise_mcp_agent.py

touch scripts/test_mcp55_01_gateway_discovery.py
touch scripts/test_mcp55_02_order_query.py
touch scripts/test_mcp55_03_policy_reply.py
touch scripts/test_mcp55_04_customer_query.py
touch scripts/test_mcp55_05_refund_approval.py
touch scripts/test_mcp55_06_resources_prompts.py
touch scripts/test_mcp55_07_full_flow.py
```

---

## 十、定义项目 Schema
打开：

```text
app/enterprise_mcp_agent/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class EnterpriseMCPIntent(str, Enum):
    QUERY_ORDER = "query_order"
    SEARCH_POLICY = "search_policy"
    QUERY_CUSTOMER = "query_customer"
    REFUND_ORDER = "refund_order"
    GENERAL = "general"


class EnterpriseMCPRunStatus(str, Enum):
    SUCCESS = "success"
    FAILED = "failed"
    WAITING_APPROVAL = "waiting_approval"
    NO_TOOL_NEEDED = "no_tool_needed"


class MCPRiskLevel(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


@dataclass
class EnterpriseMCPTool:
    server_name: str
    name: str
    description: str
    input_schema: dict[str, Any]
    risk_level: MCPRiskLevel = MCPRiskLevel.LOW
    read_only: bool = True
    required_roles: list[str] = field(default_factory=list)

    @property
    def full_name(self) -> str:
        return f"{self.server_name}.{self.name}"


@dataclass
class EnterpriseMCPResource:
    server_name: str
    uri: str
    title: str
    description: str
    mime_type: str = "text/markdown"
    required_roles: list[str] = field(default_factory=list)


@dataclass
class EnterpriseMCPPrompt:
    server_name: str
    name: str
    description: str
    arguments: list[str] = field(default_factory=list)


@dataclass
class EnterpriseMCPServer:
    server_name: str
    description: str
    tools: list[EnterpriseMCPTool]
    resources: list[EnterpriseMCPResource]
    prompts: list[EnterpriseMCPPrompt]
    enabled: bool = True


@dataclass
class EnterpriseMCPToolSelection:
    intent: EnterpriseMCPIntent
    tool_full_name: str | None
    arguments: dict[str, Any]
    reason: str
    confidence: float = 0.8


@dataclass
class EnterpriseMCPToolResult:
    server_name: str
    tool_name: str
    success: bool
    result: Any = None
    error_message: str | None = None
    risk_level: MCPRiskLevel = MCPRiskLevel.LOW
    confirmed: bool = False


@dataclass
class EnterpriseMCPApproval:
    approval_id: str
    tenant_id: str
    user_id: str
    role: str
    tool_full_name: str
    arguments: dict[str, Any]
    reason: str
    risk_level: MCPRiskLevel = MCPRiskLevel.HIGH
    status: str = "pending"


@dataclass
class EnterpriseMCPTrace:
    event: str
    message: str
    data: dict[str, Any] = field(default_factory=dict)


@dataclass
class EnterpriseMCPAgentRequest:
    user_request: str
    tenant_id: str = "tenant_001"
    user_id: str = "anonymous"
    role: str = "customer_service"
    confirmed_approval_id: str | None = None


@dataclass
class EnterpriseMCPAgentResult:
    status: EnterpriseMCPRunStatus
    user_request: str
    intent: EnterpriseMCPIntent
    selected_tool: EnterpriseMCPToolSelection | None
    tool_result: EnterpriseMCPToolResult | None
    final_answer: str
    approval: EnterpriseMCPApproval | None = None
    context: str | None = None
    traces: list[EnterpriseMCPTrace] = field(default_factory=list)
```

---

### 【重点内容】
==这里的核心对象要重点讲。==

`EnterpriseMCPServer` 表示一个业务域 MCP Server。

比如：

```text
order-mcp-server
crm-mcp-server
kb-mcp-server
```

`EnterpriseMCPTool` 表示这个 Server 暴露出来的工具。

它有一个非常重要的属性：

```text
full_name = server_name.tool_name
```

比如：

```text
order-mcp-server.query_order_status
```

为什么要这样设计？

因为企业里不同 Server 可能有重名工具。

所以全局调用时最好用 full_name。

---

## 十一、模拟企业系统
打开：

```text
app/enterprise_mcp_agent/mock_systems.py
```

写入：

```python
class MockOrderSystem:
    def query_order_status(
        self,
        order_id: str,
    ) -> dict:
        data = {
            "10001": {
                "order_id": "10001",
                "status": "shipped",
                "amount": 299,
                "logistics": "顺丰快递，运输中",
                "can_refund": False,
            },
            "10002": {
                "order_id": "10002",
                "status": "not_paid",
                "amount": 99,
                "logistics": None,
                "can_refund": False,
            },
            "10003": {
                "order_id": "10003",
                "status": "not_shipped",
                "amount": 168,
                "logistics": None,
                "can_refund": True,
            },
        }

        return data.get(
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
                "message": "订单不存在，无法发起退款。",
            }

        if not order.get("can_refund"):
            return {
                "success": False,
                "message": "当前订单状态不支持直接退款，需要走售后或人工处理。",
                "order": order,
            }

        return {
            "success": True,
            "order_id": order_id,
            "refund_status": "refund_requested",
            "reason": reason,
        }


class MockCRMSystem:
    def query_customer_profile(
        self,
        mobile: str,
    ) -> dict:
        return {
            "mobile": mobile,
            "level": "VIP",
            "tags": ["高价值客户", "售后敏感"],
            "recent_orders": ["10001", "10003"],
            "risk_note": "售后问题建议优先人工跟进。",
        }


class MockKnowledgeBaseSystem:
    def search_policy(
        self,
        query: str,
    ) -> list[dict]:
        results = []

        if "退款" in query or "退" in query:
            results.append(
                {
                    "title": "退款规则",
                    "content": (
                        "订单未发货可以申请取消订单并退款；"
                        "订单已发货需要收到货后走售后流程；"
                        "超过售后期限需要人工客服介入。"
                    ),
                    "uri": "policy://refund",
                    "score": 0.92,
                }
            )

        if "物流" in query or "快递" in query:
            results.append(
                {
                    "title": "物流规则",
                    "content": (
                        "物流超过 7 天没有更新，可以联系人工客服排查；"
                        "显示签收但未收到，需要发起快递核查。"
                    ),
                    "uri": "policy://logistics",
                    "score": 0.88,
                }
            )

        if not results:
            results.append(
                {
                    "title": "默认规则",
                    "content": "暂时没有找到完全匹配的规则，需要人工客服进一步确认。",
                    "uri": "policy://default",
                    "score": 0.5,
                }
            )

        return results

    def read_resource(
        self,
        uri: str,
    ) -> str:
        if uri == "policy://refund":
            return """
# 退款规则

1. 订单未发货时，可以申请取消订单并退款。
2. 订单已发货时，需要用户收到货后走售后退货流程。
3. 生鲜、定制类商品需要根据商品规则判断。
4. 超过售后期限的订单，需要人工客服介入。
""".strip()

        if uri == "policy://logistics":
            return """
# 物流规则

1. 物流超过 7 天没有更新，可以联系人工客服排查。
2. 偏远地区配送时效可能延长。
3. 如果物流显示签收但用户未收到，需要发起快递核查。
4. 高价值订单需要优先处理。
""".strip()

        return "暂无资源内容。"
```

---

## 十二、实现 Domain MCP Servers
打开：

```text
app/enterprise_mcp_agent/domain_servers.py
```

写入：

```python
from app.enterprise_mcp_agent.mock_systems import (
    MockCRMSystem,
    MockKnowledgeBaseSystem,
    MockOrderSystem,
)
from app.enterprise_mcp_agent.schemas import (
    EnterpriseMCPPrompt,
    EnterpriseMCPResource,
    EnterpriseMCPServer,
    EnterpriseMCPTool,
    EnterpriseMCPToolResult,
    MCPRiskLevel,
)


class BaseDomainMCPServer:
    def get_server(self) -> EnterpriseMCPServer:
        raise NotImplementedError

    def call_tool(
        self,
        tool_name: str,
        arguments: dict,
        confirmed: bool = False,
    ) -> EnterpriseMCPToolResult:
        raise NotImplementedError

    def read_resource(
        self,
        uri: str,
    ) -> str:
        raise NotImplementedError

    def render_prompt(
        self,
        name: str,
        arguments: dict,
    ) -> str:
        raise NotImplementedError


class OrderMCPServer(BaseDomainMCPServer):
    def __init__(self):
        self.server_name = "order-mcp-server"
        self.order_system = MockOrderSystem()

    def get_server(self) -> EnterpriseMCPServer:
        return EnterpriseMCPServer(
            server_name=self.server_name,
            description="订单系统 MCP Server，提供订单查询和退款操作。",
            tools=[
                EnterpriseMCPTool(
                    server_name=self.server_name,
                    name="query_order_status",
                    description="根据订单号查询订单状态、金额、物流和是否可退款。",
                    input_schema={
                        "type": "object",
                        "properties": {
                            "order_id": {
                                "type": "string",
                                "description": "订单号",
                            }
                        },
                        "required": ["order_id"],
                    },
                    risk_level=MCPRiskLevel.LOW,
                    read_only=True,
                    required_roles=["customer_service", "admin"],
                ),
                EnterpriseMCPTool(
                    server_name=self.server_name,
                    name="refund_order",
                    description="为订单发起退款申请，高风险写操作。",
                    input_schema={
                        "type": "object",
                        "properties": {
                            "order_id": {
                                "type": "string",
                                "description": "订单号",
                            },
                            "reason": {
                                "type": "string",
                                "description": "退款原因",
                            },
                        },
                        "required": ["order_id", "reason"],
                    },
                    risk_level=MCPRiskLevel.HIGH,
                    read_only=False,
                    required_roles=["admin"],
                ),
            ],
            resources=[
                EnterpriseMCPResource(
                    server_name=self.server_name,
                    uri="order://{order_id}",
                    title="订单资源模板",
                    description="根据订单号读取订单信息。",
                    required_roles=["customer_service", "admin"],
                )
            ],
            prompts=[],
        )

    def call_tool(
        self,
        tool_name: str,
        arguments: dict,
        confirmed: bool = False,
    ) -> EnterpriseMCPToolResult:
        if tool_name == "query_order_status":
            return EnterpriseMCPToolResult(
                server_name=self.server_name,
                tool_name=tool_name,
                success=True,
                result=self.order_system.query_order_status(
                    arguments["order_id"]
                ),
                risk_level=MCPRiskLevel.LOW,
                confirmed=confirmed,
            )

        if tool_name == "refund_order":
            return EnterpriseMCPToolResult(
                server_name=self.server_name,
                tool_name=tool_name,
                success=True,
                result=self.order_system.refund_order(
                    order_id=arguments["order_id"],
                    reason=arguments["reason"],
                ),
                risk_level=MCPRiskLevel.HIGH,
                confirmed=confirmed,
            )

        return EnterpriseMCPToolResult(
            server_name=self.server_name,
            tool_name=tool_name,
            success=False,
            error_message=f"工具不存在：{tool_name}",
        )

    def read_resource(
        self,
        uri: str,
    ) -> str:
        if uri.startswith("order://"):
            order_id = uri.replace("order://", "")

            return str(
                self.order_system.query_order_status(order_id)
            )

        raise FileNotFoundError(
            f"资源不存在：{uri}"
        )

    def render_prompt(
        self,
        name: str,
        arguments: dict,
    ) -> str:
        raise ValueError(
            f"order-mcp-server 不支持 prompt：{name}"
        )


class CRMMCPServer(BaseDomainMCPServer):
    def __init__(self):
        self.server_name = "crm-mcp-server"
        self.crm_system = MockCRMSystem()

    def get_server(self) -> EnterpriseMCPServer:
        return EnterpriseMCPServer(
            server_name=self.server_name,
            description="CRM MCP Server，提供客户画像查询。",
            tools=[
                EnterpriseMCPTool(
                    server_name=self.server_name,
                    name="query_customer_profile",
                    description="根据手机号查询客户等级、标签和近期订单。",
                    input_schema={
                        "type": "object",
                        "properties": {
                            "mobile": {
                                "type": "string",
                                "description": "客户手机号",
                            }
                        },
                        "required": ["mobile"],
                    },
                    risk_level=MCPRiskLevel.MEDIUM,
                    read_only=True,
                    required_roles=["customer_service", "admin"],
                )
            ],
            resources=[],
            prompts=[],
        )

    def call_tool(
        self,
        tool_name: str,
        arguments: dict,
        confirmed: bool = False,
    ) -> EnterpriseMCPToolResult:
        if tool_name == "query_customer_profile":
            return EnterpriseMCPToolResult(
                server_name=self.server_name,
                tool_name=tool_name,
                success=True,
                result=self.crm_system.query_customer_profile(
                    arguments["mobile"]
                ),
                risk_level=MCPRiskLevel.MEDIUM,
                confirmed=confirmed,
            )

        return EnterpriseMCPToolResult(
            server_name=self.server_name,
            tool_name=tool_name,
            success=False,
            error_message=f"工具不存在：{tool_name}",
        )

    def read_resource(
        self,
        uri: str,
    ) -> str:
        raise FileNotFoundError(
            f"crm-mcp-server 不支持 resource：{uri}"
        )

    def render_prompt(
        self,
        name: str,
        arguments: dict,
    ) -> str:
        raise ValueError(
            f"crm-mcp-server 不支持 prompt：{name}"
        )


class KnowledgeBaseMCPServer(BaseDomainMCPServer):
    def __init__(self):
        self.server_name = "kb-mcp-server"
        self.kb_system = MockKnowledgeBaseSystem()

    def get_server(self) -> EnterpriseMCPServer:
        return EnterpriseMCPServer(
            server_name=self.server_name,
            description="企业知识库 MCP Server，提供规则检索、资源读取和客服 Prompt。",
            tools=[
                EnterpriseMCPTool(
                    server_name=self.server_name,
                    name="search_policy",
                    description="检索企业退款、物流、售后规则。",
                    input_schema={
                        "type": "object",
                        "properties": {
                            "query": {
                                "type": "string",
                                "description": "用户问题或检索关键词",
                            }
                        },
                        "required": ["query"],
                    },
                    risk_level=MCPRiskLevel.LOW,
                    read_only=True,
                    required_roles=["customer_service", "admin"],
                )
            ],
            resources=[
                EnterpriseMCPResource(
                    server_name=self.server_name,
                    uri="policy://refund",
                    title="退款规则",
                    description="企业内部退款规则。",
                    required_roles=["customer_service", "admin"],
                ),
                EnterpriseMCPResource(
                    server_name=self.server_name,
                    uri="policy://logistics",
                    title="物流规则",
                    description="企业内部物流规则。",
                    required_roles=["customer_service", "admin"],
                ),
            ],
            prompts=[
                EnterpriseMCPPrompt(
                    server_name=self.server_name,
                    name="customer_service_reply",
                    description="根据用户问题和参考资料生成客服回复。",
                    arguments=["question", "context"],
                ),
                EnterpriseMCPPrompt(
                    server_name=self.server_name,
                    name="refund_review",
                    description="根据订单信息和退款规则生成退款审核判断。",
                    arguments=["order_info", "policy"],
                ),
            ],
        )

    def call_tool(
        self,
        tool_name: str,
        arguments: dict,
        confirmed: bool = False,
    ) -> EnterpriseMCPToolResult:
        if tool_name == "search_policy":
            return EnterpriseMCPToolResult(
                server_name=self.server_name,
                tool_name=tool_name,
                success=True,
                result=self.kb_system.search_policy(
                    arguments["query"]
                ),
                risk_level=MCPRiskLevel.LOW,
                confirmed=confirmed,
            )

        return EnterpriseMCPToolResult(
            server_name=self.server_name,
            tool_name=tool_name,
            success=False,
            error_message=f"工具不存在：{tool_name}",
        )

    def read_resource(
        self,
        uri: str,
    ) -> str:
        return self.kb_system.read_resource(uri)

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

回答要求：
1. 语气自然、口语化。
2. 只能根据参考资料回答。
3. 不要编造。
4. 涉及退款、赔付等高风险操作时，不要直接承诺。
""".strip()

        if name == "refund_review":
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
4. 客服建议话术
""".strip()

        raise ValueError(
            f"Prompt 不存在：{name}"
        )
```

---

### 【重点内容】
这里我们把 MCP Server 按业务域拆开了：

```text
OrderMCPServer：
订单查询、退款。

CRMMCPServer：
客户画像。

KnowledgeBaseMCPServer：
企业规则检索、资源读取、Prompt 模板。
```

==这就是企业 MCP Server 的典型拆分方式。==

不要一个 Server 暴露所有工具。

---

## 十三、实现 MCP Gateway
打开：

```text
app/enterprise_mcp_agent/gateway.py
```

写入：

```python
import uuid
from dataclasses import asdict

from app.enterprise_mcp_agent.domain_servers import (
    BaseDomainMCPServer,
    CRMMCPServer,
    KnowledgeBaseMCPServer,
    OrderMCPServer,
)
from app.enterprise_mcp_agent.schemas import (
    EnterpriseMCPApproval,
    EnterpriseMCPResource,
    EnterpriseMCPServer,
    EnterpriseMCPTool,
    EnterpriseMCPToolResult,
    EnterpriseMCPTrace,
    MCPRiskLevel,
)


class EnterpriseMCPGateway:
    """
    企业 MCP Gateway 教学版。

    职责：
    1. 注册多个 MCP Server。
    2. 统一发现工具。
    3. 按角色过滤工具。
    4. 统一调用工具。
    5. 统一读取资源。
    6. 统一渲染 Prompt。
    7. 统一处理审批。
    8. 统一记录 Trace。
    """

    def __init__(self):
        self.server_instances: dict[str, BaseDomainMCPServer] = {}
        self.servers: dict[str, EnterpriseMCPServer] = {}
        self.approvals: dict[str, EnterpriseMCPApproval] = {}
        self.traces: list[EnterpriseMCPTrace] = []

        self.register_server(OrderMCPServer())
        self.register_server(CRMMCPServer())
        self.register_server(KnowledgeBaseMCPServer())

    def register_server(
        self,
        server_instance: BaseDomainMCPServer,
    ) -> None:
        server = server_instance.get_server()

        self.server_instances[server.server_name] = server_instance
        self.servers[server.server_name] = server

        self._trace(
            event="server_registered",
            message=f"注册 MCP Server：{server.server_name}",
            data={
                "server_name": server.server_name,
            },
        )

    def list_servers(self) -> list[dict]:
        return [
            asdict(server)
            for server in self.servers.values()
        ]

    def list_tools(
        self,
        role: str,
    ) -> list[EnterpriseMCPTool]:
        tools: list[EnterpriseMCPTool] = []

        for server in self.servers.values():
            if not server.enabled:
                continue

            for tool in server.tools:
                if role in tool.required_roles:
                    tools.append(tool)

        return tools

    def find_tool(
        self,
        tool_full_name: str,
    ) -> EnterpriseMCPTool | None:
        server_name, tool_name = self._split_tool_full_name(
            tool_full_name
        )

        server = self.servers.get(server_name)

        if not server:
            return None

        for tool in server.tools:
            if tool.name == tool_name:
                return tool

        return None

    def call_tool(
        self,
        tool_full_name: str,
        arguments: dict,
        tenant_id: str,
        user_id: str,
        role: str,
        confirmed: bool = False,
    ) -> EnterpriseMCPToolResult:
        tool = self.find_tool(tool_full_name)

        if not tool:
            result = EnterpriseMCPToolResult(
                server_name="unknown",
                tool_name=tool_full_name,
                success=False,
                error_message=f"工具不存在：{tool_full_name}",
            )
            self._trace(
                event="tool_call_failed",
                message=result.error_message or "",
                data=asdict(result),
            )
            return result

        if role not in tool.required_roles:
            result = EnterpriseMCPToolResult(
                server_name=tool.server_name,
                tool_name=tool.name,
                success=False,
                error_message=f"角色 {role} 无权调用工具 {tool_full_name}",
                risk_level=tool.risk_level,
                confirmed=confirmed,
            )
            self._trace(
                event="permission_denied",
                message=result.error_message or "",
                data=asdict(result),
            )
            return result

        if tool.risk_level == MCPRiskLevel.HIGH and not confirmed:
            result = EnterpriseMCPToolResult(
                server_name=tool.server_name,
                tool_name=tool.name,
                success=False,
                error_message=f"高风险工具 {tool_full_name} 需要人工确认。",
                risk_level=tool.risk_level,
                confirmed=False,
            )
            self._trace(
                event="tool_need_approval",
                message=result.error_message or "",
                data=asdict(result),
            )
            return result

        server_instance = self.server_instances[tool.server_name]

        result = server_instance.call_tool(
            tool_name=tool.name,
            arguments=arguments,
            confirmed=confirmed,
        )

        self._trace(
            event="tool_called",
            message=f"调用工具：{tool_full_name}",
            data={
                "tenant_id": tenant_id,
                "user_id": user_id,
                "role": role,
                "arguments": arguments,
                "result": asdict(result),
            },
        )

        return result

    def create_approval(
        self,
        tenant_id: str,
        user_id: str,
        role: str,
        tool_full_name: str,
        arguments: dict,
        reason: str,
    ) -> EnterpriseMCPApproval:
        approval = EnterpriseMCPApproval(
            approval_id=f"approval_{uuid.uuid4().hex[:12]}",
            tenant_id=tenant_id,
            user_id=user_id,
            role=role,
            tool_full_name=tool_full_name,
            arguments=arguments,
            reason=reason,
            risk_level=MCPRiskLevel.HIGH,
            status="pending",
        )

        self.approvals[approval.approval_id] = approval

        self._trace(
            event="approval_created",
            message=f"创建审批：{approval.approval_id}",
            data=asdict(approval),
        )

        return approval

    def approve(
        self,
        approval_id: str,
    ) -> EnterpriseMCPApproval:
        approval = self.approvals.get(approval_id)

        if not approval:
            raise ValueError(
                f"审批不存在：{approval_id}"
            )

        approval.status = "approved"

        self._trace(
            event="approval_approved",
            message=f"审批通过：{approval_id}",
            data=asdict(approval),
        )

        return approval

    def reject(
        self,
        approval_id: str,
    ) -> EnterpriseMCPApproval:
        approval = self.approvals.get(approval_id)

        if not approval:
            raise ValueError(
                f"审批不存在：{approval_id}"
            )

        approval.status = "rejected"

        self._trace(
            event="approval_rejected",
            message=f"审批拒绝：{approval_id}",
            data=asdict(approval),
        )

        return approval

    def get_approval(
        self,
        approval_id: str,
    ) -> EnterpriseMCPApproval | None:
        return self.approvals.get(approval_id)

    def list_approvals(self) -> list[dict]:
        return [
            asdict(item)
            for item in self.approvals.values()
        ]

    def list_resources(
        self,
        role: str,
    ) -> list[EnterpriseMCPResource]:
        resources: list[EnterpriseMCPResource] = []

        for server in self.servers.values():
            for resource in server.resources:
                if role in resource.required_roles:
                    resources.append(resource)

        return resources

    def read_resource(
        self,
        uri: str,
        role: str,
    ) -> dict:
        for server in self.servers.values():
            for resource in server.resources:
                if resource.uri == uri and role in resource.required_roles:
                    content = self.server_instances[
                        server.server_name
                    ].read_resource(uri)

                    self._trace(
                        event="resource_read",
                        message=f"读取资源：{uri}",
                        data={
                            "server_name": server.server_name,
                            "uri": uri,
                            "role": role,
                        },
                    )

                    return {
                        "server_name": server.server_name,
                        "uri": uri,
                        "title": resource.title,
                        "mime_type": resource.mime_type,
                        "content": content,
                    }

        raise PermissionError(
            f"无权读取或资源不存在：{uri}"
        )

    def list_prompts(self) -> list[dict]:
        prompts = []

        for server in self.servers.values():
            for prompt in server.prompts:
                prompts.append(asdict(prompt))

        return prompts

    def render_prompt(
        self,
        server_name: str,
        prompt_name: str,
        arguments: dict,
    ) -> str:
        server_instance = self.server_instances.get(server_name)

        if not server_instance:
            raise ValueError(
                f"MCP Server 不存在：{server_name}"
            )

        content = server_instance.render_prompt(
            prompt_name,
            arguments,
        )

        self._trace(
            event="prompt_rendered",
            message=f"渲染 Prompt：{server_name}.{prompt_name}",
            data={
                "server_name": server_name,
                "prompt_name": prompt_name,
            },
        )

        return content

    def list_traces(self) -> list[dict]:
        return [
            asdict(item)
            for item in self.traces
        ]

    def clear_traces(self) -> None:
        self.traces.clear()

    def _split_tool_full_name(
        self,
        tool_full_name: str,
    ) -> tuple[str, str]:
        if "." not in tool_full_name:
            raise ValueError(
                f"工具名称必须是 server.tool 格式：{tool_full_name}"
            )

        server_name, tool_name = tool_full_name.split(
            ".",
            1,
        )

        return server_name, tool_name

    def _trace(
        self,
        event: str,
        message: str,
        data: dict | None = None,
    ) -> None:
        self.traces.append(
            EnterpriseMCPTrace(
                event=event,
                message=message,
                data=data or {},
            )
        )


enterprise_mcp_gateway = EnterpriseMCPGateway()
```

---

### 【重点内容】
==这个 Gateway 是项目五的核心。==

它做了：

```bash
Server 注册
Tool Discovery
权限过滤
高风险工具审批
统一调用
Resource 读取
Prompt 渲染
Trace 记录
```

这就是企业 MCP Agent 和普通 demo 最大的区别。

---

## 十四、实现 Intent Router
打开：

```text
app/enterprise_mcp_agent/intent_router.py
```

写入：

```python
from app.enterprise_mcp_agent.schemas import (
    EnterpriseMCPIntent,
    EnterpriseMCPTool,
    EnterpriseMCPToolSelection,
)


class EnterpriseMCPIntentRouter:
    """
    教学版意图和工具路由器。

    生产环境可以替换成：
    1. LLM Structured Output
    2. Tool Embedding Router
    3. Rule + LLM Hybrid Router
    """

    def route(
        self,
        user_request: str,
        available_tools: list[EnterpriseMCPTool],
    ) -> EnterpriseMCPToolSelection:
        tool_names = {
            tool.full_name
            for tool in available_tools
        }

        if "退款" in user_request and any(
            keyword in user_request
            for keyword in ["发起", "申请", "帮", "处理"]
        ):
            full_name = "order-mcp-server.refund_order"

            return EnterpriseMCPToolSelection(
                intent=EnterpriseMCPIntent.REFUND_ORDER,
                tool_full_name=full_name if full_name in tool_names else None,
                arguments={
                    "order_id": self._extract_order_id(user_request),
                    "reason": "用户申请退款",
                },
                reason="用户请求发起退款，需要调用订单退款工具。",
                confidence=0.93,
            )

        if "订单" in user_request and any(
            char.isdigit()
            for char in user_request
        ):
            full_name = "order-mcp-server.query_order_status"

            return EnterpriseMCPToolSelection(
                intent=EnterpriseMCPIntent.QUERY_ORDER,
                tool_full_name=full_name if full_name in tool_names else None,
                arguments={
                    "order_id": self._extract_order_id(user_request),
                },
                reason="用户询问订单状态，需要调用订单查询工具。",
                confidence=0.91,
            )

        if any(
            keyword in user_request
            for keyword in ["退款", "售后", "物流", "规则", "可以退", "快递"]
        ):
            full_name = "kb-mcp-server.search_policy"

            return EnterpriseMCPToolSelection(
                intent=EnterpriseMCPIntent.SEARCH_POLICY,
                tool_full_name=full_name if full_name in tool_names else None,
                arguments={
                    "query": user_request,
                },
                reason="用户询问企业规则，需要调用知识库政策检索工具。",
                confidence=0.88,
            )

        if any(
            keyword in user_request
            for keyword in ["客户", "手机号", "会员", "VIP"]
        ):
            full_name = "crm-mcp-server.query_customer_profile"

            return EnterpriseMCPToolSelection(
                intent=EnterpriseMCPIntent.QUERY_CUSTOMER,
                tool_full_name=full_name if full_name in tool_names else None,
                arguments={
                    "mobile": self._extract_mobile(user_request),
                },
                reason="用户询问客户画像，需要调用 CRM 工具。",
                confidence=0.86,
            )

        return EnterpriseMCPToolSelection(
            intent=EnterpriseMCPIntent.GENERAL,
            tool_full_name=None,
            arguments={},
            reason="当前问题不需要调用企业 MCP 工具。",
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

## 十五、实现 Context Builder
打开：

```text
app/enterprise_mcp_agent/context_builder.py
```

写入：

```python
from app.enterprise_mcp_agent.schemas import (
    EnterpriseMCPIntent,
    EnterpriseMCPToolResult,
    EnterpriseMCPToolSelection,
)


class EnterpriseMCPContextBuilder:
    def build_context(
        self,
        user_request: str,
        selection: EnterpriseMCPToolSelection,
        tool_result: EnterpriseMCPToolResult | None,
    ) -> str:
        lines = [
            "# Enterprise MCP Agent Context",
            "",
            f"用户请求：{user_request}",
            "",
            "## Tool Selection",
            f"- intent：{selection.intent.value}",
            f"- tool：{selection.tool_full_name}",
            f"- reason：{selection.reason}",
            f"- confidence：{selection.confidence}",
        ]

        if tool_result:
            lines.extend([
                "",
                "## Tool Result",
                f"- server：{tool_result.server_name}",
                f"- tool：{tool_result.tool_name}",
                f"- success：{tool_result.success}",
                f"- risk_level：{tool_result.risk_level.value}",
                f"- confirmed：{tool_result.confirmed}",
                "",
                "### result",
                str(tool_result.result),
                "",
                "### error",
                tool_result.error_message or "",
            ])

        return "\n".join(lines)

    def build_final_answer(
        self,
        user_request: str,
        selection: EnterpriseMCPToolSelection,
        tool_result: EnterpriseMCPToolResult | None,
        prompt_preview: str | None = None,
    ) -> str:
        if not selection.tool_full_name:
            return (
                "这个问题暂时不需要调用企业 MCP 工具，我可以直接回答。\n\n"
                f"你的问题是：{user_request}"
            )

        if not tool_result:
            return (
                f"我已经判断这个问题需要调用 `{selection.tool_full_name}`，"
                "但当前工具还没有执行。"
            )

        if not tool_result.success:
            return (
                f"我尝试调用企业 MCP 工具 `{selection.tool_full_name}`，"
                f"但调用失败：{tool_result.error_message}"
            )

        if selection.intent == EnterpriseMCPIntent.QUERY_ORDER:
            data = tool_result.result or {}

            return (
                f"我帮你查了一下订单 `{data.get('order_id')}`。\n\n"
                f"当前状态：{data.get('status')}\n"
                f"订单金额：{data.get('amount', '未知')}\n"
                f"物流信息：{data.get('logistics') or '暂无物流信息'}\n"
                f"是否支持直接退款：{data.get('can_refund', '未知')}\n\n"
                "这个结果来自企业订单 MCP Server。"
            )

        if selection.intent == EnterpriseMCPIntent.SEARCH_POLICY:
            return (
                "我查了一下企业规则，结果如下：\n\n"
                f"{tool_result.result}\n\n"
                + (
                    f"\n\n本次使用的客服 Prompt 预览：\n{prompt_preview}"
                    if prompt_preview
                    else ""
                )
            )

        if selection.intent == EnterpriseMCPIntent.QUERY_CUSTOMER:
            data = tool_result.result or {}

            return (
                f"客户手机号：{data.get('mobile')}\n"
                f"客户等级：{data.get('level')}\n"
                f"客户标签：{', '.join(data.get('tags', []))}\n"
                f"近期订单：{', '.join(data.get('recent_orders', []))}\n"
                f"风险提示：{data.get('risk_note')}"
            )

        if selection.intent == EnterpriseMCPIntent.REFUND_ORDER:
            return (
                "退款工具已经执行完成。\n\n"
                f"执行结果：{tool_result.result}\n\n"
                "注意：真实生产环境中，这类操作必须保留审批记录、操作人和审计日志。"
            )

        return (
            f"MCP 工具 `{selection.tool_full_name}` 调用成功。\n\n"
            f"结果：{tool_result.result}"
        )
```

---

## 十六、实现 Enterprise MCP Agent
打开：

```text
app/enterprise_mcp_agent/agent.py
```

写入：

```python
from app.enterprise_mcp_agent.context_builder import EnterpriseMCPContextBuilder
from app.enterprise_mcp_agent.gateway import enterprise_mcp_gateway
from app.enterprise_mcp_agent.intent_router import EnterpriseMCPIntentRouter
from app.enterprise_mcp_agent.schemas import (
    EnterpriseMCPAgentRequest,
    EnterpriseMCPAgentResult,
    EnterpriseMCPIntent,
    EnterpriseMCPRunStatus,
    EnterpriseMCPTrace,
    MCPRiskLevel,
)


class EnterpriseMCPAgent:
    def __init__(self):
        self.gateway = enterprise_mcp_gateway
        self.router = EnterpriseMCPIntentRouter()
        self.context_builder = EnterpriseMCPContextBuilder()

    def run(
        self,
        request: EnterpriseMCPAgentRequest,
    ) -> EnterpriseMCPAgentResult:
        traces: list[EnterpriseMCPTrace] = []

        self._trace(
            traces,
            "request_received",
            f"收到用户请求：{request.user_request}",
            {
                "tenant_id": request.tenant_id,
                "user_id": request.user_id,
                "role": request.role,
            },
        )

        tools = self.gateway.list_tools(
            role=request.role
        )

        self._trace(
            traces,
            "tools_discovered",
            f"发现可用 MCP 工具数量：{len(tools)}",
            {
                "tools": [tool.full_name for tool in tools],
            },
        )

        selection = self.router.route(
            user_request=request.user_request,
            available_tools=tools,
        )

        self._trace(
            traces,
            "tool_selected",
            f"工具选择：{selection.tool_full_name}",
            {
                "intent": selection.intent.value,
                "arguments": selection.arguments,
                "reason": selection.reason,
            },
        )

        if not selection.tool_full_name:
            final_answer = self.context_builder.build_final_answer(
                user_request=request.user_request,
                selection=selection,
                tool_result=None,
            )

            return EnterpriseMCPAgentResult(
                status=EnterpriseMCPRunStatus.NO_TOOL_NEEDED,
                user_request=request.user_request,
                intent=selection.intent,
                selected_tool=selection,
                tool_result=None,
                final_answer=final_answer,
                traces=traces,
            )

        tool = self.gateway.find_tool(
            selection.tool_full_name
        )

        if not tool:
            final_answer = f"没有找到可用工具：{selection.tool_full_name}"

            return EnterpriseMCPAgentResult(
                status=EnterpriseMCPRunStatus.FAILED,
                user_request=request.user_request,
                intent=selection.intent,
                selected_tool=selection,
                tool_result=None,
                final_answer=final_answer,
                traces=traces,
            )

        if tool.risk_level == MCPRiskLevel.HIGH:
            if not request.confirmed_approval_id:
                approval = self.gateway.create_approval(
                    tenant_id=request.tenant_id,
                    user_id=request.user_id,
                    role=request.role,
                    tool_full_name=selection.tool_full_name,
                    arguments=selection.arguments,
                    reason=selection.reason,
                )

                self._trace(
                    traces,
                    "waiting_approval",
                    f"高风险工具等待审批：{approval.approval_id}",
                    {
                        "approval_id": approval.approval_id,
                        "tool": selection.tool_full_name,
                    },
                )

                return EnterpriseMCPAgentResult(
                    status=EnterpriseMCPRunStatus.WAITING_APPROVAL,
                    user_request=request.user_request,
                    intent=selection.intent,
                    selected_tool=selection,
                    tool_result=None,
                    final_answer="该操作属于高风险企业 MCP 工具调用，需要审批确认后才能继续。",
                    approval=approval,
                    traces=traces,
                )

            approval = self.gateway.get_approval(
                request.confirmed_approval_id
            )

            if not approval:
                raise ValueError(
                    f"审批不存在：{request.confirmed_approval_id}"
                )

            if approval.status != "approved":
                raise PermissionError(
                    f"审批状态不是 approved：{approval.status}"
                )

            if approval.tool_full_name != selection.tool_full_name:
                raise ValueError(
                    "审批工具和当前选择工具不匹配。"
                )

            self._trace(
                traces,
                "approval_confirmed",
                f"审批已确认：{approval.approval_id}",
                {
                    "approval_id": approval.approval_id,
                },
            )

        tool_result = self.gateway.call_tool(
            tool_full_name=selection.tool_full_name,
            arguments=selection.arguments,
            tenant_id=request.tenant_id,
            user_id=request.user_id,
            role=request.role,
            confirmed=bool(request.confirmed_approval_id),
        )

        self._trace(
            traces,
            "tool_executed",
            f"工具执行完成：success={tool_result.success}",
            {
                "server": tool_result.server_name,
                "tool": tool_result.tool_name,
                "success": tool_result.success,
            },
        )

        prompt_preview = None

        if selection.intent == EnterpriseMCPIntent.SEARCH_POLICY:
            prompt_preview = self._build_policy_prompt_preview(
                question=request.user_request,
            )

            self._trace(
                traces,
                "prompt_rendered",
                "已渲染客服回复 Prompt。",
                {},
            )

        context = self.context_builder.build_context(
            user_request=request.user_request,
            selection=selection,
            tool_result=tool_result,
        )

        final_answer = self.context_builder.build_final_answer(
            user_request=request.user_request,
            selection=selection,
            tool_result=tool_result,
            prompt_preview=prompt_preview,
        )

        return EnterpriseMCPAgentResult(
            status=EnterpriseMCPRunStatus.SUCCESS
            if tool_result.success
            else EnterpriseMCPRunStatus.FAILED,
            user_request=request.user_request,
            intent=selection.intent,
            selected_tool=selection,
            tool_result=tool_result,
            final_answer=final_answer,
            context=context,
            traces=traces,
        )

    def _build_policy_prompt_preview(
        self,
        question: str,
    ) -> str:
        try:
            resource = self.gateway.read_resource(
                uri="policy://refund",
                role="customer_service",
            )

            return self.gateway.render_prompt(
                server_name="kb-mcp-server",
                prompt_name="customer_service_reply",
                arguments={
                    "question": question,
                    "context": resource["content"],
                },
            )
        except Exception as exc:
            return f"Prompt 渲染失败：{exc}"

    def _trace(
        self,
        traces: list[EnterpriseMCPTrace],
        event: str,
        message: str,
        data: dict,
    ) -> None:
        traces.append(
            EnterpriseMCPTrace(
                event=event,
                message=message,
                data=data,
            )
        )
```

---

## 十七、封装 Service
打开：

```text
app/enterprise_mcp_agent/service.py
```

写入：

```python
from dataclasses import asdict

from app.enterprise_mcp_agent.agent import EnterpriseMCPAgent
from app.enterprise_mcp_agent.gateway import enterprise_mcp_gateway
from app.enterprise_mcp_agent.schemas import EnterpriseMCPAgentRequest


class EnterpriseMCPAgentService:
    def __init__(self):
        self.agent = EnterpriseMCPAgent()
        self.gateway = enterprise_mcp_gateway

    def run(
        self,
        user_request: str,
        tenant_id: str = "tenant_001",
        user_id: str = "anonymous",
        role: str = "customer_service",
        confirmed_approval_id: str | None = None,
    ) -> dict:
        result = self.agent.run(
            EnterpriseMCPAgentRequest(
                user_request=user_request,
                tenant_id=tenant_id,
                user_id=user_id,
                role=role,
                confirmed_approval_id=confirmed_approval_id,
            )
        )

        return asdict(result)

    def list_servers(self) -> list[dict]:
        return self.gateway.list_servers()

    def list_tools(
        self,
        role: str = "customer_service",
    ) -> list[dict]:
        return [
            asdict(tool)
            for tool in self.gateway.list_tools(role)
        ]

    def list_resources(
        self,
        role: str = "customer_service",
    ) -> list[dict]:
        return [
            asdict(resource)
            for resource in self.gateway.list_resources(role)
        ]

    def read_resource(
        self,
        uri: str,
        role: str = "customer_service",
    ) -> dict:
        return self.gateway.read_resource(
            uri=uri,
            role=role,
        )

    def list_prompts(self) -> list[dict]:
        return self.gateway.list_prompts()

    def render_prompt(
        self,
        server_name: str,
        prompt_name: str,
        arguments: dict,
    ) -> dict:
        prompt = self.gateway.render_prompt(
            server_name=server_name,
            prompt_name=prompt_name,
            arguments=arguments,
        )

        return {
            "server_name": server_name,
            "prompt_name": prompt_name,
            "prompt": prompt,
        }

    def approve(
        self,
        approval_id: str,
    ) -> dict:
        return asdict(
            self.gateway.approve(approval_id)
        )

    def reject(
        self,
        approval_id: str,
    ) -> dict:
        return asdict(
            self.gateway.reject(approval_id)
        )

    def list_approvals(self) -> list[dict]:
        return self.gateway.list_approvals()

    def list_traces(self) -> list[dict]:
        return self.gateway.list_traces()

    def clear_traces(self) -> None:
        self.gateway.clear_traces()


enterprise_mcp_agent_service = EnterpriseMCPAgentService()
```

---

## 十八、Demo 01：Gateway 工具发现
打开：

```text
app/enterprise_mcp_agent/demo_01_gateway_discovery.py
```

写入：

```python
from app.enterprise_mcp_agent.service import enterprise_mcp_agent_service


def main():
    print("servers:")
    for server in enterprise_mcp_agent_service.list_servers():
        print(server["server_name"], server["description"])

    print("=" * 100)
    print("customer_service tools:")
    for tool in enterprise_mcp_agent_service.list_tools("customer_service"):
        print(tool["full_name"], tool["risk_level"], tool["required_roles"])

    print("=" * 100)
    print("admin tools:")
    for tool in enterprise_mcp_agent_service.list_tools("admin"):
        print(tool["full_name"], tool["risk_level"], tool["required_roles"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp55_01_gateway_discovery.py
```

写入：

```python
from app.enterprise_mcp_agent.demo_01_gateway_discovery import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_mcp55_01_gateway_discovery.py
```

---

## 十九、Demo 02：订单查询
打开：

```text
app/enterprise_mcp_agent/demo_02_order_query.py
```

写入：

```python
from app.enterprise_mcp_agent.service import enterprise_mcp_agent_service


def main():
    result = enterprise_mcp_agent_service.run(
        user_request="帮我查一下订单 10001 到哪了",
        user_id="u_10001",
        role="customer_service",
    )

    print("status:", result["status"])
    print("intent:", result["intent"])
    print("selected_tool:", result["selected_tool"])
    print("=" * 100)
    print("final_answer:")
    print(result["final_answer"])
    print("=" * 100)
    print("traces:")
    for trace in result["traces"]:
        print(trace["event"], trace["message"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp55_02_order_query.py
```

写入：

```python
from app.enterprise_mcp_agent.demo_02_order_query import main


if __name__ == "__main__":
    main()
```

---

## 二十、Demo 03：规则查询 + 客服回复
打开：

```text
app/enterprise_mcp_agent/demo_03_policy_reply.py
```

写入：

```python
from app.enterprise_mcp_agent.service import enterprise_mcp_agent_service


def main():
    result = enterprise_mcp_agent_service.run(
        user_request="订单未发货可以退款吗？",
        user_id="u_10001",
        role="customer_service",
    )

    print("status:", result["status"])
    print("intent:", result["intent"])
    print("selected_tool:", result["selected_tool"])
    print("=" * 100)
    print("tool_result:")
    print(result["tool_result"])
    print("=" * 100)
    print("final_answer:")
    print(result["final_answer"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp55_03_policy_reply.py
```

写入：

```python
from app.enterprise_mcp_agent.demo_03_policy_reply import main


if __name__ == "__main__":
    main()
```

---

## 二十一、Demo 04：客户查询
打开：

```text
app/enterprise_mcp_agent/demo_04_customer_query.py
```

写入：

```python
from app.enterprise_mcp_agent.service import enterprise_mcp_agent_service


def main():
    result = enterprise_mcp_agent_service.run(
        user_request="帮我查一下手机号 13800000000 的客户信息",
        user_id="u_10001",
        role="customer_service",
    )

    print("status:", result["status"])
    print("intent:", result["intent"])
    print("selected_tool:", result["selected_tool"])
    print("=" * 100)
    print("final_answer:")
    print(result["final_answer"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp55_04_customer_query.py
```

写入：

```python
from app.enterprise_mcp_agent.demo_04_customer_query import main


if __name__ == "__main__":
    main()
```

---

## 二十二、Demo 05：退款审批
打开：

```text
app/enterprise_mcp_agent/demo_05_refund_approval.py
```

写入：

```python
from app.enterprise_mcp_agent.service import enterprise_mcp_agent_service


def main():
    user_request = "帮订单 10003 发起退款"

    first = enterprise_mcp_agent_service.run(
        user_request=user_request,
        user_id="admin_001",
        role="admin",
    )

    print("第一次调用：")
    print("status:", first["status"])
    print("approval:", first["approval"])
    print("final_answer:", first["final_answer"])

    approval_id = first["approval"]["approval_id"]

    print("=" * 100)
    print("审批通过：")
    approved = enterprise_mcp_agent_service.approve(
        approval_id
    )
    print(approved)

    print("=" * 100)
    print("第二次调用：")
    second = enterprise_mcp_agent_service.run(
        user_request=user_request,
        user_id="admin_001",
        role="admin",
        confirmed_approval_id=approval_id,
    )

    print("status:", second["status"])
    print("tool_result:", second["tool_result"])
    print("final_answer:")
    print(second["final_answer"])

    print("=" * 100)
    print("traces:")
    for trace in second["traces"]:
        print(trace["event"], trace["message"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp55_05_refund_approval.py
```

写入：

```python
from app.enterprise_mcp_agent.demo_05_refund_approval import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_mcp55_05_refund_approval.py
```

---

## 二十三、Demo 06：Resources + Prompts
打开：

```text
app/enterprise_mcp_agent/demo_06_resources_prompts.py
```

写入：

```python
from app.enterprise_mcp_agent.service import enterprise_mcp_agent_service


def main():
    print("resources:")
    for item in enterprise_mcp_agent_service.list_resources("customer_service"):
        print(item)

    print("=" * 100)

    resource = enterprise_mcp_agent_service.read_resource(
        uri="policy://refund",
        role="customer_service",
    )
    print("resource content:")
    print(resource)

    print("=" * 100)

    print("prompts:")
    for item in enterprise_mcp_agent_service.list_prompts():
        print(item)

    print("=" * 100)

    rendered = enterprise_mcp_agent_service.render_prompt(
        server_name="kb-mcp-server",
        prompt_name="customer_service_reply",
        arguments={
            "question": "订单未发货可以退款吗？",
            "context": resource["content"],
        },
    )
    print("rendered prompt:")
    print(rendered["prompt"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp55_06_resources_prompts.py
```

写入：

```python
from app.enterprise_mcp_agent.demo_06_resources_prompts import main


if __name__ == "__main__":
    main()
```

---

## 二十四、Demo 07：完整流程
打开：

```text
app/enterprise_mcp_agent/demo_07_full_flow.py
```

写入：

```python
from app.enterprise_mcp_agent.service import enterprise_mcp_agent_service


def run_case(user_request: str, role: str, user_id: str):
    result = enterprise_mcp_agent_service.run(
        user_request=user_request,
        user_id=user_id,
        role=role,
    )

    if result["status"] == "waiting_approval":
        approval_id = result["approval"]["approval_id"]
        enterprise_mcp_agent_service.approve(approval_id)

        result = enterprise_mcp_agent_service.run(
            user_request=user_request,
            user_id=user_id,
            role=role,
            confirmed_approval_id=approval_id,
        )

    print("user_request:", user_request)
    print("role:", role)
    print("status:", result["status"])
    print("intent:", result["intent"])
    print("final_answer:")
    print(result["final_answer"])
    print("traces:")
    for trace in result["traces"]:
        print("-", trace["event"], trace["message"])
    print("=" * 120)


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
            "user_request": "帮我查一下手机号 13800000000 的客户信息",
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
        run_case(**case)

    print("Gateway traces:")
    for trace in enterprise_mcp_agent_service.list_traces():
        print(trace["event"], trace["message"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp55_07_full_flow.py
```

写入：

```python
from app.enterprise_mcp_agent.demo_07_full_flow import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_mcp55_07_full_flow.py
```

---

## 二十五、FastAPI 接口设计
本项目提供这些接口：

```http
GET  /enterprise-mcp-agent/servers
GET  /enterprise-mcp-agent/tools
POST /enterprise-mcp-agent/run
GET  /enterprise-mcp-agent/resources
GET  /enterprise-mcp-agent/resources/read
GET  /enterprise-mcp-agent/prompts
POST /enterprise-mcp-agent/prompts/render
GET  /enterprise-mcp-agent/approvals
POST /enterprise-mcp-agent/approvals/{approval_id}/approve
POST /enterprise-mcp-agent/approvals/{approval_id}/reject
GET  /enterprise-mcp-agent/traces
DELETE /enterprise-mcp-agent/traces
```

---

## 二十六、实现 FastAPI Router
打开：

```text
app/api/v1/enterprise_mcp_agent.py
```

写入：

```python
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.enterprise_mcp_agent.service import enterprise_mcp_agent_service
from app.schemas.response import ApiResponse


router = APIRouter()


class EnterpriseMCPAgentRunApiRequest(BaseModel):
    user_request: str = Field(..., min_length=1)
    tenant_id: str = Field(default="tenant_001")
    user_id: str = Field(default="anonymous")
    role: str = Field(default="customer_service")
    confirmed_approval_id: str | None = None


class EnterpriseMCPPromptRenderApiRequest(BaseModel):
    server_name: str = Field(..., min_length=1)
    prompt_name: str = Field(..., min_length=1)
    arguments: dict = Field(default_factory=dict)


@router.get(
    "/enterprise-mcp-agent/servers",
    response_model=ApiResponse[list[dict]],
)
async def list_servers() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=enterprise_mcp_agent_service.list_servers()
    )


@router.get(
    "/enterprise-mcp-agent/tools",
    response_model=ApiResponse[list[dict]],
)
async def list_tools(
    role: str = "customer_service",
) -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=enterprise_mcp_agent_service.list_tools(role)
    )


@router.post(
    "/enterprise-mcp-agent/run",
    response_model=ApiResponse[dict],
)
async def run_agent(
    request: EnterpriseMCPAgentRunApiRequest,
) -> ApiResponse[dict]:
    result = enterprise_mcp_agent_service.run(
        user_request=request.user_request,
        tenant_id=request.tenant_id,
        user_id=request.user_id,
        role=request.role,
        confirmed_approval_id=request.confirmed_approval_id,
    )

    return ApiResponse[dict](
        data=result
    )


@router.get(
    "/enterprise-mcp-agent/resources",
    response_model=ApiResponse[list[dict]],
)
async def list_resources(
    role: str = "customer_service",
) -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=enterprise_mcp_agent_service.list_resources(role)
    )


@router.get(
    "/enterprise-mcp-agent/resources/read",
    response_model=ApiResponse[dict],
)
async def read_resource(
    uri: str,
    role: str = "customer_service",
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=enterprise_mcp_agent_service.read_resource(
            uri=uri,
            role=role,
        )
    )


@router.get(
    "/enterprise-mcp-agent/prompts",
    response_model=ApiResponse[list[dict]],
)
async def list_prompts() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=enterprise_mcp_agent_service.list_prompts()
    )


@router.post(
    "/enterprise-mcp-agent/prompts/render",
    response_model=ApiResponse[dict],
)
async def render_prompt(
    request: EnterpriseMCPPromptRenderApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=enterprise_mcp_agent_service.render_prompt(
            server_name=request.server_name,
            prompt_name=request.prompt_name,
            arguments=request.arguments,
        )
    )


@router.get(
    "/enterprise-mcp-agent/approvals",
    response_model=ApiResponse[list[dict]],
)
async def list_approvals() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=enterprise_mcp_agent_service.list_approvals()
    )


@router.post(
    "/enterprise-mcp-agent/approvals/{approval_id}/approve",
    response_model=ApiResponse[dict],
)
async def approve(
    approval_id: str,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=enterprise_mcp_agent_service.approve(
            approval_id
        )
    )


@router.post(
    "/enterprise-mcp-agent/approvals/{approval_id}/reject",
    response_model=ApiResponse[dict],
)
async def reject(
    approval_id: str,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=enterprise_mcp_agent_service.reject(
            approval_id
        )
    )


@router.get(
    "/enterprise-mcp-agent/traces",
    response_model=ApiResponse[list[dict]],
)
async def list_traces() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=enterprise_mcp_agent_service.list_traces()
    )


@router.delete(
    "/enterprise-mcp-agent/traces",
    response_model=ApiResponse[dict],
)
async def clear_traces() -> ApiResponse[dict]:
    enterprise_mcp_agent_service.clear_traces()

    return ApiResponse[dict](
        data={
            "message": "traces cleared"
        }
    )
```

---

## 二十七、注册 Router
打开：

```text
app/api/v1/api.py
```

增加：

```python
from app.api.v1.enterprise_mcp_agent import router as enterprise_mcp_agent_router
```

注册：

```python
api_router.include_router(
    enterprise_mcp_agent_router,
    tags=["Enterprise MCP Agent"],
)
```

---

## 二十八、测试 FastAPI 接口
启动：

```bash
uv run uvicorn app.main:app --reload
```

查看 Server：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/enterprise-mcp-agent/servers"
```

查看客服可用工具：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/enterprise-mcp-agent/tools?role=customer_service"
```

订单查询：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/enterprise-mcp-agent/run" \
  -H "Content-Type: application/json" \
  -d '{
    "user_request": "帮我查一下订单 10001 到哪了",
    "user_id": "u_10001",
    "role": "customer_service"
  }'
```

规则查询：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/enterprise-mcp-agent/run" \
  -H "Content-Type: application/json" \
  -d '{
    "user_request": "订单未发货可以退款吗？",
    "user_id": "u_10001",
    "role": "customer_service"
  }'
```

发起退款，第一次返回审批：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/enterprise-mcp-agent/run" \
  -H "Content-Type: application/json" \
  -d '{
    "user_request": "帮订单 10003 发起退款",
    "user_id": "admin_001",
    "role": "admin"
  }'
```

审批通过：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/enterprise-mcp-agent/approvals/approval_xxxxx/approve"
```

确认后继续执行：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/enterprise-mcp-agent/run" \
  -H "Content-Type: application/json" \
  -d '{
    "user_request": "帮订单 10003 发起退款",
    "user_id": "admin_001",
    "role": "admin",
    "confirmed_approval_id": "approval_xxxxx"
  }'
```

读取资源：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/enterprise-mcp-agent/resources/read?uri=policy://refund&role=customer_service"
```

渲染 Prompt：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/enterprise-mcp-agent/prompts/render" \
  -H "Content-Type: application/json" \
  -d '{
    "server_name": "kb-mcp-server",
    "prompt_name": "customer_service_reply",
    "arguments": {
      "question": "订单未发货可以退款吗？",
      "context": "订单未发货时，可以申请取消订单并退款。"
    }
  }'
```

查看 Trace：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/enterprise-mcp-agent/traces"
```

---

## 二十九、真实 MCP 接入方式
本项目的教学版使用本地 Gateway 和 Mock MCP Server，方便学员下载后直接跑。

生产环境可以替换成真实 MCP Client。

MCP Python SDK 的 Client 文档说明，Client 可以连接本地 stdio MCP Server，也可以直接使用 URL 连接 Streamable HTTP 服务；Client 的常见能力包括 `list_tools()`、`list_resources()`、`read_resource()`、`list_prompts()` 和 `get_prompt()`。

示例：

```python
from mcp import Client


async def load_remote_tools():
    client = Client("http://localhost:8000/mcp")

    async with client:
        tools = await client.list_tools()
        return tools
```

如果用 LangChain，可以使用 `langchain-mcp-adapters`。它的 `MultiServerMCPClient` 支持连接多个 MCP Server，并加载 LangChain 兼容的 tools、prompts、resources 和 server info。

示例：

```python
from langchain_mcp_adapters.client import MultiServerMCPClient


client = MultiServerMCPClient(
    {
        "order": {
            "transport": "streamable_http",
            "url": "http://localhost:8001/mcp",
        },
        "kb": {
            "transport": "streamable_http",
            "url": "http://localhost:8002/mcp",
        },
    }
)

tools = await client.get_tools()
```

---

## 三十、生产环境升级版架构
教学版：

```text
FastAPI
 ↓
EnterpriseMCPAgentService
 ↓
EnterpriseMCPGateway
 ↓
Local Domain MCP Servers
 ↓
Mock Systems
```

生产版：

```text
FastAPI / Web App
 ↓
Enterprise MCP Agent
 ↓
MCP Gateway
 ↓
MCP Client Pool
 ↓
Remote MCP Servers
 ├── order-mcp-server
 ├── crm-mcp-server
 ├── kb-mcp-server
 ├── database-mcp-server
 └── git-mcp-server
 ↓
Enterprise Systems
```

---

## 三十一、生产数据库表设计
### 1. MCP Server 注册表
```sql
CREATE TABLE enterprise_mcp_servers (
    id BIGSERIAL PRIMARY KEY,
    server_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    server_name VARCHAR(128) NOT NULL,
    description TEXT,
    transport VARCHAR(64) NOT NULL,
    endpoint TEXT,
    enabled BOOLEAN DEFAULT TRUE,
    auth_type VARCHAR(64),
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 2. MCP Tool 元数据表
```sql
CREATE TABLE enterprise_mcp_tools (
    id BIGSERIAL PRIMARY KEY,
    tool_id VARCHAR(128) NOT NULL UNIQUE,
    server_id VARCHAR(128) NOT NULL,
    tool_name VARCHAR(128) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    description TEXT,
    input_schema JSONB,
    risk_level VARCHAR(32) DEFAULT 'low',
    read_only BOOLEAN DEFAULT TRUE,
    required_roles JSONB,
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 3. Tool Call Trace 表
```sql
CREATE TABLE enterprise_mcp_tool_call_traces (
    id BIGSERIAL PRIMARY KEY,
    trace_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    role VARCHAR(64),
    user_request TEXT,
    intent VARCHAR(64),
    tool_full_name VARCHAR(255),
    arguments JSONB,
    risk_level VARCHAR(32),
    confirmed BOOLEAN DEFAULT FALSE,
    success BOOLEAN,
    result JSONB,
    error_message TEXT,
    latency_ms INT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 4. Approval 表
```sql
CREATE TABLE enterprise_mcp_approvals (
    id BIGSERIAL PRIMARY KEY,
    approval_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    role VARCHAR(64),
    tool_full_name VARCHAR(255) NOT NULL,
    arguments JSONB,
    reason TEXT,
    risk_level VARCHAR(32),
    status VARCHAR(32) NOT NULL,
    approved_by VARCHAR(128),
    approved_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 5. Resource 表
```sql
CREATE TABLE enterprise_mcp_resources (
    id BIGSERIAL PRIMARY KEY,
    resource_id VARCHAR(128) NOT NULL UNIQUE,
    server_id VARCHAR(128) NOT NULL,
    uri TEXT NOT NULL,
    title TEXT,
    description TEXT,
    mime_type VARCHAR(128),
    required_roles JSONB,
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 三十二、项目难点一：MCP Gateway 设计
面试可以这样讲：

```bash
这个项目的第一个难点是 MCP Gateway 的设计。

如果 Agent 直接连接多个 MCP Server，会导致工具发现、权限过滤、审批、日志和错误处理都分散在不同地方。所以我在中间加了一层 MCP Gateway，统一做 Server 注册、工具聚合、角色过滤、Tool Call 分发、高风险审批、Resource 读取、Prompt 渲染和 Trace 记录。

这样 Agent 层只需要和 Gateway 交互，不需要感知底层有多少个 MCP Server，也不需要关心每个 Server 的调用细节。
```

---

## 三十三、项目难点二：工具权限过滤
可以这样讲：

```text
工具发现不能把所有工具都暴露给模型。

比如 customer_service 角色可以查询订单、检索规则、查询客户资料，但不能直接发起退款。admin 角色才可以看到 refund_order 工具。Gateway 在 list_tools 阶段就会根据 role 做过滤，Agent Router 只能在当前角色可见工具中选择工具，这样可以减少越权调用风险。
```

---

## 三十四、项目难点三：高风险工具审批
可以这样讲：

```text
refund_order 这类工具不是只读查询，而是会改变业务状态，所以不能让 Agent 直接执行。

我在工具元数据中设计了 risk_level 和 read_only 字段。如果 Agent 选择了 high risk 工具，系统不会直接 call_tool，而是创建 approval，返回 waiting_approval。管理员确认后，Agent 再带 confirmed_approval_id 继续执行。这个流程可以扩展到发邮件、删文件、执行 SQL、部署服务等高风险操作。
```

MCP 授权规范强调，MCP 通过传输层授权让客户端代表资源拥有者访问受限 Server，同时也提醒 token 缓存或日志泄露会让攻击者以合法请求访问资源，因此生产环境必须认真处理授权和敏感信息保护。

---

## 三十五、项目难点四：工具结果转上下文
可以这样讲：

```text
MCP Tool 的原始返回不应该直接给用户。我把工具结果分成三层处理：第一层 raw result 用于日志和审计；第二层 context 用于 Agent 生成回答；第三层 final_answer 是用户可读的自然语言结果。

比如订单查询返回的是结构化 JSON，用户不一定看得懂。ContextBuilder 会把 status、amount、logistics、can_refund 转成口语化回答。
```

==MCP 工具结果支持结构化内容和多种内容类型；如果工具执行失败，也建议以工具结果的错误信息表达，这样模型或 Agent 有机会看到错误并修正。==

---

## 三十六、项目难点五：Resource 和 Prompt 复用
可以这样讲：

```bash
项目里不只用了 tools，还用了 resources 和 prompts。比如退款规则通过 policy://refund 作为 Resource 暴露，客服回复模板通过 customer_service_reply Prompt 暴露。Agent 在回答规则类问题时，可以先调用 search_policy，再读取 policy://refund，并用 Prompt 模板生成标准客服回复。

这样企业内部话术和规则不需要散落在每个 Agent 项目里，而是通过 MCP Server 统一维护。
```

MCP Python SDK 官方文档说明，SDK 可以构建暴露 tools、resources 和 prompts 的 MCP Server，并支持 stdio、Streamable HTTP 和 SSE 等传输方式。

---

## 三十七、项目亮点总结

> [!success] 复盘要点
> 复盘时重点看这一节。

可以包装成 10 个亮点：

```bash
1. MCP Gateway 统一工具接入
2. 多业务域 MCP Server 拆分
3. MCP Tool Discovery 动态发现
4. Role-based Tool Filtering 权限过滤
5. Agent Intent Router 工具选择
6. High Risk Tool Approval 高风险审批
7. Resource Read 企业规则读取
8. Prompt Render 标准话术复用
9. Tool Call Trace 可观测
10. FastAPI 服务化接口
```

---

## 三十八、简历项目描述
可以直接写到简历里：

```bash
企业 MCP Agent｜Python + FastAPI + MCP + LangChain / LangGraph

项目背景：
企业级 AI Agent 在接入订单、CRM、知识库、数据库等内部系统时，容易出现工具接入重复、权限控制分散、高风险操作不可控、调用链路不可追踪等问题。因此设计并实现企业 MCP Agent，通过 MCP Gateway 统一管理多个业务 MCP Server，为 Agent 提供标准化、可治理的企业工具调用能力。

核心职责：
1. 设计企业 MCP Agent 整体架构，将系统拆分为 Agent、IntentRouter、MCPGateway、Domain MCP Servers、ContextBuilder、ApprovalWorkflow 和 TraceLogger。
2. 实现 order-mcp-server、crm-mcp-server、kb-mcp-server 三类业务域 MCP Server，分别暴露订单查询、退款、客户画像、企业规则检索、Resource 和 Prompt 模板。
3. 设计 MCP Gateway，支持 Server 注册、工具聚合、按 role 过滤工具、统一 call_tool、read_resource、render_prompt 和 trace 记录。
4. 设计 EnterpriseMCPTool 元数据模型，包含 full_name、description、input_schema、risk_level、read_only、required_roles 等字段，保证工具可发现、可描述、可治理。
5. 实现 Agent Intent Router，根据用户请求自动选择 MCP 工具，如 query_order_status、search_policy、query_customer_profile、refund_order。
6. 针对 refund_order 等高风险写操作，实现 waiting_approval、approve、reject 和 confirmed_approval_id 流程，避免 Agent 直接执行危险操作。
7. 实现 Resource 和 Prompt 能力，支持读取 policy://refund、policy://logistics 等企业规则资源，并渲染 customer_service_reply 等标准客服回复模板。
8. 通过 FastAPI 暴露 servers、tools、run、resources、prompts、approvals、traces 等接口，支持前端展示工具列表、审批弹窗和调用链路。
```

---

## 三十九、简历亮点短版
```bash
基于 FastAPI + MCP 思路实现企业 MCP Agent，支持 MCP Server 注册、MCP Gateway 工具聚合、角色权限过滤、Agent 意图路由、高风险工具审批、Resource 读取、Prompt 模板渲染和 Tool Call Trace。系统将订单、CRM、知识库等企业能力拆分为独立 MCP Server，通过 Gateway 对 Agent 暴露统一工具接入层，解决企业 Agent 调用内部系统时重复适配、权限分散和审计不足的问题。
```

---

## 四十、面试回答：项目整体怎么讲
```text
我做的企业 MCP Agent 是一个企业工具接入型 Agent 项目。

它的核心目标是让 Agent 不直接耦合订单、CRM、知识库这些内部系统，而是通过 MCP Gateway 统一发现和调用 MCP Server 暴露的工具。

项目里我把企业能力拆成三个 MCP Server：order-mcp-server 负责订单查询和退款，crm-mcp-server 负责客户画像，kb-mcp-server 负责企业规则检索、资源读取和 Prompt 模板。

Agent 运行时先根据当前用户角色从 Gateway 获取可用工具，再根据用户问题做意图识别和工具路由。普通只读工具直接调用，高风险工具，比如退款，会先进入 approval 流程，审批通过后才继续执行。最后通过 ContextBuilder 把工具结果转成用户能理解的回答，并记录完整 Trace。
```

---

## 四十一、面试回答：为什么需要 MCP Gateway
```text
MCP Gateway 是企业工程里的治理层。

如果 Agent 直接连接多个 MCP Server，那么工具发现、权限过滤、审批、日志、错误处理都要在 Agent 里处理，代码会越来越乱。

我加 Gateway 的目的，是把多个 MCP Server 的工具统一聚合起来，然后按 role 过滤可见工具，统一处理 call_tool、read_resource、render_prompt、高风险审批和 trace 记录。这样 Agent 只需要跟 Gateway 交互，底层 MCP Server 可以独立演进。
```

---

## 四十二、面试回答：工具权限怎么设计
```text
我会在 MCP Tool 元数据上设计 required_roles、risk_level 和 read_only 字段。

比如 query_order_status 是低风险只读工具，customer_service 和 admin 都可以调用；refund_order 是高风险写操作，只允许 admin 角色看到和调用。Gateway 在 list_tools 阶段就根据 role 做过滤，Agent Router 只能在当前可见工具里选择，避免模型选择无权限工具。

同时 Server 层也会再次校验权限，不能只靠前端或 prompt。
```

---

## 四十三、面试回答：高风险工具怎么处理
```text
高风险 MCP 工具不能直接执行。

我会在工具元数据中把 refund_order、send_email、delete_file、run_sql_write 这类工具标记为 high risk。Agent 选择到这类工具时，Gateway 不会直接 call_tool，而是创建 approval，返回 waiting_approval 给前端。

用户或管理员确认后，系统再带 confirmed_approval_id 继续执行。整个过程会记录 approval_id、操作人、参数、审批状态、执行结果和 trace，保证可审计、可追踪。
```

---

## 四十四、面试回答：Resource 和 Prompt 怎么用
```text
MCP 不只有 tools，还有 resources 和 prompts。

在项目里，kb-mcp-server 暴露了 policy://refund、policy://logistics 这类资源，用来读取企业规则文档。同时它还暴露 customer_service_reply 这种 Prompt 模板，用来统一客服回复口径。

比如用户问“订单未发货可以退款吗”，Agent 会调用 search_policy 工具检索规则，也可以读取 policy://refund 资源，再把用户问题和规则内容填进 customer_service_reply Prompt，生成更稳定的业务回复。
```

---

## 四十五、面试回答：项目难点是什么
```text
这个项目的难点主要有三个。

第一是工具治理。企业里 MCP Server 很多，工具也很多，所以需要 Gateway 做工具聚合、权限过滤、版本管理和 trace。

第二是安全。Agent 不能随便执行高风险操作，所以需要 risk_level、required_roles、approval 和 audit log。

第三是上下文处理。MCP Tool 的原始结果不一定适合直接给用户，所以要通过 ContextBuilder 把结构化结果转成用户可读回答，同时保留 raw result 作为审计日志。
```

---

## 四十六、生产环境还要补什么
```text
1. 接真实 MCP Python SDK Client
2. 接 Streamable HTTP MCP Server
3. 接企业 OAuth / SSO
4. Server 注册持久化
5. Tool 列表缓存和刷新
6. Tool 版本管理
7. Approval 数据库存储
8. Trace 数据库存储
9. 高风险操作回滚机制
10. Prometheus / OpenTelemetry 监控
11. LangGraph HITL 持久化中断
12. 前端工具列表和审批弹窗
```

---

## 四十七、前端页面设计
企业 MCP Agent 前端可以做这些页面：

```bash
1. Agent 对话页面
2. MCP Server 管理页面
3. MCP Tool 列表页面
4. Tool 参数 Schema 展示页面
5. Resource 浏览页面
6. Prompt 模板页面
7. Tool Call Trace 面板
8. Approval 审批列表
9. 高风险工具确认弹窗
10. MCP Server 健康检查页面
```

高风险确认弹窗字段：

```text
工具名称
所属 Server
工具描述
参数
风险等级
操作影响
申请人
确认按钮
拒绝按钮
```

---

## 四十八、常见错误一：Agent 直接接企业系统

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
Agent -> OrderAPI
Agent -> CRMApi
Agent -> KBApi
```

正确：

```text
Agent -> MCP Gateway -> MCP Server -> Enterprise System
```

---

## 四十九、常见错误二：不做工具发现过滤
错误：

```text
所有用户都能看到所有 MCP Tools。
```

正确：

```text
list_tools 时按 tenant_id、user_id、role 过滤。
```

---

## 五十、常见错误三：没有 full_name
错误：

```text
工具只叫 search。
```

正确：

```text
kb-mcp-server.search_policy
order-mcp-server.query_order_status
```

---

## 五十一、常见错误四：高风险工具只靠 Prompt 控制

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
Prompt 里写“不要随便退款”。
```

正确：

```text
服务端 risk_level + role + approval + audit。
```

---

## 五十二、常见错误五：Trace 不完整
错误：

```text
只记录最终回答。
```

正确：

```text
记录请求、意图、工具、参数、风险、审批、结果、错误、耗时。
```

---

## 五十三、本章完整复习
这一章我们完成了：

```bash
1. 理解企业 MCP Agent 项目定位
2. 理解为什么需要 MCP Gateway
3. 设计企业 MCP Agent 整体架构
4. 定义 EnterpriseMCPIntent
5. 定义 EnterpriseMCPRunStatus
6. 定义 MCPRiskLevel
7. 定义 EnterpriseMCPTool
8. 定义 EnterpriseMCPResource
9. 定义 EnterpriseMCPPrompt
10. 定义 EnterpriseMCPServer
11. 定义 EnterpriseMCPToolSelection
12. 定义 EnterpriseMCPToolResult
13. 定义 EnterpriseMCPApproval
14. 定义 EnterpriseMCPTrace
15. 定义 EnterpriseMCPAgentRequest
16. 定义 EnterpriseMCPAgentResult
17. 实现 MockOrderSystem
18. 实现 MockCRMSystem
19. 实现 MockKnowledgeBaseSystem
20. 实现 OrderMCPServer
21. 实现 CRMMCPServer
22. 实现 KnowledgeBaseMCPServer
23. 实现 EnterpriseMCPGateway
24. 实现 Server 注册
25. 实现工具发现
26. 实现角色权限过滤
27. 实现统一 call_tool
28. 实现 Approval 流程
29. 实现 Resource 读取
30. 实现 Prompt 渲染
31. 实现 Gateway Trace
32. 实现 EnterpriseMCPIntentRouter
33. 实现 EnterpriseMCPContextBuilder
34. 实现 EnterpriseMCPAgent
35. 实现 EnterpriseMCPAgentService
36. 跑通 Gateway Discovery
37. 跑通订单查询
38. 跑通规则查询
39. 跑通客户查询
40. 跑通退款审批
41. 跑通 Resources + Prompts
42. 跑通完整流程
43. 实现 FastAPI Router
44. 设计生产数据库表
45. 总结项目难点
46. 准备简历项目描述
47. 准备面试回答话术
48. 总结常见错误
```

---

## 五十四、课后任务一：跑通 Gateway Discovery
要求：

```text
1. 运行 scripts/test_mcp55_01_gateway_discovery.py
2. 查看注册了几个 MCP Server
3. 查看 customer_service 可见工具
4. 查看 admin 可见工具
5. 确认 refund_order 只对 admin 可见
```

---

## 五十五、课后任务二：跑通订单查询
要求：

```text
1. 运行 scripts/test_mcp55_02_order_query.py
2. 查看 intent
3. 查看 selected_tool
4. 查看 final_answer
5. 查看 traces
```

---

## 五十六、课后任务三：跑通规则查询
要求：

```bash
1. 运行 scripts/test_mcp55_03_policy_reply.py
2. 查看 search_policy 结果
3. 查看 Prompt 预览
4. 思考 Resource 和 Prompt 如何提升回答稳定性
```

---

## 五十七、课后任务四：跑通客户查询
要求：

```text
1. 运行 scripts/test_mcp55_04_customer_query.py
2. 查看 CRM 工具结果
3. 查看客户等级
4. 查看客户标签
5. 思考客户信息为什么要做权限控制
```

---

## 五十八、课后任务五：跑通退款审批
要求：

```text
1. 运行 scripts/test_mcp55_05_refund_approval.py
2. 第一次返回 waiting_approval
3. 获取 approval_id
4. approve 后再次执行
5. 查看 refund_order 结果
```

---

## 五十九、课后任务六：跑通 Resources + Prompts
要求：

```text
1. 运行 scripts/test_mcp55_06_resources_prompts.py
2. 查看 policy://refund
3. 查看 customer_service_reply Prompt
4. 修改 Prompt 模板
5. 观察生成结果变化
```

---

## 六十、课后任务七：跑通完整流程
要求：

```text
1. 运行 scripts/test_mcp55_07_full_flow.py
2. 查看四类问题处理流程
3. 查看 Gateway traces
4. 说明 Agent、Gateway、MCP Server 各自职责
```

---

## 六十一、课后任务八：新增 Ticket MCP Server
要求：

```text
1. 新增 TicketMCPServer
2. 暴露 create_ticket 工具
3. 暴露 ticket://{ticket_id} resource
4. 暴露 ticket_summary prompt
5. Gateway 注册 TicketMCPServer
6. Agent 支持“创建工单”意图
```

---

## 六十二、课后任务九：接入真实 MCP Client
要求：

```text
1. 用 MCP Python SDK Client 连接真实 MCP Server
2. 替换本地 DomainMCPServer
3. list_tools 映射成 EnterpriseMCPTool
4. call_tool 映射成 EnterpriseMCPToolResult
5. 保持 Agent 层代码不变
```

---

## 六十三、课后任务十：LangGraph HITL 改造
要求：

```text
1. 把 EnterpriseMCPAgent 拆成 LangGraph 节点
2. select_tool 节点选择工具
3. need_approval 路由判断风险
4. high risk 触发 interrupt
5. Command(resume=...) 后继续 call_tool
```

---

## 六十四、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 55 章我们就讲完了。

这一章我们完成了 MCP 阶段的大项目：

## 企业 MCP Agent
这个项目把第 52～54 章全部串起来：

```text
MCP 到底解决什么问题
MCP Server 开发
Agent + MCP
```

最终形成了一套企业级工具调用架构：

```text
用户请求
 ↓
Enterprise MCP Agent
 ↓
Intent Router
 ↓
MCP Gateway
 ↓
Domain MCP Servers
 ↓
企业系统
```

我们实现了：

```bash
order-mcp-server
crm-mcp-server
kb-mcp-server
MCP Gateway
Tool Discovery
Role-based Tool Filtering
High Risk Approval
Resource Read
Prompt Render
Tool Call Trace
FastAPI Router
```

面试里你不要只说：

```text
我接了几个工具。
```

要说：

```text
我设计了企业级 MCP 工具治理体系，通过 MCP Gateway 统一管理多个业务 MCP Server，支持工具发现、权限过滤、高风险审批、资源读取、Prompt 模板和调用 Trace，解决企业 Agent 调用内部系统时重复适配、权限分散和不可审计的问题。
```

这才是项目五的价值。

---



---

> [!success] 一句话带走
> ==企业级 MCP 落地的关键不是协议，而是网关这一层把治理补齐。==

> [!quote] 关于本文档
> 由原始讲义 `第 55 章｜项目五：企业 MCP Agent.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
