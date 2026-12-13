---
title: "第 52 章｜MCP 到底解决什么问题"
chapter: "52"
source: "第 52 章｜MCP 到底解决什么问题.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - mcp
  - 协议
  - 工具生态
---

# 第 52 章｜MCP 到底解决什么问题

> [!abstract] 本章重点
>
> - ==没有 MCP 时是 N×M 集成问题== — 每个 Agent 都要为每个业务系统写一遍适配。
> - ==MCP 是模型与工具之间的统一协议== — 把「怎么接工具」从各家私有实现变成一份标准。
> - ==三大核心能力：Tools / Resources / Prompts== — 能调函数、能读资料、能复用提示模板。
> - ==MCP ≠ Tool Calling、≠ API、≠ RAG== — 它是协议层，不负责模型决策，也不负责语义检索。

> [!note] 大白话
>
> - **MCP**：Model Context Protocol，相当于 AI 工具界的统一插头。
> - **N×M 问题**：N 个应用接 M 个系统，本来要写 N×M 套适配，统一协议后变成 N+M。

> [!info] 导航与来源
> - 原始讲义：[[第 52 章｜MCP 到底解决什么问题|打开原始讲义]]
> - [[第 51 章｜项目四：Deep Research Agent|上一章｜第 51 章]]
> - [[第 53 章｜MCP Server 开发|下一章｜第 53 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#第八阶段：MCP 企业工具生态]]
- [[#二、本章一句话结论]]
- [[#三、先说一个真实问题]]
- [[#四、没有 MCP 时的问题]]
- [[#五、MCP 到底是什么]]
- [[#六、MCP 不是什么]]
- [[#七、MCP 的核心架构]]
- [[#八、MCP 的三大核心能力]]
- [[#九、MCP 和 Tool Calling 的关系]]
- [[#十、MCP 和 API 的关系]]
- [[#十一、MCP 和 RAG 的关系]]
- [[#十二、MCP 和 LangChain 的关系]]
- [[#十三、MCP 和 LangGraph 的关系]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

前面我们已经完成：

```text
第七阶段：DeepAgents 深度智能体

第 46 章｜为什么需要 DeepAgents
第 47 章｜DeepAgents 核心架构
第 48 章｜DeepAgents Planning
第 49 章｜DeepAgents Sub-Agent
第 50 章｜DeepAgents Context 管理
第 51 章｜项目四：Deep Research Agent
```

从这一章开始，我们进入新阶段：

## 第八阶段：MCP 企业工具生态
这一阶段包含：

```text
第 52 章｜MCP 到底解决什么问题
第 53 章｜MCP Server 开发
第 54 章｜Agent + MCP
第 55 章｜项目五：企业 MCP Agent
```

前面我们已经做过：

```text
Tool Calling
LangChain Tool
LangGraph Agent
DeepAgents
企业知识库 RAG
Deep Research Agent
```

那为什么还要讲 MCP？

因为企业里还有一个非常现实的问题：

```text
Agent 怎么标准化、安全、可复用地连接企业内部工具、数据和系统？
```

==这就是 MCP 要解决的问题。==

Anthropic 在发布 MCP 时把它描述为一个开放标准，用来把 AI 助手连接到数据所在的系统，包括内容仓库、业务工具和开发环境。

---

## 二、本章一句话结论
一句话：

```text
MCP 解决的是 AI Agent 连接外部工具和数据源时缺少统一协议的问题。
```

再口语一点：

```text
没有 MCP 时，每个 Agent、每个模型、每个平台都要单独适配一堆工具；
有了 MCP 后，工具可以按统一协议暴露，Agent 客户端可以按统一方式发现、调用和使用这些工具。
```

官方文档里有一个很形象的类比：就像 USB-C 为设备和外设提供标准连接方式一样，MCP 为 AI 模型连接不同数据源和工具提供标准方式。

---

## 三、先说一个真实问题
假设你现在做了一个企业 AI Agent 平台。

它要接：

```text
1. 企业知识库
2. 订单系统
3. CRM 系统
4. OA 审批系统
5. GitLab
6. Jira
7. 飞书 / 钉钉 / Slack
8. 数据库
9. 文件系统
10. 内部报表平台
```

如果没有统一协议，你很可能会这样写：

```text
ChatGPT 工具适配一套
Claude 工具适配一套
Cursor 工具适配一套
自研 Agent 工具适配一套
LangChain 工具适配一套
LangGraph 工具适配一套
DeepAgents 工具适配一套
```

最后变成：

```text
每个平台一套工具定义
每个工具一套参数格式
每个系统一套鉴权方式
每个 Agent 一套调用逻辑
```

工程复杂度会越来越高。

---

### 【重点内容】
==大家要记住，Tool Calling 本身不是问题。==

问题是：

```text
每个平台的 Tool Calling 方式不一样。
```

比如 OpenAI 有自己的 tool schema。

Claude 有自己的工具接入方式。

LangChain 有自己的 Tool 抽象。

Cursor、Claude Desktop、IDE、企业内部 Agent 平台，也都有自己的集成方式。

如果每接一个系统都要重新适配一次，那企业 Agent 平台后面会非常难维护。

MCP 的出现，就是想把这个连接方式标准化。

---

## 四、没有 MCP 时的问题
### 问题一：工具重复开发
同一个“查订单工具”，可能要写多遍：

```text
OpenAI 版本
Claude 版本
LangChain 版本
LangGraph 版本
企业自研平台版本
```

这会导致：

```text
重复开发
重复测试
重复维护
接口不一致
权限不一致
```

---

### 问题二：工具发现不统一
Agent 怎么知道有哪些工具？

没有 MCP 时，通常是开发者手写：

```python
tools = [
    query_order,
    search_kb,
    create_ticket,
]
```

如果企业有 100 个工具，手写维护会非常痛苦。

MCP Server 可以标准化暴露工具列表、资源列表和提示词模板，Server Features 包括 tools、resources、prompts。

---

### 问题三：工具描述不统一
Agent 调工具，需要知道：

```text
工具叫什么
工具能做什么
参数有哪些
哪些参数必填
是否危险
返回什么
```

如果每个平台描述方式不同，模型就很难稳定调用。

---

### 问题四：权限和安全分散
比如发邮件、删文件、执行命令、修改数据库，都属于高风险操作。

没有统一协议时，权限可能散落在：

```text
Agent 代码里
Tool wrapper 里
后端接口里
前端确认逻辑里
网关里
```

这会导致安全边界不清楚。

---

### 问题五：资源读取没有统一方式
Agent 不只需要调用工具，还需要读取资源。

比如：

```text
读取文件
读取 Git 仓库
读取数据库 schema
读取日志
读取文档
读取配置
```

MCP 中除了 tools，还有 resources 和 prompts。Resources 更偏上下文数据，Prompts 更偏可复用提示模板。

---

### 问题六：生态不互通
你写了一个企业知识库工具。

如果它只适配你自己的 Agent 平台，别人用不了。

如果它是 MCP Server，那么理论上支持 MCP 的 Host 都可以连接它。

---

## 五、MCP 到底是什么
MCP 全称：

```text
Model Context Protocol
```

可以理解成：

```text
一套让 AI 应用标准化连接工具、资源和提示词的开放协议。
```

它不是一个模型。

也不是一个 Agent 框架。

也不是 RAG。

它是一个协议。

---

### 【实操】
```text
MCP = AI 应用连接外部能力的标准协议

它标准化三类东西：

1. Tools
   可执行动作

2. Resources
   可读取上下文数据

3. Prompts
   可复用提示词模板
```

MCP 规范中的架构说明：MCP 采用 client-host-server 架构，Server 通过 MCP primitives 暴露 resources、tools 和 prompts，并声明 capability。

---

## 六、MCP 不是什么
### 1. MCP 不是大模型
MCP 不负责生成答案。

生成答案还是 LLM 的事。

---

### 2. MCP 不是 Agent
MCP 不负责任务规划、推理、记忆、子 Agent 协作。

这些仍然是 Agent 框架或应用层的事。

---

### 3. MCP 不是 RAG
RAG 是检索增强生成。

MCP 可以暴露一个 RAG 检索工具，但 MCP 本身不是 RAG。

---

### 4. MCP 不是 LangChain 替代品
LangChain 是应用开发框架。

MCP 是工具和上下文连接协议。

它们可以组合。

---

### 5. MCP 不是简单 HTTP API
普通 HTTP API 是服务接口。

MCP 是面向 AI 应用的工具、资源、提示词协议。

它不仅定义怎么调用，还定义怎么发现、怎么描述、怎么返回、怎么通信。

MCP 的基础协议消息使用 JSON-RPC 2.0。

---

## 七、MCP 的核心架构

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

==MCP 里有三个核心角色：==

```text
Host
Client
Server
```

---

### 1. Host
Host 是用户直接使用的 AI 应用。

比如：

```text
Claude Desktop
Cursor
VS Code 插件
企业 Agent 平台
Deep Research Agent
自研 AI 助手
```

Host 负责：

```text
承载用户界面
管理模型交互
管理 MCP Client
控制用户授权
展示工具结果
```

---

### 2. Client
Client 是 Host 里负责连接 MCP Server 的组件。

可以理解成：

```text
Host 和 Server 之间的连接器。
```

它负责：

```text
连接 MCP Server
初始化会话
获取 tools / resources / prompts
发送 tools/call
读取 resources
处理响应
```

---

### 3. Server
Server 是能力提供方。

比如：

```text
Git MCP Server
Filesystem MCP Server
Database MCP Server
企业知识库 MCP Server
订单系统 MCP Server
Jira MCP Server
CRM MCP Server
```

Server 负责暴露：

```text
Tools
Resources
Prompts
```

---

### 架构图
```text
用户
 ↓
Host：企业 AI Agent 平台
 ↓
MCP Client
 ↓
MCP Server：订单系统
MCP Server：知识库
MCP Server：GitLab
MCP Server：数据库
```

---

### 【重点内容】
大家不要把 Host、Client、Server 搞混。

可以这样记：

```text
Host 是用户看到的 AI 应用。
Client 是 Host 里面的连接器。
Server 是企业工具和数据的提供方。
```

比如 Cursor 里面接一个 GitHub MCP Server。

Cursor 是 Host。

Cursor 里面的 MCP 连接模块是 Client。

GitHub MCP Server 是 Server。

---

## 八、MCP 的三大核心能力

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

### 1. Tools
Tools 是可执行动作。

比如：

```text
query_order
create_ticket
send_email
run_sql
search_kb
deploy_service
```

适合：

```text
查询
创建
修改
执行
触发流程
```

---

### 2. Resources
Resources 是可读取上下文。

比如：

```text
file://README.md
git://commit-history
db://schema/users
kb://document/123
log://service/order-api
```

适合：

```text
文档内容
配置文件
代码仓库
数据库 schema
日志
知识库文档
```

---

### 3. Prompts
Prompts 是可复用提示模板。

比如：

```text
代码 Review 模板
日报生成模板
SQL 分析模板
故障排查模板
项目总结模板
```

适合：

```text
把企业内部固定工作流沉淀成标准 prompt
```

MCP Server 的基础能力包括 tools、resources 和 prompts；Client 也可以提供 sampling 和 roots 等能力。

---

## 九、MCP 和 Tool Calling 的关系
很多同学会问：

```text
老师，有了 Tool Calling，为什么还要 MCP？
```

答案是：

```text
Tool Calling 是模型调用工具的能力；
MCP 是工具如何被标准化暴露、发现和连接的协议。
```

---

### 对比表
| 对比项 | Tool Calling | MCP |
| --- | --- | --- |
| 关注点 | 模型如何决定调用工具 | 工具如何标准化暴露给 AI 应用 |
| 位置 | 模型/Agent 内部能力 | 外部连接协议 |
| 是否标准化工具发现 | 通常没有 | 有 |
| 是否包含 Resources | 通常不包含 | 包含 |
| 是否包含 Prompts | 通常不包含 | 包含 |
| 是否跨 Host 复用 | 较弱 | 更强 |
| 典型问题 | 让模型调哪个函数 | 让不同 AI 应用接同一批工具 |


---

### 【重点内容】
一句话：

```text
Tool Calling 解决“模型怎么调工具”；
MCP 解决“工具怎么接入模型应用生态”。
```

比如你有一个订单查询能力。

Tool Calling 关注的是：

```text
模型什么时候调用 query_order，传什么参数。
```

MCP 关注的是：

```text
订单系统如何把 query_order 这个能力按统一协议暴露出去，让不同 AI Host 都能发现和调用。
```

---

## 十、MCP 和 API 的关系
MCP Server 底层通常还是会调用 API。

比如：

```http
MCP Tool: query_order
 ↓
调用企业内部 HTTP API
 ↓
GET /orders/{order_id}
```

==所以 MCP 不是替代 API。==

它是 API 面向 AI Agent 的标准包装层。

---

### 【实操】
```text
传统 API：
前端 / 后端程序直接调用

MCP Server：
把 API 包装成 AI 可发现、可描述、可调用的工具
```

---

## 十一、MCP 和 RAG 的关系
RAG 可以通过 MCP 暴露。

比如：

```text
MCP Tool:
search_enterprise_knowledge_base(query)

MCP Resource:
kb://document/employee_handbook

MCP Prompt:
企业知识库问答 Prompt
```

也就是说：

```text
MCP 可以把 RAG 能力变成标准工具和资源。
```

RAG 解决资料检索。

MCP 解决这个检索能力怎么接入不同 Agent。

---

## 十二、MCP 和 LangChain 的关系
LangChain 可以作为 Agent 应用层。

MCP 可以作为工具接入层。

```text
LangChain Agent
 ↓
MCP Client
 ↓
MCP Server
 ↓
企业系统
```

LangChain 负责：

```text
模型
Prompt
Agent Loop
Tool Selection
Chain
Memory
```

MCP 负责：

```text
工具发现
工具描述
资源读取
标准通信
跨 Host 复用
```

---

## 十三、MCP 和 LangGraph 的关系
LangGraph 负责：

```text
状态图
节点
边
条件路由
checkpoint
HITL
多 Agent 编排
```

MCP 负责：

```text
外部工具和数据如何标准接入
```

结合方式：

```text
LangGraph Node
 ↓
MCP Tool Client
 ↓
MCP Server
 ↓
企业系统
```

比如：

```text
订单查询节点 -> 调 MCP 订单 Server
知识库检索节点 -> 调 MCP 知识库 Server
Git 分析节点 -> 调 MCP Git Server
```

---

## 十四、MCP 和 DeepAgents 的关系
DeepAgents 负责复杂任务执行：

```text
Planning
Todo
Workspace
Sub-Agent
Context 管理
Deep Research
```

MCP 负责外部能力接入：

```text
Tools
Resources
Prompts
```

组合方式：

```text
Deep Research Agent
 ↓
Research Sub-Agent
 ↓
MCP Client
 ↓
Search MCP Server / KB MCP Server / Git MCP Server
```

DeepAgents 可以把 MCP Server 暴露出来的 tools 当成自己的工具使用。

---

## 十五、MCP 解决企业 Agent 的 8 个问题
### 1. 工具接入标准化
不用每个平台单独写一套工具协议。

---

### 2. 工具可发现
Client 可以获取 Server 提供的工具列表。

---

### 3. 工具描述统一
工具名称、描述、参数 schema、返回结果有统一结构。

---

### 4. 资源访问统一
文件、文档、代码、日志、数据库 schema 可以作为 resources 暴露。

---

### 5. Prompt 模板复用
企业内部常用工作流可以封装成 prompts。

---

### 6. 跨 Host 复用
同一个 MCP Server 可以被多个支持 MCP 的 AI 应用连接。

---

### 7. 工程边界清晰
Agent 应用层和企业系统集成层分离。

---

### 8. 安全治理更集中
工具权限、资源权限、审计、敏感操作确认可以集中在 MCP Server 或网关层设计。

---

## 十六、企业里 MCP 的典型场景
```text
1. 企业知识库 MCP Server
2. GitLab / GitHub MCP Server
3. Jira / 禅道 MCP Server
4. 数据库查询 MCP Server
5. 日志查询 MCP Server
6. CRM MCP Server
7. 订单系统 MCP Server
8. OA 审批 MCP Server
9. 文件系统 MCP Server
10. BI 报表 MCP Server
```

---

### 【重点内容】
如果你做企业级 AI Agent 平台，MCP 非常重要。

因为企业不是只有一个工具。

企业有很多内部系统。

MCP 的价值不是让模型更聪明。

它的价值是让模型应用更容易接入企业系统。

---

## 十七、本章代码目标
这一章我们写一个教学版 MCP Intro 模块。

目标不是完全实现 MCP 官方协议。

目标是让学员理解：

```text
1. 没有 MCP 时工具怎么乱
2. MCP Server 怎么暴露 tools/resources/prompts
3. MCP Client 怎么发现工具
4. Host 怎么通过 Client 调 Server
5. 企业系统怎么包装成 MCP Server
```

---

## 十八、本章项目结构
新增目录：

```text
ai-agent-course/
├── app/
│   ├── mcp_intro/
│   │   ├── __init__.py
│   │   ├── schemas.py
│   │   ├── legacy_tools.py
│   │   ├── mcp_server.py
│   │   ├── mcp_client.py
│   │   ├── mcp_host.py
│   │   ├── service.py
│   │   ├── demo_01_without_mcp.py
│   │   ├── demo_02_mcp_server_tools.py
│   │   ├── demo_03_mcp_client_call.py
│   │   ├── demo_04_resources_prompts.py
│   │   └── demo_05_host_agent_flow.py
│   │
│   ├── api/
│   │   └── v1/
│   │       └── mcp_intro.py
│
├── scripts/
│   ├── test_mcp52_01_without_mcp.py
│   ├── test_mcp52_02_mcp_server_tools.py
│   ├── test_mcp52_03_mcp_client_call.py
│   ├── test_mcp52_04_resources_prompts.py
│   └── test_mcp52_05_host_agent_flow.py
```

---

## 十九、创建目录和文件
执行：

```bash
mkdir -p app/mcp_intro

touch app/mcp_intro/__init__.py
touch app/mcp_intro/schemas.py
touch app/mcp_intro/legacy_tools.py
touch app/mcp_intro/mcp_server.py
touch app/mcp_intro/mcp_client.py
touch app/mcp_intro/mcp_host.py
touch app/mcp_intro/service.py
touch app/mcp_intro/demo_01_without_mcp.py
touch app/mcp_intro/demo_02_mcp_server_tools.py
touch app/mcp_intro/demo_03_mcp_client_call.py
touch app/mcp_intro/demo_04_resources_prompts.py
touch app/mcp_intro/demo_05_host_agent_flow.py

touch app/api/v1/mcp_intro.py

touch scripts/test_mcp52_01_without_mcp.py
touch scripts/test_mcp52_02_mcp_server_tools.py
touch scripts/test_mcp52_03_mcp_client_call.py
touch scripts/test_mcp52_04_resources_prompts.py
touch scripts/test_mcp52_05_host_agent_flow.py
```

---

## 二十、定义 MCP 教学版 Schema
打开：

```text
app/mcp_intro/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Callable


class MCPPrimitiveType(str, Enum):
    TOOL = "tool"
    RESOURCE = "resource"
    PROMPT = "prompt"


@dataclass
class MCPTool:
    name: str
    description: str
    input_schema: dict[str, Any]
    func: Callable[..., Any]
    read_only: bool = True
    dangerous: bool = False


@dataclass
class MCPResource:
    uri: str
    name: str
    description: str
    mime_type: str
    content: str


@dataclass
class MCPPrompt:
    name: str
    description: str
    arguments: list[str]
    template: str


@dataclass
class MCPToolCall:
    name: str
    arguments: dict[str, Any]


@dataclass
class MCPToolResult:
    name: str
    success: bool
    result: Any = None
    error_message: str | None = None


@dataclass
class MCPServerInfo:
    name: str
    version: str
    description: str
    capabilities: list[MCPPrimitiveType] = field(default_factory=list)


@dataclass
class MCPServerManifest:
    server: MCPServerInfo
    tools: list[dict[str, Any]]
    resources: list[dict[str, Any]]
    prompts: list[dict[str, Any]]


@dataclass
class MCPHostRunResult:
    user_request: str
    selected_tool: str | None
    tool_result: MCPToolResult | None
    final_answer: str
    trace: list[str] = field(default_factory=list)
```

---

### 【重点内容】
这里我们做的是教学版 MCP，不是完整官方 SDK。

==核心是让学员理解三个对象：==

```text
MCPTool：
标准化工具

MCPResource：
标准化资源

MCPPrompt：
标准化提示词模板
```

这三个东西就是 MCP Server 对外暴露能力的核心。

---

## 二十一、没有 MCP 的旧式工具写法
打开：

```text
app/mcp_intro/legacy_tools.py
```

写入：

```python
class LegacyOrderApi:
    def get_order(self, order_id: str) -> dict:
        return {
            "order_id": order_id,
            "status": "shipped",
            "logistics": "顺丰快递，运输中",
        }


class LegacyKnowledgeBaseApi:
    def search_docs(self, keyword: str) -> list[dict]:
        return [
            {
                "title": "退款规则",
                "content": "订单未发货可以申请退款，已发货需要走售后流程。",
            },
            {
                "title": "物流规则",
                "content": "物流超过 7 天未更新，可以联系人工客服排查。",
            },
        ]


class LegacyCrmApi:
    def get_customer(self, mobile: str) -> dict:
        return {
            "mobile": mobile,
            "level": "VIP",
            "tags": ["高价值客户", "售后敏感"],
        }


def openai_tool_adapter_for_order(order_id: str) -> str:
    api = LegacyOrderApi()
    return str(api.get_order(order_id))


def claude_tool_adapter_for_order(params: dict) -> str:
    api = LegacyOrderApi()
    return str(api.get_order(params["order_id"]))


def langchain_tool_adapter_for_order(order_id: str) -> str:
    api = LegacyOrderApi()
    result = api.get_order(order_id)
    return f"订单 {result['order_id']} 当前状态：{result['status']}"
```

---

### 【重点内容】
这个文件就是为了展示没有 MCP 时的问题。

同一个订单查询能力，被包装成了：

```text
OpenAI adapter
Claude adapter
LangChain adapter
```

如果后面还有 Cursor、Claude Desktop、自研平台，又要继续适配。

这就是重复建设。

---

## 二十二、实现教学版 MCP Server
打开：

```text
app/mcp_intro/mcp_server.py
```

写入：

```python
from dataclasses import asdict

from app.mcp_intro.legacy_tools import (
    LegacyCrmApi,
    LegacyKnowledgeBaseApi,
    LegacyOrderApi,
)
from app.mcp_intro.schemas import (
    MCPPrimitiveType,
    MCPPrompt,
    MCPResource,
    MCPServerInfo,
    MCPServerManifest,
    MCPTool,
    MCPToolCall,
    MCPToolResult,
)


class TeachingMCPServer:
    """
    教学版 MCP Server。

    目标：
    1. 统一暴露 tools。
    2. 统一暴露 resources。
    3. 统一暴露 prompts。
    4. 让不同 Host 可以通过同一种方式调用。
    """

    def __init__(self):
        self.order_api = LegacyOrderApi()
        self.kb_api = LegacyKnowledgeBaseApi()
        self.crm_api = LegacyCrmApi()

        self.server_info = MCPServerInfo(
            name="enterprise-demo-mcp-server",
            version="0.1.0",
            description="企业系统 MCP Server 教学版",
            capabilities=[
                MCPPrimitiveType.TOOL,
                MCPPrimitiveType.RESOURCE,
                MCPPrimitiveType.PROMPT,
            ],
        )

        self.tools = self._build_tools()
        self.resources = self._build_resources()
        self.prompts = self._build_prompts()

    def list_tools(self) -> list[dict]:
        return [
            {
                "name": tool.name,
                "description": tool.description,
                "input_schema": tool.input_schema,
                "read_only": tool.read_only,
                "dangerous": tool.dangerous,
            }
            for tool in self.tools.values()
        ]

    def call_tool(
        self,
        tool_call: MCPToolCall,
        confirmed: bool = False,
    ) -> MCPToolResult:
        tool = self.tools.get(tool_call.name)

        if not tool:
            return MCPToolResult(
                name=tool_call.name,
                success=False,
                error_message=f"工具不存在：{tool_call.name}",
            )

        if tool.dangerous and not confirmed:
            return MCPToolResult(
                name=tool_call.name,
                success=False,
                error_message=f"高风险工具需要人工确认：{tool_call.name}",
            )

        try:
            result = tool.func(**tool_call.arguments)

            return MCPToolResult(
                name=tool_call.name,
                success=True,
                result=result,
            )
        except Exception as exc:
            return MCPToolResult(
                name=tool_call.name,
                success=False,
                error_message=str(exc),
            )

    def list_resources(self) -> list[dict]:
        return [
            {
                "uri": resource.uri,
                "name": resource.name,
                "description": resource.description,
                "mime_type": resource.mime_type,
            }
            for resource in self.resources.values()
        ]

    def read_resource(
        self,
        uri: str,
    ) -> MCPResource:
        resource = self.resources.get(uri)

        if not resource:
            raise FileNotFoundError(
                f"资源不存在：{uri}"
            )

        return resource

    def list_prompts(self) -> list[dict]:
        return [
            {
                "name": prompt.name,
                "description": prompt.description,
                "arguments": prompt.arguments,
            }
            for prompt in self.prompts.values()
        ]

    def get_prompt(
        self,
        name: str,
        arguments: dict,
    ) -> str:
        prompt = self.prompts.get(name)

        if not prompt:
            raise ValueError(
                f"Prompt 不存在：{name}"
            )

        content = prompt.template

        for key, value in arguments.items():
            content = content.replace(
                "{{" + key + "}}",
                str(value),
            )

        return content

    def get_manifest(self) -> MCPServerManifest:
        return MCPServerManifest(
            server=self.server_info,
            tools=self.list_tools(),
            resources=self.list_resources(),
            prompts=self.list_prompts(),
        )

    def _build_tools(self) -> dict[str, MCPTool]:
        return {
            "query_order": MCPTool(
                name="query_order",
                description="根据订单号查询订单状态和物流信息。",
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
                func=self._query_order,
                read_only=True,
                dangerous=False,
            ),
            "search_knowledge_base": MCPTool(
                name="search_knowledge_base",
                description="检索企业知识库，适合查询退款、物流、售后、内部规则。",
                input_schema={
                    "type": "object",
                    "properties": {
                        "query": {
                            "type": "string",
                            "description": "检索关键词或问题",
                        }
                    },
                    "required": ["query"],
                },
                func=self._search_kb,
                read_only=True,
                dangerous=False,
            ),
            "query_customer": MCPTool(
                name="query_customer",
                description="根据手机号查询客户等级和标签。",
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
                func=self._query_customer,
                read_only=True,
                dangerous=False,
            ),
            "refund_order": MCPTool(
                name="refund_order",
                description="为订单发起退款。高风险写操作，必须人工确认。",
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
                func=self._refund_order,
                read_only=False,
                dangerous=True,
            ),
        }

    def _build_resources(self) -> dict[str, MCPResource]:
        return {
            "kb://refund-policy": MCPResource(
                uri="kb://refund-policy",
                name="退款规则文档",
                description="企业内部退款规则。",
                mime_type="text/markdown",
                content=(
                    "# 退款规则\n\n"
                    "订单未发货可以申请退款；"
                    "订单已发货需要用户收到货后走售后流程。"
                ),
            ),
            "kb://logistics-policy": MCPResource(
                uri="kb://logistics-policy",
                name="物流规则文档",
                description="企业内部物流异常处理规则。",
                mime_type="text/markdown",
                content=(
                    "# 物流规则\n\n"
                    "物流超过 7 天未更新，可以联系人工客服进行排查。"
                ),
            ),
        }

    def _build_prompts(self) -> dict[str, MCPPrompt]:
        return {
            "customer_service_reply": MCPPrompt(
                name="customer_service_reply",
                description="电商客服回复模板。",
                arguments=["question", "context"],
                template=(
                    "你是电商客服助手。\n"
                    "用户问题：{{question}}\n"
                    "参考资料：{{context}}\n"
                    "请用口语化方式回答，不能编造。"
                ),
            ),
            "refund_review": MCPPrompt(
                name="refund_review",
                description="退款审核 Prompt 模板。",
                arguments=["order_info", "policy"],
                template=(
                    "请根据订单信息和退款规则判断是否可以退款。\n"
                    "订单信息：{{order_info}}\n"
                    "退款规则：{{policy}}\n"
                    "输出：是否可退、原因、是否需要人工确认。"
                ),
            ),
        }

    def _query_order(
        self,
        order_id: str,
    ) -> dict:
        return self.order_api.get_order(order_id)

    def _search_kb(
        self,
        query: str,
    ) -> list[dict]:
        return self.kb_api.search_docs(query)

    def _query_customer(
        self,
        mobile: str,
    ) -> dict:
        return self.crm_api.get_customer(mobile)

    def _refund_order(
        self,
        order_id: str,
        reason: str,
    ) -> dict:
        return {
            "order_id": order_id,
            "status": "refund_requested",
            "reason": reason,
            "message": "已模拟发起退款申请。",
        }

    def manifest_as_dict(self) -> dict:
        return asdict(self.get_manifest())
```

---

## 二十三、实现教学版 MCP Client
打开：

```text
app/mcp_intro/mcp_client.py
```

写入：

```python
from app.mcp_intro.mcp_server import TeachingMCPServer
from app.mcp_intro.schemas import (
    MCPResource,
    MCPToolCall,
    MCPToolResult,
)


class TeachingMCPClient:
    """
    教学版 MCP Client。

    真实 MCP Client 会通过 stdio / HTTP 等 transport 和 server 通信。
    这里为了教学，直接持有 server 实例。
    """

    def __init__(
        self,
        server: TeachingMCPServer,
    ):
        self.server = server

    def initialize(self) -> dict:
        return self.server.manifest_as_dict()

    def list_tools(self) -> list[dict]:
        return self.server.list_tools()

    def call_tool(
        self,
        name: str,
        arguments: dict,
        confirmed: bool = False,
    ) -> MCPToolResult:
        return self.server.call_tool(
            MCPToolCall(
                name=name,
                arguments=arguments,
            ),
            confirmed=confirmed,
        )

    def list_resources(self) -> list[dict]:
        return self.server.list_resources()

    def read_resource(
        self,
        uri: str,
    ) -> MCPResource:
        return self.server.read_resource(uri)

    def list_prompts(self) -> list[dict]:
        return self.server.list_prompts()

    def get_prompt(
        self,
        name: str,
        arguments: dict,
    ) -> str:
        return self.server.get_prompt(
            name=name,
            arguments=arguments,
        )
```

---

### 【重点内容】
这个 Client 做了几件事：

```text
initialize：
拿到 server manifest

list_tools：
发现工具

call_tool：
调用工具

list_resources：
发现资源

read_resource：
读取资源

list_prompts：
发现 Prompt 模板

get_prompt：
获取渲染后的 Prompt
```

真实 MCP 中 Client 和 Server 之间会通过协议通信。

==我们这里先用本地对象模拟，重点是理解角色分工。==

---

## 二十四、实现 Host Agent
打开：

```text
app/mcp_intro/mcp_host.py
```

写入：

```python
from app.mcp_intro.mcp_client import TeachingMCPClient
from app.mcp_intro.schemas import MCPHostRunResult


class TeachingMCPHostAgent:
    """
    教学版 Host Agent。

    Host 负责：
    1. 接收用户请求。
    2. 通过 MCP Client 发现工具。
    3. 选择合适工具。
    4. 调用 MCP Server。
    5. 整合最终回答。
    """

    def __init__(
        self,
        client: TeachingMCPClient,
    ):
        self.client = client

    def run(
        self,
        user_request: str,
    ) -> MCPHostRunResult:
        trace: list[str] = []

        manifest = self.client.initialize()
        trace.append(
            f"连接 MCP Server：{manifest['server']['name']}"
        )

        tools = self.client.list_tools()
        trace.append(
            f"发现工具数量：{len(tools)}"
        )

        selected_tool = self._select_tool(user_request)
        trace.append(
            f"选择工具：{selected_tool}"
        )

        if not selected_tool:
            return MCPHostRunResult(
                user_request=user_request,
                selected_tool=None,
                tool_result=None,
                final_answer="当前请求不需要调用 MCP 工具。",
                trace=trace,
            )

        tool_result = self._call_selected_tool(
            selected_tool,
            user_request,
        )

        trace.append(
            f"工具调用结果：success={tool_result.success}"
        )

        final_answer = self._build_answer(
            user_request=user_request,
            selected_tool=selected_tool,
            tool_result=tool_result,
        )

        return MCPHostRunResult(
            user_request=user_request,
            selected_tool=selected_tool,
            tool_result=tool_result,
            final_answer=final_answer,
            trace=trace,
        )

    def _select_tool(
        self,
        user_request: str,
    ) -> str | None:
        if "订单" in user_request:
            return "query_order"

        if any(word in user_request for word in ["退款", "物流", "售后", "规则"]):
            return "search_knowledge_base"

        if any(word in user_request for word in ["客户", "手机号", "会员"]):
            return "query_customer"

        return None

    def _call_selected_tool(
        self,
        selected_tool: str,
        user_request: str,
    ):
        if selected_tool == "query_order":
            order_id = self._extract_order_id(user_request)

            return self.client.call_tool(
                name="query_order",
                arguments={
                    "order_id": order_id,
                },
            )

        if selected_tool == "search_knowledge_base":
            return self.client.call_tool(
                name="search_knowledge_base",
                arguments={
                    "query": user_request,
                },
            )

        if selected_tool == "query_customer":
            return self.client.call_tool(
                name="query_customer",
                arguments={
                    "mobile": "13800000000",
                },
            )

        return self.client.call_tool(
            name=selected_tool,
            arguments={},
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

    def _build_answer(
        self,
        user_request: str,
        selected_tool: str,
        tool_result,
    ) -> str:
        if not tool_result.success:
            return (
                f"我尝试通过 MCP 工具 {selected_tool} 处理你的问题，"
                f"但调用失败：{tool_result.error_message}"
            )

        return (
            f"我已经通过 MCP 工具 `{selected_tool}` 查询到结果。\n\n"
            f"用户问题：{user_request}\n\n"
            f"工具结果：{tool_result.result}\n\n"
            "这个过程体现了 MCP 的价值：Host 不直接耦合企业系统，"
            "而是通过 MCP Client 调用 MCP Server 暴露的标准工具。"
        )
```

---

## 二十五、封装 Service
打开：

```text
app/mcp_intro/service.py
```

写入：

```python
from dataclasses import asdict

from app.mcp_intro.legacy_tools import (
    claude_tool_adapter_for_order,
    langchain_tool_adapter_for_order,
    openai_tool_adapter_for_order,
)
from app.mcp_intro.mcp_client import TeachingMCPClient
from app.mcp_intro.mcp_host import TeachingMCPHostAgent
from app.mcp_intro.mcp_server import TeachingMCPServer


class MCPIntroService:
    def __init__(self):
        self.server = TeachingMCPServer()
        self.client = TeachingMCPClient(self.server)
        self.host = TeachingMCPHostAgent(self.client)

    def show_without_mcp_problem(
        self,
        order_id: str = "10001",
    ) -> dict:
        return {
            "problem": "同一个订单查询能力，被不同平台重复包装。",
            "openai_adapter": openai_tool_adapter_for_order(order_id),
            "claude_adapter": claude_tool_adapter_for_order(
                {
                    "order_id": order_id,
                }
            ),
            "langchain_adapter": langchain_tool_adapter_for_order(order_id),
        }

    def get_manifest(self) -> dict:
        return self.server.manifest_as_dict()

    def list_tools(self) -> list[dict]:
        return self.client.list_tools()

    def call_tool(
        self,
        name: str,
        arguments: dict,
        confirmed: bool = False,
    ) -> dict:
        result = self.client.call_tool(
            name=name,
            arguments=arguments,
            confirmed=confirmed,
        )

        return asdict(result)

    def list_resources(self) -> list[dict]:
        return self.client.list_resources()

    def read_resource(
        self,
        uri: str,
    ) -> dict:
        return asdict(
            self.client.read_resource(uri)
        )

    def list_prompts(self) -> list[dict]:
        return self.client.list_prompts()

    def get_prompt(
        self,
        name: str,
        arguments: dict,
    ) -> str:
        return self.client.get_prompt(
            name=name,
            arguments=arguments,
        )

    def run_host_agent(
        self,
        user_request: str,
    ) -> dict:
        result = self.host.run(user_request)

        return asdict(result)


mcp_intro_service = MCPIntroService()
```

---

## 二十六、Demo 01：没有 MCP 的问题
打开：

```text
app/mcp_intro/demo_01_without_mcp.py
```

写入：

```python
from app.mcp_intro.service import mcp_intro_service


def main():
    result = mcp_intro_service.show_without_mcp_problem(
        order_id="10001"
    )

    for key, value in result.items():
        print(key)
        print(value)
        print("=" * 80)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp52_01_without_mcp.py
```

写入：

```python
from app.mcp_intro.demo_01_without_mcp import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_mcp52_01_without_mcp.py
```

---

## 二十七、Demo 02：MCP Server 暴露工具
打开：

```text
app/mcp_intro/demo_02_mcp_server_tools.py
```

写入：

```python
from app.mcp_intro.service import mcp_intro_service


def main():
    manifest = mcp_intro_service.get_manifest()

    print("server:")
    print(manifest["server"])

    print("=" * 80)
    print("tools:")
    for tool in manifest["tools"]:
        print(tool)

    print("=" * 80)
    print("resources:")
    for resource in manifest["resources"]:
        print(resource)

    print("=" * 80)
    print("prompts:")
    for prompt in manifest["prompts"]:
        print(prompt)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp52_02_mcp_server_tools.py
```

写入：

```python
from app.mcp_intro.demo_02_mcp_server_tools import main


if __name__ == "__main__":
    main()
```

---

## 二十八、Demo 03：MCP Client 调工具
打开：

```text
app/mcp_intro/demo_03_mcp_client_call.py
```

写入：

```python
from app.mcp_intro.service import mcp_intro_service


def main():
    print("调用 query_order:")
    result = mcp_intro_service.call_tool(
        name="query_order",
        arguments={
            "order_id": "10001",
        },
    )
    print(result)

    print("=" * 80)
    print("调用 refund_order，不确认:")
    result = mcp_intro_service.call_tool(
        name="refund_order",
        arguments={
            "order_id": "10001",
            "reason": "用户取消订单",
        },
        confirmed=False,
    )
    print(result)

    print("=" * 80)
    print("调用 refund_order，已确认:")
    result = mcp_intro_service.call_tool(
        name="refund_order",
        arguments={
            "order_id": "10001",
            "reason": "用户取消订单",
        },
        confirmed=True,
    )
    print(result)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp52_03_mcp_client_call.py
```

写入：

```python
from app.mcp_intro.demo_03_mcp_client_call import main


if __name__ == "__main__":
    main()
```

---

## 二十九、Demo 04：Resources 和 Prompts
打开：

```text
app/mcp_intro/demo_04_resources_prompts.py
```

写入：

```python
from app.mcp_intro.service import mcp_intro_service


def main():
    print("resources:")
    for item in mcp_intro_service.list_resources():
        print(item)

    print("=" * 80)
    print("read resource:")
    resource = mcp_intro_service.read_resource(
        "kb://refund-policy"
    )
    print(resource)

    print("=" * 80)
    print("prompts:")
    for item in mcp_intro_service.list_prompts():
        print(item)

    print("=" * 80)
    print("render prompt:")
    prompt = mcp_intro_service.get_prompt(
        name="customer_service_reply",
        arguments={
            "question": "订单未发货可以退款吗？",
            "context": resource["content"],
        },
    )
    print(prompt)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp52_04_resources_prompts.py
```

写入：

```python
from app.mcp_intro.demo_04_resources_prompts import main


if __name__ == "__main__":
    main()
```

---

## 三十、Demo 05：Host Agent 通过 MCP 完成任务
打开：

```text
app/mcp_intro/demo_05_host_agent_flow.py
```

写入：

```python
from app.mcp_intro.service import mcp_intro_service


def main():
    cases = [
        "帮我查一下订单 10001 到哪了",
        "订单未发货可以退款吗？",
        "帮我查一下手机号 13800000000 的客户信息",
        "你好，随便聊聊",
    ]

    for case in cases:
        result = mcp_intro_service.run_host_agent(case)

        print("user_request:", result["user_request"])
        print("selected_tool:", result["selected_tool"])
        print("final_answer:")
        print(result["final_answer"])
        print("trace:")
        for item in result["trace"]:
            print("-", item)
        print("=" * 100)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_mcp52_05_host_agent_flow.py
```

写入：

```python
from app.mcp_intro.demo_05_host_agent_flow import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_mcp52_05_host_agent_flow.py
```

---

## 三十一、FastAPI 接口设计
本章提供 7 个接口：

```http
GET  /mcp-intro/without-mcp
GET  /mcp-intro/manifest
GET  /mcp-intro/tools
POST /mcp-intro/tools/call
GET  /mcp-intro/resources
GET  /mcp-intro/resources/read
POST /mcp-intro/host/run
```

---

## 三十二、实现 FastAPI Router
打开：

```text
app/api/v1/mcp_intro.py
```

写入：

```python
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.mcp_intro.service import mcp_intro_service
from app.schemas.response import ApiResponse


router = APIRouter()


class MCPToolCallApiRequest(BaseModel):
    name: str = Field(..., min_length=1)
    arguments: dict = Field(default_factory=dict)
    confirmed: bool = False


class MCPHostRunApiRequest(BaseModel):
    user_request: str = Field(..., min_length=1)


@router.get(
    "/mcp-intro/without-mcp",
    response_model=ApiResponse[dict],
)
async def without_mcp(
    order_id: str = "10001",
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=mcp_intro_service.show_without_mcp_problem(
            order_id=order_id
        )
    )


@router.get(
    "/mcp-intro/manifest",
    response_model=ApiResponse[dict],
)
async def manifest() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=mcp_intro_service.get_manifest()
    )


@router.get(
    "/mcp-intro/tools",
    response_model=ApiResponse[list[dict]],
)
async def list_tools() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=mcp_intro_service.list_tools()
    )


@router.post(
    "/mcp-intro/tools/call",
    response_model=ApiResponse[dict],
)
async def call_tool(
    request: MCPToolCallApiRequest,
) -> ApiResponse[dict]:
    result = mcp_intro_service.call_tool(
        name=request.name,
        arguments=request.arguments,
        confirmed=request.confirmed,
    )

    return ApiResponse[dict](
        data=result
    )


@router.get(
    "/mcp-intro/resources",
    response_model=ApiResponse[list[dict]],
)
async def list_resources() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=mcp_intro_service.list_resources()
    )


@router.get(
    "/mcp-intro/resources/read",
    response_model=ApiResponse[dict],
)
async def read_resource(
    uri: str,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=mcp_intro_service.read_resource(uri)
    )


@router.post(
    "/mcp-intro/host/run",
    response_model=ApiResponse[dict],
)
async def run_host(
    request: MCPHostRunApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=mcp_intro_service.run_host_agent(
            request.user_request
        )
    )
```

---

## 三十三、注册 Router
打开：

```text
app/api/v1/api.py
```

增加：

```python
from app.api.v1.mcp_intro import router as mcp_intro_router
```

注册：

```python
api_router.include_router(
    mcp_intro_router,
    tags=["MCP Intro"],
)
```

---

## 三十四、测试接口
启动：

```bash
uv run uvicorn app.main:app --reload
```

查看没有 MCP 的问题：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/mcp-intro/without-mcp?order_id=10001"
```

查看 MCP Server Manifest：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/mcp-intro/manifest"
```

调用工具：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/mcp-intro/tools/call" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "query_order",
    "arguments": {
      "order_id": "10001"
    },
    "confirmed": false
  }'
```

调用高风险退款工具：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/mcp-intro/tools/call" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "refund_order",
    "arguments": {
      "order_id": "10001",
      "reason": "用户取消订单"
    },
    "confirmed": false
  }'
```

Host Agent 运行：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/mcp-intro/host/run" \
  -H "Content-Type: application/json" \
  -d '{
    "user_request": "帮我查一下订单 10001 到哪了"
  }'
```

---

## 三十五、真实 MCP 协议里还要知道什么
这一章是入门章，先讲“为什么需要 MCP”。

但真实 MCP 里还需要继续学习：

```text
1. JSON-RPC 消息格式
2. initialize 初始化
3. capabilities 能力声明
4. tools/list
5. tools/call
6. resources/list
7. resources/read
8. prompts/list
9. prompts/get
10. stdio transport
11. Streamable HTTP transport
12. authorization
13. roots
14. sampling
15. security
```

官方架构文档说明 MCP 是 flexible、extensible 的 client-host-server 架构，并通过 JSON-RPC 2.0 交换消息。

---

## 三十六、MCP Transport 怎么理解
Transport 就是通信方式。

MCP 可以通过不同通信方式连接 Client 和 Server。

常见：

```text
1. stdio
2. Streamable HTTP
```

`stdio` 适合本地工具，比如本地文件系统、Git 仓库、IDE 插件。

`Streamable HTTP` 更适合远程服务，比如企业知识库、CRM、订单系统。

MCP transport 文档说明协议是 transport-agnostic 的，但实现需要保留 JSON-RPC 消息格式和生命周期要求；官方资料也提到 stdio 适合本地部署，Streamable HTTP 适合远程部署。

---

## 三十七、企业 MCP Server 设计原则
### 1. 一个 Server 不要暴露太多工具
如果一个 MCP Server 暴露 200 个工具，模型选择会变差，管理也困难。

建议按业务域拆：

```text
order-mcp-server
crm-mcp-server
kb-mcp-server
git-mcp-server
database-mcp-server
```

---

### 2. 工具命名要清晰
错误：

```text
do_action
process
query
```

正确：

```text
query_order_status
search_refund_policy
create_customer_ticket
```

---

### 3. 参数 schema 要明确
不要只写：

```json
{
  "input": "string"
}
```

要写清楚：

```json
{
  "order_id": {
    "type": "string",
    "description": "订单号"
  }
}
```

---

### 4. 高风险工具必须标记和确认
比如：

```text
delete_file
refund_order
send_email
run_sql_write
deploy_service
```

必须：

```text
权限校验
人工确认
审计日志
回滚机制
```

---

### 5. Resource 要做权限过滤
不能让 Agent 读取无权限文件。

必须按：

```text
tenant_id
user_id
department
role
resource_acl
```

过滤。

---

## 三十八、MCP 安全重点

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

MCP 官方规范的安全说明里强调，Host 不应在未经用户同意的情况下传输资源数据，用户也应该理解工具的行为后再授权使用。

企业项目里重点注意：

```text
1. 工具白名单
2. 用户授权
3. OAuth / API Token
4. 租户隔离
5. 资源 ACL
6. 高风险工具 HITL
7. 日志审计
8. 敏感信息过滤
9. 防止 Prompt Injection
10. 防止越权读取资源
```

---

## 三十九、MCP 和前端有什么关系
很多前端同学会问：

```text
MCP 不是后端协议吗？跟前端有什么关系？
```

关系很大。

如果你做企业 AI Agent 前端，需要展示：

```text
MCP Server 列表
工具列表
工具参数表单
工具调用确认弹窗
资源浏览器
Prompt 模板选择
工具执行日志
授权状态
调用结果
错误信息
```

==所以 MCP 平台前端很可能是企业 AI Agent 平台的一部分。==

---

## 四十、前端可以做哪些 MCP 页面
```bash
1. MCP Server 管理页
2. MCP Tool 列表页
3. Tool 参数 Schema 表单页
4. 高风险工具确认弹窗
5. MCP Resource 浏览器
6. Prompt Template 管理页
7. Tool Call Trace 面板
8. MCP Server 健康检查页
9. 授权配置页
10. Agent 调用链路可视化
```

---

## 四十一、MCP 生产表设计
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
    description TEXT,
    input_schema JSONB,
    read_only BOOLEAN DEFAULT TRUE,
    dangerous BOOLEAN DEFAULT FALSE,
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
    result TEXT,
    success BOOLEAN,
    error_message TEXT,
    confirmed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 四十二、面试回答：MCP 到底解决什么问题
```text
MCP 主要解决 AI Agent 连接外部工具和数据源时缺少统一协议的问题。

没有 MCP 时，每个模型、每个 Agent 框架、每个 AI 应用都可能需要单独适配工具，比如订单系统、CRM、知识库、Git、数据库等。这样会导致重复开发、工具描述不一致、权限分散、资源读取方式不统一，也很难跨平台复用。

MCP 把工具、资源和 Prompt 模板标准化。MCP Server 负责暴露企业系统能力，MCP Client 负责连接和调用，Host 是用户使用的 AI 应用。这样同一个 MCP Server 可以被多个支持 MCP 的 Host 使用，企业工具接入会更标准、更可复用，也更容易做权限和审计。
```

---

## 四十三、面试回答：MCP 和 Tool Calling 有什么区别
```text
Tool Calling 是模型或 Agent 调用工具的能力，它更关注模型什么时候调用哪个函数、传什么参数。

MCP 是工具接入协议，它更关注工具如何被标准化暴露、发现和调用。

举个例子，query_order 是一个订单查询能力。Tool Calling 解决模型怎么决定调用 query_order。MCP 解决订单系统如何把 query_order 这个能力暴露成标准工具，让 Claude Desktop、Cursor、企业 Agent 平台、自研 Host 都能通过统一方式发现和调用。

所以 MCP 不是替代 Tool Calling，而是给 Tool Calling 提供更标准的工具接入层。
```

---

## 四十四、面试回答：MCP 架构怎么讲
```text
MCP 是典型的 Host-Client-Server 架构。

Host 是用户直接使用的 AI 应用，比如 Claude Desktop、Cursor、企业 AI Agent 平台。Client 是 Host 里面负责连接 MCP Server 的组件。Server 是能力提供方，比如企业知识库 Server、订单系统 Server、Git Server、数据库 Server。

Server 通过 MCP 暴露 tools、resources 和 prompts。Client 负责发现这些能力并发起调用。Host 负责和用户交互、管理模型上下文、展示工具结果和处理授权。
```

---

## 四十五、面试回答：MCP 和 RAG 怎么结合
```text
RAG 可以通过 MCP 暴露给 Agent。

比如我们可以做一个 enterprise-kb-mcp-server，它提供 search_knowledge_base 工具，也可以把文档作为 resources 暴露出来。

Agent 不需要直接耦合知识库内部实现，不需要关心底层是 pgvector、Qdrant 还是 Elasticsearch。Agent 只需要通过 MCP Client 调用 search_knowledge_base，拿到标准化结果。

这样 RAG 能力就可以被不同 Host 复用，比如企业客服 Agent、Deep Research Agent、IDE 插件或者内部知识助手。
```

---

## 四十六、面试回答：MCP 安全怎么做
```text
企业里做 MCP，一定要把安全放在核心位置。

首先 MCP Server 要做工具白名单，不是什么内部接口都暴露。其次要做用户鉴权和租户隔离，工具调用和资源读取都要带 tenant_id、user_id、role 等上下文。第三，高风险工具，比如退款、删文件、发邮件、执行 SQL、部署服务，必须做人工确认和审计日志。第四，资源读取必须做 ACL，不能让 Agent 读取无权限文档。最后还要做敏感信息过滤和 prompt injection 防护。
```

---

## 四十七、简历亮点怎么写
可以写成：

```text
MCP 企业工具接入体系设计：
负责调研并设计企业级 AI Agent 平台中的 MCP 工具接入方案，用于解决不同 Agent、不同模型、不同业务系统之间工具接入方式不统一的问题。基于 MCP Host-Client-Server 架构，将企业知识库、订单系统、CRM、Git、数据库等内部能力封装为 MCP Server，对外标准化暴露 tools、resources 和 prompts。

在工程设计上，抽象 MCP Server、MCP Tool、MCP Resource、MCP Prompt 和 MCP Client，支持工具发现、参数 schema 描述、资源读取、Prompt 模板复用和工具调用日志。针对高风险工具设计 read_only、dangerous、confirmed 等安全标记，并结合 tenant_id、user_id、role 做权限控制和审计，为后续 Agent + MCP 和企业 MCP Agent 项目打下基础。
```

---

## 四十八、常见错误一：把 MCP 当成模型

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
MCP 是一个新的大模型。
```

正确：

```text
MCP 是协议，不是模型。
```

---

## 四十九、常见错误二：把 MCP 当成 Agent 框架
错误：

```text
MCP 可以替代 LangChain / LangGraph / DeepAgents。
```

正确：

```text
MCP 解决工具和上下文连接；
Agent 框架解决推理、规划、状态和执行流程。
```

---

## 五十、常见错误三：所有工具放一个 MCP Server
错误：

```text
一个 server 暴露所有企业工具。
```

正确：

```text
按业务域拆分 MCP Server。
```

---

## 五十一、常见错误四：工具描述太模糊

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
tool name = query
description = 查询数据
```

正确：

```text
tool name = query_order_status
description = 根据订单号查询订单状态和物流信息
```

---

## 五十二、常见错误五：不做权限和确认
错误：

```text
Agent 可以直接调用 refund_order。
```

正确：

```text
高风险工具必须权限校验 + 人工确认 + 审计日志。
```

---

## 五十三、本章完整复习
这一章我们完成了：

```text
1. 理解为什么进入 MCP 阶段
2. 理解没有 MCP 时的工具接入问题
3. 理解 MCP 是什么
4. 理解 MCP 不是什么
5. 理解 Host / Client / Server 架构
6. 理解 Tools / Resources / Prompts
7. 理解 MCP 和 Tool Calling 的区别
8. 理解 MCP 和 API 的关系
9. 理解 MCP 和 RAG 的关系
10. 理解 MCP 和 LangChain 的关系
11. 理解 MCP 和 LangGraph 的关系
12. 理解 MCP 和 DeepAgents 的关系
13. 理解企业 MCP 的典型场景
14. 定义 MCPTool
15. 定义 MCPResource
16. 定义 MCPPrompt
17. 实现 Legacy Tools 对比
18. 实现 TeachingMCPServer
19. 实现 TeachingMCPClient
20. 实现 TeachingMCPHostAgent
21. 实现 MCPIntroService
22. 跑通 without MCP 示例
23. 跑通 MCP Server manifest 示例
24. 跑通 MCP Client 调工具示例
25. 跑通 Resources 和 Prompts 示例
26. 跑通 Host Agent 示例
27. 实现 FastAPI Router
28. 补充真实 MCP 协议关键点
29. 理解 transport
30. 总结企业 MCP Server 设计原则
31. 总结 MCP 安全重点
32. 总结前端和 MCP 的关系
33. 设计生产数据库表
34. 准备面试回答话术
35. 准备简历亮点描述
36. 总结常见错误
```

---

## 五十四、课后任务一：跑通没有 MCP 的问题
要求：

```text
1. 运行 scripts/test_mcp52_01_without_mcp.py
2. 查看 openai_adapter
3. 查看 claude_adapter
4. 查看 langchain_adapter
5. 说明为什么重复适配很难维护
```

---

## 五十五、课后任务二：查看 MCP Server Manifest
要求：

```text
1. 运行 scripts/test_mcp52_02_mcp_server_tools.py
2. 查看 server 信息
3. 查看 tools
4. 查看 resources
5. 查看 prompts
```

---

## 五十六、课后任务三：调用 MCP Tool
要求：

```text
1. 运行 scripts/test_mcp52_03_mcp_client_call.py
2. 调用 query_order
3. 调用 refund_order 不确认
4. 调用 refund_order confirmed=True
5. 理解 dangerous 工具为什么要确认
```

---

## 五十七、课后任务四：读取 Resources 和 Prompts
要求：

```text
1. 运行 scripts/test_mcp52_04_resources_prompts.py
2. 查看 kb://refund-policy
3. 渲染 customer_service_reply Prompt
4. 思考 resources 和 prompts 的价值
```

---

## 五十八、课后任务五：跑通 Host Agent
要求：

```text
1. 运行 scripts/test_mcp52_05_host_agent_flow.py
2. 查看 selected_tool
3. 查看 tool_result
4. 查看 trace
5. 说明 Host、Client、Server 在流程中的职责
```

---

## 五十九、课后任务六：新增一个 Ticket MCP Tool
要求：

```text
1. 新增 create_ticket 工具
2. 参数包含 title、description、priority
3. dangerous 设置为 false
4. 在 Host Agent 中识别“创建工单”
5. 测试工具调用
```

---

## 六十、课后任务七：新增一个 Resource
要求：

```bash
1. 新增 kb://after-sales-policy
2. 写入售后规则内容
3. list_resources 能看到它
4. read_resource 可以读取它
5. Prompt 模板可以引用它
```

---

## 六十一、课后任务八：设计企业 MCP Server 拆分
要求设计：

```text
1. order-mcp-server
2. crm-mcp-server
3. kb-mcp-server
4. git-mcp-server
5. database-mcp-server
```

说明每个 Server 暴露哪些：

```text
tools
resources
prompts
security policy
```

---

## 六十二、课后任务九：思考前端页面
要求画出：

```text
MCP Server 管理页
MCP Tool 列表页
Tool 参数表单页
高风险工具确认弹窗
Tool Call Trace 面板
```

---

## 六十三、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 52 章我们就讲完了。

这一章我们正式进入 MCP 阶段。

大家一定要记住：

```text
MCP 解决的不是模型推理问题；
MCP 解决的是 Agent 连接外部工具和数据源的标准化问题。
```

没有 MCP 时，我们会遇到：

```text
工具重复适配
工具发现不统一
工具描述不统一
资源读取不统一
权限分散
生态不互通
```

MCP 的核心架构是：

```text
Host
Client
Server
```

MCP Server 对外暴露三类能力：

```text
Tools：
可执行动作

Resources：
可读取上下文

Prompts：
可复用提示模板
```

它和 Tool Calling 的关系是：

```text
Tool Calling 解决模型怎么调用工具；
MCP 解决工具怎么标准化接入不同 AI 应用。
```

它和 RAG 的关系是：

```text
RAG 可以被封装成 MCP Tool 或 Resource。
```

它和 DeepAgents 的关系是：

```text
DeepAgents 负责复杂任务执行；
MCP 负责外部能力接入。
```

这一章我们还实现了教学版：

```text
TeachingMCPServer
TeachingMCPClient
TeachingMCPHostAgent
MCPIntroService
FastAPI Router
```

通过这套代码，学员可以直观看到：

```text
为什么没有 MCP 会重复适配；
MCP Server 如何暴露 tools/resources/prompts；
MCP Client 如何发现和调用；
Host Agent 如何通过 MCP 完成业务任务。
```

---



---

> [!success] 一句话带走
> ==MCP 的价值不是让工具更强，而是让工具能被任意 Agent 复用。==

> [!quote] 关于本文档
> 由原始讲义 `第 52 章｜MCP 到底解决什么问题.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
