---
title: "第 65 章｜AI 应用性能优化"
chapter: "65"
source: "第 65 章｜AI 应用性能优化.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - 企业级
  - 性能优化
  - 延迟
---

# 第 65 章｜AI 应用性能优化

> [!abstract] 本章重点
>
> - ==先量再优化：首 Token 延迟、总耗时、吞吐、token 成本== — AI 应用慢大多慢在等模型和塞太多上下文。
> - ==模型分级：简单任务交给小模型== — 不是所有请求都值得用最贵的模型。
> - ==控制输出长度、压缩 Prompt、裁剪 Context== — 输入少一点，直接省 token 也降延迟。
> - ==RAG 检索性能：索引、TopK、缓存、并发== — 检索链路本身也是延迟来源。
> - ==流式输出优先改善体感== — 首字变快，用户感知比总耗时更明显。

> [!note] 大白话
>
> - **TTFT**：Time To First Token，从发请求到看到第一个字的时间。

> [!info] 导航与来源
> - 原始讲义：[[第 65 章｜AI 应用性能优化|打开原始讲义]]
> - [[第 64 章｜AI 可观测性|上一章｜第 64 章]]
> - [[第 66 章｜Docker 化部署|下一章｜第 66 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#性能优化]]
- [[#二、本章一句话结论]]
- [[#三、AI 应用性能优化的目标]]
- [[#四、AI 应用性能指标]]
- [[#五、AI 性能优化总览图]]
- [[#六、优化一：模型选择]]
- [[#七、优化二：控制输出长度]]
- [[#八、优化三：首 Token 延迟优化]]
- [[#九、优化四：Prompt 压缩]]
- [[#十、优化五：Context 裁剪]]
- [[#十一、优化六：RAG 检索性能]]
- [[#十二、优化七：Embedding 批处理]]
- [[#十三、优化八：Rerank 控制]]

技术栈：Python 3.12 / FastAPI / LangGraph / RAG / MCP / Redis / SSE / ECharts / React / Vue  
系统掌握企业级 AI Agent 性能优化方案，覆盖首 Token 延迟、流式输出、Prompt 压缩、Context 裁剪、RAG 检索优化、Embedding 批处理、Tool / MCP 并行、缓存、异步任务、前端增量渲染和线上性能排查。

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

上一章我们讲了：

```text
第 64 章｜AI 可观测性
```

可观测性解决的是：

```text
它为什么这么回答？
它查了什么？
它调了什么？
它慢在哪里？
它贵在哪里？
```

==这一章继续解决企业级 AI Agent 上线后的另一个核心问题：==

## 性能优化
也就是：

```text
怎么让 AI 应用更快？
怎么降低首 Token 延迟？
怎么减少 Token 消耗？
怎么让 RAG 更快？
怎么让 Tool / MCP 并行？
怎么让前端不卡？
怎么排查线上慢请求？
```

OpenAI 关于 API 延迟优化的资料指出，模型选择和生成 token 数量是影响一次 completion 请求延迟的两个主要因素；控制输出长度也能同时改善成本和延迟。

---

## 二、本章一句话结论
一句话：

```text
AI 应用性能优化，不是单纯让接口更快，而是要同时优化模型选择、输出长度、Prompt、上下文、RAG、工具调用、流式输出、缓存、异步任务和前端渲染。
```

口语化一点：

```text
普通接口慢了，我们看 SQL、看缓存、看接口耗时。

AI 应用慢了，不一定是后端慢。

可能是：
模型选重了，
输出太长了，
Prompt 太大了，
历史消息没裁剪，
RAG top_k 太大，
Rerank 太慢，
工具串行调用，
MCP Server 超时，
前端一次性渲染大段 Markdown。
```

---

## 三、AI 应用性能优化的目标
企业级 AI Agent 性能优化不是只追求一个数字。

要同时优化：

```text
1. 首 Token 延迟
2. 总响应时间
3. Token 成本
4. RAG 检索耗时
5. Tool / MCP 调用耗时
6. Agent Step 数量
7. 并发能力
8. 前端渲染流畅度
9. 失败率
10. 用户感知速度
```

---

## 四、AI 应用性能指标
### 1. TTFT：Time To First Token
```text
从用户发起请求，到前端收到第一个 token 的时间。
```

这是 AI 应用里最影响用户感知的指标。

用户不怕答案长，怕的是：

```text
点了发送以后，页面 5 秒没有任何反应。
```

---

### 2. Total Latency
```text
从请求开始到完整答案结束的时间。
```

---

### 3. LLM Latency
```text
模型调用耗时。
```

它受这些因素影响：

```text
模型大小
输入长度
输出长度
是否推理
是否工具调用
服务商当前负载
网络延迟
```

---

### 4. RAG Latency
```text
知识库检索耗时。
```

包含：

```text
query rewrite
embedding
vector search
hybrid search
rerank
context build
```

---

### 5. Tool / MCP Latency
```text
工具和 MCP Server 调用耗时。
```

包含：

```text
权限校验
参数校验
网络请求
下游接口
结果脱敏
重试
```

---

### 6. Frontend Render Latency
```text
前端从收到 token 到页面渲染出来的耗时。
```

很多 AI 应用后端很快，但前端卡。

原因可能是：

```text
每个 token 都 setState
Markdown 每次全量重渲染
代码高亮频繁执行
消息列表没有虚拟滚动
大答案没有分块
```

---

## 五、AI 性能优化总览图
```text
User
 ↓
Frontend
 ├── 输入防抖
 ├── SSE 增量渲染
 ├── Markdown 分块渲染
 └── 虚拟列表
 ↓
FastAPI
 ├── 请求限流
 ├── 异步处理
 ├── 缓存
 └── Streaming
 ↓
Agent Runtime
 ├── 模型路由
 ├── Prompt 压缩
 ├── Context 裁剪
 ├── Tool 并行
 └── max_steps 控制
 ↓
Capability Layer
 ├── RAG 优化
 ├── Embedding 批处理
 ├── Rerank 限制
 ├── MCP 超时
 └── Tool 熔断
 ↓
Infra
 ├── Redis
 ├── PostgreSQL Index
 ├── Vector DB Index
 ├── Queue
 └── Observability
```

---

## 六、优化一：模型选择
第一个优化点是：

```text
不要所有任务都用最强模型。
```

错误：

```text
分类、改写、摘要、查订单、FAQ 都用大模型。
```

正确：

```text
简单任务：轻量模型
复杂推理：高级模型
代码生成：代码能力强的模型
长文报告：长上下文模型
低延迟场景：fast model
高价值复杂任务：reasoning model
```

模型路由示例：

```text
订单查询 -> fast model
FAQ 问答 -> fast model + RAG
复杂方案评审 -> smart model
Deep Research -> reasoning model
Reviewer 初筛 -> rule + fast model
```

OpenAI 的模型指导资料也提到，对于轻量检索、分类等对延迟敏感、无需复杂推理的任务，可以选择更低推理成本的设置；复杂任务才使用更重的推理能力。

---

## 七、优化二：控制输出长度
很多同学只优化输入 Prompt，但忽略了输出长度。

实际上，输出 token 对用户等待时间影响非常直接。

错误：

```text
不限制输出，让模型自由发挥。
```

正确：

```text
明确告诉模型：
用 5 条要点回答
每条不超过 30 字
不要展开背景
只输出 JSON
最多 800 字
```

示例 Prompt：

```text
请用 5 条以内回答，每条不超过 40 字。
不要输出无关背景。
需要代码时只给核心代码。
```

---

## 八、优化三：首 Token 延迟优化
用户最敏感的是首 Token。

优化方式：

```text
1. 使用 Streaming
2. 后端尽快返回 SSE 连接
3. 提前发送 run.started 事件
4. 长任务先输出简短 preamble
5. RAG / Tool 事件实时推给前端
6. 不要等所有步骤完成才响应
```

LangGraph 的 streaming 文档说明，`messages` streaming mode 可以从图中的任意节点、工具、子图或任务中逐 token 流式输出 LLM 内容；事件流也可以把 messages、state、subgraphs、output 等投影拆开消费。

---

### 首 Token 事件设计
```text
run.started
agent.thinking
rag.started
rag.finished
tool.started
tool.finished
message.delta
run.finished
```

前端收到 `run.started` 就可以展示：

```text
正在分析你的问题...
```

用户体感会明显变好。

---

## 九、优化四：Prompt 压缩
很多企业 Agent 的 Prompt 会越写越长。

错误：

```text
System Prompt 5000 字
Tool 描述 8000 字
历史消息 10000 字
RAG Context 20000 字
```

优化方向：

```text
1. 删除重复规则
2. 抽取短规则
3. 按场景加载 Prompt
4. 不要每次塞所有工具说明
5. 不要每次塞所有业务规则
6. 只加载当前 Agent 需要的规则
```

---

### Prompt 压缩前
```text
你是一个非常专业的企业级 AI Agent，你需要严格遵守以下所有规则...
规则 1...
规则 2...
规则 3...
重复说明...
重复说明...
重复说明...
```

---

### Prompt 压缩后
```text
你是企业客服 Agent。
只回答订单、物流、售后问题。
无权限数据不回答。
高风险动作必须审批。
输出简洁，必要时列出依据。
```

---

## 十、优化五：Context 裁剪
Agent 上下文通常包括：

```text
1. System Prompt
2. 历史消息
3. 用户当前输入
4. RAG Context
5. Tool Results
6. Memory
7. Plan
8. Trace Summary
```

不能无限塞。

要做 Token Budget。

示例：

```text
总预算：16000 tokens

System Prompt：1500
用户当前问题：500
历史消息：2500
RAG Context：5000
Tool Results：2000
Memory：1000
输出预留：3500
```

核心原则：

```text
上下文不是越多越好。
能少给，就少给。
能摘要，就摘要。
能引用 ID，就不要全文塞。
```

---

## 十一、优化六：RAG 检索性能
RAG 慢通常慢在：

```text
1. Query Rewrite 调 LLM
2. Embedding 生成
3. Vector Search
4. Hybrid Search
5. Rerank
6. Context Builder
```

优化策略：

```text
1. 短问题不一定需要 Query Rewrite
2. 高频 query 缓存 embedding
3. top_k 不要过大
4. Rerank 只处理候选集
5. ContextBuilder 做 token budget
6. 文档权限过滤尽量下推到检索层
7. 向量索引参数调优
8. 热门 FAQ 走 exact match
```

---

## 十二、优化七：Embedding 批处理
文档入库时，最容易慢的是 Embedding。

错误：

```text
一个 chunk 调一次 embedding API。
```

正确：

```text
多个 chunk 批量提交。
```

示例：

```text
1000 个 chunks
每批 64 个
并发 3 个 worker
失败自动重试
写入 embedding_jobs
```

---

## 十三、优化八：Rerank 控制
Rerank 很有用，但不能乱用。

错误：

```text
召回 100 条，全部 rerank。
```

正确：

```text
召回 top 20
rerank top 20
最终取 top 5
```

或者：

```text
只有复杂问题才 rerank。
简单 FAQ 不 rerank。
```

---

## 十四、优化九：Tool / MCP 并行调用
如果多个工具没有依赖关系，可以并行。

错误：

```text
查订单 -> 查物流 -> 查用户信息 -> 查退款规则
```

如果它们互不依赖，可以：

```text
同时查订单、物流、用户信息、退款规则
```

Python 里可以用：

```python
import asyncio


async def run_parallel():
    order, logistics, profile = await asyncio.gather(
        query_order(),
        query_logistics(),
        query_customer_profile(),
    )
```

---

## 十五、优化十：Agent Step 控制
Agent 慢经常不是某一步慢，而是步数太多。

必须限制：

```text
max_steps
max_tool_calls
max_retries
max_planning_rounds
max_reflection_rounds
max_workers
```

错误：

```text
Agent 自己决定什么时候结束。
```

正确：

```text
系统配置最大执行步数。
超过后强制总结当前结果。
```

---

## 十六、优化十一：缓存
AI 应用可以缓存很多东西。

```text
1. Prompt 模板
2. Agent 配置
3. 权限结果
4. 用户资料
5. RAG 检索结果
6. Query Embedding
7. LLM 响应
8. Tool 查询结果
9. MCP Resource
10. Summary / Memory
```

LangChain 的 Redis 缓存集成支持 `RedisCache` 和 `RedisSemanticCache`，语义缓存可以根据语义相似度命中相近问题，而不只是完全相同字符串。

---

### 但要注意
不是所有东西都能缓存。

不能随便缓存：

```text
权限敏感结果
高风险工具结果
强实时订单状态
用户隐私
跨租户数据
```

==缓存 Key 必须包含：==

```text
tenant_id
user_id / role
agent_id
permission_scope
query_hash
model
prompt_version
```

否则容易缓存串数据。

---

## 十七、优化十二：Prompt Caching
Prompt Caching 适合稳定长前缀。

比如：

```text
固定 System Prompt
固定工具说明
固定 Agent 规则
固定业务说明
```

OpenAI 的 Prompt Caching 介绍说明，API 会缓存之前计算过的最长 prompt 前缀，缓存从 1,024 tokens 开始，并以 128 tokens 递增；它可以降低重复长前缀的成本和延迟。

所以 Prompt 结构应该尽量稳定：

```text
固定内容放前面
动态内容放后面
不要每次随机打乱 Tool 顺序
不要把时间戳放在 Prompt 开头
不要把变化大的 Trace 放在前缀
```

---

## 十八、优化十三：异步任务
不是所有任务都适合同步返回。

同步适合：

```text
短问答
简单 Tool 查询
普通 RAG
轻量报告
```

异步适合：

```text
Deep Research
长报告
批量文档解析
批量 Embedding
复杂 Multi-Agent
大数据分析
```

架构：

```http
POST /tasks
 ↓
返回 task_id
 ↓
后台 Worker 执行
 ↓
SSE / WebSocket 推送进度
 ↓
GET /tasks/{task_id}/result
```

---

## 十九、优化十四：前端流式渲染
前端不要每个 token 都重渲染整个 Markdown。

错误：

```tsx
onToken(token) {
  setAnswer(prev => prev + token)
}
```

如果每秒几十个 token，就会频繁渲染。

正确：

```text
1. token 先进入 buffer
2. requestAnimationFrame 或 50ms flush 一次
3. Markdown 分块渲染
4. 代码块结束后再高亮
5. 长消息使用虚拟列表
```

---

## 二十、本章代码目标
本章实现一个教学版性能优化模块：

```text
app/ai_performance/
├── schemas.py
├── token_budget.py
├── prompt_optimizer.py
├── context_optimizer.py
├── cache.py
├── rag_optimizer.py
├── parallel_executor.py
├── streaming.py
├── performance_profiler.py
├── service.py
├── demo_01_token_budget.py
├── demo_02_prompt_optimize.py
├── demo_03_context_trim.py
├── demo_04_rag_optimize.py
├── demo_05_parallel_tool.py
├── demo_06_streaming.py
└── demo_07_full_performance_flow.py
```

教学版特点：

```text
1. 不依赖真实 LLM
2. 不依赖真实 Redis
3. 不依赖真实向量数据库
4. 用本地规则模拟性能优化
5. 下载后可以直接跑
```

---

## 二十一、创建目录和文件
```bash
mkdir -p app/ai_performance

touch app/ai_performance/__init__.py
touch app/ai_performance/schemas.py
touch app/ai_performance/token_budget.py
touch app/ai_performance/prompt_optimizer.py
touch app/ai_performance/context_optimizer.py
touch app/ai_performance/cache.py
touch app/ai_performance/rag_optimizer.py
touch app/ai_performance/parallel_executor.py
touch app/ai_performance/streaming.py
touch app/ai_performance/performance_profiler.py
touch app/ai_performance/service.py
touch app/ai_performance/demo_01_token_budget.py
touch app/ai_performance/demo_02_prompt_optimize.py
touch app/ai_performance/demo_03_context_trim.py
touch app/ai_performance/demo_04_rag_optimize.py
touch app/ai_performance/demo_05_parallel_tool.py
touch app/ai_performance/demo_06_streaming.py
touch app/ai_performance/demo_07_full_performance_flow.py

touch app/api/v1/ai_performance.py

touch scripts/test_ch65_01_token_budget.py
touch scripts/test_ch65_02_prompt_optimize.py
touch scripts/test_ch65_03_context_trim.py
touch scripts/test_ch65_04_rag_optimize.py
touch scripts/test_ch65_05_parallel_tool.py
touch scripts/test_ch65_06_streaming.py
touch scripts/test_ch65_07_full_performance_flow.py
```

---

## 二十二、定义 Schema
打开：

```text
app/ai_performance/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from time import time
from typing import Any


class OptimizationDecision(str, Enum):
    KEEP = "keep"
    TRIM = "trim"
    COMPRESS = "compress"
    CACHE_HIT = "cache_hit"
    CACHE_MISS = "cache_miss"
    PARALLEL = "parallel"
    ASYNC_TASK = "async_task"
    DEGRADED = "degraded"


class TaskComplexity(str, Enum):
    SIMPLE = "simple"
    NORMAL = "normal"
    COMPLEX = "complex"
    DEEP = "deep"


@dataclass
class TokenBudget:
    total_budget: int
    system_prompt_budget: int
    history_budget: int
    rag_budget: int
    tool_result_budget: int
    memory_budget: int
    output_reserved: int


@dataclass
class TokenBudgetUsage:
    system_prompt_tokens: int
    history_tokens: int
    rag_tokens: int
    tool_result_tokens: int
    memory_tokens: int
    output_reserved: int
    total_used: int
    over_budget: bool


@dataclass
class PromptOptimizeResult:
    original_prompt: str
    optimized_prompt: str
    original_tokens: int
    optimized_tokens: int
    saved_tokens: int
    decision: OptimizationDecision
    notes: list[str] = field(default_factory=list)


@dataclass
class ContextItem:
    item_id: str
    kind: str
    content: str
    priority: int = 1
    tokens: int = 0
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class ContextOptimizeResult:
    kept_items: list[ContextItem]
    dropped_items: list[ContextItem]
    total_tokens: int
    budget: int
    decision: OptimizationDecision


@dataclass
class CacheEntry:
    key: str
    value: Any
    created_at: float = field(default_factory=time)
    ttl_seconds: int = 300
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class CacheResult:
    decision: OptimizationDecision
    key: str
    value: Any | None = None
    reason: str = ""


@dataclass
class RAGOptimizePlan:
    query: str
    need_query_rewrite: bool
    top_k: int
    rerank_top_n: int
    use_exact_match: bool
    use_cache: bool
    context_budget: int
    notes: list[str] = field(default_factory=list)


@dataclass
class ToolExecutionResult:
    tool_name: str
    success: bool
    latency_ms: int
    result: dict[str, Any]
    error_message: str | None = None


@dataclass
class StreamingEvent:
    event: str
    data: dict[str, Any]


@dataclass
class PerformanceMetric:
    name: str
    value: float
    tags: dict[str, str] = field(default_factory=dict)


@dataclass
class PerformanceRunResult:
    user_input: str
    complexity: TaskComplexity
    token_budget: TokenBudget
    prompt_result: PromptOptimizeResult
    context_result: ContextOptimizeResult
    rag_plan: RAGOptimizePlan
    tool_results: list[ToolExecutionResult]
    streaming_events: list[StreamingEvent]
    metrics: list[PerformanceMetric]
    final_answer: str
    trace: list[str]
```

---

## 二十三、Token 估算与预算
打开：

```text
app/ai_performance/token_budget.py
```

写入：

```python
from app.ai_performance.schemas import (
    TokenBudget,
    TokenBudgetUsage,
)


class SimpleTokenEstimator:
    def estimate(
        self,
        text: str,
    ) -> int:
        if not text:
            return 0

        chinese = sum(
            1 for char in text
            if "\u4e00" <= char <= "\u9fff"
        )
        other = len(text) - chinese

        return chinese + max(1, other // 4)


class TokenBudgetManager:
    def __init__(self):
        self.estimator = SimpleTokenEstimator()

    def default_budget(
        self,
        model_context_window: int = 16000,
    ) -> TokenBudget:
        return TokenBudget(
            total_budget=model_context_window,
            system_prompt_budget=1500,
            history_budget=2500,
            rag_budget=5000,
            tool_result_budget=2000,
            memory_budget=1000,
            output_reserved=4000,
        )

    def calculate_usage(
        self,
        budget: TokenBudget,
        system_prompt: str,
        history: list[str],
        rag_context: list[str],
        tool_results: list[str],
        memory: list[str],
    ) -> TokenBudgetUsage:
        system_tokens = self.estimator.estimate(system_prompt)
        history_tokens = sum(
            self.estimator.estimate(item)
            for item in history
        )
        rag_tokens = sum(
            self.estimator.estimate(item)
            for item in rag_context
        )
        tool_tokens = sum(
            self.estimator.estimate(item)
            for item in tool_results
        )
        memory_tokens = sum(
            self.estimator.estimate(item)
            for item in memory
        )

        total_used = (
            system_tokens
            + history_tokens
            + rag_tokens
            + tool_tokens
            + memory_tokens
            + budget.output_reserved
        )

        return TokenBudgetUsage(
            system_prompt_tokens=system_tokens,
            history_tokens=history_tokens,
            rag_tokens=rag_tokens,
            tool_result_tokens=tool_tokens,
            memory_tokens=memory_tokens,
            output_reserved=budget.output_reserved,
            total_used=total_used,
            over_budget=total_used > budget.total_budget,
        )


token_budget_manager = TokenBudgetManager()
token_estimator = token_budget_manager.estimator
```

---

## 二十四、Prompt Optimizer
打开：

```text
app/ai_performance/prompt_optimizer.py
```

写入：

```python
from app.ai_performance.schemas import (
    OptimizationDecision,
    PromptOptimizeResult,
)
from app.ai_performance.token_budget import token_estimator


class PromptOptimizer:
    def optimize_system_prompt(
        self,
        prompt: str,
    ) -> PromptOptimizeResult:
        original_tokens = token_estimator.estimate(prompt)
        notes: list[str] = []

        optimized = prompt

        duplicate_phrases = [
            "请严格遵守以上规则。",
            "不要输出无关内容。",
            "请保持专业。",
        ]

        for phrase in duplicate_phrases:
            count = optimized.count(phrase)
            if count > 1:
                optimized = optimized.replace(phrase, "", count - 1)
                notes.append(f"删除重复规则：{phrase}")

        replacements = {
            "你是一个非常专业、非常严谨、非常擅长企业级业务分析的人工智能助手": "你是企业级 AI 助手",
            "请你在回答问题的时候一定要注意": "注意",
            "如果用户提出的问题涉及到": "若涉及",
            "请不要输出任何和问题无关的内容": "不要输出无关内容",
        }

        for old, new in replacements.items():
            if old in optimized:
                optimized = optimized.replace(old, new)
                notes.append(f"压缩表达：{old} -> {new}")

        lines = [
            line.strip()
            for line in optimized.splitlines()
            if line.strip()
        ]

        optimized = "\n".join(lines)

        optimized_tokens = token_estimator.estimate(optimized)
        saved = max(0, original_tokens - optimized_tokens)

        decision = (
            OptimizationDecision.COMPRESS
            if saved > 0
            else OptimizationDecision.KEEP
        )

        return PromptOptimizeResult(
            original_prompt=prompt,
            optimized_prompt=optimized,
            original_tokens=original_tokens,
            optimized_tokens=optimized_tokens,
            saved_tokens=saved,
            decision=decision,
            notes=notes,
        )


prompt_optimizer = PromptOptimizer()
```

---

## 二十五、Context Optimizer
打开：

```text
app/ai_performance/context_optimizer.py
```

写入：

```python
from app.ai_performance.schemas import (
    ContextItem,
    ContextOptimizeResult,
    OptimizationDecision,
)
from app.ai_performance.token_budget import token_estimator


class ContextOptimizer:
    def trim_by_budget(
        self,
        items: list[ContextItem],
        budget: int,
    ) -> ContextOptimizeResult:
        enriched: list[ContextItem] = []

        for item in items:
            item.tokens = token_estimator.estimate(item.content)
            enriched.append(item)

        # 优先级越高越保留，同优先级下短内容优先。
        sorted_items = sorted(
            enriched,
            key=lambda item: (-item.priority, item.tokens),
        )

        kept: list[ContextItem] = []
        dropped: list[ContextItem] = []
        total = 0

        for item in sorted_items:
            if total + item.tokens <= budget:
                kept.append(item)
                total += item.tokens
            else:
                dropped.append(item)

        decision = (
            OptimizationDecision.TRIM
            if dropped
            else OptimizationDecision.KEEP
        )

        return ContextOptimizeResult(
            kept_items=kept,
            dropped_items=dropped,
            total_tokens=total,
            budget=budget,
            decision=decision,
        )


context_optimizer = ContextOptimizer()
```

---

## 二十六、内存缓存
打开：

```text
app/ai_performance/cache.py
```

写入：

```python
import hashlib
from time import time

from app.ai_performance.schemas import (
    CacheEntry,
    CacheResult,
    OptimizationDecision,
)


class InMemoryAICache:
    def __init__(self):
        self.store: dict[str, CacheEntry] = {}

    def build_key(
        self,
        tenant_id: str,
        user_scope: str,
        agent_id: str,
        prompt_version: str,
        query: str,
    ) -> str:
        raw = "|".join([
            tenant_id,
            user_scope,
            agent_id,
            prompt_version,
            query.strip().lower(),
        ])

        digest = hashlib.sha256(
            raw.encode("utf-8")
        ).hexdigest()[:24]

        return f"ai_cache:{digest}"

    def get(
        self,
        key: str,
    ) -> CacheResult:
        entry = self.store.get(key)

        if not entry:
            return CacheResult(
                decision=OptimizationDecision.CACHE_MISS,
                key=key,
                reason="缓存不存在。",
            )

        if time() - entry.created_at > entry.ttl_seconds:
            self.store.pop(key, None)
            return CacheResult(
                decision=OptimizationDecision.CACHE_MISS,
                key=key,
                reason="缓存已过期。",
            )

        return CacheResult(
            decision=OptimizationDecision.CACHE_HIT,
            key=key,
            value=entry.value,
            reason="缓存命中。",
        )

    def set(
        self,
        key: str,
        value,
        ttl_seconds: int = 300,
        metadata: dict | None = None,
    ) -> CacheEntry:
        entry = CacheEntry(
            key=key,
            value=value,
            ttl_seconds=ttl_seconds,
            metadata=metadata or {},
        )

        self.store[key] = entry

        return entry


ai_cache = InMemoryAICache()
```

---

## 二十七、RAG Optimizer
打开：

```text
app/ai_performance/rag_optimizer.py
```

写入：

```python
from app.ai_performance.schemas import (
    RAGOptimizePlan,
    TaskComplexity,
)


class RAGOptimizer:
    def classify_complexity(
        self,
        user_input: str,
    ) -> TaskComplexity:
        if any(word in user_input for word in ["深度研究", "完整报告", "竞品分析", "多维度"]):
            return TaskComplexity.DEEP

        if any(word in user_input for word in ["分析", "方案", "总结", "对比"]):
            return TaskComplexity.COMPLEX

        if len(user_input) > 80:
            return TaskComplexity.NORMAL

        return TaskComplexity.SIMPLE

    def create_plan(
        self,
        query: str,
    ) -> RAGOptimizePlan:
        complexity = self.classify_complexity(query)
        notes: list[str] = []

        if complexity == TaskComplexity.SIMPLE:
            notes.append("简单问题：优先 exact match，减少 query rewrite 和 rerank。")
            return RAGOptimizePlan(
                query=query,
                need_query_rewrite=False,
                top_k=3,
                rerank_top_n=0,
                use_exact_match=True,
                use_cache=True,
                context_budget=1200,
                notes=notes,
            )

        if complexity == TaskComplexity.NORMAL:
            notes.append("普通问题：使用较小 top_k，必要时 rerank。")
            return RAGOptimizePlan(
                query=query,
                need_query_rewrite=False,
                top_k=5,
                rerank_top_n=5,
                use_exact_match=False,
                use_cache=True,
                context_budget=2500,
                notes=notes,
            )

        if complexity == TaskComplexity.COMPLEX:
            notes.append("复杂问题：启用 query rewrite 和 rerank。")
            return RAGOptimizePlan(
                query=query,
                need_query_rewrite=True,
                top_k=10,
                rerank_top_n=10,
                use_exact_match=False,
                use_cache=True,
                context_budget=5000,
                notes=notes,
            )

        notes.append("深度任务：允许更大 top_k，但建议异步执行。")
        return RAGOptimizePlan(
            query=query,
            need_query_rewrite=True,
            top_k=20,
            rerank_top_n=20,
            use_exact_match=False,
            use_cache=True,
            context_budget=8000,
            notes=notes,
        )


rag_optimizer = RAGOptimizer()
```

---

## 二十八、Parallel Tool Executor
打开：

```text
app/ai_performance/parallel_executor.py
```

写入：

```python
import asyncio
import time

from app.ai_performance.schemas import ToolExecutionResult


async def mock_query_order() -> ToolExecutionResult:
    start = time.time()
    await asyncio.sleep(0.2)

    return ToolExecutionResult(
        tool_name="query_order",
        success=True,
        latency_ms=int((time.time() - start) * 1000),
        result={
            "order_id": "10001",
            "status": "未发货",
        },
    )


async def mock_query_logistics() -> ToolExecutionResult:
    start = time.time()
    await asyncio.sleep(0.3)

    return ToolExecutionResult(
        tool_name="query_logistics",
        success=True,
        latency_ms=int((time.time() - start) * 1000),
        result={
            "order_id": "10001",
            "logistics_status": "暂无物流信息",
        },
    )


async def mock_query_customer_profile() -> ToolExecutionResult:
    start = time.time()
    await asyncio.sleep(0.25)

    return ToolExecutionResult(
        tool_name="query_customer_profile",
        success=True,
        latency_ms=int((time.time() - start) * 1000),
        result={
            "customer_level": "VIP",
        },
    )


class ParallelToolExecutor:
    async def run_serial(self) -> tuple[list[ToolExecutionResult], int]:
        start = time.time()

        results = [
            await mock_query_order(),
            await mock_query_logistics(),
            await mock_query_customer_profile(),
        ]

        latency_ms = int((time.time() - start) * 1000)

        return results, latency_ms

    async def run_parallel(self) -> tuple[list[ToolExecutionResult], int]:
        start = time.time()

        results = await asyncio.gather(
            mock_query_order(),
            mock_query_logistics(),
            mock_query_customer_profile(),
        )

        latency_ms = int((time.time() - start) * 1000)

        return list(results), latency_ms


parallel_tool_executor = ParallelToolExecutor()
```

---

## 二十九、Streaming 模拟器
打开：

```text
app/ai_performance/streaming.py
```

写入：

```python
import asyncio

from app.ai_performance.schemas import StreamingEvent


class StreamingSimulator:
    async def stream_answer(
        self,
        answer: str,
        chunk_size: int = 8,
        delay_seconds: float = 0.02,
    ):
        yield StreamingEvent(
            event="run.started",
            data={
                "message": "任务已开始。",
            },
        )

        yield StreamingEvent(
            event="agent.step",
            data={
                "message": "正在分析问题。",
            },
        )

        for index in range(0, len(answer), chunk_size):
            await asyncio.sleep(delay_seconds)
            yield StreamingEvent(
                event="message.delta",
                data={
                    "delta": answer[index:index + chunk_size],
                },
            )

        yield StreamingEvent(
            event="run.finished",
            data={
                "message": "任务完成。",
            },
        )

    async def collect_events(
        self,
        answer: str,
    ) -> list[StreamingEvent]:
        events: list[StreamingEvent] = []

        async for event in self.stream_answer(answer):
            events.append(event)

        return events


streaming_simulator = StreamingSimulator()
```

---

## 三十、Performance Profiler
打开：

```text
app/ai_performance/performance_profiler.py
```

写入：

```python
from contextlib import contextmanager
from time import time

from app.ai_performance.schemas import PerformanceMetric


class PerformanceProfiler:
    def __init__(self):
        self.metrics: list[PerformanceMetric] = []

    @contextmanager
    def measure(
        self,
        name: str,
        tags: dict[str, str] | None = None,
    ):
        start = time()

        try:
            yield
        finally:
            duration_ms = int(
                (time() - start) * 1000
            )
            self.metrics.append(
                PerformanceMetric(
                    name=name,
                    value=duration_ms,
                    tags=tags or {},
                )
            )

    def record(
        self,
        name: str,
        value: float,
        tags: dict[str, str] | None = None,
    ) -> None:
        self.metrics.append(
            PerformanceMetric(
                name=name,
                value=value,
                tags=tags or {},
            )
        )

    def list_metrics(self) -> list[PerformanceMetric]:
        return self.metrics

    def clear(self) -> None:
        self.metrics.clear()


performance_profiler = PerformanceProfiler()
```

---

## 三十一、封装 Service
打开：

```text
app/ai_performance/service.py
```

写入：

```python
import asyncio
from dataclasses import asdict

from app.ai_performance.cache import ai_cache
from app.ai_performance.context_optimizer import context_optimizer
from app.ai_performance.parallel_executor import parallel_tool_executor
from app.ai_performance.performance_profiler import performance_profiler
from app.ai_performance.prompt_optimizer import prompt_optimizer
from app.ai_performance.rag_optimizer import rag_optimizer
from app.ai_performance.schemas import (
    ContextItem,
    OptimizationDecision,
    PerformanceMetric,
    PerformanceRunResult,
)
from app.ai_performance.streaming import streaming_simulator
from app.ai_performance.token_budget import token_budget_manager


class AIPerformanceService:
    def token_budget_demo(self) -> dict:
        budget = token_budget_manager.default_budget()

        usage = token_budget_manager.calculate_usage(
            budget=budget,
            system_prompt="你是企业客服 Agent，负责回答订单、物流和售后问题。",
            history=["用户：订单可以退款吗？", "助手：未发货订单可以申请退款。"] * 20,
            rag_context=["退款规则：未发货订单可退款，已发货订单走售后。"] * 10,
            tool_results=["订单状态：未发货。"],
            memory=["用户偏好：回答要简洁。"],
        )

        return {
            "budget": asdict(budget),
            "usage": asdict(usage),
        }

    def optimize_prompt(
        self,
        prompt: str,
    ) -> dict:
        return asdict(
            prompt_optimizer.optimize_system_prompt(prompt)
        )

    def trim_context_demo(self) -> dict:
        items = [
            ContextItem(
                item_id="system",
                kind="system",
                content="你是企业客服 Agent。",
                priority=10,
            ),
            ContextItem(
                item_id="rag_001",
                kind="rag",
                content="退款规则：未发货订单可以申请退款。",
                priority=8,
            ),
            ContextItem(
                item_id="rag_002",
                kind="rag",
                content="物流规则：超过 7 天未更新可申请人工排查。" * 80,
                priority=5,
            ),
            ContextItem(
                item_id="history_001",
                kind="history",
                content="用户历史对话：" + "历史消息。" * 200,
                priority=2,
            ),
            ContextItem(
                item_id="tool_001",
                kind="tool_result",
                content="订单 10001 当前状态：未发货。",
                priority=9,
            ),
        ]

        result = context_optimizer.trim_by_budget(
            items=items,
            budget=800,
        )

        return asdict(result)

    def rag_plan(
        self,
        query: str,
    ) -> dict:
        return asdict(
            rag_optimizer.create_plan(query)
        )

    async def parallel_tool_demo(self) -> dict:
        serial_results, serial_latency = await parallel_tool_executor.run_serial()
        parallel_results, parallel_latency = await parallel_tool_executor.run_parallel()

        return {
            "serial_latency_ms": serial_latency,
            "parallel_latency_ms": parallel_latency,
            "saved_latency_ms": serial_latency - parallel_latency,
            "serial_results": [
                asdict(item)
                for item in serial_results
            ],
            "parallel_results": [
                asdict(item)
                for item in parallel_results
            ],
        }

    async def streaming_demo(self) -> dict:
        answer = "根据订单状态和退款规则，订单 10001 当前未发货，可以申请退款。"

        events = await streaming_simulator.collect_events(answer)

        return {
            "events": [
                asdict(event)
                for event in events
            ],
            "event_count": len(events),
        }

    async def run_full_performance_flow(
        self,
        user_input: str,
    ) -> dict:
        performance_profiler.clear()
        trace: list[str] = []

        complexity = rag_optimizer.classify_complexity(user_input)
        trace.append(f"任务复杂度：{complexity.value}")

        with performance_profiler.measure("prompt.optimize"):
            prompt_result = prompt_optimizer.optimize_system_prompt(
                """
你是一个非常专业、非常严谨、非常擅长企业级业务分析的人工智能助手。
请不要输出任何和问题无关的内容。
请严格遵守以上规则。
请保持专业。
请严格遵守以上规则。
请保持专业。
"""
            )
        trace.append(f"Prompt 优化节省 tokens：{prompt_result.saved_tokens}")

        budget = token_budget_manager.default_budget()

        context_result = context_optimizer.trim_by_budget(
            items=[
                ContextItem(
                    item_id="system",
                    kind="system",
                    content=prompt_result.optimized_prompt,
                    priority=10,
                ),
                ContextItem(
                    item_id="rag_refund",
                    kind="rag",
                    content="未发货订单可以申请退款，已发货订单需要走售后流程。",
                    priority=9,
                ),
                ContextItem(
                    item_id="history",
                    kind="history",
                    content="用户历史对话：" + "历史消息。" * 300,
                    priority=2,
                ),
                ContextItem(
                    item_id="tool_order",
                    kind="tool_result",
                    content="订单 10001 当前状态：未发货。",
                    priority=9,
                ),
            ],
            budget=budget.history_budget + budget.rag_budget,
        )
        trace.append(
            f"Context 裁剪：保留 {len(context_result.kept_items)}，丢弃 {len(context_result.dropped_items)}"
        )

        rag_plan = rag_optimizer.create_plan(user_input)
        trace.append(
            f"RAG 计划：top_k={rag_plan.top_k}, rerank_top_n={rag_plan.rerank_top_n}"
        )

        cache_key = ai_cache.build_key(
            tenant_id="tenant_001",
            user_scope="role:customer_service",
            agent_id="customer_service_agent",
            prompt_version="prompt_v1",
            query=user_input,
        )

        cache_result = ai_cache.get(cache_key)
        trace.append(f"缓存检查：{cache_result.decision.value}")

        if cache_result.decision == OptimizationDecision.CACHE_HIT:
            final_answer = cache_result.value
            tool_results = []
        else:
            with performance_profiler.measure("tool.parallel"):
                tool_results, _ = await parallel_tool_executor.run_parallel()

            final_answer = (
                "根据订单状态和退款规则，订单 10001 当前未发货，可以申请退款。"
            )

            ai_cache.set(
                key=cache_key,
                value=final_answer,
                ttl_seconds=120,
                metadata={
                    "tenant_id": "tenant_001",
                    "agent_id": "customer_service_agent",
                },
            )

        events = await streaming_simulator.collect_events(final_answer)
        trace.append(f"Streaming 事件数量：{len(events)}")

        metrics = performance_profiler.list_metrics()
        metrics.append(
            PerformanceMetric(
                name="stream.event_count",
                value=len(events),
            )
        )
        metrics.append(
            PerformanceMetric(
                name="context.total_tokens",
                value=context_result.total_tokens,
            )
        )

        result = PerformanceRunResult(
            user_input=user_input,
            complexity=complexity,
            token_budget=budget,
            prompt_result=prompt_result,
            context_result=context_result,
            rag_plan=rag_plan,
            tool_results=tool_results,
            streaming_events=events,
            metrics=metrics,
            final_answer=final_answer,
            trace=trace,
        )

        return asdict(result)


ai_performance_service = AIPerformanceService()
```

---

## 三十二、Demo 01：Token Budget
打开：

```text
app/ai_performance/demo_01_token_budget.py
```

写入：

```python
from app.ai_performance.service import ai_performance_service


def main():
    result = ai_performance_service.token_budget_demo()

    print(result)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch65_01_token_budget.py
```

写入：

```python
from app.ai_performance.demo_01_token_budget import main


if __name__ == "__main__":
    main()
```

---

## 三十三、Demo 02：Prompt Optimize
打开：

```text
app/ai_performance/demo_02_prompt_optimize.py
```

写入：

```python
from app.ai_performance.service import ai_performance_service


def main():
    prompt = """
你是一个非常专业、非常严谨、非常擅长企业级业务分析的人工智能助手。
请你在回答问题的时候一定要注意，不要输出任何和问题无关的内容。
请严格遵守以上规则。
请保持专业。
请严格遵守以上规则。
请保持专业。
"""

    result = ai_performance_service.optimize_prompt(prompt)

    print(result)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch65_02_prompt_optimize.py
```

写入：

```python
from app.ai_performance.demo_02_prompt_optimize import main


if __name__ == "__main__":
    main()
```

---

## 三十四、Demo 03：Context Trim
打开：

```text
app/ai_performance/demo_03_context_trim.py
```

写入：

```python
from app.ai_performance.service import ai_performance_service


def main():
    result = ai_performance_service.trim_context_demo()

    print("decision:", result["decision"])
    print("total_tokens:", result["total_tokens"])
    print("kept:")
    for item in result["kept_items"]:
        print("-", item["item_id"], item["kind"], item["tokens"])

    print("dropped:")
    for item in result["dropped_items"]:
        print("-", item["item_id"], item["kind"], item["tokens"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch65_03_context_trim.py
```

写入：

```python
from app.ai_performance.demo_03_context_trim import main


if __name__ == "__main__":
    main()
```

---

## 三十五、Demo 04：RAG Optimize
打开：

```text
app/ai_performance/demo_04_rag_optimize.py
```

写入：

```python
from app.ai_performance.service import ai_performance_service


def main():
    cases = [
        "订单可以退款吗？",
        "帮我分析客服知识库里关于退款政策的主要差异。",
        "深度研究：请对比多个竞品的企业 AI Agent 平台能力，并输出完整报告。",
    ]

    for case in cases:
        print("query:", case)
        print(ai_performance_service.rag_plan(case))
        print("=" * 100)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch65_04_rag_optimize.py
```

写入：

```python
from app.ai_performance.demo_04_rag_optimize import main


if __name__ == "__main__":
    main()
```

---

## 三十六、Demo 05：Parallel Tool
打开：

```text
app/ai_performance/demo_05_parallel_tool.py
```

写入：

```python
import asyncio

from app.ai_performance.service import ai_performance_service


async def async_main():
    result = await ai_performance_service.parallel_tool_demo()

    print(result)


def main():
    asyncio.run(async_main())


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch65_05_parallel_tool.py
```

写入：

```python
from app.ai_performance.demo_05_parallel_tool import main


if __name__ == "__main__":
    main()
```

---

## 三十七、Demo 06：Streaming
打开：

```text
app/ai_performance/demo_06_streaming.py
```

写入：

```python
import asyncio

from app.ai_performance.service import ai_performance_service


async def async_main():
    result = await ai_performance_service.streaming_demo()

    for event in result["events"]:
        print(event)


def main():
    asyncio.run(async_main())


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch65_06_streaming.py
```

写入：

```python
from app.ai_performance.demo_06_streaming import main


if __name__ == "__main__":
    main()
```

---

## 三十八、Demo 07：完整性能优化链路
打开：

```text
app/ai_performance/demo_07_full_performance_flow.py
```

写入：

```python
import asyncio

from app.ai_performance.service import ai_performance_service


async def async_main():
    result = await ai_performance_service.run_full_performance_flow(
        user_input="帮我查询订单 10001 是否可以退款，并给出简洁说明。"
    )

    print("final_answer:")
    print(result["final_answer"])

    print("=" * 100)
    print("trace:")
    for item in result["trace"]:
        print("-", item)

    print("=" * 100)
    print("rag_plan:")
    print(result["rag_plan"])

    print("=" * 100)
    print("metrics:")
    for metric in result["metrics"]:
        print(metric)


def main():
    asyncio.run(async_main())


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch65_07_full_performance_flow.py
```

写入：

```python
from app.ai_performance.demo_07_full_performance_flow import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_ch65_07_full_performance_flow.py
```

---

## 三十九、FastAPI Router
打开：

```text
app/api/v1/ai_performance.py
```

写入：

```python
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.ai_performance.service import ai_performance_service
from app.schemas.response import ApiResponse


router = APIRouter()


class PromptOptimizeApiRequest(BaseModel):
    prompt: str = Field(..., min_length=1)


class RAGPlanApiRequest(BaseModel):
    query: str = Field(..., min_length=1)


class FullPerformanceApiRequest(BaseModel):
    user_input: str = Field(..., min_length=1)


@router.get(
    "/ai-performance/token-budget/demo",
    response_model=ApiResponse[dict],
)
async def token_budget_demo() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_performance_service.token_budget_demo()
    )


@router.post(
    "/ai-performance/prompt/optimize",
    response_model=ApiResponse[dict],
)
async def optimize_prompt(
    request: PromptOptimizeApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_performance_service.optimize_prompt(
            request.prompt
        )
    )


@router.get(
    "/ai-performance/context/trim/demo",
    response_model=ApiResponse[dict],
)
async def trim_context_demo() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_performance_service.trim_context_demo()
    )


@router.post(
    "/ai-performance/rag/plan",
    response_model=ApiResponse[dict],
)
async def rag_plan(
    request: RAGPlanApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_performance_service.rag_plan(
            request.query
        )
    )


@router.get(
    "/ai-performance/tool/parallel/demo",
    response_model=ApiResponse[dict],
)
async def parallel_tool_demo() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=await ai_performance_service.parallel_tool_demo()
    )


@router.get(
    "/ai-performance/streaming/demo",
    response_model=ApiResponse[dict],
)
async def streaming_demo() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=await ai_performance_service.streaming_demo()
    )


@router.post(
    "/ai-performance/full-flow",
    response_model=ApiResponse[dict],
)
async def full_flow(
    request: FullPerformanceApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=await ai_performance_service.run_full_performance_flow(
            user_input=request.user_input
        )
    )
```

---

## 四十、注册 Router
打开：

```text
app/api/v1/api.py
```

增加：

```python
from app.api.v1.ai_performance import router as ai_performance_router
```

注册：

```python
api_router.include_router(
    ai_performance_router,
    tags=["AI Performance"],
)
```

---

## 四十一、测试 FastAPI 接口
启动：

```bash
uv run uvicorn app.main:app --reload
```

测试 Token Budget：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/ai-performance/token-budget/demo"
```

测试 Prompt 优化：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/ai-performance/prompt/optimize" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "你是一个非常专业、非常严谨、非常擅长企业级业务分析的人工智能助手。请严格遵守以上规则。请严格遵守以上规则。请保持专业。请保持专业。"
  }'
```

测试 RAG Plan：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/ai-performance/rag/plan" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "深度研究：请对比多个竞品的企业 AI Agent 平台能力，并输出完整报告。"
  }'
```

测试完整流程：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/ai-performance/full-flow" \
  -H "Content-Type: application/json" \
  -d '{
    "user_input": "帮我查询订单 10001 是否可以退款，并给出简洁说明。"
  }'
```

---

## 四十二、生产环境性能优化清单
### 1. 模型层
```text
1. 按任务路由模型
2. 简单任务用轻量模型
3. 控制 max output tokens
4. 使用 streaming
5. 利用 prompt caching
6. 避免不必要 reasoning
```

---

### 2. Prompt 层
```text
1. 压缩 System Prompt
2. 按 Agent 加载 Prompt
3. 按工具动态加载 Tool Schema
4. 固定长前缀
5. 动态内容后置
6. 删除重复规则
```

---

### 3. Context 层
```text
1. Token Budget
2. 历史消息摘要
3. RAG Context 限制
4. Tool Result 摘要
5. Memory 摘要
6. 输出预留 tokens
```

---

### 4. RAG 层
```text
1. Query Embedding 缓存
2. 高频问题 FAQ 缓存
3. top_k 动态调整
4. Rerank 条件触发
5. Hybrid Search 分层
6. Chunk 权限过滤下推
7. Context Compression
```

---

### 5. Tool / MCP 层
```text
1. 独立工具并行调用
2. timeout
3. retry with backoff
4. circuit breaker
5. 结果缓存
6. MCP Server 健康检查
7. 高风险工具异步审批
```

---

### 6. Runtime 层
```text
1. max_steps
2. max_tool_calls
3. max_retries
4. max_workers
5. per_run_budget
6. 长任务异步
7. checkpoint resume
```

---

### 7. 前端层
```text
1. SSE 增量渲染
2. token buffer
3. 50ms flush
4. Markdown 分块
5. 代码块延迟高亮
6. 消息虚拟列表
7. 大答案折叠
8. Trace Timeline 异步加载
```

---

## 四十三、生产环境 Redis 缓存设计
缓存 Key：

```text
ai:cache:{tenant_id}:{agent_id}:{permission_scope}:{prompt_version}:{query_hash}
```

缓存 Value：

```json
{
  "answer": "...",
  "sources": [],
  "model": "fast-model",
  "prompt_version": "v1",
  "created_at": 1234567890
}
```

注意：

```text
1. 必须包含 tenant_id
2. 必须包含权限范围
3. 必须设置 TTL
4. 敏感数据不要长时间缓存
5. 工具写操作不要缓存
6. 强实时数据短 TTL
```

---

## 四十四、生产环境异步任务设计
任务表：

```sql
CREATE TABLE ai_async_tasks (
    id BIGSERIAL PRIMARY KEY,
    task_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    agent_id VARCHAR(128) NOT NULL,
    task_type VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL,
    progress INT DEFAULT 0,
    input JSONB,
    result JSONB,
    error_message TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

适合：

```text
Deep Research
批量文档解析
批量 Embedding
数据分析报告
复杂 Multi-Agent
```

---

## 四十五、性能可观测指标
必须记录：

```text
ttft_ms
total_latency_ms
llm_latency_ms
rag_latency_ms
tool_latency_ms
mcp_latency_ms
frontend_render_latency_ms
input_tokens
output_tokens
context_tokens
cache_hit_rate
rag_top_k
rerank_latency_ms
tool_parallel_saved_ms
```

---

## 四十六、线上慢请求排查
### 场景一：首 Token 慢
排查：

```text
1. API 是否很晚才返回 SSE
2. RAG 是否在首 token 前执行太久
3. Tool 是否串行阻塞
4. LLM 是否模型过重
5. Prompt 是否过长
6. 是否没有发送 run.started 事件
```

优化：

```text
1. 先返回 run.started
2. 长任务先 preamble
3. RAG / Tool 事件流式输出
4. 简化模型
5. 缩短 Prompt
```

---

### 场景二：总耗时长
排查：

```text
1. 找最长 span
2. 看 LLM output_tokens
3. 看 RAG top_k 和 rerank
4. 看 Tool / MCP 调用是否串行
5. 看 Multi-Agent step 是否过多
```

---

### 场景三：成本高
排查：

```text
1. output_tokens 是否过高
2. RAG context_tokens 是否过高
3. 是否所有任务都用高级模型
4. 是否 Agent 循环
5. 是否 Multi-Agent 过度拆分
6. 是否缓存命中率太低
```

---

### 场景四：前端卡
排查：

```text
1. 是否每个 token 都 setState
2. Markdown 是否全量重渲染
3. 代码高亮是否每次执行
4. 消息列表是否过长
5. Trace 面板是否一次渲染大量 JSON
```

---

## 四十七、前端优化代码示例：Token Buffer
```tsx
import { useRef, useState } from 'react'

export function useBufferedAnswer() {
  const [answer, setAnswer] = useState('')
  const bufferRef = useRef('')
  const timerRef = useRef<number | null>(null)

  function appendToken(token: string) {
    bufferRef.current += token

    if (timerRef.current) {
      return
    }

    timerRef.current = window.setTimeout(() => {
      setAnswer((prev) => prev + bufferRef.current)
      bufferRef.current = ''
      timerRef.current = null
    }, 50)
  }

  function flush() {
    if (bufferRef.current) {
      setAnswer((prev) => prev + bufferRef.current)
      bufferRef.current = ''
    }

    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  return {
    answer,
    appendToken,
    flush,
  }
}
```

---

## 四十八、前端优化代码示例：SSE 消费
```tsx
async function startChat(message: string, appendToken: (token: string) => void) {
  const response = await fetch('/api/v1/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message,
    }),
  })

  if (!response.body) {
    throw new Error('当前浏览器不支持流式响应')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8')

  while (true) {
    const { done, value } = await reader.read()

    if (done) {
      break
    }

    const chunk = decoder.decode(value, {
      stream: true,
    })

    appendToken(chunk)
  }
}
```

---

## 四十九、项目难点一：首 Token 延迟
面试可以这样讲：

```text
AI 应用的性能优化不只是总耗时，首 Token 延迟更影响用户体感。

我会让后端尽快建立 SSE 连接，并先发送 run.started、agent.step 这类事件。对于 RAG 或 Tool 比较慢的任务，不是等所有步骤结束再返回，而是把“正在检索知识库”“正在调用订单工具”等过程事件实时推给前端。

这样即使完整答案需要几秒，用户也能马上看到系统在执行。
```

---

## 五十、项目难点二：Token Budget
可以这样讲：

```text
AI 应用性能和成本很大程度取决于上下文长度。

我会给每次请求设计 Token Budget，比如 System Prompt、历史消息、RAG Context、Tool Result、Memory 和输出预留分别有预算。ContextBuilder 会按优先级保留高价值内容，丢弃或摘要低优先级内容，避免把所有历史消息和 Chunk 都塞给模型。
```

---

## 五十一、项目难点三：RAG 性能
可以这样讲：

```text
RAG 性能优化主要是避免每个问题都走重流程。

简单问题可以优先 exact match 或 FAQ 缓存，不一定 query rewrite 和 rerank。复杂问题再启用 query rewrite、hybrid search 和 rerank。top_k 也要动态调整，不能固定很大。最终 ContextBuilder 还要按 token budget 控制进入模型的 Chunk 数量。
```

---

## 五十二、项目难点四：Tool / MCP 并行
可以这样讲：

```text
Tool 和 MCP 调用要判断依赖关系。

如果多个工具互相独立，比如订单状态、物流状态、用户画像，就可以用 asyncio.gather 并行调用。如果后一步依赖前一步结果，比如先查订单再根据订单判断是否退款，那就必须串行。

我会在 Planner 或 Tool Router 里标记 tool dependency，再决定串行还是并行。
```

---

## 五十三、项目难点五：前端增量渲染
可以这样讲：

```text
AI 前端性能优化很关键，尤其是流式输出。

如果每个 token 都 setState，并且每次都全量 Markdown 渲染，大答案会明显卡顿。我会做 token buffer，比如每 50ms flush 一次；Markdown 按段落或块级内容渲染；代码块等到完整后再高亮；长对话列表用虚拟滚动。这样能明显提升大答案渲染流畅度。
```

---

## 五十四、简历亮点怎么写
```text
AI 应用性能优化：
负责企业级 AI Agent 平台性能优化方案设计与落地，围绕首 Token 延迟、总响应耗时、Token 成本、RAG 检索耗时、Tool / MCP 调用耗时和前端渲染性能进行系统优化。

在后端侧，设计模型路由、Prompt 压缩、Token Budget、Context 裁剪、RAG 动态 top_k、Embedding 批处理、Rerank 条件触发、Tool / MCP 并行调用、Redis 缓存和异步任务机制。通过 max_steps、max_tool_calls、max_retries、per_run_budget 等参数控制 Agent 执行步数，避免 Agent 循环和 Multi-Agent 过度拆分导致延迟和成本上升。

在前端侧，基于 SSE 实现流式输出和 Agent 执行事件展示，设计 token buffer、50ms flush、Markdown 分块渲染、代码块延迟高亮和消息虚拟列表，避免大答案全量重渲染造成页面卡顿。结合 Trace 指标记录 ttft_ms、llm_latency_ms、rag_latency_ms、tool_latency_ms、mcp_latency_ms、context_tokens 和 cache_hit_rate，支持线上慢请求定位。
```

---

## 五十五、面试回答：AI 应用性能优化怎么做
```text
AI 应用性能优化我会分层做。

模型层根据任务复杂度做模型路由，简单任务用轻量模型，复杂任务再用高级模型，同时控制输出长度。Prompt 层做压缩和稳定长前缀，减少重复规则。Context 层做 Token Budget，对历史消息、RAG Context、Tool Result 和 Memory 做裁剪。RAG 层做 query embedding 缓存、动态 top_k、条件 rerank 和 context compression。Tool / MCP 层根据依赖关系并行调用，并设置 timeout、retry 和熔断。前端层用 SSE 流式输出、token buffer、Markdown 分块渲染和虚拟列表优化用户体感。
```

---

## 五十六、面试回答：怎么降低首 Token 延迟
```text
首 Token 延迟主要靠流式输出和前置步骤优化。

我会让后端尽快建立 SSE 连接，先发送 run.started 事件。RAG 和 Tool 执行过程中也通过事件流告诉前端当前进度，比如 rag.started、tool.started。模型生成时用 streaming 返回 message.delta。

同时减少首 token 前必须完成的阻塞步骤，比如简单问题不做 query rewrite，不做 rerank；可以并行的工具提前并行；长任务先输出简短 preamble。
```

---

## 五十七、面试回答：RAG 性能怎么优化
```text
RAG 性能优化主要有几块。

第一，判断问题是否真的需要 RAG，简单 FAQ 可以走缓存或 exact match。第二，动态控制 top_k，简单问题 top_k 小一点，复杂问题再放大。第三，Query Rewrite 和 Rerank 不要每次都用，只在复杂问题上启用。第四，Embedding 和检索结果可以缓存。第五，ContextBuilder 要按 Token Budget 裁剪 Chunk，避免把过多内容塞进模型导致延迟和成本上升。
```

---

## 五十八、面试回答：Tool / MCP 怎么优化
```text
Tool 和 MCP 优化要先判断依赖关系。

没有依赖的工具可以并行调用，比如订单状态、物流状态、用户画像可以一起查。存在依赖的工具必须串行，比如先查订单再判断是否可退款。

另外，每个 Tool 和 MCP Server 都要设置 timeout、retry、circuit breaker 和最大调用次数。对于强实时但慢的工具，可以前端展示进度；对于长任务，可以异步执行。
```

---

## 五十九、面试回答：前端流式渲染怎么优化
```text
前端不能每个 token 都 setState，也不能每次都全量 Markdown 渲染。

我会先把 token 放进 buffer，每 50ms 或 requestAnimationFrame 批量 flush 一次。Markdown 按段落分块渲染，代码块完整后再做高亮。历史消息多的时候用虚拟列表。Trace 面板和大 JSON 也要懒加载或折叠展示。

这样可以避免长答案输出时页面卡顿。
```

---

## 六十、常见错误一：所有任务都用大模型

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
所有 Agent、所有任务统一使用最高级模型。
```

正确：

```text
模型路由：简单任务轻量模型，复杂任务高级模型。
```

---

## 六十一、常见错误二：不控制输出长度
错误：

```text
让模型自由发挥，回答越长越好。
```

正确：

```text
限制结构、条数、字数、max output tokens。
```

---

## 六十二、常见错误三：RAG top_k 固定很大
错误：

```text
所有问题 top_k=20，再全部 rerank。
```

正确：

```text
根据任务复杂度动态 top_k，条件触发 rerank。
```

---

## 六十三、常见错误四：工具全部串行

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
查订单 -> 查物流 -> 查用户 -> 查规则，全部串行。
```

正确：

```text
无依赖工具并行，有依赖工具串行。
```

---

## 六十四、常见错误五：前端每 token 渲染
错误：

```text
每收到一个 token 就 setState + 全量 Markdown 渲染。
```

正确：

```text
token buffer + 批量 flush + Markdown 分块 + 虚拟列表。
```

---

## 六十五、本章完整复习
这一章我们完成了：

```text
1. 理解 AI 应用性能优化目标
2. 理解 TTFT 首 Token 延迟
3. 理解总响应时间
4. 理解 LLM / RAG / Tool / MCP / 前端渲染耗时
5. 理解模型选择优化
6. 理解输出长度控制
7. 理解 Streaming 优化
8. 理解 Prompt 压缩
9. 理解 Context 裁剪
10. 理解 Token Budget
11. 理解 RAG 检索性能优化
12. 理解 Embedding 批处理
13. 理解 Rerank 控制
14. 理解 Tool / MCP 并行
15. 理解 Agent Step 控制
16. 理解缓存设计
17. 理解 Prompt Caching
18. 理解异步任务
19. 理解前端流式渲染
20. 定义 TokenBudget
21. 定义 ContextItem
22. 定义 RAGOptimizePlan
23. 定义 ToolExecutionResult
24. 实现 TokenBudgetManager
25. 实现 PromptOptimizer
26. 实现 ContextOptimizer
27. 实现 InMemoryAICache
28. 实现 RAGOptimizer
29. 实现 ParallelToolExecutor
30. 实现 StreamingSimulator
31. 实现 PerformanceProfiler
32. 实现 AIPerformanceService
33. 跑通 Token Budget Demo
34. 跑通 Prompt Optimize Demo
35. 跑通 Context Trim Demo
36. 跑通 RAG Optimize Demo
37. 跑通 Parallel Tool Demo
38. 跑通 Streaming Demo
39. 跑通完整性能优化链路
40. 实现 FastAPI Router
41. 设计生产 Redis 缓存
42. 设计生产异步任务
43. 设计性能可观测指标
44. 设计前端优化方案
45. 准备简历亮点
46. 准备面试话术
47. 总结常见错误
```

---

## 六十六、课后任务一：跑通 Token Budget
要求：

```text
1. 运行 scripts/test_ch65_01_token_budget.py
2. 查看 total_budget
3. 查看 history_tokens
4. 查看 rag_tokens
5. 判断是否 over_budget
```

---

## 六十七、课后任务二：跑通 Prompt Optimize
要求：

```text
1. 运行 scripts/test_ch65_02_prompt_optimize.py
2. 查看 original_tokens
3. 查看 optimized_tokens
4. 查看 saved_tokens
5. 修改重复 Prompt 再测试
```

---

## 六十八、课后任务三：跑通 Context Trim
要求：

```text
1. 运行 scripts/test_ch65_03_context_trim.py
2. 查看 kept_items
3. 查看 dropped_items
4. 调整 priority
5. 调整 budget
```

---

## 六十九、课后任务四：跑通 RAG Optimize
要求：

```text
1. 运行 scripts/test_ch65_04_rag_optimize.py
2. 输入简单问题
3. 输入复杂分析问题
4. 输入深度研究问题
5. 对比 top_k 和 rerank_top_n
```

---

## 七十、课后任务五：跑通 Parallel Tool
要求：

```text
1. 运行 scripts/test_ch65_05_parallel_tool.py
2. 对比 serial_latency_ms
3. 对比 parallel_latency_ms
4. 查看 saved_latency_ms
5. 理解 asyncio.gather 的作用
```

---

## 七十一、课后任务六：跑通 Streaming
要求：

```text
1. 运行 scripts/test_ch65_06_streaming.py
2. 查看 run.started
3. 查看 agent.step
4. 查看 message.delta
5. 查看 run.finished
```

---

## 七十二、课后任务七：跑通完整性能链路
要求：

```text
1. 运行 scripts/test_ch65_07_full_performance_flow.py
2. 查看 trace
3. 查看 rag_plan
4. 查看 metrics
5. 查看 final_answer
```

---

## 七十三、课后任务八：实现真实 SSE
要求：

```bash
1. 使用 FastAPI StreamingResponse
2. 返回 text/event-stream
3. 输出 run.started
4. 输出 message.delta
5. 输出 run.finished
6. 前端 EventSource 或 fetch reader 消费
```

---

## 七十四、课后任务九：实现 Redis 缓存
要求：

```text
1. 接入 Redis
2. 设计包含 tenant_id 的 cache key
3. 缓存 RAG 检索结果
4. 缓存 query embedding
5. 缓存低风险工具结果
6. 设置 TTL
7. 统计 cache_hit_rate
```

---

## 七十五、课后任务十：前端性能优化
要求：

```text
1. 实现 token buffer
2. 每 50ms flush 一次
3. Markdown 分块渲染
4. 代码块结束后再高亮
5. 长消息列表接入虚拟滚动
6. 对比优化前后渲染帧率
```

---

## 七十六、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 65 章我们就讲完了。

==这一章讲的是企业级 AI Agent 平台上线后非常关键的能力：==

## AI 应用性能优化
大家要记住：

```text
AI 应用性能优化，不是只优化接口耗时。
它要同时优化模型、Prompt、Context、RAG、Tool、MCP、Runtime、缓存和前端渲染。
```

核心指标包括：

```text
TTFT 首 Token 延迟
总响应时间
LLM Latency
RAG Latency
Tool / MCP Latency
Token Cost
Frontend Render Latency
Cache Hit Rate
```

本章我们实现了：

```text
TokenBudgetManager
PromptOptimizer
ContextOptimizer
InMemoryAICache
RAGOptimizer
ParallelToolExecutor
StreamingSimulator
PerformanceProfiler
AIPerformanceService
FastAPI Router
```

面试里你可以这样总结：

```text
我做 AI 应用性能优化时，会先从可观测 Trace 定位瓶颈，然后分层优化。模型层做模型路由和输出长度控制；Prompt 层做压缩和稳定长前缀；Context 层做 Token Budget 和历史摘要；RAG 层做动态 top_k、条件 rerank、embedding 缓存和 context 裁剪；Tool / MCP 层根据依赖关系并行调用，并设置 timeout、retry 和熔断；前端层通过 SSE、token buffer、Markdown 分块渲染和虚拟列表优化用户体感。最终目标是降低首 Token 延迟、总耗时和 Token 成本，同时保证回答质量。
```

这就是 AI 应用性能优化的核心。

---

---

> [!success] 一句话带走
> ==性能优化的顺序是：先砍无效上下文，再换模型，最后才考虑加机器。==

> [!quote] 关于本文档
> 由原始讲义 `第 65 章｜AI 应用性能优化.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
