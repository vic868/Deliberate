---
title: "第 60 章｜企业级 AI Agent 整体架构"
chapter: "60"
source: "第 60 章｜企业级 AI Agent 整体架构.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - 企业级
  - 架构分层
  - platform
---

# 第 60 章｜企业级 AI Agent 整体架构

> [!abstract] 本章重点
>
> - ==六层架构：前端 / Gateway+BFF / Agent 应用 / Runtime / Capability / 数据基础设施== — 每层只做自己那件事，才能单独替换和扩容。
> - ==企业级架构不能只写一个 Agent== — 权限、成本、安全、观测、发布都要有位置放。
> - ==核心链路分普通 Chat、RAG、工具调用三类== — 不同链路的压力点和治理手段完全不同。
> - ==Capability Layer 收拢模型、工具、知识库等能力== — 上层应用按需组合，不各自直连外部系统。

> [!note] 大白话
>
> - **BFF**：Backend For Frontend，给前端单独做的一层适配后端。
> - **Agent Runtime**：真正执行图流程、管理状态与工具调用的那层。

> [!info] 导航与来源
> - 原始讲义：[[第 60 章｜企业级 AI Agent 整体架构|打开原始讲义]]
> - [[第 59 章｜项目六：AI 数据分析 Multi-Agent|上一章｜第 59 章]]
> - [[第 61 章｜AI 应用权限体系|下一章｜第 61 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#第十阶段：企业级 AI Agent 平台]]
- [[#二、本章一句话结论]]
- [[#三、为什么企业级架构不能只写一个 Agent]]
- [[#四、企业级 AI Agent 的总体架构图]]
- [[#五、架构分层一：前端层]]
- [[#六、架构分层二：API Gateway / BFF 层]]
- [[#七、架构分层三：Agent Application Layer]]
- [[#八、架构分层四：Agent Runtime Layer]]
- [[#九、架构分层五：Capability Layer]]
- [[#十、架构分层六：Data & Infra Layer]]
- [[#十一、核心链路一：普通 Chat 请求]]
- [[#十二、核心链路二：RAG 问答请求]]
- [[#十三、核心链路三：Tool Calling 请求]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

前面我们已经完成了非常多能力：

```text
第一阶段：Python 基础
第二阶段：FastAPI 后端工程化
第三阶段：LLM API + Tool Calling
第四阶段：LangChain
第五阶段：LangGraph
第六阶段：RAG 企业知识库
第七阶段：DeepAgents
第八阶段：MCP 企业工具生态
第九阶段：Multi-Agent 多智能体协作
```

从这一章开始，进入最后一个阶段：

## 第十阶段：企业级 AI Agent 平台
后面会继续讲：

```bash
第 60 章｜企业级 AI Agent 整体架构
第 61 章｜AI 应用权限体系
第 62 章｜AI 应用限流与成本控制
第 63 章｜AI Agent 安全
第 64 章｜AI 可观测性
第 65 章｜AI 应用性能优化
第 66 章｜Docker 化部署
第 67 章｜CI/CD 与生产部署
第 68 章｜企业级 AI Agent 平台需求分析
第 69 章｜企业级 AI Agent 平台架构设计
第 70 章｜毕业项目开发：Enterprise AI Agent Platform
```

这一章不再讲单点技术，而是站在架构层面，把所有模块串起来。

LangGraph 官方文档把它定位为 Agent 编排运行时，核心能力包括 durable execution、streaming、human-in-the-loop 和 persistence，这些能力正是企业级 Agent 平台需要的底层编排能力。

---

## 二、本章一句话结论
一句话：

```text
企业级 AI Agent 平台，不是一个聊天接口，而是一套围绕模型、工具、知识库、权限、成本、安全、可观测、部署和运营构建的工程化系统。
```

口语化一点：

```text
做 Demo 的时候，你可以写一个 /chat 接口。

但是企业上线的时候，你要考虑：
谁能用？
调用哪个模型？
花了多少钱？
能不能查企业知识库？
能不能调内部系统？
高风险操作谁审批？
回答错了怎么追踪？
模型超时怎么办？
日志怎么查？
怎么灰度？
怎么部署？
怎么扩容？
```

==这就是企业级 AI Agent 整体架构要解决的问题。==

---

## 三、为什么企业级架构不能只写一个 Agent
很多同学做 AI 项目，第一版是这样：

```text
前端页面
 ↓
FastAPI /chat
 ↓
调用大模型
 ↓
返回答案
```

这个只能叫：

```text
AI Chat Demo
```

不能叫企业级 Agent 平台。

企业级至少要多出这些能力：

```text
1. 多模型接入
2. Prompt 管理
3. RAG 知识库
4. Tool Calling
5. MCP 工具生态
6. LangGraph 编排
7. Multi-Agent 协作
8. 用户权限
9. 租户隔离
10. 成本统计
11. 限流降级
12. 安全审查
13. Human-in-the-loop
14. 可观测性
15. 审计日志
16. 部署运维
17. 评估反馈
18. 运营后台
```

NIST AI RMF 1.0 是一个用于帮助组织管理 AI 风险、促进可信和负责任 AI 使用的框架；NIST 也在 2024 年发布了 Generative AI Profile，专门面向生成式 AI 风险管理。企业级 Agent 架构不能只关注“能不能回答”，还必须关注风险、治理和持续监控。

---

## 四、企业级 AI Agent 的总体架构图
推荐架构：

```bash
┌─────────────────────────────────────────────┐
│                  Frontend                   │
│  Chat UI / Agent Builder / KB Console        │
│  Tool Console / Trace Panel / Admin Console  │
└──────────────────────┬──────────────────────┘
                       │
┌──────────────────────▼──────────────────────┐
│              API Gateway / BFF              │
│ Auth / Tenant / Rate Limit / SSE / WebSocket │
└──────────────────────┬──────────────────────┘
                       │
┌──────────────────────▼──────────────────────┐
│             Agent Application Layer          │
│ Chat Service / Agent Service / Task Service  │
└──────────────────────┬──────────────────────┘
                       │
┌──────────────────────▼──────────────────────┐
│              Agent Runtime Layer             │
│ LangGraph / DeepAgents / Multi-Agent         │
│ State / Memory / HITL / Checkpoint           │
└──────────────────────┬──────────────────────┘
                       │
┌──────────────────────▼──────────────────────┐
│              Capability Layer                │
│ LLM Provider / RAG / MCP Gateway / Tools     │
│ Prompt / Embedding / Vector DB / Reranker    │
└──────────────────────┬──────────────────────┘
                       │
┌──────────────────────▼──────────────────────┐
│              Data & Infra Layer              │
│ PostgreSQL / Redis / Object Storage          │
│ Vector DB / Queue / Observability / CI/CD    │
└─────────────────────────────────────────────┘
```

---

## 五、架构分层一：前端层
前端不是一个简单聊天框。

企业级 AI Agent 平台前端至少包含：

```text
1. Chat 对话页面
2. Agent 应用列表
3. Agent 配置页面
4. 知识库管理页面
5. 文档上传页面
6. MCP 工具管理页面
7. Tool Call Trace 页面
8. Human-in-the-loop 审批页面
9. 成本统计页面
10. 评估反馈页面
11. 管理后台
```

前端要展示的不只是最终答案，还要展示：

```text
1. 当前 Agent 名称
2. 模型名称
3. 引用来源
4. 工具调用过程
5. 执行步骤
6. 审批状态
7. Trace 日志
8. 错误原因
9. Token 消耗
10. 响应耗时
```

---

### 【重点内容】
大家做简历项目时，不要只写一个聊天 UI。

你要写：

```text
我做的是企业级 Agent 平台前端，除了对话流式渲染，还支持知识库管理、工具调用 Trace、审批弹窗、成本看板和 Agent 配置管理。
```

这样项目一下就从 Demo 变成平台了。

---

## 六、架构分层二：API Gateway / BFF 层
API 层不能只有：

```text
/chat
```

企业级 API 层要做：

```text
1. 用户认证
2. 租户识别
3. 权限校验
4. 请求限流
5. 请求体校验
6. SSE / WebSocket 流式输出
7. 文件上传
8. 错误标准化
9. Trace ID 注入
10. API 版本管理
```

典型接口：

```http
POST /api/v1/chat/completions
POST /api/v1/agents/{agent_id}/runs
POST /api/v1/knowledge-bases/{kb_id}/documents
POST /api/v1/tools/call
POST /api/v1/mcp/tools/call
POST /api/v1/hitl/approvals/{approval_id}/approve
GET  /api/v1/runs/{run_id}/trace
GET  /api/v1/costs/summary
```

---

## 七、架构分层三：Agent Application Layer
这一层是业务应用层。

它负责把用户请求变成 Agent 任务。

核心服务包括：

```text
1. ChatService
2. AgentService
3. AgentRunService
4. ConversationService
5. KnowledgeBaseService
6. ToolService
7. MCPGatewayService
8. HITLApprovalService
9. CostService
10. EvaluationService
```

示例：

```text
用户在客服 Agent 页面提问
 ↓
ChatService 创建 conversation
 ↓
AgentRunService 创建 run
 ↓
AgentService 加载 agent 配置
 ↓
RuntimeService 执行 LangGraph
 ↓
TraceService 记录过程
 ↓
CostService 统计费用
 ↓
最终返回 SSE
```

---

## 八、架构分层四：Agent Runtime Layer
==这是整个平台最核心的一层。==

它负责：

```text
1. Agent 编排
2. State 管理
3. Tool 调用
4. RAG 调用
5. MCP 调用
6. Multi-Agent 调度
7. Memory
8. Checkpoint
9. Human-in-the-loop
10. Streaming
```

这一层推荐基于：

```text
LangGraph
DeepAgents
自研 Runtime Adapter
```

LangGraph 的 persistence 文档说明，checkpointer 可以保存 graph state，支持 human-in-the-loop、conversation memory、time travel debugging 和 fault-tolerant execution；这类能力对长任务、审批、失败恢复都很关键。

---

### Runtime 内部结构
```text
AgentRuntime
├── GraphExecutor
├── StateManager
├── ToolExecutor
├── RAGExecutor
├── MCPExecutor
├── MemoryManager
├── CheckpointManager
├── HITLManager
├── StreamManager
└── TraceCollector
```

---

## 九、架构分层五：Capability Layer
Capability Layer 是能力层。

也就是 Agent 可以使用的各种能力。

包括：

```text
1. LLM Provider
2. Embedding Provider
3. Prompt Service
4. RAG Service
5. Vector Store
6. Reranker
7. Tool Registry
8. MCP Gateway
9. Memory Store
10. Evaluation Engine
```

前面章节学过的能力都在这一层。

比如：

```text
第 14 章：统一 LLM Provider
第 15 章：Prompt Engineering
第 18 章：Tool Calling
第 39～45 章：RAG 企业知识库
第 52～55 章：MCP 企业工具生态
第 56～59 章：Multi-Agent
```

---

## 十、架构分层六：Data & Infra Layer
底层基础设施包括：

```bash
1. PostgreSQL：业务数据、会话、任务、权限、配置
2. Redis：缓存、限流、会话状态、短期锁
3. Vector DB：知识库向量检索
4. Object Storage：文档、文件、报告、Workspace 文件
5. Queue：异步任务、文档解析、Embedding、评估任务
6. Observability：Trace、Metrics、Logs
7. CI/CD：自动构建、测试、部署
8. Container：Docker / Kubernetes
```

OpenTelemetry 是一个 vendor-neutral 的开源可观测框架，用于生成、采集和导出 traces、metrics、logs 等遥测数据；企业级 Agent 平台需要把普通服务链路和 Agent 执行链路统一接入可观测体系。

---

## 十一、核心链路一：普通 Chat 请求

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

```http
User
 ↓
Frontend Chat UI
 ↓
POST /api/v1/agents/{agent_id}/runs
 ↓
Auth / Tenant / Permission
 ↓
AgentRunService 创建 run
 ↓
AgentRuntime 执行图
 ↓
LLM Provider 调模型
 ↓
StreamManager 返回 SSE
 ↓
TraceCollector 记录 run trace
 ↓
CostService 记录 token 成本
 ↓
最终返回 answer
```

---

## 十二、核心链路二：RAG 问答请求
```text
用户提问
 ↓
Agent 判断需要知识库
 ↓
Query Rewrite
 ↓
Retriever
 ↓
Vector DB Search
 ↓
Hybrid Search / Rerank
 ↓
Context Builder
 ↓
LLM 生成答案
 ↓
返回 answer + sources
 ↓
记录 retrieval trace
```

==RAG 链路的关键不是“查向量库”四个字，而是：==

```text
能不能按权限查；
查到的文档能不能追溯；
上下文有没有超长；
引用来源能不能展示；
回答有没有依据；
检索质量能不能评估。
```

---

## 十三、核心链路三：Tool Calling 请求

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

```text
用户请求
 ↓
Agent 识别意图
 ↓
LLM 选择 tool
 ↓
ToolExecutor 校验 tool schema
 ↓
权限判断
 ↓
风险判断
 ↓
调用业务工具
 ↓
返回 tool_result
 ↓
ContextBuilder 转成上下文
 ↓
LLM 或规则生成最终回答
 ↓
记录 tool_call_log
```

企业里要特别注意：

```text
不是所有 tool 都能直接执行。
```

高风险工具必须走：

```text
risk_level
required_roles
requires_confirmation
audit_log
rollback_plan
```

---

## 十四、核心链路四：MCP 工具请求

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

```text
Agent Runtime
 ↓
MCP Gateway
 ↓
Tool Discovery
 ↓
Permission Filter
 ↓
MCP Client
 ↓
MCP Server
 ↓
Enterprise System
 ↓
Tool Result
 ↓
Trace / Audit / Cost
```

MCP 阶段我们已经做过：

```text
MCP Server
MCP Gateway
Agent + MCP
企业 MCP Agent
```

在企业级架构里，MCP Gateway 是工具治理层，负责：

```text
1. MCP Server 注册
2. Tool Discovery
3. 权限过滤
4. 工具调用
5. 高风险审批
6. 调用日志
7. 工具版本管理
8. Server 健康检查
```

---

## 十五、核心链路五：Human-in-the-loop 审批

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

```text
Agent 选择高风险工具
 ↓
Runtime 暂停
 ↓
创建 approval request
 ↓
前端展示审批弹窗
 ↓
用户确认 / 拒绝
 ↓
Runtime 恢复执行
 ↓
继续调用工具或终止任务
```

LangGraph interrupts 文档说明，当触发 interrupt 时，图状态会通过 persistence 保存，并等待后续恢复；恢复需要 checkpointer 和 thread ID。这对退款、发邮件、执行 SQL、部署服务等高风险 Agent 操作非常适合。

---

## 十六、核心链路六：Multi-Agent 任务
```text
用户复杂目标
 ↓
Supervisor Agent
 ↓
Task Planner
 ↓
Worker Router
 ↓
Research Agent / Data Agent / Writer Agent / Reviewer Agent
 ↓
Aggregator
 ↓
Final Answer
 ↓
Trace / Review / Evaluation
```

企业级 Multi-Agent 要避免两个错误：

```text
1. 为了多而多
2. 所有 Agent 都看到所有上下文、拥有所有工具
```

正确做法：

```text
按任务拆分 Agent
按角色分配工具
按上下文最小化原则传递信息
用 Supervisor 统一调度
用 Trace 记录过程
用 Reviewer 做质量审查
```

---

## 十七、企业级 AI Agent 平台的核心模块清单

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

### 1. 用户与租户模块
```text
User
Tenant
Role
Permission
API Key
Team
Department
```

---

### 2. Agent 配置模块
```text
Agent
AgentVersion
ModelConfig
PromptConfig
ToolConfig
KnowledgeBaseBinding
MCPServerBinding
MemoryConfig
```

---

### 3. 会话与任务模块
```text
Conversation
Message
AgentRun
RunStep
RunTrace
ToolCall
Approval
Feedback
```

---

### 4. 知识库模块
```text
KnowledgeBase
Document
Chunk
Embedding
RetrievalLog
RAGFeedback
EvaluationCase
```

---

### 5. 工具与 MCP 模块
```text
Tool
ToolVersion
ToolCallLog
MCPServer
MCPTool
MCPResource
MCPPrompt
MCPApproval
```

---

### 6. 成本与限流模块
```text
TokenUsage
CostRecord
Quota
RateLimitRule
BudgetAlert
ModelUsageStats
```

---

### 7. 安全与审计模块
```text
AuditLog
RiskPolicy
SensitiveDataRule
PromptInjectionLog
DataAccessLog
ApprovalLog
```

---

### 8. 可观测模块
```text
Trace
Span
Metric
Log
ErrorEvent
LatencyStats
ToolLatencyStats
ModelLatencyStats
```

OpenTelemetry 的观测信号包括 traces、metrics、logs 等；同时日志与 traces、metrics 相关联会提高排查价值，OpenTelemetry 规范也强调 TraceId 和 SpanId 对日志关联的重要性。

---

## 十八、企业级 Agent 数据模型总览
核心实体关系：

```text
Tenant
 ├── User
 ├── Agent
 │    ├── AgentVersion
 │    ├── ModelConfig
 │    ├── PromptConfig
 │    ├── ToolBinding
 │    └── KnowledgeBaseBinding
 │
 ├── KnowledgeBase
 │    ├── Document
 │    ├── Chunk
 │    └── Embedding
 │
 ├── MCPServer
 │    ├── MCPTool
 │    ├── MCPResource
 │    └── MCPPrompt
 │
 ├── Conversation
 │    ├── Message
 │    └── AgentRun
 │          ├── RunStep
 │          ├── ToolCall
 │          ├── Approval
 │          └── Trace
 │
 └── CostRecord
```

---

## 十九、请求上下文 RequestContext 设计
企业级系统里，每次请求都要构造统一上下文。

```python
from dataclasses import dataclass, field
from typing import Any


@dataclass
class RequestContext:
    request_id: str
    trace_id: str
    tenant_id: str
    user_id: str
    roles: list[str]
    permissions: list[str]
    agent_id: str
    conversation_id: str | None = None
    run_id: str | None = None
    locale: str = "zh-CN"
    metadata: dict[str, Any] = field(default_factory=dict)
```

这个上下文会贯穿：

```text
API 层
Service 层
Agent Runtime
Tool Executor
RAG Retriever
MCP Gateway
Trace Logger
Cost Service
```

---

## 二十、Agent 配置模型设计
```python
from dataclasses import dataclass, field


@dataclass
class AgentModelConfig:
    provider: str
    model: str
    temperature: float = 0.2
    max_tokens: int = 4096
    timeout_seconds: int = 60


@dataclass
class AgentRuntimeConfig:
    runtime_type: str
    enable_memory: bool = True
    enable_rag: bool = False
    enable_mcp: bool = False
    enable_hitl: bool = True
    enable_streaming: bool = True
    recursion_limit: int = 30


@dataclass
class EnterpriseAgentConfig:
    agent_id: str
    tenant_id: str
    name: str
    description: str
    system_prompt: str
    model_config: AgentModelConfig
    runtime_config: AgentRuntimeConfig
    knowledge_base_ids: list[str] = field(default_factory=list)
    tool_names: list[str] = field(default_factory=list)
    mcp_server_ids: list[str] = field(default_factory=list)
```

---

## 二十一、运行时 State 设计
```python
from dataclasses import dataclass, field
from typing import Any


@dataclass
class EnterpriseAgentState:
    user_input: str
    messages: list[dict] = field(default_factory=list)
    intent: str | None = None
    plan: dict | None = None
    selected_tools: list[str] = field(default_factory=list)
    rag_context: list[dict] = field(default_factory=list)
    tool_results: list[dict] = field(default_factory=list)
    approvals: list[dict] = field(default_factory=list)
    final_answer: str | None = None
    errors: list[str] = field(default_factory=list)
    trace_events: list[dict[str, Any]] = field(default_factory=list)
```

这份 State 可以被 LangGraph 节点更新。

---

## 二十二、企业级 Agent Runtime 伪代码
```python
class EnterpriseAgentRuntime:
    def __init__(
        self,
        llm_provider,
        rag_service,
        tool_executor,
        mcp_gateway,
        memory_manager,
        trace_collector,
        cost_service,
    ):
        self.llm_provider = llm_provider
        self.rag_service = rag_service
        self.tool_executor = tool_executor
        self.mcp_gateway = mcp_gateway
        self.memory_manager = memory_manager
        self.trace_collector = trace_collector
        self.cost_service = cost_service

    async def run(
        self,
        context: RequestContext,
        agent_config: EnterpriseAgentConfig,
        user_input: str,
    ):
        state = EnterpriseAgentState(
            user_input=user_input
        )

        self.trace_collector.add_event(
            context.trace_id,
            "run_started",
            {
                "agent_id": agent_config.agent_id,
                "user_input": user_input,
            },
        )

        # 1. 加载记忆
        if agent_config.runtime_config.enable_memory:
            memories = await self.memory_manager.load(context)
            state.messages.extend(memories)

        # 2. 判断是否需要 RAG
        if agent_config.runtime_config.enable_rag:
            rag_context = await self.rag_service.retrieve(
                context=context,
                query=user_input,
                kb_ids=agent_config.knowledge_base_ids,
            )
            state.rag_context = rag_context

        # 3. 调模型或执行图
        answer = await self.llm_provider.chat(
            context=context,
            agent_config=agent_config,
            state=state,
        )

        # 4. 记录成本
        await self.cost_service.record_from_response(
            context=context,
            response=answer,
        )

        state.final_answer = answer.content

        self.trace_collector.add_event(
            context.trace_id,
            "run_finished",
            {
                "answer_preview": state.final_answer[:100],
            },
        )

        return state
```

---

## 二十三、生产环境目录结构
推荐：

```text
enterprise-ai-agent-platform/
├── app/
│   ├── main.py
│   ├── core/
│   │   ├── config.py
│   │   ├── security.py
│   │   ├── logging.py
│   │   ├── tracing.py
│   │   └── exceptions.py
│   │
│   ├── api/
│   │   ├── deps.py
│   │   └── v1/
│   │       ├── agents.py
│   │       ├── chat.py
│   │       ├── knowledge_bases.py
│   │       ├── documents.py
│   │       ├── tools.py
│   │       ├── mcp.py
│   │       ├── approvals.py
│   │       ├── traces.py
│   │       └── costs.py
│   │
│   ├── modules/
│   │   ├── identity/
│   │   ├── agents/
│   │   ├── runtime/
│   │   ├── llm/
│   │   ├── rag/
│   │   ├── tools/
│   │   ├── mcp/
│   │   ├── memory/
│   │   ├── hitl/
│   │   ├── observability/
│   │   ├── cost/
│   │   └── evaluation/
│   │
│   ├── db/
│   │   ├── session.py
│   │   ├── models/
│   │   └── migrations/
│   │
│   └── schemas/
│
├── tests/
├── scripts/
├── Dockerfile
├── docker-compose.yml
└── pyproject.toml
```

---

## 二十四、核心数据库表设计

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

### 1. Agent 表
```sql
CREATE TABLE agents (
    id BIGSERIAL PRIMARY KEY,
    agent_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'active',
    current_version VARCHAR(64),
    created_by VARCHAR(128),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 2. Agent Version 表
```sql
CREATE TABLE agent_versions (
    id BIGSERIAL PRIMARY KEY,
    agent_id VARCHAR(128) NOT NULL,
    version VARCHAR(64) NOT NULL,
    system_prompt TEXT NOT NULL,
    model_config JSONB NOT NULL,
    runtime_config JSONB NOT NULL,
    tool_config JSONB,
    rag_config JSONB,
    mcp_config JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE(agent_id, version)
);
```

---

### 3. Conversation 表
```sql
CREATE TABLE conversations (
    id BIGSERIAL PRIMARY KEY,
    conversation_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    agent_id VARCHAR(128) NOT NULL,
    title TEXT,
    status VARCHAR(32) DEFAULT 'active',
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 4. Message 表
```sql
CREATE TABLE messages (
    id BIGSERIAL PRIMARY KEY,
    message_id VARCHAR(128) NOT NULL UNIQUE,
    conversation_id VARCHAR(128) NOT NULL,
    role VARCHAR(32) NOT NULL,
    content TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 5. Agent Run 表
```sql
CREATE TABLE agent_runs (
    id BIGSERIAL PRIMARY KEY,
    run_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    agent_id VARCHAR(128) NOT NULL,
    conversation_id VARCHAR(128),
    status VARCHAR(32) NOT NULL,
    input TEXT,
    final_answer TEXT,
    error_message TEXT,
    started_at TIMESTAMP,
    finished_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 6. Run Step 表
```sql
CREATE TABLE agent_run_steps (
    id BIGSERIAL PRIMARY KEY,
    step_id VARCHAR(128) NOT NULL UNIQUE,
    run_id VARCHAR(128) NOT NULL,
    step_type VARCHAR(64) NOT NULL,
    name VARCHAR(255),
    status VARCHAR(32),
    input JSONB,
    output JSONB,
    error_message TEXT,
    latency_ms INT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 7. Tool Call 表
```sql
CREATE TABLE tool_calls (
    id BIGSERIAL PRIMARY KEY,
    tool_call_id VARCHAR(128) NOT NULL UNIQUE,
    run_id VARCHAR(128) NOT NULL,
    tool_name VARCHAR(255) NOT NULL,
    arguments JSONB,
    result JSONB,
    success BOOLEAN,
    risk_level VARCHAR(32),
    approved BOOLEAN DEFAULT FALSE,
    latency_ms INT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 8. Cost Record 表
```sql
CREATE TABLE cost_records (
    id BIGSERIAL PRIMARY KEY,
    record_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128),
    agent_id VARCHAR(128),
    run_id VARCHAR(128),
    provider VARCHAR(64),
    model VARCHAR(128),
    input_tokens INT DEFAULT 0,
    output_tokens INT DEFAULT 0,
    total_tokens INT DEFAULT 0,
    estimated_cost NUMERIC(12, 6) DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 二十五、企业级架构里的“同步”和“异步”
不是所有任务都要同步执行。

### 同步适合：
```text
1. 普通聊天
2. 简单问答
3. 简单工具查询
4. 短 RAG 问答
```

### 异步适合：
```text
1. 文档解析
2. Embedding 生成
3. 大批量评估
4. Deep Research
5. Multi-Agent 长任务
6. 报告生成
7. 大文件处理
```

架构：

```text
FastAPI
 ↓
TaskService
 ↓
Queue
 ↓
Worker
 ↓
DB / Object Storage
 ↓
前端轮询或 SSE 查看进度
```

---

## 二十六、企业级架构里的 Streaming
==AI 应用一定要重视流式输出。==

尤其是：

```text
1. 普通聊天 token 流
2. Agent 执行步骤流
3. Tool 调用事件流
4. Multi-Agent Trace 流
5. Human-in-the-loop 等待事件
```

推荐 SSE 事件：

```text
run.started
message.delta
tool.started
tool.finished
rag.retrieved
approval.required
agent.step
run.finished
run.error
```

LangGraph event streaming 文档提到，streaming 可以暴露 updates、values、messages、custom、checkpoints、tasks、debug 等不同事件模式；这类能力适合把 Agent 执行过程实时推给前端。

---

## 二十七、企业级架构里的权限
权限至少分四层：

```bash
1. 页面权限
2. API 权限
3. Agent 权限
4. Tool / KB / MCP Resource 权限
```

示例：

```text
用户可以使用客服 Agent
但不能使用财务 Agent

用户可以查订单
但不能执行退款

用户可以读取公开知识库
但不能读取 HR / 财务文档

用户可以调用只读 MCP Tool
但不能调用写操作 MCP Tool
```

第 61 章会专门展开权限体系。

---

## 二十八、企业级架构里的成本控制
成本来源：

```text
1. LLM input tokens
2. LLM output tokens
3. Embedding tokens
4. Reranker 调用
5. 工具调用
6. 搜索 API
7. 向量数据库
8. 文件存储
9. GPU / 推理资源
```

必须统计：

```text
按租户
按用户
按 Agent
按模型
按会话
按任务
按天 / 周 / 月
```

第 62 章会专门展开限流与成本控制。

---

## 二十九、企业级架构里的安全
安全至少包含：

```bash
1. Prompt Injection 防护
2. Sensitive Data 脱敏
3. Tool 权限校验
4. RAG 文档权限过滤
5. MCP Resource 权限控制
6. 高风险工具 HITL
7. 审计日志
8. 数据隔离
9. 输出安全审查
10. 供应链安全
```

NIST Generative AI Profile 是 AI RMF 的生成式 AI 配套资源，强调生成式 AI 的风险管理需要跨生命周期和组织流程考虑；企业 Agent 平台应把安全、治理、评估和监控作为架构内置能力，而不是上线后再补。

第 63 章会专门展开 Agent 安全。

---

## 三十、企业级架构里的可观测
普通后端可观测看：

```text
HTTP 请求
数据库
缓存
错误日志
CPU / 内存
```

Agent 可观测还要看：

```text
1. LLM 调用耗时
2. Token 消耗
3. Prompt 版本
4. RAG 检索 query
5. 检索命中文档
6. Rerank 分数
7. Tool 调用参数
8. Tool 调用结果
9. Agent Step
10. HITL 等待时间
11. Multi-Agent 子任务
12. 最终答案质量
```

第 64 章会专门展开可观测性。

---

## 三十一、企业级架构里的性能优化
关键优化方向：

```text
1. 模型路由
2. Prompt 压缩
3. Context 裁剪
4. RAG 缓存
5. Embedding 批处理
6. Tool 调用并行
7. 流式输出
8. 长任务异步化
9. Redis 缓存
10. 数据库索引
11. Vector DB 参数优化
12. 前端虚拟列表和消息增量渲染
```

第 65 章会专门展开性能优化。

---

## 三十二、企业级架构里的部署
推荐环境：

```text
dev
test
staging
prod
```

推荐部署方式：

```bash
Docker
Docker Compose
Kubernetes
CI/CD
Nginx / API Gateway
Managed PostgreSQL
Managed Redis
Object Storage
Observability Stack
```

第 66、67 章会讲 Docker 和 CI/CD。

---

## 三十三、企业级 AI Agent 平台代码骨架
新增目录：

```text
app/enterprise_architecture/
├── __init__.py
├── schemas.py
├── architecture.py
├── service.py
├── demo_01_layers.py
├── demo_02_request_flow.py
├── demo_03_module_map.py
├── demo_04_database_design.py
└── demo_05_full_architecture.py
```

==本章代码重点不是跑复杂业务，而是输出企业级架构蓝图，方便后面第 68～70 章落成毕业项目。==

---

## 三十四、定义架构 Schema
```python
from dataclasses import dataclass, field


@dataclass
class ArchitectureLayer:
    name: str
    responsibility: str
    modules: list[str]
    key_points: list[str]


@dataclass
class RequestFlowStep:
    order: int
    name: str
    description: str
    input: str
    output: str


@dataclass
class EnterpriseArchitectureBlueprint:
    name: str
    description: str
    layers: list[ArchitectureLayer]
    request_flows: list[RequestFlowStep]
    core_modules: list[str]
    database_tables: list[str]
    risks: list[str]
    next_steps: list[str]
```

---

## 三十五、实现架构蓝图 Service
```python
class EnterpriseArchitectureService:
    def build_blueprint(self) -> EnterpriseArchitectureBlueprint:
        layers = [
            ArchitectureLayer(
                name="Frontend Layer",
                responsibility="负责对话、Agent 配置、知识库管理、Trace 展示和审批交互。",
                modules=[
                    "Chat UI",
                    "Agent Builder",
                    "Knowledge Base Console",
                    "Tool Trace Panel",
                    "Approval Console",
                    "Cost Dashboard",
                ],
                key_points=[
                    "SSE 流式渲染",
                    "Markdown 渲染",
                    "Source 引用展示",
                    "Tool Call Timeline",
                    "Human-in-the-loop 弹窗",
                ],
            ),
            ArchitectureLayer(
                name="API Gateway / BFF Layer",
                responsibility="负责认证、租户、权限、限流、请求校验和流式输出。",
                modules=[
                    "Auth Middleware",
                    "Tenant Resolver",
                    "Rate Limiter",
                    "SSE Gateway",
                    "Request Validator",
                ],
                key_points=[
                    "统一 RequestContext",
                    "统一错误码",
                    "统一 Trace ID",
                ],
            ),
            ArchitectureLayer(
                name="Agent Runtime Layer",
                responsibility="负责 Agent 编排、状态管理、工具调用、RAG、MCP、HITL 和 Streaming。",
                modules=[
                    "LangGraph Runtime",
                    "State Manager",
                    "Tool Executor",
                    "RAG Executor",
                    "MCP Executor",
                    "HITL Manager",
                ],
                key_points=[
                    "Checkpoint",
                    "Memory",
                    "Human-in-the-loop",
                    "Multi-Agent",
                ],
            ),
        ]

        flows = [
            RequestFlowStep(
                order=1,
                name="Create Run",
                description="前端发起 Agent Run 请求。",
                input="user_input, agent_id, conversation_id",
                output="run_id, trace_id",
            ),
            RequestFlowStep(
                order=2,
                name="Load Agent Config",
                description="加载 Agent 当前版本配置。",
                input="agent_id",
                output="model_config, prompt_config, tool_config, rag_config",
            ),
            RequestFlowStep(
                order=3,
                name="Execute Runtime",
                description="执行 LangGraph / Agent Runtime。",
                input="RequestContext + AgentState",
                output="stream events + final_answer",
            ),
        ]

        return EnterpriseArchitectureBlueprint(
            name="Enterprise AI Agent Platform",
            description="企业级 AI Agent 平台总体架构蓝图。",
            layers=layers,
            request_flows=flows,
            core_modules=[
                "Identity",
                "Agent Config",
                "Agent Runtime",
                "LLM Provider",
                "RAG",
                "MCP Gateway",
                "Tool Executor",
                "HITL",
                "Cost",
                "Observability",
                "Evaluation",
            ],
            database_tables=[
                "agents",
                "agent_versions",
                "conversations",
                "messages",
                "agent_runs",
                "agent_run_steps",
                "tool_calls",
                "cost_records",
                "audit_logs",
            ],
            risks=[
                "Prompt Injection",
                "Tool 越权调用",
                "RAG 文档越权",
                "成本失控",
                "缺少 Trace 难以排查",
            ],
            next_steps=[
                "设计权限体系",
                "设计成本与限流",
                "设计安全策略",
                "设计可观测体系",
                "设计生产部署方案",
            ],
        )
```

---

## 三十六、FastAPI 接口设计
本章可以提供：

```http
GET /enterprise-architecture/blueprint
GET /enterprise-architecture/layers
GET /enterprise-architecture/request-flows
GET /enterprise-architecture/modules
GET /enterprise-architecture/health
```

---

## 三十七、生产架构检查清单
上线前至少检查：

```text
1. 是否有租户隔离
2. 是否有用户权限
3. 是否有 Agent 版本管理
4. 是否有 Prompt 版本管理
5. 是否有 RAG 文档权限过滤
6. 是否有 Tool 权限校验
7. 是否有高风险工具审批
8. 是否有 Token 成本统计
9. 是否有限流和降级
10. 是否有完整 Trace
11. 是否有错误日志
12. 是否有评估反馈
13. 是否有部署回滚
14. 是否有数据备份
15. 是否有安全审计
```

---

## 三十八、面试回答：企业级 AI Agent 整体架构怎么设计
```bash
我会把企业级 AI Agent 平台分成几层。

第一层是前端层，包括 Chat UI、Agent 配置、知识库管理、工具调用 Trace、审批页面和成本看板。

第二层是 API Gateway / BFF，负责认证、租户识别、权限校验、限流、SSE 流式输出和统一错误处理。

第三层是 Agent 应用层，包括 ChatService、AgentService、AgentRunService、KnowledgeBaseService、MCPGatewayService、HITLApprovalService、CostService 等。

第四层是 Agent Runtime 层，负责真正的 Agent 编排，比如 LangGraph、DeepAgents、Multi-Agent、State、Memory、Checkpoint、Tool Calling、RAG、MCP 和 Human-in-the-loop。

第五层是能力层，包括 LLM Provider、Embedding、RAG、Vector DB、Tool Registry、MCP Gateway、Prompt Service 和 Evaluation。

最底层是基础设施层，包括 PostgreSQL、Redis、对象存储、向量数据库、消息队列、OpenTelemetry、Docker 和 CI/CD。
```

---

## 三十九、面试回答：企业级 Agent 和普通 ChatBot 的区别
```text
普通 ChatBot 通常只是一个聊天接口，用户输入问题，后端调用模型，然后返回答案。

企业级 Agent 平台要复杂很多。它要支持多 Agent、多模型、多知识库、多工具、MCP、权限、租户隔离、成本统计、限流降级、Human-in-the-loop、安全审计、Trace 和评估反馈。

所以企业级 Agent 的核心不是“能不能回答”，而是“能不能安全、稳定、可控、可观测、可运营地回答，并且能和企业系统产生真实业务动作”。
```

---

## 四十、面试回答：为什么需要 Agent Runtime 层
```text
Agent Runtime 层是为了把模型调用、工具调用、RAG、MCP、Memory、Human-in-the-loop 和 Multi-Agent 编排统一起来。

如果没有 Runtime 层，每个业务 Agent 都会自己写一套调用逻辑，后面会很难维护。Runtime 层可以统一处理 State、Checkpoint、Streaming、Tool Executor、Trace、Cost 和 Error Handling。

比如 LangGraph 就很适合作为 Runtime 底座，因为它支持状态图编排、持久化、流式输出和 Human-in-the-loop。
```

---

## 四十一、面试回答：企业级 Agent 平台的难点是什么
```bash
难点主要有五个。

第一是权限。Agent 不只是回答问题，它可能会读取知识库、调用工具、操作企业系统，所以必须做好用户、角色、租户、知识库、工具和 MCP Resource 的权限控制。

第二是成本。LLM、Embedding、Rerank、搜索 API 都会产生成本，所以必须按租户、用户、Agent、模型和任务统计 Token 与费用，并做限流。

第三是安全。要防 Prompt Injection、数据泄露、工具越权、高风险操作失控，所以需要安全策略、内容审查、HITL 和审计日志。

第四是可观测。Agent 过程不是普通接口调用，它有模型调用、检索、工具调用、多 Agent 子任务，必须记录完整 Trace。

第五是稳定性。模型可能超时，工具可能失败，RAG 可能无结果，长任务可能中断，所以需要重试、降级、Checkpoint 和异步任务。
```

---

## 四十二、简历亮点怎么写
```text
企业级 AI Agent 平台整体架构设计：
负责设计企业级 AI Agent 平台总体架构，将系统拆分为前端交互层、API Gateway / BFF 层、Agent 应用层、Agent Runtime 层、能力层和基础设施层。平台支持多 Agent、多模型、多知识库、Tool Calling、MCP 工具生态、RAG 检索增强、Multi-Agent 协作、Human-in-the-loop 审批、成本统计、限流降级、安全审计和全链路可观测。

在 Runtime 层，基于 LangGraph / DeepAgents 思路抽象 Agent 编排、State 管理、Tool Executor、RAG Executor、MCP Executor、Memory Manager、Checkpoint Manager、HITL Manager 和 Trace Collector，统一处理 Agent 执行过程中的状态流转、工具调用、知识库检索、审批中断、流式输出和错误恢复。

在治理层，设计租户隔离、角色权限、知识库 ACL、工具风险等级、审批流、Token 成本记录、Tool Call Trace、Agent Run Step 和审计日志等模块，保证企业 Agent 应用可控、可审计、可运营、可扩展。
```

---

## 四十三、常见错误一：只有 /chat 接口

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
/chat -> LLM -> answer
```

正确：

```text
Agent Run / Conversation / Message / Trace / Tool Call / Cost / Feedback 全链路设计。
```

---

## 四十四、常见错误二：没有 Runtime 抽象
错误：

```text
每个 Agent 自己写模型调用、RAG、Tool Calling。
```

正确：

```text
统一 AgentRuntime，业务 Agent 只配置能力。
```

---

## 四十五、常见错误三：权限只做到页面层
错误：

```text
前端按钮隐藏，就认为安全了。
```

正确：

```text
API、Agent、RAG、Tool、MCP Server 全链路权限校验。
```

---

## 四十六、常见错误四：没有成本统计

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
上线后才发现 Token 成本爆炸。
```

正确：

```text
每次模型调用都记录 provider、model、input_tokens、output_tokens、cost。
```

---

## 四十七、常见错误五：没有 Trace
错误：

```text
用户说回答错了，但不知道检索了什么、调了什么工具、用了哪个 Prompt。
```

正确：

```text
记录 Agent Run、Run Step、RAG Retrieval、Tool Call、MCP Call、LLM Call 和 final_answer。
```

---

## 四十八、本章完整复习
这一章我们完成了：

```text
1. 理解第十阶段企业级 AI Agent 平台定位
2. 理解企业级 Agent 和 Chat Demo 的区别
3. 设计企业级总体架构
4. 设计前端层
5. 设计 API Gateway / BFF 层
6. 设计 Agent Application Layer
7. 设计 Agent Runtime Layer
8. 设计 Capability Layer
9. 设计 Data & Infra Layer
10. 梳理普通 Chat 请求链路
11. 梳理 RAG 问答链路
12. 梳理 Tool Calling 链路
13. 梳理 MCP 工具链路
14. 梳理 Human-in-the-loop 链路
15. 梳理 Multi-Agent 链路
16. 梳理核心模块清单
17. 设计 RequestContext
18. 设计 EnterpriseAgentConfig
19. 设计 EnterpriseAgentState
20. 设计 Agent Runtime 伪代码
21. 设计生产项目目录结构
22. 设计核心数据库表
23. 区分同步任务和异步任务
24. 设计 Streaming 事件
25. 梳理权限、成本、安全、可观测、性能、部署
26. 给出架构蓝图代码骨架
27. 给出上线检查清单
28. 准备面试回答话术
29. 准备简历亮点描述
30. 总结常见错误
```

---

## 四十九、课后任务一：画出架构图
要求：

```text
1. 画出 Frontend / API / Agent Service / Runtime / Capability / Infra 六层架构
2. 标出 RAG、MCP、Tool、Memory、HITL 在哪一层
3. 标出 PostgreSQL、Redis、Vector DB、Object Storage 在哪一层
```

---

## 五十、课后任务二：设计 RequestContext
要求：

```text
1. 定义 request_id
2. 定义 trace_id
3. 定义 tenant_id
4. 定义 user_id
5. 定义 roles / permissions
6. 说明它会传递到哪些模块
```

---

## 五十一、课后任务三：设计 Agent Run 表
要求：

```text
1. 设计 agent_runs
2. 设计 agent_run_steps
3. 设计 tool_calls
4. 设计 cost_records
5. 说明每张表解决什么问题
```

---

## 五十二、课后任务四：设计 SSE 事件
要求：

```text
1. run.started
2. message.delta
3. rag.retrieved
4. tool.started
5. tool.finished
6. approval.required
7. run.finished
8. run.error
```

---

## 五十三、课后任务五：拆分平台模块
要求：

```text
1. Identity 模块
2. Agent 模块
3. Runtime 模块
4. RAG 模块
5. MCP 模块
6. Cost 模块
7. Observability 模块
8. Evaluation 模块
```

---

## 五十四、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 60 章我们就讲完了。

这一章我们正式进入企业级 AI Agent 平台阶段。

大家要记住：

```text
企业级 AI Agent 平台，不是一个 /chat 接口。
它是一套围绕模型、知识库、工具、权限、成本、安全、可观测和部署构建的工程化系统。
```

一个完整架构至少分成：

```text
Frontend Layer
API Gateway / BFF Layer
Agent Application Layer
Agent Runtime Layer
Capability Layer
Data & Infra Layer
```

前面学过的能力，在这里都有位置：

```text
LLM Provider 在能力层
RAG 在能力层
MCP Gateway 在能力层
LangGraph 在 Runtime 层
Multi-Agent 在 Runtime 层
权限在 API 层和治理层
成本在 Cost Service
Trace 在 Observability
PostgreSQL / Redis / Vector DB 在 Infra 层
```

面试里你可以这样总结：

```text
我设计企业级 AI Agent 平台时，会分成前端层、API Gateway、Agent 应用层、Agent Runtime、能力层和基础设施层。Runtime 层统一处理 LangGraph 编排、State、Memory、Checkpoint、Tool Calling、RAG、MCP、Human-in-the-loop 和 Multi-Agent；能力层提供 LLM Provider、Embedding、Vector DB、Tool Registry、MCP Gateway 和 Evaluation；治理层则负责权限、租户隔离、成本统计、安全审计和可观测。这样可以保证 Agent 应用不是 Demo，而是可控、可审计、可运营、可扩展的企业系统。
```

==这就是企业级 AI Agent 整体架构。==

---

---

> [!success] 一句话带走
> ==企业级架构图的价值，是让后面七章的每一块治理能力都有明确的落点。==

> [!quote] 关于本文档
> 由原始讲义 `第 60 章｜企业级 AI Agent 整体架构.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
