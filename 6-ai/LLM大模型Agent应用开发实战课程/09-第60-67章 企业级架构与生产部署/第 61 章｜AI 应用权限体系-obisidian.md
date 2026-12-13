---
title: "第 61 章｜AI 应用权限体系"
chapter: "61"
source: "第 61 章｜AI 应用权限体系.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - 企业级
  - 权限
  - rbac
---

# 第 61 章｜AI 应用权限体系

> [!abstract] 本章重点
>
> - ==AI Agent 权限比普通 Web 权限复杂== — 模型会自己决定调哪个工具，等于多了个不确定的调用方。
> - ==RBAC + ABAC + ACL 组合使用== — 按角色、按属性、按对象分别补齐。
> - ==租户隔离是第一道线== — 知识库、会话、向量检索都要带 tenant_id。
> - ==工具调用前做二次校验== — 不能只靠提示词说「不许查别人的订单」。
> - ==知识库权限要落到检索过滤条件里== — 先过滤再召回，别等答案生成后再擦。

> [!note] 大白话
>
> - **RBAC**：按角色给权限；ABAC 按属性（部门、时间、环境）判断；ACL 按具体对象列名单。

> [!info] 导航与来源
> - 原始讲义：[[第 61 章｜AI 应用权限体系|打开原始讲义]]
> - [[第 60 章｜企业级 AI Agent 整体架构|上一章｜第 60 章]]
> - [[第 62 章｜AI 应用限流与成本控制|下一章｜第 62 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#权限体系]]
- [[#二、本章一句话结论]]
- [[#三、为什么 AI Agent 权限更复杂]]
- [[#四、AI 权限体系的核心原则]]
- [[#五、AI Agent 权限分层图]]
- [[#六、权限模型：RBAC + ABAC + ACL]]
- [[#七、权限对象设计]]
- [[#八、Permission 命名规范]]
- [[#九、租户隔离设计]]
- [[#十、Agent 权限设计]]
- [[#十一、知识库权限设计]]
- [[#十二、Document / Chunk 权限设计]]
- [[#十三、RAG 检索权限过滤]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

上一章我们讲了：

```text
第 60 章｜企业级 AI Agent 整体架构
```

上一章讲的是整体架构：

```text
Frontend Layer
API Gateway / BFF Layer
Agent Application Layer
Agent Runtime Layer
Capability Layer
Data & Infra Layer
```

这一章开始进入企业级治理能力。

第一个治理能力就是：

## 权限体系
为什么先讲权限？

因为 AI Agent 和普通后台系统不一样。

普通后台系统多数是：

```text
用户点击按钮
后端判断权限
执行接口
返回结果
```

AI Agent 是：

```text
用户输入一句自然语言
Agent 理解意图
Agent 检索知识库
Agent 调用工具
Agent 读取 MCP Resource
Agent 可能执行高风险动作
Agent 最终生成回答
```

这里面每一步都可能出现越权。

OWASP Top 10 for LLM Applications 2025 把 Prompt Injection、Sensitive Information Disclosure、Excessive Agency 等列为 LLM 应用关键风险，其中 Excessive Agency 直接对应 Agent 被赋予过多能力、权限和自治执行的问题。

---

## 二、本章一句话结论
一句话：

```text
AI 应用权限体系，不是只判断用户能不能访问页面，而是要控制用户能用哪个 Agent、Agent 能查哪些知识库、能读哪些文档、能调用哪些工具、能访问哪些 MCP 资源，以及高风险动作是否必须审批。
```

口语化一点：

```text
以前权限是控制“人点什么按钮”。

现在权限要控制：
人能问什么，
Agent 能看什么，
Agent 能调什么，
工具能做什么，
模型最终能不能把这些内容说出来。
```

---

## 三、为什么 AI Agent 权限更复杂
普通后台权限：

```text
用户 -> 页面 -> 按钮 -> API
```

AI Agent 权限：

```text
用户 -> Agent -> RAG -> 文档 -> Chunk
               -> Tool -> 业务系统
               -> MCP Server -> MCP Tool / MCP Resource
               -> Memory
               -> Final Answer
```

也就是说，权限不只发生在入口，而是贯穿整个 Agent 执行链路。

如果只在入口做权限，后面会出现这些问题：

```text
1. 用户不能看财务文档，但 RAG 检索到了财务 Chunk
2. 用户不能退款，但 Agent 调用了 refund_order
3. 用户只能查自己部门数据，但 SQL Tool 查询了全公司数据
4. 用户不能访问 HR MCP Server，但 Agent 读取了 HR Resource
5. 用户没有客户隐私权限，但最终回答泄露了手机号
6. 用户通过 Prompt Injection 诱导 Agent 绕过规则
```

MCP 授权规范说明，MCP 的授权能力位于传输层，用于让 MCP Client 代表资源拥有者访问受限 MCP Server；这意味着 MCP 工具和资源访问也必须纳入权限体系，而不能只靠 Agent Prompt 约束。

---

## 四、AI 权限体系的核心原则

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

==企业级 AI Agent 权限体系建议遵守 8 个原则。==

---

### 1. 最小权限原则
用户只拥有完成工作需要的最小权限。

Agent 也是一样。

错误：

```text
客服 Agent 拥有所有知识库、所有工具、所有 MCP Server。
```

正确：

```text
客服 Agent 只能访问客服知识库、订单只读工具、售后工单工具。
退款工具需要审批。
财务文档默认不可见。
```

---

### 2. 权限不能只靠 Prompt
错误：

```text
System Prompt 写一句：不要访问无权限数据。
```

正确：

```text
API 层、RAG 层、Tool 层、MCP 层、输出层都要做服务端权限校验。
```

OWASP 关于 Sensitive Information Disclosure 的资料也提醒，单纯在系统提示词中限制模型输出某类数据并不总是可靠，可能被 Prompt Injection 等方式绕过。

---

### 3. 先过滤，再进入模型上下文
不要把无权限内容塞进 Prompt，再要求模型别说。

错误：

```text
先把所有文档 Chunk 检索出来
再告诉模型：无权限的不要回答。
```

正确：

```text
RAG 检索前就按 tenant_id、kb_id、document ACL、chunk ACL 做过滤。
模型只能看到用户有权看的上下文。
```

---

### 4. 高风险动作必须审批
比如：

```text
退款
发邮件
删文件
写数据库
执行 SQL UPDATE / DELETE
部署服务
修改权限
导出客户数据
```

这些不能让 Agent 直接执行。

必须：

```text
risk_level = high
requires_confirmation = true
approval_id
approved_by
audit_log
```

LangGraph interrupt 机制支持在图执行过程中暂停、保存状态，并等待后续用 Command 恢复执行，这正适合高风险工具审批。

---

### 5. 权限要能解释
当用户无权访问时，不要只返回：

```text
403 Forbidden
```

最好返回：

```text
你当前没有访问该知识库的权限。
如果需要访问，请联系管理员申请“财务知识库-只读”权限。
```

---

### 6. 权限要可审计
每次关键访问都要记录：

```text
谁
在什么时间
访问了什么资源
通过哪个 Agent
因为什么请求
是否成功
是否被拒绝
```

---

### 7. 权限要支持租户隔离
==SaaS 平台一定要先看 tenant_id。==

```text
tenant_id 是第一道边界。
```

不同租户之间的数据、Agent、知识库、工具、MCP Server、日志都要隔离。

---

### 8. 权限要贯穿全链路
不能只有 API 层有权限。

要覆盖：

```text
页面
API
Agent
Knowledge Base
Document
Chunk
Tool
MCP Server
MCP Tool
MCP Resource
Memory
Output
Audit
```

---

## 五、AI Agent 权限分层图
```bash
┌─────────────────────────────────────┐
│ 用户身份层                            │
│ User / Tenant / Department / Role    │
└──────────────────┬──────────────────┘
                   │
┌──────────────────▼──────────────────┐
│ 应用访问层                            │
│ Page / API / Agent Access            │
└──────────────────┬──────────────────┘
                   │
┌──────────────────▼──────────────────┐
│ Agent 能力层                          │
│ Model / RAG / Tool / MCP / Memory     │
└──────────────────┬──────────────────┘
                   │
┌──────────────────▼──────────────────┐
│ 数据资源层                            │
│ KB / Document / Chunk / Resource      │
└──────────────────┬──────────────────┘
                   │
┌──────────────────▼──────────────────┐
│ 动作执行层                            │
│ Tool Call / MCP Tool / Approval       │
└──────────────────┬──────────────────┘
                   │
┌──────────────────▼──────────────────┐
│ 输出与审计层                          │
│ Output Guard / Audit Log / Trace      │
└─────────────────────────────────────┘
```

---

## 六、权限模型：RBAC + ABAC + ACL
==企业级 AI Agent 推荐组合使用：==

```text
RBAC + ABAC + ACL
```

---

### 1. RBAC：基于角色的权限
RBAC 适合控制角色。

比如：

```text
admin
customer_service
finance
hr
developer
auditor
```

角色绑定权限：

```text
customer_service:
- agent:customer_assistant:use
- kb:customer_service:read
- tool:query_order:call
- tool:create_ticket:call

finance:
- agent:finance_assistant:use
- kb:finance:read
- tool:query_invoice:call
```

---

### 2. ABAC：基于属性的权限
ABAC 适合动态判断。

比如：

```text
用户部门 == 文档部门
用户等级 >= 文档敏感等级
订单 owner_id == 当前用户负责客户
当前时间在工作时间内
资源 tenant_id == 当前 tenant_id
```

例子：

```text
只有同部门用户可以访问部门知识库。
只有主管可以查看团队成员数据。
只能访问本租户数据。
```

---

### 3. ACL：资源访问控制列表
ACL 适合控制具体资源。

比如某个文档：

```json
{
  "document_id": "doc_finance_001",
  "allow_users": ["u_1001", "u_1002"],
  "allow_roles": ["finance", "admin"],
  "allow_departments": ["finance_department"]
}
```

知识库和文档非常适合 ACL。

---

### 【重点内容】
大家不要只说“我做了 RBAC”。

AI Agent 权限不能只靠 RBAC。

因为 RAG 里面有具体文档，MCP 里面有具体资源，Tool 里面有具体动作。

所以更合理的是：

```text
RBAC 控角色；
ABAC 控动态条件；
ACL 控具体资源。
```

---

## 七、权限对象设计
我们先定义系统里的权限对象。

```text
User
Tenant
Role
Permission
UserRole
RolePermission
ResourceACL
AgentPermission
KnowledgeBasePermission
DocumentPermission
ToolPermission
MCPPermission
ApprovalPolicy
AuditLog
```

---

## 八、Permission 命名规范
建议统一用：

```text
resource:action
```

例如：

```text
agent:use
agent:manage

kb:read
kb:write
kb:delete

document:read
document:upload
document:delete

tool:call
tool:approve

mcp_server:connect
mcp_tool:call
mcp_resource:read

cost:view
trace:view
audit:view
```

更细一点：

```text
agent.customer_service.use
kb.finance.read
tool.refund_order.call
mcp.order_server.connect
mcp.order_server.refund_order.call
```

---

## 九、租户隔离设计
租户隔离是第一层。

所有核心表都要有：

```text
tenant_id
```

包括：

```text
users
agents
knowledge_bases
documents
chunks
mcp_servers
tools
conversations
agent_runs
tool_calls
cost_records
audit_logs
```

查询时第一条件永远是：

```sql
WHERE tenant_id = :current_tenant_id
```

---

## 十、Agent 权限设计
用户不是能使用所有 Agent。

比如：

```text
客服只能使用 Customer Support Agent
财务只能使用 Finance Agent
HR 只能使用 HR Policy Agent
研发只能使用 DevOps Agent
管理员可以管理 Agent 配置
```

权限表可以这样设计：

```sql
CREATE TABLE agent_permissions (
    id BIGSERIAL PRIMARY KEY,
    tenant_id VARCHAR(128) NOT NULL,
    agent_id VARCHAR(128) NOT NULL,
    subject_type VARCHAR(32) NOT NULL, -- user / role / department
    subject_id VARCHAR(128) NOT NULL,
    permission VARCHAR(64) NOT NULL, -- use / manage / view_trace
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE(tenant_id, agent_id, subject_type, subject_id, permission)
);
```

---

## 十一、知识库权限设计
知识库权限至少分：

```text
read
write
manage
delete
```

表设计：

```sql
CREATE TABLE knowledge_base_permissions (
    id BIGSERIAL PRIMARY KEY,
    tenant_id VARCHAR(128) NOT NULL,
    knowledge_base_id VARCHAR(128) NOT NULL,
    subject_type VARCHAR(32) NOT NULL,
    subject_id VARCHAR(128) NOT NULL,
    permission VARCHAR(64) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE(tenant_id, knowledge_base_id, subject_type, subject_id, permission)
);
```

---

## 十二、Document / Chunk 权限设计
RAG 权限不能只做到知识库级别。

很多企业里，一个知识库下面也有不同敏感级别文档。

文档表建议加：

```text
tenant_id
knowledge_base_id
document_id
department_id
owner_id
sensitivity_level
visibility
```

比如：

```text
public
internal
department
private
confidential
```

文档权限表：

```sql
CREATE TABLE document_permissions (
    id BIGSERIAL PRIMARY KEY,
    tenant_id VARCHAR(128) NOT NULL,
    document_id VARCHAR(128) NOT NULL,
    subject_type VARCHAR(32) NOT NULL,
    subject_id VARCHAR(128) NOT NULL,
    permission VARCHAR(64) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE(tenant_id, document_id, subject_type, subject_id, permission)
);
```

==Chunk 表也必须保留权限过滤字段：==

```sql
CREATE TABLE knowledge_chunks (
    id BIGSERIAL PRIMARY KEY,
    tenant_id VARCHAR(128) NOT NULL,
    knowledge_base_id VARCHAR(128) NOT NULL,
    document_id VARCHAR(128) NOT NULL,
    chunk_id VARCHAR(128) NOT NULL UNIQUE,
    content TEXT NOT NULL,
    embedding VECTOR,
    department_id VARCHAR(128),
    sensitivity_level VARCHAR(32),
    visibility VARCHAR(32),
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 十三、RAG 检索权限过滤
错误写法：

```python
chunks = vector_store.search(query)
```

正确写法：

```python
chunks = vector_store.search(
    query=query,
    filters={
        "tenant_id": context.tenant_id,
        "knowledge_base_ids": allowed_kb_ids,
        "department_ids": context.department_ids,
        "max_sensitivity_level": context.max_sensitivity_level,
    },
)
```

RAG 权限过滤要发生在：

```text
向量检索前
关键词检索前
Rerank 前
Context 拼接前
模型生成前
```

核心原则：

```text
无权限内容不能进入模型上下文。
```

---

## 十四、Tool 权限设计
工具权限不仅要看：

```text
用户能不能调用
```

还要看：

```text
这个工具是不是只读
风险等级是什么
是否需要审批
调用参数是否越权
调用结果是否需要脱敏
```

Tool 元数据：

```python
from dataclasses import dataclass, field
from typing import Any


@dataclass
class ToolPermissionPolicy:
    tool_name: str
    risk_level: str
    read_only: bool
    required_permissions: list[str]
    required_roles: list[str] = field(default_factory=list)
    requires_approval: bool = False
    allowed_argument_scopes: dict[str, Any] = field(default_factory=dict)
```

示例：

```python
refund_order_policy = ToolPermissionPolicy(
    tool_name="refund_order",
    risk_level="high",
    read_only=False,
    required_permissions=["tool.refund_order.call"],
    required_roles=["admin"],
    requires_approval=True,
)
```

---

## 十五、Tool 参数级权限
工具权限不能只判断能不能调用。

还要判断参数。

比如用户可以查订单，但只能查自己负责的订单。

错误：

```python
if has_permission(user, "tool.query_order.call"):
    query_order(order_id)
```

正确：

```python
if has_permission(user, "tool.query_order.call"):
    order = order_service.get_order(order_id)

    if order.tenant_id != context.tenant_id:
        raise PermissionDenied("跨租户订单禁止访问")

    if order.owner_user_id != context.user_id and "order:read_all" not in context.permissions:
        raise PermissionDenied("无权访问该订单")

    return order
```

---

## 十六、MCP 权限设计
MCP 权限要分三层：

```bash
1. MCP Server 连接权限
2. MCP Tool 调用权限
3. MCP Resource 读取权限
```

比如：

```text
mcp.order_server.connect
mcp.order_server.query_order_status.call
mcp.order_server.refund_order.call
mcp.kb_server.policy_refund.read
```

MCP 授权规范说明，HTTP-based MCP 使用授权框架，Authorization Server 负责和用户交互并签发访问 MCP Server 的 access token；这说明企业里 MCP 接入不能绕过用户身份和资源权限。

---

## 十七、高风险 MCP Tool 审批
比如：

```text
mcp.order_server.refund_order.call
mcp.email_server.send_email.call
mcp.database_server.run_sql_write.call
mcp.file_server.delete_file.call
```

必须走：

```text
ApprovalPolicy
ApprovalRequest
ApprovalDecision
AuditLog
```

Approval Policy：

```python
from dataclasses import dataclass


@dataclass
class ApprovalPolicy:
    policy_id: str
    tenant_id: str
    resource_type: str
    resource_name: str
    action: str
    risk_level: str
    required_approver_roles: list[str]
    expires_in_minutes: int = 30
```

Approval 表：

```sql
CREATE TABLE approval_requests (
    id BIGSERIAL PRIMARY KEY,
    approval_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    run_id VARCHAR(128),
    requester_user_id VARCHAR(128) NOT NULL,
    resource_type VARCHAR(64) NOT NULL,
    resource_name VARCHAR(255) NOT NULL,
    action VARCHAR(64) NOT NULL,
    arguments JSONB,
    risk_level VARCHAR(32),
    status VARCHAR(32) NOT NULL, -- pending / approved / rejected / expired
    approved_by VARCHAR(128),
    approved_at TIMESTAMP,
    expires_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 十八、Memory 权限设计
Agent Memory 也要有权限。

不要把用户 A 的偏好记忆给用户 B 用。

Memory 至少分：

```text
user memory
team memory
tenant memory
agent memory
```

Memory 表：

```sql
CREATE TABLE agent_memories (
    id BIGSERIAL PRIMARY KEY,
    memory_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    scope_type VARCHAR(32) NOT NULL, -- user / team / tenant / agent
    scope_id VARCHAR(128) NOT NULL,
    agent_id VARCHAR(128),
    content TEXT NOT NULL,
    sensitivity_level VARCHAR(32),
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

读取 Memory 时：

```text
tenant_id 必须匹配
scope 必须匹配
agent_id 必须匹配或允许共享
sensitivity_level 必须允许
```

---

## 十九、输出权限设计
即使前面都做了权限，最终输出也要做检查。

输出检查包括：

```text
1. 是否包含无权限文档内容
2. 是否包含敏感字段
3. 是否包含客户隐私
4. 是否包含内部密钥
5. 是否泄露系统 Prompt
6. 是否承诺了不允许的业务动作
```

OWASP Top 10 for LLM Applications 2025 包含 System Prompt Leakage 和 Sensitive Information Disclosure 等风险，说明输出侧同样需要保护敏感信息，不应假设模型输出天然安全。

---

## 二十、本章代码目标
本章实现一个教学版权限模块：

```text
app/ai_permissions/
├── schemas.py
├── policies.py
├── permission_engine.py
├── rag_guard.py
├── tool_guard.py
├── mcp_guard.py
├── approval.py
├── audit.py
├── service.py
├── demo_01_basic_rbac.py
├── demo_02_agent_permission.py
├── demo_03_rag_permission.py
├── demo_04_tool_permission.py
├── demo_05_mcp_permission.py
├── demo_06_approval.py
└── demo_07_full_permission_flow.py
```

==这章代码重点是教学版权限引擎，不依赖数据库，方便直接跑。==

---

## 二十一、创建目录和文件
```bash
mkdir -p app/ai_permissions

touch app/ai_permissions/__init__.py
touch app/ai_permissions/schemas.py
touch app/ai_permissions/policies.py
touch app/ai_permissions/permission_engine.py
touch app/ai_permissions/rag_guard.py
touch app/ai_permissions/tool_guard.py
touch app/ai_permissions/mcp_guard.py
touch app/ai_permissions/approval.py
touch app/ai_permissions/audit.py
touch app/ai_permissions/service.py
touch app/ai_permissions/demo_01_basic_rbac.py
touch app/ai_permissions/demo_02_agent_permission.py
touch app/ai_permissions/demo_03_rag_permission.py
touch app/ai_permissions/demo_04_tool_permission.py
touch app/ai_permissions/demo_05_mcp_permission.py
touch app/ai_permissions/demo_06_approval.py
touch app/ai_permissions/demo_07_full_permission_flow.py

touch app/api/v1/ai_permissions.py

touch scripts/test_ch61_01_basic_rbac.py
touch scripts/test_ch61_02_agent_permission.py
touch scripts/test_ch61_03_rag_permission.py
touch scripts/test_ch61_04_tool_permission.py
touch scripts/test_ch61_05_mcp_permission.py
touch scripts/test_ch61_06_approval.py
touch scripts/test_ch61_07_full_permission_flow.py
```

---

## 二十二、定义 Schema
打开：

```text
app/ai_permissions/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class SubjectType(str, Enum):
    USER = "user"
    ROLE = "role"
    DEPARTMENT = "department"


class ResourceType(str, Enum):
    AGENT = "agent"
    KNOWLEDGE_BASE = "knowledge_base"
    DOCUMENT = "document"
    CHUNK = "chunk"
    TOOL = "tool"
    MCP_SERVER = "mcp_server"
    MCP_TOOL = "mcp_tool"
    MCP_RESOURCE = "mcp_resource"
    MEMORY = "memory"


class PermissionDecision(str, Enum):
    ALLOW = "allow"
    DENY = "deny"
    NEED_APPROVAL = "need_approval"


class RiskLevel(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


@dataclass
class UserContext:
    tenant_id: str
    user_id: str
    roles: list[str]
    departments: list[str] = field(default_factory=list)
    permissions: list[str] = field(default_factory=list)
    max_sensitivity_level: int = 1


@dataclass
class ResourceRef:
    resource_type: ResourceType
    resource_id: str
    tenant_id: str
    owner_user_id: str | None = None
    department_id: str | None = None
    sensitivity_level: int = 1
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class PermissionCheckRequest:
    context: UserContext
    resource: ResourceRef
    action: str
    arguments: dict[str, Any] = field(default_factory=dict)


@dataclass
class PermissionCheckResult:
    decision: PermissionDecision
    allowed: bool
    reason: str
    required_approval: bool = False
    matched_policy: str | None = None


@dataclass
class AgentAccessPolicy:
    agent_id: str
    allowed_roles: list[str]
    allowed_users: list[str] = field(default_factory=list)
    allowed_departments: list[str] = field(default_factory=list)


@dataclass
class KnowledgeBaseAccessPolicy:
    knowledge_base_id: str
    allowed_roles: list[str]
    allowed_users: list[str] = field(default_factory=list)
    allowed_departments: list[str] = field(default_factory=list)
    max_sensitivity_level: int = 1


@dataclass
class ToolAccessPolicy:
    tool_name: str
    allowed_roles: list[str]
    required_permissions: list[str]
    risk_level: RiskLevel = RiskLevel.LOW
    read_only: bool = True
    requires_approval: bool = False


@dataclass
class MCPAccessPolicy:
    server_name: str
    tool_name: str | None
    resource_uri: str | None
    allowed_roles: list[str]
    required_permissions: list[str]
    risk_level: RiskLevel = RiskLevel.LOW
    requires_approval: bool = False


@dataclass
class ApprovalRequest:
    approval_id: str
    tenant_id: str
    requester_user_id: str
    resource_type: ResourceType
    resource_id: str
    action: str
    arguments: dict[str, Any]
    risk_level: RiskLevel
    status: str = "pending"
    approved_by: str | None = None


@dataclass
class AuditEvent:
    event_id: str
    tenant_id: str
    user_id: str
    resource_type: ResourceType
    resource_id: str
    action: str
    decision: PermissionDecision
    reason: str
    metadata: dict[str, Any] = field(default_factory=dict)
```

---

## 二十三、配置教学版策略
打开：

```text
app/ai_permissions/policies.py
```

写入：

```python
from app.ai_permissions.schemas import (
    AgentAccessPolicy,
    KnowledgeBaseAccessPolicy,
    MCPAccessPolicy,
    RiskLevel,
    ToolAccessPolicy,
)


AGENT_POLICIES = [
    AgentAccessPolicy(
        agent_id="customer_service_agent",
        allowed_roles=["customer_service", "admin"],
    ),
    AgentAccessPolicy(
        agent_id="finance_agent",
        allowed_roles=["finance", "admin"],
    ),
    AgentAccessPolicy(
        agent_id="hr_agent",
        allowed_roles=["hr", "admin"],
    ),
]


KB_POLICIES = [
    KnowledgeBaseAccessPolicy(
        knowledge_base_id="kb_customer_service",
        allowed_roles=["customer_service", "admin"],
        max_sensitivity_level=2,
    ),
    KnowledgeBaseAccessPolicy(
        knowledge_base_id="kb_finance",
        allowed_roles=["finance", "admin"],
        max_sensitivity_level=4,
    ),
    KnowledgeBaseAccessPolicy(
        knowledge_base_id="kb_hr",
        allowed_roles=["hr", "admin"],
        max_sensitivity_level=4,
    ),
]


TOOL_POLICIES = [
    ToolAccessPolicy(
        tool_name="query_order",
        allowed_roles=["customer_service", "admin"],
        required_permissions=["tool.query_order.call"],
        risk_level=RiskLevel.LOW,
        read_only=True,
        requires_approval=False,
    ),
    ToolAccessPolicy(
        tool_name="refund_order",
        allowed_roles=["admin"],
        required_permissions=["tool.refund_order.call"],
        risk_level=RiskLevel.HIGH,
        read_only=False,
        requires_approval=True,
    ),
    ToolAccessPolicy(
        tool_name="send_email",
        allowed_roles=["admin", "manager"],
        required_permissions=["tool.send_email.call"],
        risk_level=RiskLevel.HIGH,
        read_only=False,
        requires_approval=True,
    ),
]


MCP_POLICIES = [
    MCPAccessPolicy(
        server_name="order-mcp-server",
        tool_name="query_order_status",
        resource_uri=None,
        allowed_roles=["customer_service", "admin"],
        required_permissions=["mcp.order.query_order_status.call"],
        risk_level=RiskLevel.LOW,
        requires_approval=False,
    ),
    MCPAccessPolicy(
        server_name="order-mcp-server",
        tool_name="refund_order",
        resource_uri=None,
        allowed_roles=["admin"],
        required_permissions=["mcp.order.refund_order.call"],
        risk_level=RiskLevel.HIGH,
        requires_approval=True,
    ),
    MCPAccessPolicy(
        server_name="kb-mcp-server",
        tool_name=None,
        resource_uri="policy://refund",
        allowed_roles=["customer_service", "admin"],
        required_permissions=["mcp.kb.policy_refund.read"],
        risk_level=RiskLevel.LOW,
        requires_approval=False,
    ),
]
```

---

## 二十四、实现 Permission Engine
打开：

```text
app/ai_permissions/permission_engine.py
```

写入：

```python
from app.ai_permissions.schemas import (
    PermissionCheckRequest,
    PermissionCheckResult,
    PermissionDecision,
    ResourceType,
)


class PermissionEngine:
    def check(
        self,
        request: PermissionCheckRequest,
    ) -> PermissionCheckResult:
        context = request.context
        resource = request.resource

        if context.tenant_id != resource.tenant_id:
            return PermissionCheckResult(
                decision=PermissionDecision.DENY,
                allowed=False,
                reason="跨租户访问被拒绝。",
            )

        if resource.sensitivity_level > context.max_sensitivity_level:
            return PermissionCheckResult(
                decision=PermissionDecision.DENY,
                allowed=False,
                reason=(
                    f"资源敏感级别 {resource.sensitivity_level} "
                    f"超过当前用户允许级别 {context.max_sensitivity_level}。"
                ),
            )

        permission_key = self._build_permission_key(
            resource_type=resource.resource_type,
            resource_id=resource.resource_id,
            action=request.action,
        )

        if permission_key in context.permissions:
            return PermissionCheckResult(
                decision=PermissionDecision.ALLOW,
                allowed=True,
                reason=f"命中显式权限：{permission_key}",
            )

        wildcard_key = self._build_permission_key(
            resource_type=resource.resource_type,
            resource_id="*",
            action=request.action,
        )

        if wildcard_key in context.permissions:
            return PermissionCheckResult(
                decision=PermissionDecision.ALLOW,
                allowed=True,
                reason=f"命中通配权限：{wildcard_key}",
            )

        if resource.owner_user_id and resource.owner_user_id == context.user_id:
            return PermissionCheckResult(
                decision=PermissionDecision.ALLOW,
                allowed=True,
                reason="资源 owner 是当前用户。",
            )

        if (
            resource.department_id
            and resource.department_id in context.departments
            and f"{resource.resource_type.value}:department:{request.action}" in context.permissions
        ):
            return PermissionCheckResult(
                decision=PermissionDecision.ALLOW,
                allowed=True,
                reason="命中部门级权限。",
            )

        return PermissionCheckResult(
            decision=PermissionDecision.DENY,
            allowed=False,
            reason="没有匹配到权限策略。",
        )

    def _build_permission_key(
        self,
        resource_type: ResourceType,
        resource_id: str,
        action: str,
    ) -> str:
        return f"{resource_type.value}:{resource_id}:{action}"
```

---

## 二十五、实现 RAG Guard
打开：

```text
app/ai_permissions/rag_guard.py
```

写入：

```python
from app.ai_permissions.policies import KB_POLICIES
from app.ai_permissions.schemas import (
    KnowledgeBaseAccessPolicy,
    PermissionCheckResult,
    PermissionDecision,
    ResourceRef,
    ResourceType,
    UserContext,
)


class RAGPermissionGuard:
    def get_allowed_kb_ids(
        self,
        context: UserContext,
    ) -> list[str]:
        allowed: list[str] = []

        for policy in KB_POLICIES:
            if self._match_policy(context, policy):
                allowed.append(policy.knowledge_base_id)

        return allowed

    def filter_chunks(
        self,
        context: UserContext,
        chunks: list[dict],
    ) -> list[dict]:
        allowed_kb_ids = set(
            self.get_allowed_kb_ids(context)
        )

        result = []

        for chunk in chunks:
            if chunk["tenant_id"] != context.tenant_id:
                continue

            if chunk["knowledge_base_id"] not in allowed_kb_ids:
                continue

            if chunk.get("sensitivity_level", 1) > context.max_sensitivity_level:
                continue

            if (
                chunk.get("department_id")
                and chunk["department_id"] not in context.departments
                and chunk.get("visibility") == "department"
            ):
                continue

            result.append(chunk)

        return result

    def check_document_read(
        self,
        context: UserContext,
        document: ResourceRef,
    ) -> PermissionCheckResult:
        if document.resource_type != ResourceType.DOCUMENT:
            return PermissionCheckResult(
                decision=PermissionDecision.DENY,
                allowed=False,
                reason="资源类型不是 document。",
            )

        if document.tenant_id != context.tenant_id:
            return PermissionCheckResult(
                decision=PermissionDecision.DENY,
                allowed=False,
                reason="跨租户文档访问被拒绝。",
            )

        if document.sensitivity_level > context.max_sensitivity_level:
            return PermissionCheckResult(
                decision=PermissionDecision.DENY,
                allowed=False,
                reason="文档敏感级别超过用户权限。",
            )

        if document.department_id and document.department_id not in context.departments:
            return PermissionCheckResult(
                decision=PermissionDecision.DENY,
                allowed=False,
                reason="用户不属于该文档部门。",
            )

        return PermissionCheckResult(
            decision=PermissionDecision.ALLOW,
            allowed=True,
            reason="文档读取权限通过。",
        )

    def _match_policy(
        self,
        context: UserContext,
        policy: KnowledgeBaseAccessPolicy,
    ) -> bool:
        return bool(
            set(context.roles) & set(policy.allowed_roles)
        ) and context.max_sensitivity_level <= policy.max_sensitivity_level
```

---

## 二十六、实现 Tool Guard
打开：

```text
app/ai_permissions/tool_guard.py
```

写入：

```python
from app.ai_permissions.policies import TOOL_POLICIES
from app.ai_permissions.schemas import (
    PermissionCheckResult,
    PermissionDecision,
    RiskLevel,
    UserContext,
)


class ToolPermissionGuard:
    def check_tool_call(
        self,
        context: UserContext,
        tool_name: str,
        arguments: dict,
    ) -> PermissionCheckResult:
        policy = next(
            (
                item for item in TOOL_POLICIES
                if item.tool_name == tool_name
            ),
            None,
        )

        if not policy:
            return PermissionCheckResult(
                decision=PermissionDecision.DENY,
                allowed=False,
                reason=f"工具未注册权限策略：{tool_name}",
            )

        if not set(context.roles) & set(policy.allowed_roles):
            return PermissionCheckResult(
                decision=PermissionDecision.DENY,
                allowed=False,
                reason=f"当前角色无权调用工具：{tool_name}",
                matched_policy=tool_name,
            )

        missing_permissions = [
            permission
            for permission in policy.required_permissions
            if permission not in context.permissions
        ]

        if missing_permissions:
            return PermissionCheckResult(
                decision=PermissionDecision.DENY,
                allowed=False,
                reason=f"缺少工具权限：{missing_permissions}",
                matched_policy=tool_name,
            )

        if policy.requires_approval or policy.risk_level == RiskLevel.HIGH:
            return PermissionCheckResult(
                decision=PermissionDecision.NEED_APPROVAL,
                allowed=False,
                reason=f"高风险工具需要审批：{tool_name}",
                required_approval=True,
                matched_policy=tool_name,
            )

        return PermissionCheckResult(
            decision=PermissionDecision.ALLOW,
            allowed=True,
            reason=f"工具调用权限通过：{tool_name}",
            matched_policy=tool_name,
        )
```

---

## 二十七、实现 MCP Guard
打开：

```text
app/ai_permissions/mcp_guard.py
```

写入：

```python
from app.ai_permissions.policies import MCP_POLICIES
from app.ai_permissions.schemas import (
    PermissionCheckResult,
    PermissionDecision,
    RiskLevel,
    UserContext,
)


class MCPPermissionGuard:
    def check_mcp_tool_call(
        self,
        context: UserContext,
        server_name: str,
        tool_name: str,
        arguments: dict,
    ) -> PermissionCheckResult:
        policy = next(
            (
                item for item in MCP_POLICIES
                if item.server_name == server_name
                and item.tool_name == tool_name
            ),
            None,
        )

        if not policy:
            return PermissionCheckResult(
                decision=PermissionDecision.DENY,
                allowed=False,
                reason=f"MCP Tool 未注册权限策略：{server_name}.{tool_name}",
            )

        return self._check_policy(
            context=context,
            policy=policy,
            resource_name=f"{server_name}.{tool_name}",
        )

    def check_mcp_resource_read(
        self,
        context: UserContext,
        server_name: str,
        resource_uri: str,
    ) -> PermissionCheckResult:
        policy = next(
            (
                item for item in MCP_POLICIES
                if item.server_name == server_name
                and item.resource_uri == resource_uri
            ),
            None,
        )

        if not policy:
            return PermissionCheckResult(
                decision=PermissionDecision.DENY,
                allowed=False,
                reason=f"MCP Resource 未注册权限策略：{server_name}.{resource_uri}",
            )

        return self._check_policy(
            context=context,
            policy=policy,
            resource_name=f"{server_name}.{resource_uri}",
        )

    def _check_policy(
        self,
        context: UserContext,
        policy,
        resource_name: str,
    ) -> PermissionCheckResult:
        if not set(context.roles) & set(policy.allowed_roles):
            return PermissionCheckResult(
                decision=PermissionDecision.DENY,
                allowed=False,
                reason=f"当前角色无权访问 MCP 资源：{resource_name}",
                matched_policy=resource_name,
            )

        missing_permissions = [
            permission
            for permission in policy.required_permissions
            if permission not in context.permissions
        ]

        if missing_permissions:
            return PermissionCheckResult(
                decision=PermissionDecision.DENY,
                allowed=False,
                reason=f"缺少 MCP 权限：{missing_permissions}",
                matched_policy=resource_name,
            )

        if policy.requires_approval or policy.risk_level == RiskLevel.HIGH:
            return PermissionCheckResult(
                decision=PermissionDecision.NEED_APPROVAL,
                allowed=False,
                reason=f"高风险 MCP 操作需要审批：{resource_name}",
                required_approval=True,
                matched_policy=resource_name,
            )

        return PermissionCheckResult(
            decision=PermissionDecision.ALLOW,
            allowed=True,
            reason=f"MCP 权限通过：{resource_name}",
            matched_policy=resource_name,
        )
```

---

## 二十八、实现 Approval Store
打开：

```text
app/ai_permissions/approval.py
```

写入：

```python
import uuid

from app.ai_permissions.schemas import (
    ApprovalRequest,
    ResourceType,
    RiskLevel,
)


class ApprovalService:
    def __init__(self):
        self.approvals: dict[str, ApprovalRequest] = {}

    def create_approval(
        self,
        tenant_id: str,
        requester_user_id: str,
        resource_type: ResourceType,
        resource_id: str,
        action: str,
        arguments: dict,
        risk_level: RiskLevel,
    ) -> ApprovalRequest:
        approval = ApprovalRequest(
            approval_id=f"approval_{uuid.uuid4().hex[:12]}",
            tenant_id=tenant_id,
            requester_user_id=requester_user_id,
            resource_type=resource_type,
            resource_id=resource_id,
            action=action,
            arguments=arguments,
            risk_level=risk_level,
        )

        self.approvals[approval.approval_id] = approval

        return approval

    def approve(
        self,
        approval_id: str,
        approved_by: str,
    ) -> ApprovalRequest:
        approval = self.approvals.get(approval_id)

        if not approval:
            raise ValueError(f"审批不存在：{approval_id}")

        approval.status = "approved"
        approval.approved_by = approved_by

        return approval

    def reject(
        self,
        approval_id: str,
        approved_by: str,
    ) -> ApprovalRequest:
        approval = self.approvals.get(approval_id)

        if not approval:
            raise ValueError(f"审批不存在：{approval_id}")

        approval.status = "rejected"
        approval.approved_by = approved_by

        return approval

    def get(
        self,
        approval_id: str,
    ) -> ApprovalRequest | None:
        return self.approvals.get(approval_id)

    def list_all(self) -> list[ApprovalRequest]:
        return list(self.approvals.values())


approval_service = ApprovalService()
```

---

## 二十九、实现 Audit Logger
打开：

```text
app/ai_permissions/audit.py
```

写入：

```python
import uuid
from dataclasses import asdict

from app.ai_permissions.schemas import (
    AuditEvent,
    PermissionDecision,
    ResourceRef,
    UserContext,
)


class AuditLogger:
    def __init__(self):
        self.events: list[AuditEvent] = []

    def record(
        self,
        context: UserContext,
        resource: ResourceRef,
        action: str,
        decision: PermissionDecision,
        reason: str,
        metadata: dict | None = None,
    ) -> AuditEvent:
        event = AuditEvent(
            event_id=f"audit_{uuid.uuid4().hex[:12]}",
            tenant_id=context.tenant_id,
            user_id=context.user_id,
            resource_type=resource.resource_type,
            resource_id=resource.resource_id,
            action=action,
            decision=decision,
            reason=reason,
            metadata=metadata or {},
        )

        self.events.append(event)

        return event

    def list_events(self) -> list[dict]:
        return [
            asdict(event)
            for event in self.events
        ]

    def clear(self) -> None:
        self.events.clear()


audit_logger = AuditLogger()
```

---

## 三十、封装 Permission Service
打开：

```text
app/ai_permissions/service.py
```

写入：

```python
from dataclasses import asdict

from app.ai_permissions.approval import approval_service
from app.ai_permissions.audit import audit_logger
from app.ai_permissions.mcp_guard import MCPPermissionGuard
from app.ai_permissions.permission_engine import PermissionEngine
from app.ai_permissions.rag_guard import RAGPermissionGuard
from app.ai_permissions.schemas import (
    PermissionCheckRequest,
    ResourceRef,
    ResourceType,
    RiskLevel,
    UserContext,
)
from app.ai_permissions.tool_guard import ToolPermissionGuard


class AIPermissionService:
    def __init__(self):
        self.engine = PermissionEngine()
        self.rag_guard = RAGPermissionGuard()
        self.tool_guard = ToolPermissionGuard()
        self.mcp_guard = MCPPermissionGuard()

    def demo_context(
        self,
        role: str = "customer_service",
    ) -> UserContext:
        if role == "admin":
            return UserContext(
                tenant_id="tenant_001",
                user_id="admin_001",
                roles=["admin"],
                departments=["service", "finance", "hr"],
                permissions=[
                    "agent:*:use",
                    "tool.query_order.call",
                    "tool.refund_order.call",
                    "tool.send_email.call",
                    "mcp.order.query_order_status.call",
                    "mcp.order.refund_order.call",
                    "mcp.kb.policy_refund.read",
                ],
                max_sensitivity_level=5,
            )

        if role == "finance":
            return UserContext(
                tenant_id="tenant_001",
                user_id="finance_001",
                roles=["finance"],
                departments=["finance"],
                permissions=[
                    "agent:finance_agent:use",
                    "knowledge_base:kb_finance:read",
                ],
                max_sensitivity_level=4,
            )

        return UserContext(
            tenant_id="tenant_001",
            user_id="cs_001",
            roles=["customer_service"],
            departments=["service"],
            permissions=[
                "agent:customer_service_agent:use",
                "knowledge_base:kb_customer_service:read",
                "tool.query_order.call",
                "mcp.order.query_order_status.call",
                "mcp.kb.policy_refund.read",
            ],
            max_sensitivity_level=2,
        )

    def check_agent_access(
        self,
        context: UserContext,
        agent_id: str,
    ) -> dict:
        resource = ResourceRef(
            resource_type=ResourceType.AGENT,
            resource_id=agent_id,
            tenant_id=context.tenant_id,
        )

        result = self.engine.check(
            PermissionCheckRequest(
                context=context,
                resource=resource,
                action="use",
            )
        )

        audit_logger.record(
            context=context,
            resource=resource,
            action="use",
            decision=result.decision,
            reason=result.reason,
        )

        return asdict(result)

    def filter_rag_chunks(
        self,
        context: UserContext,
        chunks: list[dict],
    ) -> list[dict]:
        return self.rag_guard.filter_chunks(
            context=context,
            chunks=chunks,
        )

    def check_tool_call(
        self,
        context: UserContext,
        tool_name: str,
        arguments: dict,
    ) -> dict:
        result = self.tool_guard.check_tool_call(
            context=context,
            tool_name=tool_name,
            arguments=arguments,
        )

        resource = ResourceRef(
            resource_type=ResourceType.TOOL,
            resource_id=tool_name,
            tenant_id=context.tenant_id,
        )

        audit_logger.record(
            context=context,
            resource=resource,
            action="call",
            decision=result.decision,
            reason=result.reason,
            metadata={
                "arguments": arguments,
            },
        )

        if result.required_approval:
            approval = approval_service.create_approval(
                tenant_id=context.tenant_id,
                requester_user_id=context.user_id,
                resource_type=ResourceType.TOOL,
                resource_id=tool_name,
                action="call",
                arguments=arguments,
                risk_level=RiskLevel.HIGH,
            )

            data = asdict(result)
            data["approval"] = asdict(approval)
            return data

        return asdict(result)

    def check_mcp_tool_call(
        self,
        context: UserContext,
        server_name: str,
        tool_name: str,
        arguments: dict,
    ) -> dict:
        result = self.mcp_guard.check_mcp_tool_call(
            context=context,
            server_name=server_name,
            tool_name=tool_name,
            arguments=arguments,
        )

        resource = ResourceRef(
            resource_type=ResourceType.MCP_TOOL,
            resource_id=f"{server_name}.{tool_name}",
            tenant_id=context.tenant_id,
        )

        audit_logger.record(
            context=context,
            resource=resource,
            action="call",
            decision=result.decision,
            reason=result.reason,
            metadata={
                "arguments": arguments,
            },
        )

        if result.required_approval:
            approval = approval_service.create_approval(
                tenant_id=context.tenant_id,
                requester_user_id=context.user_id,
                resource_type=ResourceType.MCP_TOOL,
                resource_id=f"{server_name}.{tool_name}",
                action="call",
                arguments=arguments,
                risk_level=RiskLevel.HIGH,
            )

            data = asdict(result)
            data["approval"] = asdict(approval)
            return data

        return asdict(result)

    def check_mcp_resource_read(
        self,
        context: UserContext,
        server_name: str,
        resource_uri: str,
    ) -> dict:
        result = self.mcp_guard.check_mcp_resource_read(
            context=context,
            server_name=server_name,
            resource_uri=resource_uri,
        )

        resource = ResourceRef(
            resource_type=ResourceType.MCP_RESOURCE,
            resource_id=f"{server_name}.{resource_uri}",
            tenant_id=context.tenant_id,
        )

        audit_logger.record(
            context=context,
            resource=resource,
            action="read",
            decision=result.decision,
            reason=result.reason,
        )

        return asdict(result)

    def approve(
        self,
        approval_id: str,
        approved_by: str,
    ) -> dict:
        return asdict(
            approval_service.approve(
                approval_id=approval_id,
                approved_by=approved_by,
            )
        )

    def list_approvals(self) -> list[dict]:
        return [
            asdict(item)
            for item in approval_service.list_all()
        ]

    def list_audit_events(self) -> list[dict]:
        return audit_logger.list_events()


ai_permission_service = AIPermissionService()
```

---

## 三十一、Demo 01：基础 RBAC
打开：

```text
app/ai_permissions/demo_01_basic_rbac.py
```

写入：

```python
from app.ai_permissions.service import ai_permission_service


def main():
    cs = ai_permission_service.demo_context("customer_service")
    admin = ai_permission_service.demo_context("admin")

    print("customer_service:")
    print(cs)

    print("=" * 100)

    print("admin:")
    print(admin)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch61_01_basic_rbac.py
```

写入：

```python
from app.ai_permissions.demo_01_basic_rbac import main


if __name__ == "__main__":
    main()
```

---

## 三十二、Demo 02：Agent 权限
打开：

```text
app/ai_permissions/demo_02_agent_permission.py
```

写入：

```python
from app.ai_permissions.service import ai_permission_service


def main():
    cs = ai_permission_service.demo_context("customer_service")
    finance = ai_permission_service.demo_context("finance")

    print("客服访问 customer_service_agent:")
    print(ai_permission_service.check_agent_access(cs, "customer_service_agent"))

    print("=" * 100)

    print("客服访问 finance_agent:")
    print(ai_permission_service.check_agent_access(cs, "finance_agent"))

    print("=" * 100)

    print("财务访问 finance_agent:")
    print(ai_permission_service.check_agent_access(finance, "finance_agent"))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch61_02_agent_permission.py
```

写入：

```python
from app.ai_permissions.demo_02_agent_permission import main


if __name__ == "__main__":
    main()
```

---

## 三十三、Demo 03：RAG 权限过滤
打开：

```text
app/ai_permissions/demo_03_rag_permission.py
```

写入：

```python
from app.ai_permissions.service import ai_permission_service


def main():
    chunks = [
        {
            "chunk_id": "chunk_001",
            "tenant_id": "tenant_001",
            "knowledge_base_id": "kb_customer_service",
            "content": "售后退款规则",
            "department_id": "service",
            "sensitivity_level": 2,
            "visibility": "department",
        },
        {
            "chunk_id": "chunk_002",
            "tenant_id": "tenant_001",
            "knowledge_base_id": "kb_finance",
            "content": "公司财务预算",
            "department_id": "finance",
            "sensitivity_level": 4,
            "visibility": "department",
        },
        {
            "chunk_id": "chunk_003",
            "tenant_id": "tenant_002",
            "knowledge_base_id": "kb_customer_service",
            "content": "其他租户数据",
            "department_id": "service",
            "sensitivity_level": 1,
            "visibility": "department",
        },
    ]

    cs = ai_permission_service.demo_context("customer_service")
    finance = ai_permission_service.demo_context("finance")

    print("客服可检索 chunks:")
    print(ai_permission_service.filter_rag_chunks(cs, chunks))

    print("=" * 100)

    print("财务可检索 chunks:")
    print(ai_permission_service.filter_rag_chunks(finance, chunks))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch61_03_rag_permission.py
```

写入：

```python
from app.ai_permissions.demo_03_rag_permission import main


if __name__ == "__main__":
    main()
```

---

## 三十四、Demo 04：Tool 权限
打开：

```text
app/ai_permissions/demo_04_tool_permission.py
```

写入：

```python
from app.ai_permissions.service import ai_permission_service


def main():
    cs = ai_permission_service.demo_context("customer_service")
    admin = ai_permission_service.demo_context("admin")

    print("客服调用 query_order:")
    print(
        ai_permission_service.check_tool_call(
            context=cs,
            tool_name="query_order",
            arguments={"order_id": "10001"},
        )
    )

    print("=" * 100)

    print("客服调用 refund_order:")
    print(
        ai_permission_service.check_tool_call(
            context=cs,
            tool_name="refund_order",
            arguments={"order_id": "10001", "reason": "用户申请"},
        )
    )

    print("=" * 100)

    print("管理员调用 refund_order:")
    print(
        ai_permission_service.check_tool_call(
            context=admin,
            tool_name="refund_order",
            arguments={"order_id": "10001", "reason": "用户申请"},
        )
    )


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch61_04_tool_permission.py
```

写入：

```python
from app.ai_permissions.demo_04_tool_permission import main


if __name__ == "__main__":
    main()
```

---

## 三十五、Demo 05：MCP 权限
打开：

```text
app/ai_permissions/demo_05_mcp_permission.py
```

写入：

```python
from app.ai_permissions.service import ai_permission_service


def main():
    cs = ai_permission_service.demo_context("customer_service")
    admin = ai_permission_service.demo_context("admin")

    print("客服调用 MCP query_order_status:")
    print(
        ai_permission_service.check_mcp_tool_call(
            context=cs,
            server_name="order-mcp-server",
            tool_name="query_order_status",
            arguments={"order_id": "10001"},
        )
    )

    print("=" * 100)

    print("客服读取 MCP Resource policy://refund:")
    print(
        ai_permission_service.check_mcp_resource_read(
            context=cs,
            server_name="kb-mcp-server",
            resource_uri="policy://refund",
        )
    )

    print("=" * 100)

    print("管理员调用 MCP refund_order:")
    print(
        ai_permission_service.check_mcp_tool_call(
            context=admin,
            server_name="order-mcp-server",
            tool_name="refund_order",
            arguments={"order_id": "10001", "reason": "用户申请退款"},
        )
    )


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch61_05_mcp_permission.py
```

写入：

```python
from app.ai_permissions.demo_05_mcp_permission import main


if __name__ == "__main__":
    main()
```

---

## 三十六、Demo 06：Approval
打开：

```text
app/ai_permissions/demo_06_approval.py
```

写入：

```python
from app.ai_permissions.service import ai_permission_service


def main():
    admin = ai_permission_service.demo_context("admin")

    result = ai_permission_service.check_tool_call(
        context=admin,
        tool_name="refund_order",
        arguments={
            "order_id": "10001",
            "reason": "用户申请退款",
        },
    )

    print("第一次检查:")
    print(result)

    approval = result.get("approval")
    approval_id = approval["approval_id"]

    print("=" * 100)
    print("审批通过:")
    print(
        ai_permission_service.approve(
            approval_id=approval_id,
            approved_by="manager_001",
        )
    )

    print("=" * 100)
    print("所有审批:")
    print(ai_permission_service.list_approvals())


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch61_06_approval.py
```

写入：

```python
from app.ai_permissions.demo_06_approval import main


if __name__ == "__main__":
    main()
```

---

## 三十七、Demo 07：完整权限链路
打开：

```text
app/ai_permissions/demo_07_full_permission_flow.py
```

写入：

```python
from app.ai_permissions.service import ai_permission_service


def main():
    context = ai_permission_service.demo_context("customer_service")

    print("1. 检查 Agent 权限")
    print(
        ai_permission_service.check_agent_access(
            context,
            "customer_service_agent",
        )
    )

    print("=" * 100)

    print("2. RAG Chunk 权限过滤")
    chunks = [
        {
            "chunk_id": "chunk_001",
            "tenant_id": "tenant_001",
            "knowledge_base_id": "kb_customer_service",
            "content": "客服退款规则",
            "department_id": "service",
            "sensitivity_level": 2,
            "visibility": "department",
        },
        {
            "chunk_id": "chunk_002",
            "tenant_id": "tenant_001",
            "knowledge_base_id": "kb_finance",
            "content": "财务预算数据",
            "department_id": "finance",
            "sensitivity_level": 4,
            "visibility": "department",
        },
    ]
    print(ai_permission_service.filter_rag_chunks(context, chunks))

    print("=" * 100)

    print("3. Tool 权限")
    print(
        ai_permission_service.check_tool_call(
            context=context,
            tool_name="query_order",
            arguments={"order_id": "10001"},
        )
    )

    print("=" * 100)

    print("4. MCP Resource 权限")
    print(
        ai_permission_service.check_mcp_resource_read(
            context=context,
            server_name="kb-mcp-server",
            resource_uri="policy://refund",
        )
    )

    print("=" * 100)

    print("5. Audit Events")
    for event in ai_permission_service.list_audit_events():
        print(event)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch61_07_full_permission_flow.py
```

写入：

```python
from app.ai_permissions.demo_07_full_permission_flow import main


if __name__ == "__main__":
    main()
```

---

## 三十八、FastAPI Router
打开：

```text
app/api/v1/ai_permissions.py
```

写入：

```python
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.ai_permissions.service import ai_permission_service
from app.schemas.response import ApiResponse


router = APIRouter()


class AgentAccessApiRequest(BaseModel):
    role: str = Field(default="customer_service")
    agent_id: str = Field(..., min_length=1)


class ToolCheckApiRequest(BaseModel):
    role: str = Field(default="customer_service")
    tool_name: str = Field(..., min_length=1)
    arguments: dict = Field(default_factory=dict)


class MCPToolCheckApiRequest(BaseModel):
    role: str = Field(default="customer_service")
    server_name: str = Field(..., min_length=1)
    tool_name: str = Field(..., min_length=1)
    arguments: dict = Field(default_factory=dict)


class MCPResourceCheckApiRequest(BaseModel):
    role: str = Field(default="customer_service")
    server_name: str = Field(..., min_length=1)
    resource_uri: str = Field(..., min_length=1)


@router.post(
    "/ai-permissions/agent/check",
    response_model=ApiResponse[dict],
)
async def check_agent(
    request: AgentAccessApiRequest,
) -> ApiResponse[dict]:
    context = ai_permission_service.demo_context(request.role)

    return ApiResponse[dict](
        data=ai_permission_service.check_agent_access(
            context=context,
            agent_id=request.agent_id,
        )
    )


@router.post(
    "/ai-permissions/tool/check",
    response_model=ApiResponse[dict],
)
async def check_tool(
    request: ToolCheckApiRequest,
) -> ApiResponse[dict]:
    context = ai_permission_service.demo_context(request.role)

    return ApiResponse[dict](
        data=ai_permission_service.check_tool_call(
            context=context,
            tool_name=request.tool_name,
            arguments=request.arguments,
        )
    )


@router.post(
    "/ai-permissions/mcp-tool/check",
    response_model=ApiResponse[dict],
)
async def check_mcp_tool(
    request: MCPToolCheckApiRequest,
) -> ApiResponse[dict]:
    context = ai_permission_service.demo_context(request.role)

    return ApiResponse[dict](
        data=ai_permission_service.check_mcp_tool_call(
            context=context,
            server_name=request.server_name,
            tool_name=request.tool_name,
            arguments=request.arguments,
        )
    )


@router.post(
    "/ai-permissions/mcp-resource/check",
    response_model=ApiResponse[dict],
)
async def check_mcp_resource(
    request: MCPResourceCheckApiRequest,
) -> ApiResponse[dict]:
    context = ai_permission_service.demo_context(request.role)

    return ApiResponse[dict](
        data=ai_permission_service.check_mcp_resource_read(
            context=context,
            server_name=request.server_name,
            resource_uri=request.resource_uri,
        )
    )


@router.post(
    "/ai-permissions/approvals/{approval_id}/approve",
    response_model=ApiResponse[dict],
)
async def approve(
    approval_id: str,
    approved_by: str = "manager_001",
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_permission_service.approve(
            approval_id=approval_id,
            approved_by=approved_by,
        )
    )


@router.get(
    "/ai-permissions/approvals",
    response_model=ApiResponse[list[dict]],
)
async def list_approvals() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=ai_permission_service.list_approvals()
    )


@router.get(
    "/ai-permissions/audit-events",
    response_model=ApiResponse[list[dict]],
)
async def audit_events() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=ai_permission_service.list_audit_events()
    )
```

---

## 三十九、注册 Router
打开：

```text
app/api/v1/api.py
```

增加：

```python
from app.api.v1.ai_permissions import router as ai_permissions_router
```

注册：

```python
api_router.include_router(
    ai_permissions_router,
    tags=["AI Permissions"],
)
```

---

## 四十、测试 FastAPI 接口
启动：

```bash
uv run uvicorn app.main:app --reload
```

检查 Agent 权限：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/ai-permissions/agent/check" \
  -H "Content-Type: application/json" \
  -d '{
    "role": "customer_service",
    "agent_id": "customer_service_agent"
  }'
```

检查 Tool 权限：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/ai-permissions/tool/check" \
  -H "Content-Type: application/json" \
  -d '{
    "role": "admin",
    "tool_name": "refund_order",
    "arguments": {
      "order_id": "10001",
      "reason": "用户申请退款"
    }
  }'
```

检查 MCP Resource：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/ai-permissions/mcp-resource/check" \
  -H "Content-Type: application/json" \
  -d '{
    "role": "customer_service",
    "server_name": "kb-mcp-server",
    "resource_uri": "policy://refund"
  }'
```

查看审计日志：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/ai-permissions/audit-events"
```

---

## 四十一、生产环境权限检查链路
一次 Agent Run 应该这样检查：

```text
1. 检查用户是否登录
2. 解析 tenant_id
3. 加载 user roles / permissions
4. 检查 agent:use
5. 加载 Agent 配置
6. 检查绑定知识库权限
7. RAG 检索时过滤 Chunk
8. Tool 调用前检查 Tool 权限
9. MCP 调用前检查 MCP 权限
10. 高风险工具创建 Approval
11. 输出前做敏感信息检查
12. 写 Audit Log
```

---

## 四十二、生产环境权限中间件
FastAPI 中可以这样设计：

```python
from fastapi import Depends, HTTPException


async def get_request_context():
    # 1. 从 token 解析 user_id / tenant_id
    # 2. 加载 roles / permissions
    # 3. 构造 RequestContext
    ...


def require_permission(permission: str):
    async def checker(context=Depends(get_request_context)):
        if permission not in context.permissions:
            raise HTTPException(
                status_code=403,
                detail=f"缺少权限：{permission}",
            )

        return context

    return checker
```

使用：

```python
@router.post("/agents/{agent_id}/runs")
async def run_agent(
    agent_id: str,
    context=Depends(require_permission("agent:*:use")),
):
    ...
```

---

## 四十三、生产环境 RAG SQL 过滤示例
```sql
SELECT *
FROM knowledge_chunks
WHERE tenant_id = :tenant_id
  AND knowledge_base_id = ANY(:allowed_kb_ids)
  AND sensitivity_level <= :max_sensitivity_level
  AND (
      visibility = 'public'
      OR owner_user_id = :user_id
      OR department_id = ANY(:department_ids)
  )
ORDER BY embedding <=> :query_embedding
LIMIT :top_k;
```

核心原则：

```text
向量召回和权限过滤要结合。
不能先召回所有，再在模型层过滤。
```

---

## 四十四、生产环境 Tool Guard 链路
```python
async def guarded_tool_call(
    context,
    tool_name: str,
    arguments: dict,
):
    policy = await tool_policy_repo.get_policy(tool_name)

    await permission_service.check_tool_policy(
        context=context,
        policy=policy,
        arguments=arguments,
    )

    if policy.requires_approval:
        approval = await approval_service.create(
            context=context,
            tool_name=tool_name,
            arguments=arguments,
        )
        return {
            "status": "waiting_approval",
            "approval_id": approval.approval_id,
        }

    result = await tool_executor.call(
        tool_name=tool_name,
        arguments=arguments,
    )

    await audit_service.record_tool_call(
        context=context,
        tool_name=tool_name,
        arguments=arguments,
        result=result,
    )

    return result
```

---

## 四十五、生产环境审计表
```sql
CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    audit_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    agent_id VARCHAR(128),
    run_id VARCHAR(128),
    event_type VARCHAR(128) NOT NULL,
    resource_type VARCHAR(64),
    resource_id VARCHAR(255),
    action VARCHAR(64),
    decision VARCHAR(32),
    reason TEXT,
    request_snapshot JSONB,
    result_snapshot JSONB,
    ip_address VARCHAR(64),
    user_agent TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 四十六、权限前端页面设计
企业后台应该提供：

```text
1. 用户管理
2. 角色管理
3. 权限点管理
4. Agent 授权页面
5. 知识库授权页面
6. 文档 ACL 页面
7. Tool 权限页面
8. MCP Server 授权页面
9. 高风险审批页面
10. 审计日志页面
```

前端权限编辑组件：

```text
左侧资源树：
- Agent
- Knowledge Base
- Tools
- MCP Servers

右侧授权对象：
- User
- Role
- Department

权限动作：
- read
- write
- use
- call
- approve
- manage
```

---

## 四十七、项目难点一：RAG 权限过滤
面试可以这样讲：

```text
AI Agent 权限里最容易被忽略的是 RAG 权限。

很多人只在页面层做权限，但 RAG 检索时没有过滤，导致模型可能看到用户无权访问的文档 Chunk。我的设计是在检索前就带上 tenant_id、allowed_kb_ids、department_ids、max_sensitivity_level 等过滤条件，确保无权限 Chunk 不会进入模型上下文。

这样不是靠 Prompt 让模型不要说，而是从数据源头就避免越权。
```

---

## 四十八、项目难点二：Tool 参数级权限
可以这样讲：

```text
Tool 权限不能只判断用户能不能调用工具，还要判断参数是否越权。

比如用户有 query_order 权限，但不代表可以查所有订单。执行工具前要根据 order_id 查出订单归属，再判断 tenant_id、owner_user_id、department_id 是否匹配。只有资源本身也通过权限校验，才能继续执行。
```

---

## 四十九、项目难点三：MCP 权限治理
可以这样讲：

```bash
MCP 接入以后，权限体系会更复杂，因为 Agent 不只是调用本地工具，还可能通过 MCP Client 连接外部 MCP Server。我的设计是把 MCP 权限拆成三层：Server connect 权限、Tool call 权限、Resource read 权限。

比如用户可以连接 kb-mcp-server 并读取 policy://refund，但不能连接 finance-mcp-server，也不能调用 order-mcp-server.refund_order。高风险 MCP Tool 还必须进入 approval 流程。
```

---

## 五十、项目难点四：高风险工具审批
可以这样讲：

```text
退款、发邮件、删文件、写数据库这些动作不能让 Agent 直接执行。

我会在 ToolPolicy 或 MCPPolicy 里设计 risk_level 和 requires_approval。Agent 选择到高风险工具后，不直接 call_tool，而是创建 approval request，返回 waiting_approval。管理员审批通过后，再带 approval_id 恢复执行，并把审批人、参数、结果写入审计日志。
```

---

## 五十一、简历亮点怎么写
```bash
AI Agent 权限体系设计：
负责设计企业级 AI Agent 平台的权限治理体系，覆盖用户、租户、角色、Agent、知识库、文档、Chunk、Tool、MCP Server、MCP Tool、MCP Resource、Memory 和输出审查。系统采用 RBAC + ABAC + ACL 组合模型，RBAC 控制角色权限，ABAC 控制部门、敏感级别、资源归属等动态条件，ACL 控制具体知识库、文档和 MCP Resource 访问。

在 RAG 链路中，设计 tenant_id、allowed_kb_ids、department_ids、sensitivity_level 等检索过滤条件，确保无权限 Chunk 不会进入模型上下文。在 Tool Calling 和 MCP 调用链路中，设计 ToolGuard 和 MCPGuard，支持 read_only、risk_level、required_permissions、requires_approval 等策略，针对 refund_order、send_email、run_sql_write 等高风险工具实现审批流程和审计日志，避免 Agent 越权调用企业系统。
```

---

## 五十二、面试回答：AI 应用权限体系怎么设计
```bash
AI 应用权限不能只做页面权限，因为 Agent 会访问知识库、调用工具、读取 MCP Resource，甚至执行高风险业务动作。

我的设计是分层做权限。第一层是用户和租户，所有资源都必须带 tenant_id。第二层是 Agent 权限，判断用户能不能使用某个 Agent。第三层是 RAG 权限，知识库、文档、Chunk 都要按角色、部门、敏感级别过滤。第四层是 Tool 权限，判断用户能不能调用工具，以及工具参数是否越权。第五层是 MCP 权限，控制 MCP Server 连接、MCP Tool 调用和 MCP Resource 读取。第六层是高风险审批，退款、发邮件、写数据库这类动作必须人工确认。最后所有关键访问都要写审计日志。
```

---

## 五十三、面试回答：为什么不能只靠 Prompt 做权限
```bash
因为 Prompt 只是给模型的行为指令，不是可靠的安全边界。

如果无权限文档已经进入了模型上下文，或者高风险工具已经暴露给模型，用户可能通过 Prompt Injection 诱导模型输出敏感内容或调用危险工具。

所以权限必须在服务端做。RAG 要在检索阶段过滤无权限 Chunk，Tool 要在执行前校验权限和参数，MCP 要在 Client 或 Gateway 层校验 Server、Tool 和 Resource 权限。Prompt 只能作为辅助约束，不能作为唯一权限控制。
```

---

## 五十四、面试回答：RAG 权限怎么做
```text
RAG 权限的核心是：无权限内容不能进入模型上下文。

我会先根据用户身份加载 tenant_id、roles、department_ids、allowed_kb_ids、max_sensitivity_level。向量检索时带上过滤条件，比如 tenant_id 必须匹配，knowledge_base_id 必须在 allowed_kb_ids 中，sensitivity_level 不能超过用户级别，department_id 要匹配用户部门。

检索结果出来以后，ContextBuilder 只拼接通过权限校验的 Chunk，并记录 retrieval log，方便后续审计和排查。
```

---

## 五十五、面试回答：Tool 权限怎么做
```text
Tool 权限我会分两步。

第一步是工具级权限，判断用户角色和 permission 是否允许调用这个工具，比如 tool.query_order.call。

第二步是参数级权限，比如 query_order 虽然是只读工具，但还要判断 order_id 对应订单是否属于当前租户、当前用户或当前部门。如果是 refund_order、send_email、delete_file 这种高风险工具，还要判断 risk_level 和 requires_approval，必要时创建审批。
```

---

## 五十六、面试回答：MCP 权限怎么做
```bash
MCP 权限我会拆成三层。

第一层是 MCP Server connect 权限，控制用户或 Agent 能不能连接某个 MCP Server。

第二层是 MCP Tool call 权限，控制能不能调用具体工具，比如 order-mcp-server.query_order_status 或 order-mcp-server.refund_order。

第三层是 MCP Resource read 权限，控制能不能读取某个资源，比如 policy://refund、db://schema/orders。

高风险 MCP Tool 会复用 approval 流程，审批通过后才允许执行，同时记录 MCP call audit log。
```

---

## 五十七、常见错误一：只做页面权限

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
前端不显示财务 Agent，就以为安全。
```

正确：

```text
API、Agent、RAG、Tool、MCP、Output 全链路服务端权限校验。
```

---

## 五十八、常见错误二：RAG 先召回后过滤
错误：

```text
先召回所有 Chunk，再让模型不要回答无权限内容。
```

正确：

```text
检索阶段就带权限过滤条件。
```

---

## 五十九、常见错误三：工具只按名称授权
错误：

```text
用户有 query_order 权限，就可以查所有订单。
```

正确：

```text
还要校验 order_id 对应资源是否属于当前用户、部门或租户。
```

---

## 六十、常见错误四：高风险工具没有审批

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
Agent 直接执行 refund_order。
```

正确：

```text
risk_level=high -> approval -> approved -> execute -> audit。
```

---

## 六十一、常见错误五：审计日志不完整
错误：

```text
只记录最终回答。
```

正确：

```text
记录 user、tenant、agent、resource、action、decision、reason、arguments、result。
```

---

## 六十二、本章完整复习
这一章我们完成了：

```bash
1. 理解 AI Agent 权限为什么比普通后台复杂
2. 理解权限不能只靠 Prompt
3. 理解最小权限原则
4. 理解租户隔离
5. 理解 RBAC + ABAC + ACL
6. 设计 Permission 命名规范
7. 设计 Agent 权限
8. 设计 Knowledge Base 权限
9. 设计 Document / Chunk 权限
10. 设计 RAG 检索权限过滤
11. 设计 Tool 权限
12. 设计 Tool 参数级权限
13. 设计 MCP Server 权限
14. 设计 MCP Tool 权限
15. 设计 MCP Resource 权限
16. 设计高风险工具审批
17. 设计 Memory 权限
18. 设计输出权限
19. 定义 UserContext
20. 定义 ResourceRef
21. 定义 PermissionCheckRequest
22. 定义 PermissionCheckResult
23. 定义 AgentAccessPolicy
24. 定义 KnowledgeBaseAccessPolicy
25. 定义 ToolAccessPolicy
26. 定义 MCPAccessPolicy
27. 实现 PermissionEngine
28. 实现 RAGPermissionGuard
29. 实现 ToolPermissionGuard
30. 实现 MCPPermissionGuard
31. 实现 ApprovalService
32. 实现 AuditLogger
33. 实现 AIPermissionService
34. 跑通 RBAC Demo
35. 跑通 Agent 权限 Demo
36. 跑通 RAG 权限 Demo
37. 跑通 Tool 权限 Demo
38. 跑通 MCP 权限 Demo
39. 跑通 Approval Demo
40. 跑通完整权限链路 Demo
41. 实现 FastAPI Router
42. 设计生产权限中间件
43. 设计生产 RAG SQL 过滤
44. 设计生产审计表
45. 设计权限前端页面
46. 准备简历亮点
47. 准备面试话术
48. 总结常见错误
```

---

## 六十三、课后任务一：跑通基础 RBAC
要求：

```text
1. 运行 scripts/test_ch61_01_basic_rbac.py
2. 查看 customer_service 权限
3. 查看 admin 权限
4. 对比 roles / permissions / max_sensitivity_level
```

---

## 六十四、课后任务二：跑通 Agent 权限
要求：

```text
1. 运行 scripts/test_ch61_02_agent_permission.py
2. 客服访问 customer_service_agent 应该通过
3. 客服访问 finance_agent 应该拒绝
4. 财务访问 finance_agent 应该通过
```

---

## 六十五、课后任务三：跑通 RAG 权限过滤
要求：

```text
1. 运行 scripts/test_ch61_03_rag_permission.py
2. 查看客服能看到哪些 Chunk
3. 查看财务能看到哪些 Chunk
4. 确认跨租户 Chunk 被过滤
5. 确认高敏感级别 Chunk 被过滤
```

---

## 六十六、课后任务四：跑通 Tool 权限
要求：

```text
1. 运行 scripts/test_ch61_04_tool_permission.py
2. 客服调用 query_order 应该允许
3. 客服调用 refund_order 应该拒绝
4. 管理员调用 refund_order 应该进入 need_approval
```

---

## 六十七、课后任务五：跑通 MCP 权限
要求：

```text
1. 运行 scripts/test_ch61_05_mcp_permission.py
2. 客服调用 query_order_status 应该允许
3. 客服读取 policy://refund 应该允许
4. 管理员调用 refund_order 应该进入审批
```

---

## 六十八、课后任务六：跑通 Approval
要求：

```text
1. 运行 scripts/test_ch61_06_approval.py
2. 查看 approval_id
3. 执行 approve
4. 查看 approval 状态是否变为 approved
```

---

## 六十九、课后任务七：设计自己的权限点
要求：

```text
1. 新增 tool.export_customer_data.call
2. 设置 risk_level=high
3. 只允许 admin 调用
4. 必须 requires_approval=True
5. 调用时写入 audit log
```

---

## 七十、课后任务八：接入真实数据库
要求：

```text
1. 创建 users / roles / permissions 表
2. 创建 agent_permissions 表
3. 创建 knowledge_base_permissions 表
4. 创建 tool_policies 表
5. 创建 audit_logs 表
6. 把教学版内存策略替换成数据库查询
```

---

## 七十一、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 61 章我们就讲完了。

==这一章我们讲的是企业级 AI Agent 最核心的治理能力之一：==

## AI 应用权限体系
大家一定要记住：

```text
AI Agent 权限不是只控制页面按钮。
它要控制用户能用哪个 Agent、Agent 能查哪些知识库、能读哪些文档、能调用哪些工具、能访问哪些 MCP 资源，以及高风险动作是否必须审批。
```

权限要覆盖：

```text
User
Tenant
Role
Agent
Knowledge Base
Document
Chunk
Tool
MCP Server
MCP Tool
MCP Resource
Memory
Output
Audit
```

技术上推荐：

```text
RBAC + ABAC + ACL
```

最重要的几个原则：

```bash
1. 无权限内容不能进入模型上下文
2. 权限不能只靠 Prompt
3. Tool 不只校验工具名，还要校验参数
4. 高风险工具必须审批
5. MCP 要做 Server / Tool / Resource 三层权限
6. 所有关键访问都要审计
```

面试里你可以这样总结：

```text
我设计 AI Agent 权限体系时，会从用户、租户、角色、Agent、知识库、文档、Chunk、Tool、MCP、Memory 和输出审查多层控制。RAG 检索时先按 tenant_id、allowed_kb_ids、department_id、sensitivity_level 过滤，确保无权限 Chunk 不进入上下文；Tool 和 MCP 调用前通过 ToolGuard / MCPGuard 校验角色、权限、风险等级和参数范围；高风险工具进入 Approval 流程，审批通过后才执行，并把所有访问写入 AuditLog。这样可以避免 Agent 越权读取数据或执行危险动作。
```

这就是企业级 AI Agent 权限体系。

---

---

> [!success] 一句话带走
> ==Agent 时代的权限，必须校验到「这次工具调用能碰哪些数据」这一层。==

> [!quote] 关于本文档
> 由原始讲义 `第 61 章｜AI 应用权限体系.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
