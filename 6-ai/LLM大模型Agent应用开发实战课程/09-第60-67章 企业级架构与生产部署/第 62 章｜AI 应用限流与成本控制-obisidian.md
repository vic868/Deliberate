---
title: "第 62 章｜AI 应用限流与成本控制"
chapter: "62"
source: "第 62 章｜AI 应用限流与成本控制.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - 企业级
  - 限流
  - 成本
---

# 第 62 章｜AI 应用限流与成本控制

> [!abstract] 本章重点
>
> - ==限流管系统不被压垮，成本管预算不被烧光== — 两件事常被混谈，但指标和手段都不同。
> - ==限流维度：用户 / 租户 / 模型 / 并发== — 成本维度：输入 token / 输出 token / 缓存命中 / 模型单价。
> - ==成本公式要能算到单次请求== — 估算 → 校验预算 → 调用 → 记录实际消耗，形成闭环。
> - ==限流算法按场景选：固定窗口、滑动窗口、令牌桶== — 突发流量与平滑限流需求不同。
> - ==超预算要有降级策略== — 换小模型、缩短上下文或直接拒绝，别等账单出来。

> [!note] 大白话
>
> - **Token 预算**：给一次请求或一天设一个消耗上限，超了就降级或拒绝。

> [!info] 导航与来源
> - 原始讲义：[[第 62 章｜AI 应用限流与成本控制|打开原始讲义]]
> - [[第 61 章｜AI 应用权限体系|上一章｜第 61 章]]
> - [[第 63 章｜AI Agent 安全|下一章｜第 63 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#限流与成本控制]]
- [[#二、本章一句话结论]]
- [[#三、为什么 AI 应用必须做成本控制]]
- [[#四、AI 应用成本失控的典型场景]]
- [[#五、成本控制要控制什么]]
- [[#六、限流和成本控制的区别]]
- [[#七、企业级限流维度]]
- [[#八、企业级成本维度]]
- [[#九、成本计算公式]]
- [[#十、限流算法怎么选]]
- [[#十一、本章项目目标]]
- [[#十二、创建目录和文件]]
- [[#十三、定义 Schema]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

上一章我们讲了：

```text
第 61 章｜AI 应用权限体系
```

权限解决的是：

```text
谁能用？
谁能看？
谁能调？
谁能执行高风险动作？
```

这一章解决另一个企业级 AI 应用上线后非常现实的问题：

## 限流与成本控制
也就是：

```text
谁能用多少？
一分钟能调多少次？
一天最多花多少钱？
一个 Agent 最多消耗多少 Token？
某个租户预算超了怎么办？
RAG、Embedding、Rerank、Tool、MCP 成本怎么算？
```

OpenAI API 的计费通常围绕模型和 token 类型展开，例如 input、cached input、output 等；同时 OpenAI 的 API 也存在请求速率和 Token 速率限制，实际生产项目不能假设模型调用是无限且免费的。

---

## 二、本章一句话结论
一句话：

```text
AI 应用成本控制，不是上线后看账单，而是在每一次 Agent Run、每一次模型调用、每一次 RAG、每一次 Tool / MCP 调用之前和之后都做预算、限流、统计和降级。
```

口语化一点：

```text
普通接口最多是 QPS 高了，服务器扛不住。

AI 接口不一样。

AI 接口高了，不只是服务器扛不住，Token 费用也会直接烧钱。

所以企业级 AI Agent 一定要做：
调用前拦截，
调用中统计，
调用后记账，
超预算降级。
```

---

## 三、为什么 AI 应用必须做成本控制
普通后台接口成本主要来自：

```text
服务器
数据库
缓存
带宽
存储
```

AI 应用额外多了很多成本：

```text
1. LLM input tokens
2. LLM output tokens
3. reasoning tokens
4. cached input tokens
5. Embedding tokens
6. Rerank 调用
7. Web Search 调用
8. Tool / MCP 调用
9. Vector DB 查询
10. 文件解析和存储
11. 长任务 Agent 多轮调用
12. Multi-Agent 多模型调用
```

LangSmith 的成本追踪文档也说明，LLM token usage 和 costs 可以在 trace 中记录，并且可以为额外组件提交自定义成本数据。这说明企业级系统里，成本不应该只统计模型，还应该统计 RAG、Tool、搜索、MCP 等组件。

---

## 四、AI 应用成本失控的典型场景
### 1. 用户频繁刷新
用户觉得回答慢，就一直点：

```text
重新生成
重新生成
重新生成
```

每点一次都是一次模型调用。

---

### 2. Prompt 太长
一次请求塞入：

```text
超长系统提示词
超长历史消息
超长 RAG 上下文
超长 Tool schema
超长文件内容
```

输入 Token 成本直接升高。

OpenAI 的 Prompt Caching 说明中提到，API 会缓存重复 prompt 的最长前缀，缓存从 1,024 tokens 起算，并按 128 tokens 增量增长；这类能力可以降低重复长前缀的成本和延迟，但不能替代上下文裁剪和预算控制。

---

### 3. Agent 循环调用工具
Agent 进入循环：

```text
思考
调用工具
思考
调用工具
思考
调用工具
...
```

如果没有 recursion_limit 和 max_tool_calls，很容易烧 Token。

---

### 4. RAG 召回太多
比如：

```text
top_k=50
每个 chunk 1000 tokens
最终塞给模型 50000 tokens
```

回答一个问题可能就花很多钱。

---

### 5. Multi-Agent 过度拆分
一个简单任务启动：

```text
Supervisor Agent
Research Agent
Data Agent
Writer Agent
Reviewer Agent
Risk Agent
Judge Agent
```

每个 Agent 都调一次模型，成本会明显上升。

---

### 6. 没有租户预算
SaaS 平台里，如果某个租户疯狂使用：

```text
全平台账单上涨
其他租户受影响
系统资源被打满
```

---

## 五、成本控制要控制什么
企业级 AI 成本控制至少分 8 层。

```text
1. 请求次数
2. Token 数量
3. 模型等级
4. Agent Run 次数
5. Tool 调用次数
6. RAG 检索次数
7. Embedding 任务数量
8. 租户 / 用户 / Agent 预算
```

---

## 六、限流和成本控制的区别
很多同学容易混淆。

### 限流控制的是速度
```text
一分钟最多多少请求
一分钟最多多少 Token
一分钟最多多少 Tool 调用
```

比如：

```text
每个用户每分钟最多 20 次请求
每个租户每分钟最多 100000 tokens
每个 Agent 每分钟最多 50 次运行
```

OpenAI 的速率限制资料说明，API 会基于请求数和 token 数等维度限制访问，并且短时间突发请求也可能触发 rate limit。

---

### 成本控制控制的是预算
```text
一天最多花多少钱
一个月最多花多少钱
一个 Agent 最多消耗多少预算
```

比如：

```bash
免费用户每天最多 100 次
企业租户每月最多 $500
客服 Agent 每天最多 $20
Deep Research 每次最多 $2
```

---

## 七、企业级限流维度
要从多个维度限制。

```text
1. IP 维度
2. User 维度
3. Tenant 维度
4. Agent 维度
5. Model 维度
6. Tool 维度
7. MCP Server 维度
8. API Key 维度
9. Endpoint 维度
10. 全局系统维度
```

示例：

```text
IP：每分钟 60 次
User：每分钟 20 次
Tenant：每分钟 500 次
Agent：每分钟 100 次
Model：每分钟 100000 tokens
Tool：每分钟 1000 次
MCP Server：每分钟 300 次
```

---

## 八、企业级成本维度
成本要按下面维度统计：

```text
1. tenant_id
2. user_id
3. agent_id
4. conversation_id
5. run_id
6. provider
7. model
8. component
9. date
10. month
```

component 可以是：

```text
llm
embedding
rerank
rag
tool
mcp
web_search
file_parse
```

---

## 九、成本计算公式
基础公式：

```text
cost = input_tokens / 1_000_000 * input_price
     + cached_input_tokens / 1_000_000 * cached_input_price
     + output_tokens / 1_000_000 * output_price
```

如果还有 embedding：

```text
embedding_cost = embedding_tokens / 1_000_000 * embedding_price
```

如果还有搜索 API：

```text
search_cost = search_calls * price_per_call
```

如果还有 Rerank：

```text
rerank_cost = rerank_calls * price_per_call
```

注意：

```text
代码里的价格不要写死成永远有效。
生产环境要把模型价格放到数据库或配置中心，支持按时间版本更新。
```

---

## 十、限流算法怎么选
常见限流算法：

```text
1. Fixed Window 固定窗口
2. Sliding Window 滑动窗口
3. Token Bucket 令牌桶
4. Leaky Bucket 漏桶
```

Redis 官方文档和教程都把 Redis 作为限流的常见实现方式，覆盖 fixed window、sliding window、token bucket 等算法；其中 token bucket 常用于允许短时突发、同时维持平均速率。

---

### 1. Fixed Window
比如：

```text
每分钟最多 60 次
```

实现简单。

缺点是边界问题明显：

```text
12:00:59 发 60 次
12:01:00 再发 60 次
1 秒内实际 120 次
```

---

### 2. Sliding Window
滑动窗口更平滑。

比如看最近 60 秒，而不是自然分钟。

适合：

```text
API 请求限流
用户行为限流
Tool 调用限流
```

---

### 3. Token Bucket
令牌桶适合 AI 场景。

因为 AI 请求成本不是固定的。

一个请求可能消耗：

```text
100 tokens
1000 tokens
10000 tokens
```

==所以可以把 token 当成桶里的令牌：==

```text
每次请求预估消耗 tokens
桶里够就允许
桶里不够就拒绝或排队
```

---

### 4. Leaky Bucket
漏桶适合平滑流量。

比如：

```text
统一把请求匀速发送给下游模型服务
避免突发打爆模型网关
```

---

## 十一、本章项目目标
本章实现一个教学版：

```text
app/ai_cost_control/
├── schemas.py
├── pricing.py
├── token_counter.py
├── rate_limiter.py
├── quota.py
├── cost_tracker.py
├── budget_guard.py
├── service.py
├── demo_01_token_count.py
├── demo_02_cost_estimate.py
├── demo_03_rate_limit.py
├── demo_04_quota_check.py
├── demo_05_budget_guard.py
├── demo_06_agent_run_cost.py
└── demo_07_full_flow.py
```

教学版特点：

```text
1. 不依赖真实 LLM
2. 不依赖真实 Redis
3. 内存模拟限流和预算
4. 后续可替换成 Redis + PostgreSQL
5. 下载后可以直接跑
```

---

## 十二、创建目录和文件
```bash
mkdir -p app/ai_cost_control

touch app/ai_cost_control/__init__.py
touch app/ai_cost_control/schemas.py
touch app/ai_cost_control/pricing.py
touch app/ai_cost_control/token_counter.py
touch app/ai_cost_control/rate_limiter.py
touch app/ai_cost_control/quota.py
touch app/ai_cost_control/cost_tracker.py
touch app/ai_cost_control/budget_guard.py
touch app/ai_cost_control/service.py
touch app/ai_cost_control/demo_01_token_count.py
touch app/ai_cost_control/demo_02_cost_estimate.py
touch app/ai_cost_control/demo_03_rate_limit.py
touch app/ai_cost_control/demo_04_quota_check.py
touch app/ai_cost_control/demo_05_budget_guard.py
touch app/ai_cost_control/demo_06_agent_run_cost.py
touch app/ai_cost_control/demo_07_full_flow.py

touch app/api/v1/ai_cost_control.py

touch scripts/test_ch62_01_token_count.py
touch scripts/test_ch62_02_cost_estimate.py
touch scripts/test_ch62_03_rate_limit.py
touch scripts/test_ch62_04_quota_check.py
touch scripts/test_ch62_05_budget_guard.py
touch scripts/test_ch62_06_agent_run_cost.py
touch scripts/test_ch62_07_full_flow.py
```

---

## 十三、定义 Schema
打开：

```text
app/ai_cost_control/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class CostComponent(str, Enum):
    LLM = "llm"
    EMBEDDING = "embedding"
    RERANK = "rerank"
    RAG = "rag"
    TOOL = "tool"
    MCP = "mcp"
    WEB_SEARCH = "web_search"
    FILE_PARSE = "file_parse"


class LimitScope(str, Enum):
    USER = "user"
    TENANT = "tenant"
    AGENT = "agent"
    MODEL = "model"
    TOOL = "tool"
    MCP_SERVER = "mcp_server"
    IP = "ip"
    GLOBAL = "global"


class LimitDecision(str, Enum):
    ALLOW = "allow"
    DENY = "deny"
    DEGRADED = "degraded"


@dataclass
class UsageContext:
    tenant_id: str
    user_id: str
    agent_id: str
    run_id: str
    model: str = "demo-fast-model"
    provider: str = "demo-provider"
    ip: str = "127.0.0.1"
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class TokenUsage:
    input_tokens: int = 0
    cached_input_tokens: int = 0
    output_tokens: int = 0
    reasoning_tokens: int = 0

    @property
    def total_tokens(self) -> int:
        return (
            self.input_tokens
            + self.cached_input_tokens
            + self.output_tokens
            + self.reasoning_tokens
        )


@dataclass
class ModelPrice:
    provider: str
    model: str
    input_price_per_1m: float
    cached_input_price_per_1m: float
    output_price_per_1m: float
    reasoning_price_per_1m: float = 0.0


@dataclass
class CostRecord:
    record_id: str
    tenant_id: str
    user_id: str
    agent_id: str
    run_id: str
    component: CostComponent
    provider: str
    model: str
    token_usage: TokenUsage
    estimated_cost: float
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class RateLimitRule:
    rule_id: str
    scope: LimitScope
    limit_key: str
    max_requests: int
    window_seconds: int
    description: str = ""


@dataclass
class RateLimitResult:
    decision: LimitDecision
    allowed: bool
    reason: str
    remaining: int
    reset_after_seconds: int


@dataclass
class QuotaRule:
    quota_id: str
    scope: LimitScope
    limit_key: str
    daily_token_limit: int
    daily_cost_limit: float
    monthly_cost_limit: float


@dataclass
class QuotaUsage:
    tokens_used_today: int = 0
    cost_used_today: float = 0.0
    cost_used_month: float = 0.0


@dataclass
class QuotaCheckResult:
    decision: LimitDecision
    allowed: bool
    reason: str
    usage: QuotaUsage
    estimated_new_cost: float


@dataclass
class AgentRunCostPlan:
    user_input: str
    estimated_input_tokens: int
    estimated_output_tokens: int
    max_tool_calls: int
    max_rag_chunks: int
    selected_model: str
    degraded: bool = False
    warnings: list[str] = field(default_factory=list)


@dataclass
class CostControlRunResult:
    context: UsageContext
    plan: AgentRunCostPlan
    rate_limit: RateLimitResult
    quota_check: QuotaCheckResult
    cost_record: CostRecord | None
    final_answer: str
    trace: list[str] = field(default_factory=list)
```

---

## 十四、模型价格配置
打开：

```text
app/ai_cost_control/pricing.py
```

写入：

```python
from app.ai_cost_control.schemas import ModelPrice


"""
教学版价格表。

注意：
1. 这里是为了讲课方便设置的示例价格。
2. 生产环境不要把价格写死在代码里。
3. 应该从数据库、配置中心或官方价格同步任务读取。
"""


MODEL_PRICES = {
    "demo-fast-model": ModelPrice(
        provider="demo-provider",
        model="demo-fast-model",
        input_price_per_1m=0.15,
        cached_input_price_per_1m=0.03,
        output_price_per_1m=0.60,
    ),
    "demo-smart-model": ModelPrice(
        provider="demo-provider",
        model="demo-smart-model",
        input_price_per_1m=1.25,
        cached_input_price_per_1m=0.25,
        output_price_per_1m=5.00,
    ),
}


class PricingService:
    def get_price(
        self,
        model: str,
    ) -> ModelPrice:
        if model not in MODEL_PRICES:
            raise ValueError(
                f"未配置模型价格：{model}"
            )

        return MODEL_PRICES[model]

    def estimate_cost(
        self,
        model: str,
        input_tokens: int,
        output_tokens: int,
        cached_input_tokens: int = 0,
        reasoning_tokens: int = 0,
    ) -> float:
        price = self.get_price(model)

        cost = (
            input_tokens / 1_000_000 * price.input_price_per_1m
            + cached_input_tokens / 1_000_000 * price.cached_input_price_per_1m
            + output_tokens / 1_000_000 * price.output_price_per_1m
            + reasoning_tokens / 1_000_000 * price.reasoning_price_per_1m
        )

        return round(cost, 8)


pricing_service = PricingService()
```

---

### 【重点内容】
这里要强调：

```text
模型价格不要写死。
```

原因很简单：

```text
模型价格会变；
供应商会变；
同一个模型可能有 input、cached input、output 不同价格；
企业可能有合同价。
```

所以生产环境应该有：

```text
model_pricing 表
pricing_version
effective_from
effective_to
```

---

## 十五、Token 估算器
打开：

```text
app/ai_cost_control/token_counter.py
```

写入：

```python
class SimpleTokenCounter:
    """
    教学版 Token 估算器。

    真实生产环境可以替换成：
    1. tiktoken
    2. 模型供应商返回的 usage
    3. LangChain AIMessage.usage_metadata
    4. LangSmith usage_metadata
    """

    def estimate_tokens(
        self,
        text: str,
    ) -> int:
        if not text:
            return 0

        chinese_chars = sum(
            1 for char in text
            if "\u4e00" <= char <= "\u9fff"
        )

        other_chars = len(text) - chinese_chars

        # 中文大致按 1 字 1 token 估算。
        # 英文和符号粗略按 4 字符 1 token。
        return chinese_chars + max(1, other_chars // 4)

    def estimate_messages_tokens(
        self,
        messages: list[dict],
    ) -> int:
        total = 0

        for message in messages:
            total += self.estimate_tokens(
                message.get("content", "")
            )
            total += 4

        return total


token_counter = SimpleTokenCounter()
```

---

## 十六、实现内存限流器
打开：

```text
app/ai_cost_control/rate_limiter.py
```

写入：

```python
import time
from collections import defaultdict, deque

from app.ai_cost_control.schemas import (
    LimitDecision,
    LimitScope,
    RateLimitResult,
    RateLimitRule,
)


class InMemorySlidingWindowRateLimiter:
    """
    教学版滑动窗口限流器。

    生产环境建议替换为 Redis Sorted Set / Lua。
    """

    def __init__(self):
        self.events: dict[str, deque[float]] = defaultdict(deque)
        self.rules: list[RateLimitRule] = [
            RateLimitRule(
                rule_id="user_per_minute",
                scope=LimitScope.USER,
                limit_key="*",
                max_requests=20,
                window_seconds=60,
                description="单用户每分钟最多 20 次。",
            ),
            RateLimitRule(
                rule_id="tenant_per_minute",
                scope=LimitScope.TENANT,
                limit_key="*",
                max_requests=200,
                window_seconds=60,
                description="单租户每分钟最多 200 次。",
            ),
            RateLimitRule(
                rule_id="agent_per_minute",
                scope=LimitScope.AGENT,
                limit_key="*",
                max_requests=100,
                window_seconds=60,
                description="单 Agent 每分钟最多 100 次。",
            ),
        ]

    def check(
        self,
        scope: LimitScope,
        key: str,
    ) -> RateLimitResult:
        rule = self._find_rule(
            scope=scope,
            key=key,
        )

        if not rule:
            return RateLimitResult(
                decision=LimitDecision.ALLOW,
                allowed=True,
                reason="没有匹配限流规则。",
                remaining=999999,
                reset_after_seconds=0,
            )

        now = time.time()
        bucket_key = f"{rule.scope.value}:{key}:{rule.rule_id}"
        window = self.events[bucket_key]

        while window and window[0] <= now - rule.window_seconds:
            window.popleft()

        if len(window) >= rule.max_requests:
            reset_after = int(
                rule.window_seconds - (now - window[0])
            )

            return RateLimitResult(
                decision=LimitDecision.DENY,
                allowed=False,
                reason=f"触发限流规则：{rule.description}",
                remaining=0,
                reset_after_seconds=max(reset_after, 1),
            )

        window.append(now)

        return RateLimitResult(
            decision=LimitDecision.ALLOW,
            allowed=True,
            reason=f"限流通过：{rule.description}",
            remaining=rule.max_requests - len(window),
            reset_after_seconds=rule.window_seconds,
        )

    def _find_rule(
        self,
        scope: LimitScope,
        key: str,
    ) -> RateLimitRule | None:
        for rule in self.rules:
            if rule.scope == scope and rule.limit_key in ["*", key]:
                return rule

        return None


rate_limiter = InMemorySlidingWindowRateLimiter()
```

---

## 十七、实现 Quota 配额服务
打开：

```text
app/ai_cost_control/quota.py
```

写入：

```python
from collections import defaultdict

from app.ai_cost_control.schemas import (
    LimitDecision,
    LimitScope,
    QuotaCheckResult,
    QuotaRule,
    QuotaUsage,
)


class InMemoryQuotaService:
    """
    教学版配额服务。

    生产环境建议：
    1. quota_rules 存 PostgreSQL
    2. quota_usage 热数据放 Redis
    3. cost_records 做最终账本
    """

    def __init__(self):
        self.rules: list[QuotaRule] = [
            QuotaRule(
                quota_id="tenant_default",
                scope=LimitScope.TENANT,
                limit_key="*",
                daily_token_limit=200_000,
                daily_cost_limit=5.0,
                monthly_cost_limit=100.0,
            ),
            QuotaRule(
                quota_id="user_default",
                scope=LimitScope.USER,
                limit_key="*",
                daily_token_limit=20_000,
                daily_cost_limit=1.0,
                monthly_cost_limit=20.0,
            ),
        ]

        self.usage: dict[str, QuotaUsage] = defaultdict(QuotaUsage)

    def check_and_reserve(
        self,
        scope: LimitScope,
        key: str,
        estimated_tokens: int,
        estimated_cost: float,
    ) -> QuotaCheckResult:
        rule = self._find_rule(
            scope=scope,
            key=key,
        )

        if not rule:
            return QuotaCheckResult(
                decision=LimitDecision.ALLOW,
                allowed=True,
                reason="没有匹配配额规则。",
                usage=QuotaUsage(),
                estimated_new_cost=estimated_cost,
            )

        usage_key = f"{rule.scope.value}:{key}:{rule.quota_id}"
        usage = self.usage[usage_key]

        if usage.tokens_used_today + estimated_tokens > rule.daily_token_limit:
            return QuotaCheckResult(
                decision=LimitDecision.DENY,
                allowed=False,
                reason="超过每日 Token 配额。",
                usage=usage,
                estimated_new_cost=estimated_cost,
            )

        if usage.cost_used_today + estimated_cost > rule.daily_cost_limit:
            return QuotaCheckResult(
                decision=LimitDecision.DENY,
                allowed=False,
                reason="超过每日成本预算。",
                usage=usage,
                estimated_new_cost=estimated_cost,
            )

        if usage.cost_used_month + estimated_cost > rule.monthly_cost_limit:
            return QuotaCheckResult(
                decision=LimitDecision.DENY,
                allowed=False,
                reason="超过每月成本预算。",
                usage=usage,
                estimated_new_cost=estimated_cost,
            )

        usage.tokens_used_today += estimated_tokens
        usage.cost_used_today = round(
            usage.cost_used_today + estimated_cost,
            8,
        )
        usage.cost_used_month = round(
            usage.cost_used_month + estimated_cost,
            8,
        )

        return QuotaCheckResult(
            decision=LimitDecision.ALLOW,
            allowed=True,
            reason="配额检查通过，已预留预算。",
            usage=usage,
            estimated_new_cost=estimated_cost,
        )

    def _find_rule(
        self,
        scope: LimitScope,
        key: str,
    ) -> QuotaRule | None:
        for rule in self.rules:
            if rule.scope == scope and rule.limit_key in ["*", key]:
                return rule

        return None


quota_service = InMemoryQuotaService()
```

---

## 十八、实现 Cost Tracker
打开：

```text
app/ai_cost_control/cost_tracker.py
```

写入：

```python
import uuid
from dataclasses import asdict

from app.ai_cost_control.pricing import pricing_service
from app.ai_cost_control.schemas import (
    CostComponent,
    CostRecord,
    TokenUsage,
    UsageContext,
)


class CostTracker:
    def __init__(self):
        self.records: list[CostRecord] = []

    def record_llm_usage(
        self,
        context: UsageContext,
        token_usage: TokenUsage,
        metadata: dict | None = None,
    ) -> CostRecord:
        estimated_cost = pricing_service.estimate_cost(
            model=context.model,
            input_tokens=token_usage.input_tokens,
            cached_input_tokens=token_usage.cached_input_tokens,
            output_tokens=token_usage.output_tokens,
            reasoning_tokens=token_usage.reasoning_tokens,
        )

        record = CostRecord(
            record_id=f"cost_{uuid.uuid4().hex[:12]}",
            tenant_id=context.tenant_id,
            user_id=context.user_id,
            agent_id=context.agent_id,
            run_id=context.run_id,
            component=CostComponent.LLM,
            provider=context.provider,
            model=context.model,
            token_usage=token_usage,
            estimated_cost=estimated_cost,
            metadata=metadata or {},
        )

        self.records.append(record)

        return record

    def list_records(self) -> list[dict]:
        return [
            asdict(record)
            for record in self.records
        ]

    def summary_by_tenant(self) -> dict[str, float]:
        result: dict[str, float] = {}

        for record in self.records:
            result.setdefault(record.tenant_id, 0.0)
            result[record.tenant_id] += record.estimated_cost

        return {
            key: round(value, 8)
            for key, value in result.items()
        }

    def summary_by_agent(self) -> dict[str, float]:
        result: dict[str, float] = {}

        for record in self.records:
            result.setdefault(record.agent_id, 0.0)
            result[record.agent_id] += record.estimated_cost

        return {
            key: round(value, 8)
            for key, value in result.items()
        }

    def clear(self) -> None:
        self.records.clear()


cost_tracker = CostTracker()
```

---

## 十九、实现 Budget Guard
打开：

```text
app/ai_cost_control/budget_guard.py
```

写入：

```python
from app.ai_cost_control.pricing import pricing_service
from app.ai_cost_control.schemas import AgentRunCostPlan


class BudgetGuard:
    def create_plan(
        self,
        user_input: str,
        estimated_input_tokens: int,
        requested_model: str,
        user_tier: str = "standard",
    ) -> AgentRunCostPlan:
        warnings: list[str] = []
        selected_model = requested_model
        degraded = False

        estimated_output_tokens = self._estimate_output_tokens(
            user_input=user_input,
            input_tokens=estimated_input_tokens,
        )

        if estimated_input_tokens > 6000 and user_tier != "enterprise":
            selected_model = "demo-fast-model"
            degraded = True
            warnings.append(
                "输入过长且用户不是 enterprise，已降级到 demo-fast-model。"
            )

        if "深度研究" in user_input or "完整报告" in user_input:
            max_tool_calls = 8
            max_rag_chunks = 8
        else:
            max_tool_calls = 3
            max_rag_chunks = 4

        estimated_cost = pricing_service.estimate_cost(
            model=selected_model,
            input_tokens=estimated_input_tokens,
            output_tokens=estimated_output_tokens,
        )

        if estimated_cost > 0.05 and user_tier == "free":
            selected_model = "demo-fast-model"
            degraded = True
            warnings.append(
                "预估成本超过免费用户阈值，已切换低成本模型。"
            )

        return AgentRunCostPlan(
            user_input=user_input,
            estimated_input_tokens=estimated_input_tokens,
            estimated_output_tokens=estimated_output_tokens,
            max_tool_calls=max_tool_calls,
            max_rag_chunks=max_rag_chunks,
            selected_model=selected_model,
            degraded=degraded,
            warnings=warnings,
        )

    def _estimate_output_tokens(
        self,
        user_input: str,
        input_tokens: int,
    ) -> int:
        if "报告" in user_input or "方案" in user_input:
            return min(3000, max(800, input_tokens // 2))

        return min(1200, max(300, input_tokens // 3))


budget_guard = BudgetGuard()
```

---

## 二十、封装 Cost Control Service
打开：

```text
app/ai_cost_control/service.py
```

写入：

```python
import uuid
from dataclasses import asdict

from app.ai_cost_control.budget_guard import budget_guard
from app.ai_cost_control.cost_tracker import cost_tracker
from app.ai_cost_control.pricing import pricing_service
from app.ai_cost_control.quota import quota_service
from app.ai_cost_control.rate_limiter import rate_limiter
from app.ai_cost_control.schemas import (
    CostControlRunResult,
    LimitScope,
    TokenUsage,
    UsageContext,
)
from app.ai_cost_control.token_counter import token_counter


class AICostControlService:
    def estimate_tokens(
        self,
        text: str,
    ) -> dict:
        tokens = token_counter.estimate_tokens(text)

        return {
            "text": text,
            "estimated_tokens": tokens,
        }

    def estimate_cost(
        self,
        model: str,
        input_tokens: int,
        output_tokens: int,
        cached_input_tokens: int = 0,
        reasoning_tokens: int = 0,
    ) -> dict:
        cost = pricing_service.estimate_cost(
            model=model,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            cached_input_tokens=cached_input_tokens,
            reasoning_tokens=reasoning_tokens,
        )

        return {
            "model": model,
            "input_tokens": input_tokens,
            "cached_input_tokens": cached_input_tokens,
            "output_tokens": output_tokens,
            "reasoning_tokens": reasoning_tokens,
            "estimated_cost": cost,
        }

    def check_rate_limit(
        self,
        scope: str,
        key: str,
    ) -> dict:
        result = rate_limiter.check(
            scope=LimitScope(scope),
            key=key,
        )

        return asdict(result)

    def run_with_cost_control(
        self,
        user_input: str,
        tenant_id: str = "tenant_001",
        user_id: str = "user_001",
        agent_id: str = "customer_service_agent",
        requested_model: str = "demo-smart-model",
        user_tier: str = "standard",
    ) -> dict:
        trace: list[str] = []

        context = UsageContext(
            tenant_id=tenant_id,
            user_id=user_id,
            agent_id=agent_id,
            run_id=f"run_{uuid.uuid4().hex[:12]}",
            model=requested_model,
            provider="demo-provider",
        )

        trace.append("创建 UsageContext。")

        user_rate_limit = rate_limiter.check(
            scope=LimitScope.USER,
            key=user_id,
        )
        trace.append(f"用户限流检查：{user_rate_limit.reason}")

        if not user_rate_limit.allowed:
            result = CostControlRunResult(
                context=context,
                plan=budget_guard.create_plan(
                    user_input=user_input,
                    estimated_input_tokens=0,
                    requested_model=requested_model,
                    user_tier=user_tier,
                ),
                rate_limit=user_rate_limit,
                quota_check=quota_service.check_and_reserve(
                    scope=LimitScope.USER,
                    key=user_id,
                    estimated_tokens=0,
                    estimated_cost=0,
                ),
                cost_record=None,
                final_answer="请求过于频繁，请稍后再试。",
                trace=trace,
            )
            return asdict(result)

        estimated_input_tokens = token_counter.estimate_tokens(
            user_input
        )
        trace.append(f"预估输入 tokens：{estimated_input_tokens}")

        plan = budget_guard.create_plan(
            user_input=user_input,
            estimated_input_tokens=estimated_input_tokens,
            requested_model=requested_model,
            user_tier=user_tier,
        )
        trace.append(f"创建成本计划，selected_model={plan.selected_model}")

        context.model = plan.selected_model

        estimated_cost = pricing_service.estimate_cost(
            model=plan.selected_model,
            input_tokens=plan.estimated_input_tokens,
            output_tokens=plan.estimated_output_tokens,
        )
        trace.append(f"预估本次成本：{estimated_cost}")

        quota_check = quota_service.check_and_reserve(
            scope=LimitScope.USER,
            key=user_id,
            estimated_tokens=plan.estimated_input_tokens + plan.estimated_output_tokens,
            estimated_cost=estimated_cost,
        )
        trace.append(f"配额检查：{quota_check.reason}")

        if not quota_check.allowed:
            result = CostControlRunResult(
                context=context,
                plan=plan,
                rate_limit=user_rate_limit,
                quota_check=quota_check,
                cost_record=None,
                final_answer="今日 AI 使用额度已用完，请明天再试或联系管理员提升额度。",
                trace=trace,
            )
            return asdict(result)

        # 教学版模拟模型输出。
        fake_answer = (
            "这是一次经过限流和成本控制的 AI Agent 回答。"
            f"本次选择模型：{plan.selected_model}。"
            f"最大工具调用次数：{plan.max_tool_calls}。"
            f"最大 RAG Chunk 数：{plan.max_rag_chunks}。"
        )

        actual_output_tokens = token_counter.estimate_tokens(
            fake_answer
        )

        token_usage = TokenUsage(
            input_tokens=plan.estimated_input_tokens,
            output_tokens=actual_output_tokens,
        )

        cost_record = cost_tracker.record_llm_usage(
            context=context,
            token_usage=token_usage,
            metadata={
                "requested_model": requested_model,
                "degraded": plan.degraded,
                "warnings": plan.warnings,
            },
        )
        trace.append(f"记录成本：{cost_record.estimated_cost}")

        result = CostControlRunResult(
            context=context,
            plan=plan,
            rate_limit=user_rate_limit,
            quota_check=quota_check,
            cost_record=cost_record,
            final_answer=fake_answer,
            trace=trace,
        )

        return asdict(result)

    def list_cost_records(self) -> list[dict]:
        return cost_tracker.list_records()

    def cost_summary(self) -> dict:
        return {
            "by_tenant": cost_tracker.summary_by_tenant(),
            "by_agent": cost_tracker.summary_by_agent(),
        }


ai_cost_control_service = AICostControlService()
```

---

## 二十一、Demo 01：Token 估算
打开：

```text
app/ai_cost_control/demo_01_token_count.py
```

写入：

```python
from app.ai_cost_control.service import ai_cost_control_service


def main():
    result = ai_cost_control_service.estimate_tokens(
        "帮我分析最近 3 个月销售数据，并输出一份经营分析报告。"
    )

    print(result)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch62_01_token_count.py
```

写入：

```python
from app.ai_cost_control.demo_01_token_count import main


if __name__ == "__main__":
    main()
```

---

## 二十二、Demo 02：成本估算
打开：

```text
app/ai_cost_control/demo_02_cost_estimate.py
```

写入：

```python
from app.ai_cost_control.service import ai_cost_control_service


def main():
    result = ai_cost_control_service.estimate_cost(
        model="demo-smart-model",
        input_tokens=5000,
        output_tokens=1200,
        cached_input_tokens=1000,
    )

    print(result)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch62_02_cost_estimate.py
```

写入：

```python
from app.ai_cost_control.demo_02_cost_estimate import main


if __name__ == "__main__":
    main()
```

---

## 二十三、Demo 03：限流
打开：

```text
app/ai_cost_control/demo_03_rate_limit.py
```

写入：

```python
from app.ai_cost_control.service import ai_cost_control_service


def main():
    for index in range(25):
        result = ai_cost_control_service.check_rate_limit(
            scope="user",
            key="user_001",
        )

        print(
            index + 1,
            result["decision"],
            result["reason"],
            "remaining=",
            result["remaining"],
        )


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch62_03_rate_limit.py
```

写入：

```python
from app.ai_cost_control.demo_03_rate_limit import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_ch62_03_rate_limit.py
```

---

## 二十四、Demo 04：配额检查
打开：

```text
app/ai_cost_control/demo_04_quota_check.py
```

写入：

```python
from app.ai_cost_control.quota import quota_service
from app.ai_cost_control.schemas import LimitScope


def main():
    for index in range(5):
        result = quota_service.check_and_reserve(
            scope=LimitScope.USER,
            key="user_quota_demo",
            estimated_tokens=5000,
            estimated_cost=0.2,
        )

        print(
            index + 1,
            result.decision,
            result.reason,
            result.usage,
        )


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch62_04_quota_check.py
```

写入：

```python
from app.ai_cost_control.demo_04_quota_check import main


if __name__ == "__main__":
    main()
```

---

## 二十五、Demo 05：Budget Guard
打开：

```text
app/ai_cost_control/demo_05_budget_guard.py
```

写入：

```python
from app.ai_cost_control.budget_guard import budget_guard
from app.ai_cost_control.token_counter import token_counter


def main():
    user_input = "请给我生成一份完整报告，内容要非常详细。" * 300

    tokens = token_counter.estimate_tokens(user_input)

    plan = budget_guard.create_plan(
        user_input=user_input,
        estimated_input_tokens=tokens,
        requested_model="demo-smart-model",
        user_tier="standard",
    )

    print(plan)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch62_05_budget_guard.py
```

写入：

```python
from app.ai_cost_control.demo_05_budget_guard import main


if __name__ == "__main__":
    main()
```

---

## 二十六、Demo 06：Agent Run 成本
打开：

```text
app/ai_cost_control/demo_06_agent_run_cost.py
```

写入：

```python
from app.ai_cost_control.service import ai_cost_control_service


def main():
    result = ai_cost_control_service.run_with_cost_control(
        user_input="帮我分析最近 3 个月销售数据，并输出经营分析报告。",
        tenant_id="tenant_001",
        user_id="user_cost_demo",
        agent_id="data_analysis_agent",
        requested_model="demo-smart-model",
        user_tier="standard",
    )

    print("final_answer:")
    print(result["final_answer"])

    print("=" * 100)
    print("plan:")
    print(result["plan"])

    print("=" * 100)
    print("cost_record:")
    print(result["cost_record"])

    print("=" * 100)
    print("trace:")
    for item in result["trace"]:
        print("-", item)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch62_06_agent_run_cost.py
```

写入：

```python
from app.ai_cost_control.demo_06_agent_run_cost import main


if __name__ == "__main__":
    main()
```

---

## 二十七、Demo 07：完整流程
打开：

```text
app/ai_cost_control/demo_07_full_flow.py
```

写入：

```python
from app.ai_cost_control.service import ai_cost_control_service


def main():
    cases = [
        {
            "user_input": "帮我查一下订单状态。",
            "user_tier": "free",
        },
        {
            "user_input": "帮我生成一份完整报告，分析企业 AI Agent 平台建设方案。",
            "user_tier": "standard",
        },
        {
            "user_input": "深度研究：分析多个竞品的 AI Agent 平台能力，并输出完整报告。",
            "user_tier": "enterprise",
        },
    ]

    for index, case in enumerate(cases, start=1):
        result = ai_cost_control_service.run_with_cost_control(
            user_input=case["user_input"],
            tenant_id="tenant_001",
            user_id=f"user_full_{index}",
            agent_id="enterprise_agent",
            requested_model="demo-smart-model",
            user_tier=case["user_tier"],
        )

        print("case:", index)
        print("tier:", case["user_tier"])
        print("answer:", result["final_answer"])
        print("plan:", result["plan"])
        print("cost:", result["cost_record"]["estimated_cost"] if result["cost_record"] else None)
        print("trace:")
        for item in result["trace"]:
            print("-", item)
        print("=" * 120)

    print("cost summary:")
    print(ai_cost_control_service.cost_summary())


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch62_07_full_flow.py
```

写入：

```python
from app.ai_cost_control.demo_07_full_flow import main


if __name__ == "__main__":
    main()
```

---

## 二十八、FastAPI Router
打开：

```text
app/api/v1/ai_cost_control.py
```

写入：

```python
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.ai_cost_control.service import ai_cost_control_service
from app.schemas.response import ApiResponse


router = APIRouter()


class TokenEstimateApiRequest(BaseModel):
    text: str = Field(..., min_length=1)


class CostEstimateApiRequest(BaseModel):
    model: str = Field(default="demo-smart-model")
    input_tokens: int = Field(default=0, ge=0)
    output_tokens: int = Field(default=0, ge=0)
    cached_input_tokens: int = Field(default=0, ge=0)
    reasoning_tokens: int = Field(default=0, ge=0)


class RateLimitCheckApiRequest(BaseModel):
    scope: str = Field(default="user")
    key: str = Field(..., min_length=1)


class CostControlledRunApiRequest(BaseModel):
    user_input: str = Field(..., min_length=1)
    tenant_id: str = Field(default="tenant_001")
    user_id: str = Field(default="user_001")
    agent_id: str = Field(default="customer_service_agent")
    requested_model: str = Field(default="demo-smart-model")
    user_tier: str = Field(default="standard")


@router.post(
    "/ai-cost-control/tokens/estimate",
    response_model=ApiResponse[dict],
)
async def estimate_tokens(
    request: TokenEstimateApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_cost_control_service.estimate_tokens(
            request.text
        )
    )


@router.post(
    "/ai-cost-control/cost/estimate",
    response_model=ApiResponse[dict],
)
async def estimate_cost(
    request: CostEstimateApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_cost_control_service.estimate_cost(
            model=request.model,
            input_tokens=request.input_tokens,
            output_tokens=request.output_tokens,
            cached_input_tokens=request.cached_input_tokens,
            reasoning_tokens=request.reasoning_tokens,
        )
    )


@router.post(
    "/ai-cost-control/rate-limit/check",
    response_model=ApiResponse[dict],
)
async def check_rate_limit(
    request: RateLimitCheckApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_cost_control_service.check_rate_limit(
            scope=request.scope,
            key=request.key,
        )
    )


@router.post(
    "/ai-cost-control/run",
    response_model=ApiResponse[dict],
)
async def run_with_cost_control(
    request: CostControlledRunApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_cost_control_service.run_with_cost_control(
            user_input=request.user_input,
            tenant_id=request.tenant_id,
            user_id=request.user_id,
            agent_id=request.agent_id,
            requested_model=request.requested_model,
            user_tier=request.user_tier,
        )
    )


@router.get(
    "/ai-cost-control/records",
    response_model=ApiResponse[list[dict]],
)
async def list_cost_records() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=ai_cost_control_service.list_cost_records()
    )


@router.get(
    "/ai-cost-control/summary",
    response_model=ApiResponse[dict],
)
async def cost_summary() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_cost_control_service.cost_summary()
    )


@router.get(
    "/ai-cost-control/health",
    response_model=ApiResponse[dict],
)
async def health() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data={
            "status": "ok",
            "service": "AI Cost Control",
        }
    )
```

---

## 二十九、注册 Router
打开：

```text
app/api/v1/api.py
```

增加：

```python
from app.api.v1.ai_cost_control import router as ai_cost_control_router
```

注册：

```python
api_router.include_router(
    ai_cost_control_router,
    tags=["AI Cost Control"],
)
```

---

## 三十、测试 FastAPI 接口
启动：

```bash
uv run uvicorn app.main:app --reload
```

估算 Token：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/ai-cost-control/tokens/estimate" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "帮我分析最近 3 个月销售数据，并输出经营分析报告。"
  }'
```

估算成本：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/ai-cost-control/cost/estimate" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "demo-smart-model",
    "input_tokens": 5000,
    "cached_input_tokens": 1000,
    "output_tokens": 1200
  }'
```

执行带成本控制的 Agent Run：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/ai-cost-control/run" \
  -H "Content-Type: application/json" \
  -d '{
    "user_input": "帮我生成一份完整报告，分析企业 AI Agent 平台建设方案。",
    "tenant_id": "tenant_001",
    "user_id": "user_001",
    "agent_id": "enterprise_agent",
    "requested_model": "demo-smart-model",
    "user_tier": "standard"
  }'
```

查看成本记录：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/ai-cost-control/records"
```

查看成本汇总：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/ai-cost-control/summary"
```

---

## 三十一、生产环境 Redis 限流设计
教学版是内存版。

==生产环境建议使用 Redis。==

### 1. Fixed Window
Key：

```text
rate:user:{user_id}:minute:{yyyyMMddHHmm}
```

逻辑：

```text
INCR key
EXPIRE 60
count > limit -> reject
```

---

### 2. Sliding Window
用 Redis Sorted Set：

```text
ZADD key timestamp request_id
ZREMRANGEBYSCORE key 0 now-window
ZCARD key
EXPIRE key window
```

优点：

```text
更平滑
更接近真实最近 N 秒
```

---

### 3. Token Bucket
适合 AI Token 限流。

Key：

```text
token_bucket:user:{user_id}
```

字段：

```text
tokens
last_refill_at
capacity
refill_rate
```

每次请求：

```text
1. 根据 now - last_refill_at 补充 tokens
2. 判断 tokens 是否 >= estimated_tokens
3. 够就扣减
4. 不够就拒绝或降级
```

Redis 的 token bucket 官方示例使用 Redis 和 Lua 脚本实现原子操作；这点很重要，因为分布式限流不能用多个命令拼接出非原子逻辑，否则并发时容易超放。

---

## 三十二、生产环境成本表设计
### 1. 模型价格表
```sql
CREATE TABLE model_prices (
    id BIGSERIAL PRIMARY KEY,
    provider VARCHAR(64) NOT NULL,
    model VARCHAR(128) NOT NULL,
    input_price_per_1m NUMERIC(12, 6) NOT NULL,
    cached_input_price_per_1m NUMERIC(12, 6) DEFAULT 0,
    output_price_per_1m NUMERIC(12, 6) NOT NULL,
    reasoning_price_per_1m NUMERIC(12, 6) DEFAULT 0,
    currency VARCHAR(16) DEFAULT 'USD',
    effective_from TIMESTAMP NOT NULL,
    effective_to TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 2. 成本记录表
```sql
CREATE TABLE ai_cost_records (
    id BIGSERIAL PRIMARY KEY,
    record_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128),
    agent_id VARCHAR(128),
    conversation_id VARCHAR(128),
    run_id VARCHAR(128),
    component VARCHAR(64) NOT NULL,
    provider VARCHAR(64),
    model VARCHAR(128),
    input_tokens INT DEFAULT 0,
    cached_input_tokens INT DEFAULT 0,
    output_tokens INT DEFAULT 0,
    reasoning_tokens INT DEFAULT 0,
    total_tokens INT DEFAULT 0,
    estimated_cost NUMERIC(12, 8) DEFAULT 0,
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 3. 配额规则表
```sql
CREATE TABLE quota_rules (
    id BIGSERIAL PRIMARY KEY,
    quota_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    scope VARCHAR(32) NOT NULL, -- tenant / user / agent / model
    scope_id VARCHAR(128) NOT NULL,
    daily_token_limit INT,
    daily_cost_limit NUMERIC(12, 6),
    monthly_cost_limit NUMERIC(12, 6),
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 4. 限流规则表
```sql
CREATE TABLE rate_limit_rules (
    id BIGSERIAL PRIMARY KEY,
    rule_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128),
    scope VARCHAR(32) NOT NULL,
    scope_id VARCHAR(128) DEFAULT '*',
    metric VARCHAR(32) NOT NULL, -- request / token / tool_call
    max_value INT NOT NULL,
    window_seconds INT NOT NULL,
    algorithm VARCHAR(32) NOT NULL, -- fixed_window / sliding_window / token_bucket
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 5. 预算告警表
```sql
CREATE TABLE budget_alerts (
    id BIGSERIAL PRIMARY KEY,
    alert_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    scope VARCHAR(32) NOT NULL,
    scope_id VARCHAR(128) NOT NULL,
    threshold_percent INT NOT NULL,
    current_cost NUMERIC(12, 6),
    budget_limit NUMERIC(12, 6),
    status VARCHAR(32) DEFAULT 'open',
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 三十三、生产环境调用前成本控制链路
一次 Agent Run 前：

```text
1. 估算 input_tokens
2. 根据任务类型预估 output_tokens
3. 根据 Agent 配置估算 tool_calls
4. 根据 RAG 配置估算 top_k chunks
5. 选择模型
6. 估算成本
7. 检查用户配额
8. 检查租户预算
9. 检查模型限流
10. 检查 Agent 限流
11. 允许 / 降级 / 拒绝
```

---

## 三十四、生产环境调用后记账链路
一次 Agent Run 后：

```text
1. 从 LLM response 读取 usage
2. 记录 input_tokens
3. 记录 cached_input_tokens
4. 记录 output_tokens
5. 记录 reasoning_tokens
6. 计算真实成本
7. 写 ai_cost_records
8. 更新 Redis usage counter
9. 检查预算告警
10. 更新成本看板
```

---

## 三十五、模型降级策略
==当预算不足或限流接近上限时，不一定直接拒绝。==

可以降级。

```text
高级模型 -> 低成本模型
大 top_k -> 小 top_k
长上下文 -> 摘要上下文
Deep Research -> 普通搜索
Multi-Agent -> 单 Agent
实时回答 -> 异步任务
```

示例：

```text
用户要求生成完整报告，但当前免费额度不足：
1. 先提示当前额度不足
2. 提供简版报告
3. 引导升级或明天再试
```

---

## 三十六、RAG 成本控制
RAG 成本来源：

```text
1. Query Rewrite LLM 调用
2. Embedding 查询向量生成
3. Vector DB 查询
4. BM25 / Hybrid Search
5. Rerank 调用
6. Context Token
7. Final Answer LLM 调用
```

控制策略：

```text
1. top_k 不要盲目过大
2. chunk_size 不要过长
3. Rerank 只对候选结果做
4. 缓存高频 query
5. 对短问题先走 FAQ / exact match
6. 无需 RAG 的问题不要 RAG
7. ContextBuilder 做 Token Budget
```

---

## 三十七、Tool / MCP 成本控制
Tool 和 MCP 不一定按 Token 计费，但会带来：

```text
1. 下游 API 成本
2. 数据库压力
3. 第三方服务费用
4. 风险操作成本
5. 时间成本
```

所以要限制：

```text
1. 每个 run 最大 tool_calls
2. 每个 tool 每分钟最大调用次数
3. 每个 MCP Server 每分钟最大调用次数
4. 高成本工具单独预算
5. 高风险工具必须审批
```

示例：

```text
search_web：每个 run 最多 5 次
rerank：每个 run 最多 2 次
database_query：每分钟每租户 30 次
refund_order：必须审批
```

---

## 三十八、Multi-Agent 成本控制
Multi-Agent 最容易烧钱。

控制点：

```text
1. 限制最大 Agent 数
2. 限制最大 step 数
3. 限制最大 retry 次数
4. 限制并发 Worker 数
5. Worker 使用低成本模型
6. Reviewer 可以用规则优先
7. Supervisor 决定是否真的需要 Multi-Agent
```

面试里可以说：

```text
Multi-Agent 不是越多越好。我会先判断任务是否真的需要拆分，如果只是简单工具查询，就走单 Agent；只有复杂任务才启动 Supervisor + Worker，并且设置 max_steps、max_workers、max_retry 和 per_run_budget。
```

---

## 三十九、前端成本看板设计
企业后台需要成本看板。

页面可以分：

```text
1. 今日成本
2. 本月成本
3. 租户成本排行
4. 用户成本排行
5. Agent 成本排行
6. 模型成本排行
7. Token 使用趋势
8. RAG 成本
9. Tool / MCP 调用成本
10. 预算告警
```

---

### 成本看板接口
```http
GET /costs/summary?range=today
GET /costs/by-agent
GET /costs/by-user
GET /costs/by-model
GET /costs/token-trend
GET /costs/budget-alerts
```

---

## 四十、前端限流提示设计
用户触发限流，不要只显示：

```text
请求失败
```

应该显示：

```text
你请求太频繁了，请 30 秒后再试。
```

预算不足：

```text
今日 AI 使用额度已用完。
可以明天继续使用，或联系管理员提升额度。
```

降级提示：

```text
为了控制成本，本次已自动切换到轻量模型，回答会更简短。
```

---

## 四十一、项目难点一：调用前预估和调用后记账
面试可以这样讲：

```text
AI 成本控制的难点是调用前只能预估，调用后才能拿到真实 usage。

所以我会分两步：调用前先根据 prompt、历史消息、RAG chunk 和 max output tokens 估算成本，用于预算拦截和模型降级；调用后再从模型返回的 usage 里读取真实 input_tokens、output_tokens、cached_input_tokens 等信息，写入 cost_records，作为最终账本。
```

---

## 四十二、项目难点二：限流维度多
可以这样讲：

```text
AI 限流不能只按 IP 做。企业场景里要按 user、tenant、agent、model、tool、mcp_server 多维度限流。

比如某个用户一分钟最多 20 次，某个租户一分钟最多 200 次，某个高成本模型每分钟最多 10 次，某个 MCP Server 每分钟最多 300 次。这样才能避免单个用户、单个 Agent 或单个工具拖垮系统。
```

---

## 四十三、项目难点三：Token Budget 控制上下文
可以这样讲：

```text
成本控制和上下文管理是连在一起的。

RAG 检索结果、历史消息、工具结果都要进入模型上下文，但上下文越长成本越高。所以我会设计 Token Budget，比如系统 Prompt 1000 tokens，历史消息 2000 tokens，RAG context 3000 tokens，工具结果 1000 tokens，输出预留 1500 tokens。

ContextBuilder 必须按预算裁剪，而不是无限拼接。
```

---

## 四十四、项目难点四：降级策略
可以这样讲：

```text
成本控制不应该只有拒绝，还要有降级策略。

比如预算不足时，可以从高级模型切到轻量模型，减少 RAG top_k，压缩历史消息，把 Deep Research 降级成普通问答，把 Multi-Agent 降级成单 Agent。这样既控制成本，又尽量保证用户还能拿到一个可用结果。
```

---

## 四十五、简历亮点怎么写
```text
AI 应用限流与成本控制模块：
负责设计并实现企业级 AI Agent 平台的限流与成本控制体系，覆盖 user、tenant、agent、model、tool、mcp_server 等多维度限流，以及 LLM、Embedding、RAG、Rerank、Tool、MCP 等多组件成本统计。系统在 Agent Run 前根据 prompt、历史消息、RAG context 和预计输出长度进行 Token 估算和成本预估，结合用户配额、租户预算和模型限流策略决定允许、拒绝或降级执行。

在工程实现上，抽象 UsageContext、TokenUsage、ModelPrice、CostRecord、RateLimitRule、QuotaRule 和 AgentRunCostPlan，支持滑动窗口限流、每日 Token 配额、每日 / 每月成本预算、模型降级、RAG top_k 控制、Tool / MCP 最大调用次数控制和成本记录。调用后根据模型返回 usage 进行真实记账，并按 tenant、user、agent、model 等维度生成成本看板，避免 AI Agent 平台 Token 成本失控。
```

---

## 四十六、面试回答：AI 应用为什么要做成本控制
```text
AI 应用和普通接口不一样。普通接口高频调用主要是服务器压力，AI 接口高频调用还会产生非常直接的 Token 成本。

尤其是 Agent 场景，一次用户请求可能包含多轮模型调用、RAG 检索、Embedding、Rerank、Tool Calling、MCP 调用甚至 Multi-Agent 多个子任务。如果不做限制，一个复杂任务就可能消耗很多 Token。

所以我会在调用前做 Token 预估和预算检查，在调用中限制 max_tool_calls、max_steps、top_k，在调用后记录真实 usage 和 cost，最后按用户、租户、Agent、模型维度做统计和告警。
```

---

## 四十七、面试回答：限流怎么设计
```text
我会做多维度限流，而不是只按 IP。

至少包括 user、tenant、agent、model、tool、mcp_server 和 global 维度。普通 API 请求可以用 sliding window，AI Token 消耗可以用 token bucket，因为不同请求消耗的 token 不一样。

生产环境里我会用 Redis 实现分布式限流，固定窗口可以用 INCR + EXPIRE，滑动窗口可以用 Sorted Set，Token Bucket 可以用 Redis Hash + Lua 保证原子扣减。
```

---

## 四十八、面试回答：成本怎么统计
```text
成本统计分调用前预估和调用后记账。

调用前，我会估算 input_tokens、output_tokens、RAG context tokens、tool 调用次数，根据模型价格表预估本次成本，用于判断是否超预算。

调用后，我会从模型返回的 usage 中读取真实 input_tokens、cached_input_tokens、output_tokens、reasoning_tokens，再结合 model_prices 表计算真实成本，写入 cost_records。最后可以按 tenant、user、agent、model、run_id、component 聚合成本。
```

---

## 四十九、面试回答：怎么防止 Multi-Agent 成本过高
```text
Multi-Agent 成本控制要从执行计划上控制。

我会设置 max_agents、max_steps、max_retries、max_parallel_workers 和 per_run_budget。Supervisor 在任务开始时先判断是否真的需要 Multi-Agent，如果只是简单查订单，就不用启动多个 Agent。

另外，不同 Worker 可以使用不同模型。比如 Supervisor 和 Writer 用较强模型，Data Agent、Reviewer 先用规则或轻量模型。这样可以在保证效果的同时控制成本。
```

---

## 五十、常见错误一：只看账单，不做前置控制

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
月底看账单，发现烧了很多钱。
```

正确：

```text
调用前预算检查，调用后真实记账。
```

---

## 五十一、常见错误二：只按请求次数限流
错误：

```text
每分钟 20 次请求。
```

正确：

```text
请求数 + Token 数 + Tool 次数 + 成本预算一起限制。
```

---

## 五十二、常见错误三：所有任务都用高级模型
错误：

```text
简单分类、改写、摘要都用最贵模型。
```

正确：

```text
模型路由：简单任务轻量模型，复杂推理高级模型。
```

---

## 五十三、常见错误四：RAG top_k 设置过大

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
top_k=50，全部塞进上下文。
```

正确：

```text
按 token budget 控制 top_k，并做 rerank / compression。
```

---

## 五十四、常见错误五：Agent 没有 max_steps
错误：

```text
Agent 可以无限循环调用工具。
```

正确：

```text
设置 recursion_limit、max_tool_calls、max_retries、per_run_budget。
```

---

## 五十五、本章完整复习
这一章我们完成了：

```text
1. 理解为什么 AI 应用必须做成本控制
2. 理解限流和成本控制的区别
3. 理解 AI 成本来源
4. 理解成本失控的典型场景
5. 设计多维度限流
6. 设计多维度成本统计
7. 理解 input / cached input / output / reasoning tokens
8. 设计成本计算公式
9. 理解 Fixed Window
10. 理解 Sliding Window
11. 理解 Token Bucket
12. 理解 Leaky Bucket
13. 定义 UsageContext
14. 定义 TokenUsage
15. 定义 ModelPrice
16. 定义 CostRecord
17. 定义 RateLimitRule
18. 定义 QuotaRule
19. 定义 AgentRunCostPlan
20. 实现 PricingService
21. 实现 SimpleTokenCounter
22. 实现 InMemorySlidingWindowRateLimiter
23. 实现 InMemoryQuotaService
24. 实现 CostTracker
25. 实现 BudgetGuard
26. 实现 AICostControlService
27. 跑通 Token 估算 Demo
28. 跑通成本估算 Demo
29. 跑通限流 Demo
30. 跑通配额 Demo
31. 跑通 Budget Guard Demo
32. 跑通 Agent Run 成本控制 Demo
33. 跑通完整流程 Demo
34. 实现 FastAPI Router
35. 设计 Redis 限流方案
36. 设计生产成本表
37. 设计调用前预算链路
38. 设计调用后记账链路
39. 设计模型降级策略
40. 设计 RAG 成本控制
41. 设计 Tool / MCP 成本控制
42. 设计 Multi-Agent 成本控制
43. 设计前端成本看板
44. 准备简历亮点
45. 准备面试话术
46. 总结常见错误
```

---

## 五十六、课后任务一：跑通 Token 估算
要求：

```text
1. 运行 scripts/test_ch62_01_token_count.py
2. 输入中文问题
3. 输入英文问题
4. 对比 estimated_tokens
5. 思考为什么生产环境要用真实 tokenizer 或模型返回 usage
```

---

## 五十七、课后任务二：跑通成本估算
要求：

```text
1. 运行 scripts/test_ch62_02_cost_estimate.py
2. 修改 input_tokens
3. 修改 output_tokens
4. 修改 cached_input_tokens
5. 观察 estimated_cost 变化
```

---

## 五十八、课后任务三：跑通限流
要求：

```text
1. 运行 scripts/test_ch62_03_rate_limit.py
2. 连续请求 25 次
3. 观察第几次开始被限流
4. 查看 remaining
5. 查看 reset_after_seconds
```

---

## 五十九、课后任务四：跑通配额
要求：

```text
1. 运行 scripts/test_ch62_04_quota_check.py
2. 查看 tokens_used_today
3. 查看 cost_used_today
4. 增大 estimated_cost
5. 观察是否触发每日预算限制
```

---

## 六十、课后任务五：测试 Budget Guard
要求：

```text
1. 运行 scripts/test_ch62_05_budget_guard.py
2. 查看 selected_model
3. 查看 degraded
4. 查看 warnings
5. 修改 user_tier 为 enterprise
```

---

## 六十一、课后任务六：跑通完整成本控制
要求：

```text
1. 运行 scripts/test_ch62_07_full_flow.py
2. 查看每个 case 的 plan
3. 查看 cost_record
4. 查看 trace
5. 查看 cost summary
```

---

## 六十二、课后任务七：实现 Redis Token Bucket
要求：

```text
1. 使用 Redis Hash 保存 tokens 和 last_refill_at
2. 使用 Lua 保证补充和扣减原子性
3. 每次请求按 estimated_tokens 扣减
4. 不够时返回 429
5. 返回 retry_after
```

---

## 六十三、课后任务八：接入真实模型 usage
要求：

```text
1. 调用真实 LLM
2. 读取 response.usage
3. 提取 input_tokens
4. 提取 output_tokens
5. 提取 cached_input_tokens
6. 写入 ai_cost_records
```

---

## 六十四、课后任务九：做前端成本看板
要求：

```text
1. 展示今日成本
2. 展示本月成本
3. 展示租户成本排行
4. 展示 Agent 成本排行
5. 展示模型成本排行
6. 展示预算告警
7. 支持按时间范围筛选
```

---

## 六十五、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 62 章我们就讲完了。

这一章讲的是企业级 AI Agent 平台非常现实的能力：

## 限流与成本控制
大家要记住：

```text
AI 应用不是普通接口。
每一次模型调用、RAG、Embedding、Rerank、Tool、MCP、多 Agent 协作，都可能产生成本。
```

==所以不能上线后再看账单。==

要在调用前做：

```text
Token 预估
成本预估
用户限流
租户限流
Agent 限流
模型限流
预算检查
降级决策
```

调用后做：

```text
真实 usage 读取
成本计算
CostRecord 记账
预算告警
成本看板
```

我们这一章实现了：

```text
PricingService
SimpleTokenCounter
InMemorySlidingWindowRateLimiter
InMemoryQuotaService
CostTracker
BudgetGuard
AICostControlService
FastAPI Router
```

面试里你可以这样讲：

```text
我设计 AI 应用限流与成本控制时，会从 user、tenant、agent、model、tool、mcp_server 多维度做限流，同时按 LLM、Embedding、RAG、Rerank、Tool、MCP 等 component 做成本统计。调用前根据 prompt、历史消息、RAG context 和预计输出估算 Token 与成本，结合每日配额和月度预算决定允许、拒绝或降级；调用后读取模型真实 usage 写入 cost_records，并按租户、用户、Agent、模型生成成本看板和预算告警。Multi-Agent 场景下还会限制 max_steps、max_workers、max_retries 和 per_run_budget，避免 Agent 循环和过度拆分导致成本失控。
```

这就是 AI 应用限流与成本控制的核心。

---

---

> [!success] 一句话带走
> ==AI 应用的成本问题，本质是「每次调用前能不能预估、调用后能不能归因」。==

> [!quote] 关于本文档
> 由原始讲义 `第 62 章｜AI 应用限流与成本控制.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
