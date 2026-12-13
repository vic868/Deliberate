---
title: "第 69 章｜企业级 AI Agent 平台架构设计"
chapter: "69"
source: "第 69 章｜企业级 AI Agent 平台架构设计.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - 企业级
  - 架构设计
  - platform
---

# 第 69 章｜企业级 AI Agent 平台架构设计

> [!abstract] 本章重点
>
> - ==把需求里的模块摆进分层，并定好通信方式== — 前端 / 后端 / Runtime / 数据各自归位。
> - ==Agent Runtime 与 Graph 架构单独设计== — 执行流程、状态、节点是可插拔的，不写死在业务里。
> - ==Model Gateway 统一收口模型调用== — 鉴权、限流、成本统计、模型切换都在这一层。
> - ==后端分层调用关系要单向== — 上层依赖下层，避免循环引用。

> [!note] 大白话
>
> - **Model Gateway**：所有模型请求的统一入口，顺带管密钥、限流和计费。

> [!info] 导航与来源
> - 原始讲义：[[第 69 章｜企业级 AI Agent 平台架构设计|打开原始讲义]]
> - [[第 68 章｜企业级 AI Agent 平台需求分析|上一章｜第 68 章]]
> - [[第 70 章｜企业实战项目开发：Enterprise AI Agent Platform|下一章｜第 70 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#架构设计]]
- [[#二、本章一句话结论]]
- [[#三、架构设计的核心目标]]
- [[#四、平台整体架构图]]
- [[#五、平台分层架构]]
- [[#六、前端架构设计]]
- [[#七、后端架构设计]]
- [[#八、后端分层调用关系]]
- [[#九、Agent Runtime 架构设计]]
- [[#十、Graph 架构设计]]
- [[#十一、Model Gateway 架构设计]]
- [[#十二、RAG Service 架构设计]]
- [[#十三、Tool Registry 架构设计]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

上一章我们完成了：

```text
第 68 章｜企业级 AI Agent 平台需求分析
```

上一章解决的是：

```text
这个平台到底要做什么？
谁来用？
有哪些业务场景？
有哪些功能模块？
MVP 范围是什么？
页面有哪些？
接口有哪些？
实体有哪些？
```

这一章继续往下走：

## 架构设计
也就是把“需求”落成“技术方案”。

这一章要解决：

```bash
前端怎么拆？
后端怎么拆？
数据库怎么设计？
Agent Runtime 怎么执行？
模型怎么统一接入？
RAG 怎么封装？
Tool 怎么管理？
MCP 怎么接入？
权限怎么拦截？
成本怎么统计？
安全怎么治理？
Trace 怎么追踪？
Docker 和 CI/CD 怎么承接？
```

==FastAPI 官方的大型应用文档推荐用多个文件和 `APIRouter` 组织复杂应用，把不同业务路由拆开再统一注册到主应用，这非常适合企业级 Agent 平台按领域模块拆分。==

---

## 二、本章一句话结论
一句话：

```text
企业级 AI Agent 平台架构设计，本质上是把 Agent 创建、模型调用、RAG 检索、Tool / MCP 调用、权限、成本、安全、Trace 和部署这些能力拆成稳定的基础设施层，让不同业务 Agent 只做配置和编排，而不是每个 Agent 都重新造一套底层能力。
```

口语化一点：

```text
不要把企业级 Agent 平台写成一个巨大 Chat 接口。

正确做法是：

前端有平台工作台；
后端有领域服务；
Agent Runtime 负责编排执行；
Model Gateway 统一接模型；
RAG Service 统一接知识库；
Tool Registry 统一接业务工具；
MCP Gateway 统一接 MCP Server；
Permission / Cost / Security / Trace 负责治理。

业务 Agent 只负责配置：
我是谁，
用什么模型，
查什么知识库，
能调什么工具，
怎么执行。
```

---

## 三、架构设计的核心目标

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

企业级 AI Agent 平台架构要满足 8 个目标。

```bash
1. 可扩展：后续可以新增客服 Agent、销售 Agent、HR Agent、研发 Agent
2. 可治理：权限、成本、安全、审批、审计都能统一管
3. 可观测：每一次 Agent Run 都能追踪
4. 可插拔：模型、RAG、Tool、MCP 都能替换
5. 可部署：Docker 一键启动，CI/CD 自动发布
6. 可维护：模块边界清晰，不写成一坨代码
7. 可复用：底层能力复用，业务 Agent 只做配置
8. 可演进：从教学版到数据库版，再到生产版
```

---

## 四、平台整体架构图
```text
┌───────────────────────────────────────────────────────────────┐
│                         Frontend                              │
│  Dashboard / Agent Studio / KB Console / Tool Center / Trace   │
└───────────────────────────────┬───────────────────────────────┘
                                │
┌───────────────────────────────▼───────────────────────────────┐
│                         API Gateway                           │
│        Auth / Tenant / RateLimit / RequestLog / CORS           │
└───────────────────────────────┬───────────────────────────────┘
                                │
┌───────────────────────────────▼───────────────────────────────┐
│                      Application Services                      │
│ AgentService / KBService / ToolService / MCPService / Cost     │
│ PermissionService / SecurityService / TraceService / Approval  │
└───────────────────────────────┬───────────────────────────────┘
                                │
┌───────────────────────────────▼───────────────────────────────┐
│                         Agent Runtime                         │
│     LangGraph Runtime / Supervisor / Workflow / Memory         │
│     Tool Calling / RAG / Human-in-the-loop / Streaming         │
└───────────────┬──────────────────────┬────────────────────────┘
                │                      │
┌───────────────▼──────────────┐ ┌─────▼────────────────────────┐
│        Model Gateway          │ │        Capability Layer       │
│ OpenAI / DeepSeek / Qwen ...  │ │ RAG / Tool Registry / MCP     │
└───────────────┬──────────────┘ └─────┬────────────────────────┘
                │                      │
┌───────────────▼──────────────────────▼────────────────────────┐
│                         Data Layer                            │
│ PostgreSQL / pgvector / Redis / Object Storage / Trace Store   │
└───────────────────────────────────────────────────────────────┘
```

LangGraph 官方文档把 LangGraph 定位为支持持久执行、流式输出、人类参与和状态持久化的 Agent 编排运行时，这类能力适合放在平台的 Agent Runtime 层，而不是散落在每个业务接口里。

---

## 五、平台分层架构
==企业级平台建议分成 9 层。==

```text
1. Frontend Layer
2. API Gateway Layer
3. Application Service Layer
4. Agent Runtime Layer
5. Model Gateway Layer
6. RAG Layer
7. Tool / MCP Capability Layer
8. Governance Layer
9. Data & Infra Layer
```

---

### 1. Frontend Layer
负责：

```text
1. 管理后台页面
2. Agent 创建和调试
3. Chat 流式交互
4. 知识库管理
5. Tool / MCP 管理
6. Trace Timeline
7. 成本看板
8. 审批页面
```

---

### 2. API Gateway Layer
负责：

```text
1. 用户认证
2. 租户解析
3. 请求限流
4. 请求日志
5. CORS
6. 统一错误处理
7. API 版本管理
```

---

### 3. Application Service Layer
负责业务逻辑：

```text
AgentService
PromptService
ModelService
KnowledgeBaseService
DocumentService
ToolService
MCPService
ConversationService
AgentRunService
ApprovalService
CostService
SecurityService
TraceService
```

---

### 4. Agent Runtime Layer
负责 Agent 执行：

```text
1. 加载 Agent 配置
2. 加载 Prompt
3. 创建 Graph / Workflow
4. 执行 RAG
5. 执行 Tool Calling
6. 执行 MCP 调用
7. 管理 Memory
8. 管理 Streaming
9. 管理 checkpoint
10. 处理 Human-in-the-loop
```

==LangGraph 的持久化文档说明，图状态可以通过 checkpoint 保存；生产环境建议使用 PostgreSQL、MongoDB、Redis 等持久化存储，而不是只存在内存里。==

---

### 5. Model Gateway Layer
负责统一模型调用：

```text
1. 多模型 Provider 适配
2. Chat Completion
3. Streaming
4. Structured Output
5. Tool Calling
6. Embedding
7. Rerank
8. Token Usage
9. 成本计算
10. 降级和重试
```

---

### 6. RAG Layer
负责知识库能力：

```text
1. 文档解析
2. Chunk 切分
3. Embedding
4. Vector Search
5. Hybrid Search
6. Rerank
7. Context Builder
8. 权限过滤
9. 引用来源
10. 召回评估
```

---

### 7. Tool / MCP Capability Layer
负责外部能力接入：

```bash
Tool Registry
Tool Executor
MCP Gateway
MCP Server Registry
MCP Tool Sync
MCP Resource Access
Tool Permission
Tool Approval
Tool Audit
```

MCP 规范中，Server 可以向客户端暴露 tools、resources、prompts 等能力，并且消息遵循 JSON-RPC 2.0；所以平台架构里需要 MCP Gateway 做统一连接、授权、调用和审计。

---

### 8. Governance Layer
负责治理：

```text
Permission
Cost
Quota
Rate Limit
Security Guard
Approval
Audit Log
Observability
```

---

### 9. Data & Infra Layer
负责基础设施：

```text
PostgreSQL
pgvector
Redis
Object Storage
Docker
Nginx
CI/CD
OpenTelemetry
Log Collector
```

OpenTelemetry 是 vendor-neutral 的可观测框架，可以统一采集 traces、metrics、logs；企业级 Agent 平台可以用它把普通 API 调用和 Agent 执行链路串到同一套观测系统里。

---

## 六、前端架构设计
前端可以用：

```text
Vue3 + TypeScript + Vite + Pinia + Vue Router + Element Plus
```

或者：

```text
React + TypeScript + Vite + Zustand + React Router + Ant Design
```

课程里可以任选一种。

==如果面向前端学员，我建议用：==

```text
Vue3 + TypeScript + Vite + Pinia + Element Plus
```

因为企业后台场景很适合 Vue3。

---

### 前端目录结构
```text
src/
├── api/
│   ├── request.ts
│   ├── agents.ts
│   ├── models.ts
│   ├── knowledge-bases.ts
│   ├── tools.ts
│   ├── mcp.ts
│   ├── conversations.ts
│   ├── traces.ts
│   ├── costs.ts
│   └── approvals.ts
│
├── layouts/
│   ├── BasicLayout.vue
│   └── BlankLayout.vue
│
├── router/
│   ├── index.ts
│   └── guards.ts
│
├── stores/
│   ├── auth.ts
│   ├── user.ts
│   ├── agent.ts
│   └── app.ts
│
├── views/
│   ├── dashboard/
│   ├── agents/
│   ├── knowledge-bases/
│   ├── models/
│   ├── prompts/
│   ├── tools/
│   ├── mcp/
│   ├── chat/
│   ├── traces/
│   ├── costs/
│   ├── approvals/
│   ├── security/
│   └── settings/
│
├── components/
│   ├── AgentSelector/
│   ├── ChatPanel/
│   ├── MarkdownRenderer/
│   ├── TraceTimeline/
│   ├── JsonViewer/
│   ├── CostCard/
│   └── PermissionGuard/
│
├── composables/
│   ├── useSSE.ts
│   ├── useChatStream.ts
│   ├── useBufferedText.ts
│   ├── usePermission.ts
│   └── usePagination.ts
│
└── main.ts
```

---

### 前端核心页面
```text
/dashboard
/agents
/agents/create
/agents/:id/edit
/agents/:id/debug
/knowledge-bases
/knowledge-bases/:id
/tools
/tools/:id
/mcp-servers
/mcp-servers/:id
/chat
/conversations
/traces
/traces/:trace_id
/costs
/approvals
/security-events
/audit-logs
/settings/users
/settings/roles
```

---

### 前端核心组件
```text
1. AgentConfigForm：Agent 配置表单
2. PromptEditor：Prompt 编辑器
3. ModelSelector：模型选择器
4. KnowledgeBaseSelector：知识库选择器
5. ToolSelector：Tool 选择器
6. MCPServerSelector：MCP 选择器
7. ChatPanel：聊天窗口
8. SourceList：引用来源
9. ToolCallPanel：工具调用面板
10. TraceTimeline：Trace 时间线
11. CostSummaryCard：成本卡片
12. ApprovalPanel：审批面板
```

---

## 七、后端架构设计
后端采用 FastAPI。

核心原则：

```text
1. 按领域拆模块
2. API 层只处理请求响应
3. Service 层处理业务逻辑
4. Repository 层处理数据库
5. Runtime 层处理 Agent 执行
6. Gateway 层处理外部系统
7. Guard 层处理权限、安全、成本
```

---

### 后端目录结构
```text
app/
├── main.py
├── api/
│   ├── deps.py
│   └── v1/
│       ├── api.py
│       ├── agents.py
│       ├── models.py
│       ├── prompts.py
│       ├── knowledge_bases.py
│       ├── documents.py
│       ├── tools.py
│       ├── mcp_servers.py
│       ├── chat.py
│       ├── conversations.py
│       ├── traces.py
│       ├── costs.py
│       ├── approvals.py
│       └── security_events.py
│
├── core/
│   ├── config.py
│   ├── database.py
│   ├── redis.py
│   ├── security.py
│   ├── logging.py
│   └── exceptions.py
│
├── modules/
│   ├── agents/
│   ├── models/
│   ├── prompts/
│   ├── knowledge_bases/
│   ├── documents/
│   ├── retrieval/
│   ├── tools/
│   ├── mcp/
│   ├── conversations/
│   ├── agent_runs/
│   ├── permissions/
│   ├── approvals/
│   ├── costs/
│   ├── security/
│   ├── observability/
│   └── audit/
│
├── runtime/
│   ├── agent_runtime.py
│   ├── graph_builder.py
│   ├── state.py
│   ├── nodes.py
│   ├── edges.py
│   ├── memory.py
│   └── streaming.py
│
├── gateways/
│   ├── model_gateway/
│   ├── rag_gateway/
│   ├── tool_gateway/
│   └── mcp_gateway/
│
└── shared/
    ├── schemas.py
    ├── pagination.py
    ├── response.py
    └── utils.py
```

---

## 八、后端分层调用关系
```text
API Router
  ↓
Dependency
  ↓
Permission Guard
  ↓
Application Service
  ↓
Repository / Runtime / Gateway
  ↓
Database / Redis / LLM / Tool / MCP
```

示例：

```http
POST /api/v1/chat/stream
  ↓
ChatRouter
  ↓
get_current_user
  ↓
PermissionGuard.check_agent_use
  ↓
ConversationService.create_message
  ↓
AgentRunService.create_run
  ↓
AgentRuntime.run_stream
  ↓
ModelGateway / RAGService / ToolGateway / MCPGateway
  ↓
TraceService.record_span
  ↓
SSE 返回前端
```

---

## 九、Agent Runtime 架构设计
==Agent Runtime 是平台核心。==

它负责把 Agent 配置变成一次可执行的 Agent Run。

---

### Agent Runtime 职责
```text
1. 加载 AgentDefinition
2. 加载 AgentVersion
3. 加载 Prompt
4. 加载模型配置
5. 加载知识库绑定
6. 加载 Tool / MCP 绑定
7. 构建运行状态 State
8. 构建 LangGraph Workflow
9. 执行节点
10. 发送 Streaming Event
11. 记录 Trace
12. 记录 Cost
13. 处理错误和中断
```

---

### Agent Runtime 架构图
```text
AgentRuntime
├── AgentConfigLoader
├── PromptBuilder
├── ContextBuilder
├── GraphBuilder
├── StateManager
├── MemoryManager
├── StreamManager
├── RuntimeGuard
│   ├── PermissionGuard
│   ├── CostGuard
│   └── SecurityGuard
└── RuntimeObservers
    ├── TraceObserver
    ├── CostObserver
    └── AuditObserver
```

---

### Agent Run 执行流程
```text
用户发送问题
 ↓
创建 AgentRun
 ↓
加载 Agent 配置
 ↓
权限检查
 ↓
成本预算检查
 ↓
安全检查
 ↓
构建 Graph
 ↓
执行 RAG Node
 ↓
执行 LLM Node
 ↓
执行 Tool / MCP Node
 ↓
输出安全检查
 ↓
记录 Trace / Cost / Audit
 ↓
返回最终回答
```

---

## 十、Graph 架构设计
平台里可以支持多种 Agent 执行模式。

```text
1. Simple Chat Graph
2. RAG Chat Graph
3. Tool Calling Graph
4. Supervisor Multi-Agent Graph
5. Deep Research Graph
6. Human Approval Graph
```

---

### GraphBuilder 设计
```python
class GraphBuilder:
    def build(self, agent_config: AgentConfig):
        if agent_config.mode == "simple_chat":
            return self._build_simple_chat_graph(agent_config)

        if agent_config.mode == "rag":
            return self._build_rag_graph(agent_config)

        if agent_config.mode == "tool_calling":
            return self._build_tool_graph(agent_config)

        if agent_config.mode == "supervisor":
            return self._build_supervisor_graph(agent_config)

        if agent_config.mode == "approval":
            return self._build_approval_graph(agent_config)

        raise ValueError(f"Unsupported agent mode: {agent_config.mode}")
```

---

### Runtime State 设计
```python
from typing import TypedDict, Any


class AgentRuntimeState(TypedDict, total=False):
    tenant_id: str
    user_id: str
    agent_id: str
    run_id: str
    trace_id: str

    user_input: str
    messages: list[dict[str, Any]]

    retrieved_chunks: list[dict[str, Any]]
    selected_tools: list[dict[str, Any]]
    tool_results: list[dict[str, Any]]
    mcp_results: list[dict[str, Any]]

    final_answer: str
    status: str
    error_message: str | None

    token_usage: dict[str, int]
    cost: float

    approval_required: bool
    approval_id: str | None
```

---

## 十一、Model Gateway 架构设计
Model Gateway 负责统一接入模型供应商。

---

### 为什么需要 Model Gateway
不能在业务代码里到处写：

```python
openai.chat.completions.create(...)
```

也不能到处写：

```python
deepseek_client.chat(...)
```

否则后续会出现：

```text
1. 模型切换困难
2. Token 统计不统一
3. 成本计算不统一
4. Streaming 事件不统一
5. Tool Calling 格式不统一
6. 错误重试不统一
7. 降级策略不统一
```

---

### Model Gateway 职责
```text
1. provider 适配
2. model 路由
3. chat 调用
4. streaming 调用
5. structured output
6. tool calling
7. embedding
8. rerank
9. token usage 统计
10. cost 计算
11. retry / fallback
12. circuit breaker
```

---

### Model Gateway 接口
```python
class ModelGateway:
    async def chat(self, request: ChatModelRequest) -> ChatModelResponse:
        pass

    async def stream_chat(self, request: ChatModelRequest):
        pass

    async def embed(self, request: EmbeddingRequest) -> EmbeddingResponse:
        pass

    async def rerank(self, request: RerankRequest) -> RerankResponse:
        pass
```

---

### Model Provider Adapter
```text
ModelGateway
├── OpenAIAdapter
├── DeepSeekAdapter
├── QwenAdapter
├── ClaudeAdapter
├── LocalModelAdapter
└── DemoModelAdapter
```

---

## 十二、RAG Service 架构设计
RAG Service 负责所有知识库检索能力。

---

### RAG Service 模块
```text
RAGService
├── DocumentParser
├── DocumentCleaner
├── ChunkSplitter
├── EmbeddingService
├── VectorStore
├── BM25Search
├── HybridRetriever
├── Reranker
├── PermissionFilter
├── ContextBuilder
└── RAGEvaluator
```

---

### RAG 检索流程
```text
用户问题
 ↓
Query Rewrite
 ↓
Query Embedding
 ↓
Vector Search
 ↓
BM25 Search
 ↓
Hybrid Merge
 ↓
Permission Filter
 ↓
Rerank
 ↓
Context Budget
 ↓
返回 Chunks + Sources
```

---

### RAG 关键设计点
```text
1. 检索前按 tenant_id 限制
2. 检索中按 knowledge_base_id 限制
3. 检索后按 document ACL 过滤
4. ContextBuilder 按 Token Budget 裁剪
5. 返回 sources 给前端
6. Trace 记录 retrieved_chunk_ids
7. Cost 记录 embedding / rerank / context tokens
```

---

## 十三、Tool Registry 架构设计
Tool Registry 负责管理业务工具。

---

### Tool Registry 职责
```text
1. 注册 Tool
2. 管理 Tool Schema
3. 管理 Tool 权限
4. 管理 Tool 风险等级
5. 管理 Tool 审批策略
6. 执行 Tool
7. 记录 Tool 调用日志
8. Tool 超时和重试
```

---

### Tool 类型
```text
HTTP Tool
Database Tool
Function Tool
File Tool
Email Tool
Ticket Tool
Order Tool
CRM Tool
Custom Tool
```

---

### Tool 调用链路
```text
Agent 计划调用 Tool
 ↓
ToolRegistry 查 ToolDefinition
 ↓
PermissionGuard 校验权限
 ↓
SecurityGuard 校验风险
 ↓
ApprovalGuard 判断是否需要审批
 ↓
ToolExecutor 执行
 ↓
ResultSanitizer 脱敏
 ↓
Trace 记录
 ↓
返回 Agent
```

---

## 十四、MCP Gateway 架构设计
MCP Gateway 负责平台统一接入 MCP Server。

---

### 为什么不让 Agent 直接连 MCP Server
如果 Agent 直接连 MCP Server，会有几个问题：

```text
1. 不好做统一权限
2. 不好做统一审计
3. 不好做统一限流
4. 不好做 Server 白名单
5. 不好做 Tool 风险等级
6. 不好做高风险审批
7. 不好做调用日志
```

所以要有：

```text
MCP Gateway
```

---

### MCP Gateway 职责
```bash
1. 管理 MCP Server
2. 同步 MCP Tool
3. 同步 MCP Resource
4. 连接健康检查
5. MCP 权限校验
6. MCP Tool 调用
7. MCP Resource 读取
8. MCP 结果脱敏
9. MCP Trace
10. MCP Audit
```

MCP 授权规范要求服务端处理请求前验证 access token，并且 token 应该只被接受用于对应资源；所以企业平台接入 MCP 时，不能把 token 当成随意透传的字符串，而要在 Gateway 层做校验和隔离。

---

### MCP Gateway 架构
```text
MCPGateway
├── MCPServerRegistry
├── MCPClientFactory
├── MCPToolSyncService
├── MCPResourceService
├── MCPPermissionGuard
├── MCPSecurityGuard
├── MCPCallLogger
└── MCPHealthChecker
```

---

## 十五、Permission 架构设计
权限体系采用：

```bash
RBAC + Resource ACL + Policy Guard
```

---

### RBAC
控制角色能做什么。

```text
admin
agent_creator
kb_admin
business_user
approver
operator
```

---

### Resource ACL
控制用户能访问哪些资源。

```text
Agent ACL
KnowledgeBase ACL
Document ACL
Tool ACL
MCP Server ACL
Trace ACL
Cost ACL
```

---

### Policy Guard
控制高阶规则。

```text
1. 只有管理员可以发布 Agent
2. 客服只能调用 query_order
3. 退款必须审批
4. 财务知识库只能财务角色读取
5. 跨租户资源永远禁止访问
```

---

## 十六、Cost 架构设计
Cost Service 负责统一成本统计。

---

### 成本来源
```text
LLM input tokens
LLM output tokens
cached input tokens
reasoning tokens
embedding tokens
rerank calls
web search calls
tool calls
mcp calls
file parse jobs
```

---

### Cost Service 职责
```text
1. 调用前成本预估
2. 调用后真实记账
3. 按 tenant 聚合
4. 按 user 聚合
5. 按 agent 聚合
6. 按 model 聚合
7. 配额管理
8. 预算告警
9. 降级策略
```

---

## 十七、Security 架构设计
==安全模块必须贯穿全链路。==

```text
InputGuard
RAGGuard
ToolGuard
MCPGuard
ApprovalGuard
OutputGuard
AuditLogger
```

---

### 安全链路
```text
User Input
 ↓
InputGuard
 ↓
PermissionGuard
 ↓
RAGGuard
 ↓
ToolGuard / MCPGuard
 ↓
ApprovalGuard
 ↓
OutputGuard
 ↓
AuditLogger
```

---

## 十八、Observability 架构设计
可观测模块负责回答：

```text
为什么这么回答？
查了什么？
调了什么？
哪里慢？
哪里贵？
哪里错？
```

---

### Trace Tree
```text
agent.run
├── permission.check
├── cost.pre_check
├── input.guard
├── rag.retrieve
│   ├── query.rewrite
│   ├── vector.search
│   ├── permission.filter
│   └── rerank
├── llm.call
├── tool.call.query_order
├── mcp.call.order_server.query_status
├── output.guard
├── cost.record
└── final.answer
```

---

### 关键指标
```text
agent_run_total
agent_run_error_total
agent_run_latency_ms
llm_input_tokens_total
llm_output_tokens_total
llm_cost_total
rag_retrieval_latency_ms
tool_call_latency_ms
mcp_call_latency_ms
security_block_total
approval_pending_total
```

OpenTelemetry 把 Trace 理解为由多个 Span 组成的执行链路，Span 可以记录名称、时间、属性、事件和父子关系；这个模型非常适合表达一次 Agent Run 里的 LLM、RAG、Tool、MCP 子步骤。

---

## 十九、数据库架构设计
核心数据库使用：

```text
PostgreSQL + pgvector
```

Redis 用于：

```text
1. 会话缓存
2. 限流
3. Token Bucket
4. 短期状态
5. SSE pubsub
6. 分布式锁
```

---

### 核心表分组
```text
1. 用户与租户
2. Agent 配置
3. 模型与 Prompt
4. 知识库与文档
5. Tool 与 MCP
6. 会话与运行
7. 权限与审批
8. 成本与限流
9. 安全与审计
10. Trace 与可观测
```

---

### 数据库表清单
```text
tenants
users
roles
permissions
user_roles
role_permissions

agents
agent_versions
agent_knowledge_bases
agent_tools
agent_mcp_servers

model_providers
model_configs
model_prices

prompt_templates
prompt_versions

knowledge_bases
documents
document_chunks
document_embeddings

tool_definitions
tool_call_logs

mcp_servers
mcp_tools
mcp_resources
mcp_call_logs

conversations
messages
agent_runs
agent_run_steps

approval_requests
audit_logs
security_events

cost_records
quota_rules
rate_limit_rules

traces
spans
span_events
```

---

## 二十、部署架构设计
开发环境：

```bash
Docker Compose
├── api
├── postgres + pgvector
├── redis
└── nginx
```

生产环境：

```bash
GitHub Actions
 ↓
Build Docker Image
 ↓
Push GHCR
 ↓
SSH Server
 ↓
docker compose pull
 ↓
docker compose up -d
 ↓
health check
```

---

## 二十一、API 分层设计
API 不要乱。

建议分组：

```text
/api/v1/auth
/api/v1/users
/api/v1/agents
/api/v1/models
/api/v1/prompts
/api/v1/knowledge-bases
/api/v1/documents
/api/v1/tools
/api/v1/mcp-servers
/api/v1/chat
/api/v1/conversations
/api/v1/runs
/api/v1/traces
/api/v1/costs
/api/v1/approvals
/api/v1/security-events
/api/v1/audit-logs
```

---

## 二十二、本章代码目标
本章实现一个教学版架构设计模块。

它不是真正运行 Agent 的模块，而是用代码把架构设计结构化，方便后面第 70 章毕业项目直接按这个架构落地。

目录：

```text
app/platform_architecture_design/
├── __init__.py
├── schemas.py
├── catalog.py
├── service.py
├── demo_01_layers.py
├── demo_02_components.py
├── demo_03_runtime_flow.py
├── demo_04_database_groups.py
├── demo_05_architecture_report.py
└── demo_06_module_dependencies.py

app/api/v1/platform_architecture_design.py

scripts/
├── test_ch69_01_layers.py
├── test_ch69_02_components.py
├── test_ch69_03_runtime_flow.py
├── test_ch69_04_database_groups.py
├── test_ch69_05_architecture_report.py
└── test_ch69_06_module_dependencies.py
```

---

## 二十三、创建目录和文件
```bash
mkdir -p app/platform_architecture_design

touch app/platform_architecture_design/__init__.py
touch app/platform_architecture_design/schemas.py
touch app/platform_architecture_design/catalog.py
touch app/platform_architecture_design/service.py
touch app/platform_architecture_design/demo_01_layers.py
touch app/platform_architecture_design/demo_02_components.py
touch app/platform_architecture_design/demo_03_runtime_flow.py
touch app/platform_architecture_design/demo_04_database_groups.py
touch app/platform_architecture_design/demo_05_architecture_report.py
touch app/platform_architecture_design/demo_06_module_dependencies.py

touch app/api/v1/platform_architecture_design.py

touch scripts/test_ch69_01_layers.py
touch scripts/test_ch69_02_components.py
touch scripts/test_ch69_03_runtime_flow.py
touch scripts/test_ch69_04_database_groups.py
touch scripts/test_ch69_05_architecture_report.py
touch scripts/test_ch69_06_module_dependencies.py
```

---

## 二十四、定义 Schema
打开：

```text
app/platform_architecture_design/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum


class ArchitectureLayerType(str, Enum):
    FRONTEND = "frontend"
    API_GATEWAY = "api_gateway"
    APPLICATION = "application"
    RUNTIME = "runtime"
    GATEWAY = "gateway"
    GOVERNANCE = "governance"
    DATA = "data"
    INFRA = "infra"


class ComponentType(str, Enum):
    FRONTEND_APP = "frontend_app"
    API_ROUTER = "api_router"
    SERVICE = "service"
    RUNTIME = "runtime"
    GATEWAY = "gateway"
    GUARD = "guard"
    STORAGE = "storage"
    OBSERVER = "observer"
    DEPLOYMENT = "deployment"


@dataclass
class ArchitectureLayer:
    layer_id: str
    name: str
    layer_type: ArchitectureLayerType
    description: str
    responsibilities: list[str]


@dataclass
class ArchitectureComponent:
    component_id: str
    name: str
    component_type: ComponentType
    layer_id: str
    description: str
    responsibilities: list[str]
    depends_on: list[str] = field(default_factory=list)


@dataclass
class RuntimeFlowStep:
    step: int
    name: str
    component: str
    description: str


@dataclass
class DatabaseGroup:
    group_id: str
    name: str
    description: str
    tables: list[str]


@dataclass
class ModuleDependency:
    module: str
    depends_on: list[str]
    reason: str


@dataclass
class ArchitectureReport:
    title: str
    layers: list[ArchitectureLayer]
    components: list[ArchitectureComponent]
    runtime_flow: list[RuntimeFlowStep]
    database_groups: list[DatabaseGroup]
    dependencies: list[ModuleDependency]
```

---

## 二十五、架构目录 catalog.py
打开：

```text
app/platform_architecture_design/catalog.py
```

写入：

```python
from app.platform_architecture_design.schemas import (
    ArchitectureComponent,
    ArchitectureLayer,
    ArchitectureLayerType,
    ComponentType,
    DatabaseGroup,
    ModuleDependency,
    RuntimeFlowStep,
)


LAYERS = [
    ArchitectureLayer(
        layer_id="frontend",
        name="Frontend Layer",
        layer_type=ArchitectureLayerType.FRONTEND,
        description="企业级 AI Agent 平台管理后台和 Chat 工作台。",
        responsibilities=[
            "Agent 创建和配置",
            "Chat 流式交互",
            "知识库管理",
            "Tool / MCP 管理",
            "Trace Timeline 展示",
            "成本和审批页面",
        ],
    ),
    ArchitectureLayer(
        layer_id="api_gateway",
        name="API Gateway Layer",
        layer_type=ArchitectureLayerType.API_GATEWAY,
        description="统一入口层，处理认证、租户、限流和请求日志。",
        responsibilities=[
            "认证鉴权",
            "租户解析",
            "请求限流",
            "CORS",
            "统一错误处理",
            "请求日志",
        ],
    ),
    ArchitectureLayer(
        layer_id="application",
        name="Application Service Layer",
        layer_type=ArchitectureLayerType.APPLICATION,
        description="业务服务层，承载 Agent、知识库、Tool、MCP、会话、审批等业务逻辑。",
        responsibilities=[
            "Agent 管理",
            "知识库管理",
            "Tool 管理",
            "MCP 管理",
            "会话和运行管理",
            "审批和成本管理",
        ],
    ),
    ArchitectureLayer(
        layer_id="runtime",
        name="Agent Runtime Layer",
        layer_type=ArchitectureLayerType.RUNTIME,
        description="Agent 执行层，负责 Graph 编排、状态管理、Streaming 和 Human-in-the-loop。",
        responsibilities=[
            "加载 Agent 配置",
            "构建 Graph",
            "执行 RAG / Tool / MCP",
            "管理状态和记忆",
            "推送流式事件",
            "处理审批中断和恢复",
        ],
    ),
    ArchitectureLayer(
        layer_id="gateway",
        name="Gateway Layer",
        layer_type=ArchitectureLayerType.GATEWAY,
        description="统一连接外部能力，包括模型、RAG、Tool 和 MCP。",
        responsibilities=[
            "模型 Provider 适配",
            "向量检索",
            "业务工具调用",
            "MCP Server 连接",
            "外部调用重试和降级",
        ],
    ),
    ArchitectureLayer(
        layer_id="governance",
        name="Governance Layer",
        layer_type=ArchitectureLayerType.GOVERNANCE,
        description="治理层，负责权限、成本、安全、审计和可观测。",
        responsibilities=[
            "权限校验",
            "成本预算",
            "安全防护",
            "审批控制",
            "审计日志",
            "Trace 记录",
        ],
    ),
    ArchitectureLayer(
        layer_id="data",
        name="Data Layer",
        layer_type=ArchitectureLayerType.DATA,
        description="数据层，负责业务数据、向量数据、缓存和文件。",
        responsibilities=[
            "PostgreSQL 业务数据",
            "pgvector 向量数据",
            "Redis 缓存和限流",
            "对象存储",
            "Trace 和 Cost 数据",
        ],
    ),
]


COMPONENTS = [
    ArchitectureComponent(
        component_id="web_console",
        name="Web Console",
        component_type=ComponentType.FRONTEND_APP,
        layer_id="frontend",
        description="企业管理后台。",
        responsibilities=[
            "管理 Agent",
            "管理知识库",
            "管理工具",
            "查看 Trace",
        ],
    ),
    ArchitectureComponent(
        component_id="chat_workspace",
        name="Chat Workspace",
        component_type=ComponentType.FRONTEND_APP,
        layer_id="frontend",
        description="业务用户使用 Agent 的聊天工作台。",
        responsibilities=[
            "发送消息",
            "接收 SSE 流",
            "展示引用来源",
            "展示工具调用状态",
        ],
    ),
    ArchitectureComponent(
        component_id="agent_service",
        name="AgentService",
        component_type=ComponentType.SERVICE,
        layer_id="application",
        description="管理 Agent 定义、版本、发布和调试。",
        responsibilities=[
            "创建 Agent",
            "编辑 Agent",
            "发布 Agent",
            "加载 Agent 配置",
        ],
        depends_on=[
            "model_service",
            "knowledge_base_service",
            "tool_service",
            "mcp_service",
        ],
    ),
    ArchitectureComponent(
        component_id="agent_runtime",
        name="AgentRuntime",
        component_type=ComponentType.RUNTIME,
        layer_id="runtime",
        description="执行 Agent Run。",
        responsibilities=[
            "构建 Runtime State",
            "构建 Graph",
            "执行节点",
            "输出流式事件",
            "记录 Trace",
        ],
        depends_on=[
            "model_gateway",
            "rag_service",
            "tool_gateway",
            "mcp_gateway",
            "permission_guard",
            "cost_guard",
            "security_guard",
            "trace_service",
        ],
    ),
    ArchitectureComponent(
        component_id="model_gateway",
        name="ModelGateway",
        component_type=ComponentType.GATEWAY,
        layer_id="gateway",
        description="统一模型调用网关。",
        responsibilities=[
            "统一 Chat",
            "统一 Streaming",
            "统一 Embedding",
            "统一 Token Usage",
            "统一成本计算",
        ],
    ),
    ArchitectureComponent(
        component_id="rag_service",
        name="RAGService",
        component_type=ComponentType.GATEWAY,
        layer_id="gateway",
        description="统一知识库检索服务。",
        responsibilities=[
            "Query Rewrite",
            "Embedding",
            "Vector Search",
            "Permission Filter",
            "Rerank",
            "Context Build",
        ],
        depends_on=[
            "model_gateway",
            "permission_guard",
            "trace_service",
        ],
    ),
    ArchitectureComponent(
        component_id="tool_gateway",
        name="ToolGateway",
        component_type=ComponentType.GATEWAY,
        layer_id="gateway",
        description="统一业务工具调用网关。",
        responsibilities=[
            "Tool 权限校验",
            "Tool 参数校验",
            "Tool 执行",
            "Tool 日志",
        ],
        depends_on=[
            "permission_guard",
            "security_guard",
            "approval_service",
            "trace_service",
        ],
    ),
    ArchitectureComponent(
        component_id="mcp_gateway",
        name="MCPGateway",
        component_type=ComponentType.GATEWAY,
        layer_id="gateway",
        description="统一 MCP Server 连接和调用网关。",
        responsibilities=[
            "MCP Server 管理",
            "MCP Tool 同步",
            "MCP Resource 读取",
            "MCP 调用审计",
        ],
        depends_on=[
            "permission_guard",
            "security_guard",
            "approval_service",
            "trace_service",
        ],
    ),
    ArchitectureComponent(
        component_id="permission_guard",
        name="PermissionGuard",
        component_type=ComponentType.GUARD,
        layer_id="governance",
        description="权限校验组件。",
        responsibilities=[
            "RBAC",
            "Resource ACL",
            "Policy Guard",
            "跨租户隔离",
        ],
    ),
    ArchitectureComponent(
        component_id="cost_guard",
        name="CostGuard",
        component_type=ComponentType.GUARD,
        layer_id="governance",
        description="成本预算组件。",
        responsibilities=[
            "调用前成本预估",
            "配额检查",
            "限流检查",
            "模型降级",
        ],
    ),
    ArchitectureComponent(
        component_id="security_guard",
        name="SecurityGuard",
        component_type=ComponentType.GUARD,
        layer_id="governance",
        description="安全防护组件。",
        responsibilities=[
            "Prompt Injection 检测",
            "RAG 越权过滤",
            "Tool / MCP 风险控制",
            "输出脱敏",
        ],
    ),
    ArchitectureComponent(
        component_id="trace_service",
        name="TraceService",
        component_type=ComponentType.OBSERVER,
        layer_id="governance",
        description="Agent Run 可观测服务。",
        responsibilities=[
            "创建 Trace",
            "记录 Span",
            "记录 LLM / RAG / Tool / MCP 调用",
            "生成 Trace Tree",
        ],
    ),
]


RUNTIME_FLOW = [
    RuntimeFlowStep(
        step=1,
        name="接收用户消息",
        component="ChatRouter",
        description="接收用户输入，创建会话消息。",
    ),
    RuntimeFlowStep(
        step=2,
        name="创建 AgentRun",
        component="AgentRunService",
        description="生成 run_id 和 trace_id，初始化运行状态。",
    ),
    RuntimeFlowStep(
        step=3,
        name="加载 Agent 配置",
        component="AgentService",
        description="加载 AgentVersion、Prompt、模型、知识库、Tool、MCP 绑定。",
    ),
    RuntimeFlowStep(
        step=4,
        name="执行治理前置检查",
        component="PermissionGuard / CostGuard / SecurityGuard",
        description="检查权限、预算、安全风险。",
    ),
    RuntimeFlowStep(
        step=5,
        name="构建 Graph",
        component="GraphBuilder",
        description="根据 Agent mode 构建 Simple / RAG / Tool / Supervisor Graph。",
    ),
    RuntimeFlowStep(
        step=6,
        name="执行 RAG",
        component="RAGService",
        description="检索知识库，过滤权限，构建上下文。",
    ),
    RuntimeFlowStep(
        step=7,
        name="执行模型调用",
        component="ModelGateway",
        description="统一调用模型，支持 Streaming 和 Token Usage。",
    ),
    RuntimeFlowStep(
        step=8,
        name="执行 Tool / MCP",
        component="ToolGateway / MCPGateway",
        description="调用业务工具或 MCP Server，并记录结果。",
    ),
    RuntimeFlowStep(
        step=9,
        name="输出安全检查",
        component="OutputGuard",
        description="检查敏感信息、系统提示词泄露和不安全输出。",
    ),
    RuntimeFlowStep(
        step=10,
        name="记录结果",
        component="TraceService / CostService / AuditService",
        description="写入 Trace、成本、审计日志和最终消息。",
    ),
]


DATABASE_GROUPS = [
    DatabaseGroup(
        group_id="identity",
        name="租户与用户",
        description="管理租户、用户、角色和权限。",
        tables=[
            "tenants",
            "users",
            "roles",
            "permissions",
            "user_roles",
            "role_permissions",
        ],
    ),
    DatabaseGroup(
        group_id="agent",
        name="Agent 配置",
        description="管理 Agent、版本、绑定关系。",
        tables=[
            "agents",
            "agent_versions",
            "agent_knowledge_bases",
            "agent_tools",
            "agent_mcp_servers",
        ],
    ),
    DatabaseGroup(
        group_id="knowledge",
        name="知识库",
        description="管理知识库、文档、Chunk 和向量。",
        tables=[
            "knowledge_bases",
            "documents",
            "document_chunks",
            "document_embeddings",
        ],
    ),
    DatabaseGroup(
        group_id="capability",
        name="Tool 与 MCP",
        description="管理 Tool、MCP Server 和调用日志。",
        tables=[
            "tool_definitions",
            "tool_call_logs",
            "mcp_servers",
            "mcp_tools",
            "mcp_resources",
            "mcp_call_logs",
        ],
    ),
    DatabaseGroup(
        group_id="runtime",
        name="会话与运行",
        description="管理会话、消息、AgentRun 和步骤。",
        tables=[
            "conversations",
            "messages",
            "agent_runs",
            "agent_run_steps",
        ],
    ),
    DatabaseGroup(
        group_id="governance",
        name="治理与观测",
        description="管理审批、审计、成本、安全和 Trace。",
        tables=[
            "approval_requests",
            "audit_logs",
            "security_events",
            "cost_records",
            "quota_rules",
            "rate_limit_rules",
            "traces",
            "spans",
            "span_events",
        ],
    ),
]


DEPENDENCIES = [
    ModuleDependency(
        module="AgentRuntime",
        depends_on=[
            "AgentService",
            "ModelGateway",
            "RAGService",
            "ToolGateway",
            "MCPGateway",
            "PermissionGuard",
            "CostGuard",
            "SecurityGuard",
            "TraceService",
        ],
        reason="AgentRuntime 是执行中枢，需要加载配置、调用模型、检索知识库、执行工具，并记录治理数据。",
    ),
    ModuleDependency(
        module="RAGService",
        depends_on=[
            "KnowledgeBaseService",
            "ModelGateway",
            "PermissionGuard",
            "TraceService",
        ],
        reason="RAG 需要文档和向量数据，也需要 Embedding 模型、权限过滤和检索日志。",
    ),
    ModuleDependency(
        module="ToolGateway",
        depends_on=[
            "ToolService",
            "PermissionGuard",
            "SecurityGuard",
            "ApprovalService",
            "TraceService",
        ],
        reason="Tool 调用必须经过权限、安全、审批和审计。",
    ),
    ModuleDependency(
        module="MCPGateway",
        depends_on=[
            "MCPService",
            "PermissionGuard",
            "SecurityGuard",
            "ApprovalService",
            "TraceService",
        ],
        reason="MCP 连接外部能力，必须统一做 Server 白名单、权限、审批和 Trace。",
    ),
]
```

---

## 二十六、封装 Service
打开：

```text
app/platform_architecture_design/service.py
```

写入：

```python
from dataclasses import asdict

from app.platform_architecture_design.catalog import (
    COMPONENTS,
    DATABASE_GROUPS,
    DEPENDENCIES,
    LAYERS,
    RUNTIME_FLOW,
)
from app.platform_architecture_design.schemas import ArchitectureReport


class PlatformArchitectureDesignService:
    def list_layers(self) -> list[dict]:
        return [
            asdict(item)
            for item in LAYERS
        ]

    def list_components(self) -> list[dict]:
        return [
            asdict(item)
            for item in COMPONENTS
        ]

    def list_runtime_flow(self) -> list[dict]:
        return [
            asdict(item)
            for item in RUNTIME_FLOW
        ]

    def list_database_groups(self) -> list[dict]:
        return [
            asdict(item)
            for item in DATABASE_GROUPS
        ]

    def list_dependencies(self) -> list[dict]:
        return [
            asdict(item)
            for item in DEPENDENCIES
        ]

    def build_report(self) -> dict:
        report = ArchitectureReport(
            title="Enterprise AI Agent Platform 架构设计报告",
            layers=LAYERS,
            components=COMPONENTS,
            runtime_flow=RUNTIME_FLOW,
            database_groups=DATABASE_GROUPS,
            dependencies=DEPENDENCIES,
        )

        return asdict(report)

    def build_markdown_report(self) -> str:
        lines: list[str] = []

        lines.append("# Enterprise AI Agent Platform 架构设计报告")
        lines.append("")

        lines.append("## 一、架构分层")
        for layer in LAYERS:
            lines.append(f"### {layer.name}")
            lines.append(layer.description)
            lines.append("")
            lines.append("职责：")
            for item in layer.responsibilities:
                lines.append(f"- {item}")
            lines.append("")

        lines.append("## 二、核心组件")
        for component in COMPONENTS:
            lines.append(f"### {component.name}")
            lines.append(component.description)
            lines.append("")
            lines.append("职责：")
            for item in component.responsibilities:
                lines.append(f"- {item}")

            if component.depends_on:
                lines.append("")
                lines.append("依赖：")
                for dep in component.depends_on:
                    lines.append(f"- {dep}")

            lines.append("")

        lines.append("## 三、Agent Runtime 执行流程")
        for step in RUNTIME_FLOW:
            lines.append(
                f"{step.step}. {step.name}｜{step.component}：{step.description}"
            )

        lines.append("")
        lines.append("## 四、数据库分组")
        for group in DATABASE_GROUPS:
            lines.append(f"### {group.name}")
            lines.append(group.description)
            for table in group.tables:
                lines.append(f"- {table}")
            lines.append("")

        lines.append("## 五、模块依赖")
        for dep in DEPENDENCIES:
            lines.append(f"### {dep.module}")
            lines.append(dep.reason)
            for item in dep.depends_on:
                lines.append(f"- {item}")
            lines.append("")

        return "\n".join(lines)


platform_architecture_design_service = PlatformArchitectureDesignService()
```

---

## 二十七、Demo 01：架构分层
打开：

```text
app/platform_architecture_design/demo_01_layers.py
```

写入：

```python
from app.platform_architecture_design.service import platform_architecture_design_service


def main():
    layers = platform_architecture_design_service.list_layers()

    for layer in layers:
        print(layer["name"])
        print(layer["description"])
        print("职责：")
        for item in layer["responsibilities"]:
            print("-", item)
        print("=" * 100)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch69_01_layers.py
```

写入：

```python
from app.platform_architecture_design.demo_01_layers import main


if __name__ == "__main__":
    main()
```

---

## 二十八、Demo 02：核心组件

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

打开：

```text
app/platform_architecture_design/demo_02_components.py
```

写入：

```python
from app.platform_architecture_design.service import platform_architecture_design_service


def main():
    components = platform_architecture_design_service.list_components()

    for component in components:
        print(component["name"], component["component_type"])
        print(component["description"])
        if component["depends_on"]:
            print("依赖：", component["depends_on"])
        print("=" * 100)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch69_02_components.py
```

写入：

```python
from app.platform_architecture_design.demo_02_components import main


if __name__ == "__main__":
    main()
```

---

## 二十九、Demo 03：Runtime Flow
打开：

```text
app/platform_architecture_design/demo_03_runtime_flow.py
```

写入：

```python
from app.platform_architecture_design.service import platform_architecture_design_service


def main():
    flow = platform_architecture_design_service.list_runtime_flow()

    for step in flow:
        print(
            step["step"],
            step["name"],
            step["component"],
            step["description"],
        )


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch69_03_runtime_flow.py
```

写入：

```python
from app.platform_architecture_design.demo_03_runtime_flow import main


if __name__ == "__main__":
    main()
```

---

## 三十、Demo 04：数据库分组
打开：

```text
app/platform_architecture_design/demo_04_database_groups.py
```

写入：

```python
from app.platform_architecture_design.service import platform_architecture_design_service


def main():
    groups = platform_architecture_design_service.list_database_groups()

    for group in groups:
        print(group["name"])
        print(group["description"])
        for table in group["tables"]:
            print("-", table)
        print("=" * 100)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch69_04_database_groups.py
```

写入：

```python
from app.platform_architecture_design.demo_04_database_groups import main


if __name__ == "__main__":
    main()
```

---

## 三十一、Demo 05：架构报告
打开：

```text
app/platform_architecture_design/demo_05_architecture_report.py
```

写入：

```python
from app.platform_architecture_design.service import platform_architecture_design_service


def main():
    report = platform_architecture_design_service.build_markdown_report()

    print(report)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch69_05_architecture_report.py
```

写入：

```python
from app.platform_architecture_design.demo_05_architecture_report import main


if __name__ == "__main__":
    main()
```

---

## 三十二、Demo 06：模块依赖
打开：

```text
app/platform_architecture_design/demo_06_module_dependencies.py
```

写入：

```python
from app.platform_architecture_design.service import platform_architecture_design_service


def main():
    dependencies = platform_architecture_design_service.list_dependencies()

    for item in dependencies:
        print(item["module"])
        print("依赖：")
        for dep in item["depends_on"]:
            print("-", dep)
        print("原因：", item["reason"])
        print("=" * 100)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch69_06_module_dependencies.py
```

写入：

```python
from app.platform_architecture_design.demo_06_module_dependencies import main


if __name__ == "__main__":
    main()
```

---

## 三十三、FastAPI Router
打开：

```text
app/api/v1/platform_architecture_design.py
```

写入：

```python
from fastapi import APIRouter

from app.platform_architecture_design.service import (
    platform_architecture_design_service,
)
from app.schemas.response import ApiResponse


router = APIRouter()


@router.get(
    "/platform-architecture-design/layers",
    response_model=ApiResponse[list[dict]],
)
async def layers() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=platform_architecture_design_service.list_layers()
    )


@router.get(
    "/platform-architecture-design/components",
    response_model=ApiResponse[list[dict]],
)
async def components() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=platform_architecture_design_service.list_components()
    )


@router.get(
    "/platform-architecture-design/runtime-flow",
    response_model=ApiResponse[list[dict]],
)
async def runtime_flow() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=platform_architecture_design_service.list_runtime_flow()
    )


@router.get(
    "/platform-architecture-design/database-groups",
    response_model=ApiResponse[list[dict]],
)
async def database_groups() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=platform_architecture_design_service.list_database_groups()
    )


@router.get(
    "/platform-architecture-design/dependencies",
    response_model=ApiResponse[list[dict]],
)
async def dependencies() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=platform_architecture_design_service.list_dependencies()
    )


@router.get(
    "/platform-architecture-design/report",
    response_model=ApiResponse[dict],
)
async def report() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=platform_architecture_design_service.build_report()
    )


@router.get(
    "/platform-architecture-design/report/markdown",
    response_model=ApiResponse[dict],
)
async def markdown_report() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data={
            "markdown": platform_architecture_design_service.build_markdown_report()
        }
    )
```

注册：

```python
from app.api.v1.platform_architecture_design import (
    router as platform_architecture_design_router,
)

api_router.include_router(
    platform_architecture_design_router,
    tags=["Platform Architecture Design"],
)
```

---

## 三十四、接口测试
启动：

```bash
uv run uvicorn app.main:app --reload
```

查看架构分层：

```bash
curl http://127.0.0.1:8000/api/v1/platform-architecture-design/layers
```

查看核心组件：

```bash
curl http://127.0.0.1:8000/api/v1/platform-architecture-design/components
```

查看 Runtime 流程：

```bash
curl http://127.0.0.1:8000/api/v1/platform-architecture-design/runtime-flow
```

查看数据库分组：

```bash
curl http://127.0.0.1:8000/api/v1/platform-architecture-design/database-groups
```

查看架构报告：

```bash
curl http://127.0.0.1:8000/api/v1/platform-architecture-design/report/markdown
```

---

## 三十五、生产级目录结构建议
==第 70 章毕业项目建议采用下面结构：==

```text
enterprise_ai_agent_platform/
├── app/
│   ├── main.py
│   ├── api/
│   ├── core/
│   ├── modules/
│   │   ├── agents/
│   │   ├── models/
│   │   ├── prompts/
│   │   ├── knowledge_bases/
│   │   ├── documents/
│   │   ├── tools/
│   │   ├── mcp/
│   │   ├── conversations/
│   │   ├── agent_runs/
│   │   ├── permissions/
│   │   ├── approvals/
│   │   ├── costs/
│   │   ├── security/
│   │   ├── observability/
│   │   └── audit/
│   ├── runtime/
│   ├── gateways/
│   └── shared/
│
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.ts
│
├── migrations/
├── deploy/
├── scripts/
├── tests/
├── Dockerfile
├── docker-compose.yml
└── README.md
```

---

## 三十六、架构设计评审清单
架构设计完成后，要评审这些问题：

```bash
1. 前端页面是否覆盖 MVP？
2. 后端模块边界是否清楚？
3. Agent Runtime 是否独立？
4. Model Gateway 是否统一？
5. RAG Service 是否可复用？
6. Tool / MCP 是否统一治理？
7. 权限是否贯穿全链路？
8. 成本是否调用前后都能统计？
9. 安全是否覆盖输入、RAG、Tool、MCP、输出？
10. Trace 是否能还原一次 Agent Run？
11. 数据库实体是否支撑页面和流程？
12. Docker / CI/CD 是否可部署？
```

---

## 三十七、项目难点一：Agent Runtime 和业务服务解耦
面试可以这样讲：

```text
企业级 Agent 平台最大的架构难点，是不能把 Agent 执行逻辑写死在某一个业务接口里。

我的做法是把 AgentRuntime 独立出来。业务服务只负责管理 Agent 配置，比如 Prompt、模型、知识库、Tool、MCP 和运行参数；AgentRuntime 根据配置动态构建 Graph，执行 RAG、LLM、Tool、MCP，并统一记录 Trace、Cost 和 Audit。

这样新增一个客服 Agent、销售 Agent 或 HR Agent，不需要重写 Runtime，只需要新增配置和少量业务工具。
```

---

## 三十八、项目难点二：Gateway 化设计
可以这样讲：

```text
我会把模型、RAG、Tool、MCP 都做成 Gateway。

ModelGateway 统一适配不同模型供应商，屏蔽 OpenAI、DeepSeek、Qwen 等 API 差异；RAGService 统一处理检索、权限过滤和上下文构建；ToolGateway 统一管理业务工具调用；MCPGateway 统一连接 MCP Server。

这样业务 Agent 不直接依赖外部系统，而是依赖平台内部的稳定抽象。
```

---

## 三十九、项目难点三：治理能力横切
可以这样讲：

```text
权限、成本、安全、Trace 不是某一个模块的功能，而是横切能力。

所以我不会只在 Chat 接口里简单判断一下权限，而是把 PermissionGuard、CostGuard、SecurityGuard 和 TraceService 设计成 Runtime 执行链路里的基础组件。

Agent 每一次 RAG、Tool、MCP 和 LLM 调用，都要经过这些治理组件，这样平台才能真正支撑企业级生产环境。
```

---

## 四十、项目难点四：Trace Tree 建模
可以这样讲：

```text
Agent 的执行链路不像普通接口那么简单，一次请求里可能有 RAG、多个 LLM 调用、多个 Tool、多个 MCP 调用和多个子 Agent。

所以我把一次 Agent Run 设计成一个 Trace，把每个步骤设计成 Span，通过 parent_span_id 构建 Trace Tree。这样用户反馈回答错误时，可以从 trace_id 反查模型、Prompt、Chunk、Tool 参数、MCP 结果、成本和耗时。
```

---

## 四十一、项目难点五：从 MVP 到生产的演进
可以这样讲：

```bash
架构设计不能只看最终态，也要支持渐进式落地。

教学版可以先用内存模拟数据、Demo LLM、Demo Tool；第二阶段把 Agent、知识库、Trace、Cost 落到 PostgreSQL；第三阶段接真实模型和 pgvector；第四阶段补齐权限、成本、安全、审批、可观测；最后通过 Docker 和 CI/CD 做生产部署。

这样既能快速跑通，又不会把架构写死。
```

---

## 四十二、简历亮点怎么写
```bash
企业级 AI Agent 平台架构设计：
负责 Enterprise AI Agent Platform 整体技术架构设计，将平台拆分为 Frontend、API Gateway、Application Service、Agent Runtime、Model Gateway、RAG Service、Tool Gateway、MCP Gateway、Governance、Data & Infra 等层，支撑 Agent 创建、模型配置、知识库检索、Tool / MCP 调用、权限、成本、安全、Trace 和生产部署。

在 Agent Runtime 设计上，将 Agent 配置与执行逻辑解耦，基于 AgentVersion 动态加载 Prompt、模型、知识库、Tool、MCP 和运行参数，并通过 GraphBuilder 构建 Simple Chat、RAG、Tool Calling、Supervisor Multi-Agent 和 Human Approval 等不同执行图。执行过程中统一接入 PermissionGuard、CostGuard、SecurityGuard、TraceService 和 AuditService，保证每一次 Agent Run 可治理、可观测、可追踪。

在平台能力设计上，抽象 ModelGateway 统一适配多模型 Provider，抽象 RAGService 统一处理文档解析、Embedding、向量检索、权限过滤、Rerank 和 Context 构建，抽象 ToolGateway 和 MCPGateway 统一管理业务工具和 MCP Server 的白名单、权限、审批、调用和审计。数据库层基于 PostgreSQL + pgvector + Redis 设计租户、用户、Agent、知识库、工具、会话、Trace、成本、安全和审计等核心实体，支持 Docker Compose 一键部署和 CI/CD 自动发布。
```

---

## 四十三、面试回答：企业级 AI Agent 平台架构怎么设计
```bash
我会把平台拆成几层。

最上层是前端管理台，包括 Agent Studio、知识库管理、Tool / MCP 管理、Chat 调试、Trace Timeline、成本看板和审批页面。

后端用 FastAPI 按领域拆模块，包括 Agent、Model、Prompt、KnowledgeBase、Tool、MCP、Conversation、AgentRun、Permission、Cost、Security、Trace、Approval。

中间是 Agent Runtime，负责根据 Agent 配置动态构建执行图，执行 RAG、LLM、Tool、MCP 和 Multi-Agent 流程。

外部能力通过 Gateway 抽象，ModelGateway 统一接模型，RAGService 统一检索知识库，ToolGateway 统一调用业务工具，MCPGateway 统一连接 MCP Server。

治理能力包括 PermissionGuard、CostGuard、SecurityGuard、TraceService 和 AuditService，贯穿一次 Agent Run 的全链路。数据层使用 PostgreSQL、pgvector、Redis 和对象存储，部署层用 Docker Compose 和 CI/CD。
```

---

## 四十四、面试回答：为什么要有 Model Gateway
```text
因为企业平台不可能永远只用一个模型。

如果业务代码里到处直接调用某个模型供应商，后续切模型、做降级、统计 Token、计算成本、处理 Streaming 和 Tool Calling 都会很混乱。

所以我会设计 ModelGateway，把 chat、stream_chat、embedding、rerank、structured output、tool calling 都抽象成统一接口。不同供应商通过 Adapter 接入。这样业务层只依赖 ModelGateway，不关心底层模型差异。
```

---

## 四十五、面试回答：RAG Service 怎么设计
```text
RAG Service 我会拆成文档入库和在线检索两条链路。

入库链路包括文档上传、解析、清洗、Chunk 切分、Embedding 和写入向量库。在线检索链路包括 Query Rewrite、Embedding、Vector Search、Hybrid Search、权限过滤、Rerank 和 ContextBuilder。

其中权限过滤很关键，tenant_id、knowledge_base_id、document ACL、sensitivity_level 都要控制，避免无权限 Chunk 进入模型上下文。Trace 里要记录 retrieved_chunk_ids、filtered_chunk_ids、rerank_scores 和 context_tokens，方便排查召回问题。
```

---

## 四十六、面试回答：Tool 和 MCP 怎么统一治理
```text
我会分别设计 ToolGateway 和 MCPGateway，但治理逻辑保持一致。

ToolGateway 管业务内部工具，比如订单查询、工单创建、邮件发送。MCPGateway 管 MCP Server 暴露的 tools 和 resources。两者调用前都要经过白名单、权限校验、参数校验、风险等级判断和审批策略；调用后都要做结果脱敏、Trace 记录和 AuditLog。

这样即使模型被诱导，也不能绕过服务端治理直接执行高风险动作。
```

---

## 四十七、面试回答：Agent Runtime 怎么支持多种 Agent
```text
我会让 Agent Runtime 只关心执行框架，不关心具体业务。

每个 Agent 都有 AgentVersion，里面保存 mode、Prompt、模型、知识库、Tool、MCP 和运行参数。GraphBuilder 根据 mode 构建不同图，比如 simple_chat、rag、tool_calling、supervisor、approval。

客服 Agent、销售 Agent、HR Agent 的差异主要体现在配置和工具绑定上，不需要重写 Runtime。这样平台扩展性会更好。
```

---

## 四十八、常见错误一：把所有逻辑写进 Chat 接口

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```http
POST /chat 里直接写模型调用、RAG、Tool、权限、成本、安全、Trace。
```

正确：

```text
ChatRouter 只负责入口。
业务逻辑进入 ConversationService 和 AgentRuntime。
模型、RAG、Tool、MCP、治理能力都通过独立服务调用。
```

---

## 四十九、常见错误二：没有 Gateway 抽象
错误：

```text
业务代码里直接调用 OpenAI、直接查向量库、直接请求工具接口。
```

正确：

```text
统一 ModelGateway、RAGService、ToolGateway、MCPGateway。
```

---

## 五十、常见错误三：Agent 配置和代码强绑定
错误：

```text
一个 Agent 写一个 Python 类。
新增 Agent 就新增一堆代码。
```

正确：

```text
Agent 通过配置驱动，Runtime 根据配置动态构建执行流程。
```

---

## 五十一、常见错误四：治理能力后置

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
先让 Agent 跑起来，权限、成本、安全、Trace 后面补。
```

正确：

```text
架构阶段就把 PermissionGuard、CostGuard、SecurityGuard、TraceService 设计进 Runtime。
```

---

## 五十二、常见错误五：数据库只按功能堆表
错误：

```text
想到什么表就建什么表，没有分组，没有关系。
```

正确：

```text
按租户用户、Agent、知识库、能力、运行、治理、观测分组设计。
```

---

## 五十三、本章完整复习
这一章我们完成了：

```text
1. 理解企业级 AI Agent 平台架构设计目标
2. 设计平台整体架构图
3. 拆分 Frontend Layer
4. 拆分 API Gateway Layer
5. 拆分 Application Service Layer
6. 拆分 Agent Runtime Layer
7. 拆分 Model Gateway Layer
8. 拆分 RAG Layer
9. 拆分 Tool / MCP Capability Layer
10. 拆分 Governance Layer
11. 拆分 Data & Infra Layer
12. 设计前端目录结构
13. 设计后端目录结构
14. 设计后端分层调用关系
15. 设计 Agent Runtime
16. 设计 GraphBuilder
17. 设计 Runtime State
18. 设计 Model Gateway
19. 设计 Model Provider Adapter
20. 设计 RAG Service
21. 设计 Tool Registry
22. 设计 MCP Gateway
23. 设计 Permission 架构
24. 设计 Cost 架构
25. 设计 Security 架构
26. 设计 Observability 架构
27. 设计数据库架构
28. 设计部署架构
29. 设计 API 分组
30. 实现 platform_architecture_design 模块
31. 实现架构分层目录
32. 实现核心组件目录
33. 实现 Runtime Flow
34. 实现数据库分组
35. 实现模块依赖
36. 实现架构报告生成
37. 实现 FastAPI Router
38. 准备架构评审清单
39. 准备简历亮点
40. 准备面试话术
41. 总结常见错误
```

---

## 五十四、课后任务一：补充架构组件
要求：

```text
1. 在 COMPONENTS 里增加 PromptService
2. 增加 ConversationService
3. 增加 ApprovalService
4. 增加 AuditService
5. 重新输出架构报告
```

---

## 五十五、课后任务二：补充 Runtime Flow
要求：

```text
1. 在 Runtime Flow 里增加 memory.load
2. 增加 prompt.build
3. 增加 context.build
4. 增加 stream.started
5. 增加 cost.record
```

---

## 五十六、课后任务三：补充数据库分组
要求：

```text
1. 增加 prompt_templates
2. 增加 prompt_versions
3. 增加 model_prices
4. 增加 approval_requests
5. 增加 audit_logs
```

---

## 五十七、课后任务四：画一张架构图
要求：

```text
用 draw.io / Excalidraw / Figma 画出：

1. 前端
2. API Gateway
3. Application Services
4. Agent Runtime
5. Model Gateway
6. RAG Service
7. Tool Gateway
8. MCP Gateway
9. Governance
10. Data Layer
```

---

## 五十八、课后任务五：写架构设计文档
要求：

```text
整理一份《Enterprise AI Agent Platform 架构设计文档》，至少包含：

1. 背景
2. 架构目标
3. 整体架构图
4. 分层说明
5. 前端架构
6. 后端架构
7. Agent Runtime 架构
8. Model Gateway
9. RAG Service
10. Tool / MCP Gateway
11. 治理能力
12. 数据库设计
13. 部署架构
14. 风险和演进
```

---

## 五十九、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 69 章我们就讲完了。

这一章解决的是：

## 企业级 AI Agent 平台架构设计
第 68 章我们讲的是需求：

```text
要做什么。
```

第 69 章我们讲的是架构：

```text
怎么设计。
```

大家一定要记住：

```text
企业级 AI Agent 平台，不要写成一个巨大的 Chat 接口。
```

它应该是一套分层架构：

```text
Frontend
API Gateway
Application Services
Agent Runtime
Model Gateway
RAG Service
Tool Gateway
MCP Gateway
Governance
Data & Infra
```

其中最核心的是：

```text
Agent Runtime 和平台能力解耦。
```

业务 Agent 只保存配置：

```text
Prompt
模型
知识库
Tool
MCP
运行参数
```

Runtime 负责执行：

```text
构建 Graph
执行 RAG
调用模型
调用工具
调用 MCP
处理审批
记录 Trace
记录成本
写审计
```

面试里你可以这样总结：

```bash
我设计企业级 AI Agent 平台时，会采用分层架构。前端是 Agent Studio、知识库、Tool / MCP、Trace 和治理后台；后端用 FastAPI 按领域拆服务；中间抽象 AgentRuntime，根据 AgentVersion 动态构建 Graph；外部能力通过 ModelGateway、RAGService、ToolGateway 和 MCPGateway 接入；治理能力通过 PermissionGuard、CostGuard、SecurityGuard、TraceService 和 AuditService 横切整个执行链路。数据层使用 PostgreSQL、pgvector、Redis 和对象存储，部署层用 Docker Compose 和 CI/CD。这样平台既能快速支持多个业务 Agent，又能满足企业级权限、成本、安全和可观测要求。
```

==这就是企业级 AI Agent 平台架构设计的核心。==

---

---

> [!success] 一句话带走
> ==架构设计交付的不是一张图，而是「每层负责什么、层间怎么调」的约定。==

> [!quote] 关于本文档
> 由原始讲义 `第 69 章｜企业级 AI Agent 平台架构设计.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
