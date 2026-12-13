---
title: "第 64 章｜AI 可观测性"
chapter: "64"
source: "第 64 章｜AI 可观测性.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - 企业级
  - 可观测性
  - trace
---

# 第 64 章｜AI 可观测性

> [!abstract] 本章重点
>
> - ==要回答的不是「慢不慢」，而是「它当时为什么这么干」== — Agent 的决策链必须可回放。
> - ==四类信号：Trace / Span / Event / Metric== — 一次请求的树、树上的步骤、关键事件、聚合指标。
> - ==Agent Trace Tree 覆盖模型、工具、检索各步== — 每个节点记输入、输出、耗时、token。
> - ==普通后端监控看不见提示词和检索结果== — AI 可观测性要把这些上下文一起记下来，同时注意脱敏。

> [!note] 大白话
>
> - **Span**：Trace 里的一个步骤，比如一次模型调用或一次向量检索。

> [!info] 导航与来源
> - 原始讲义：[[第 64 章｜AI 可观测性|打开原始讲义]]
> - [[第 63 章｜AI Agent 安全|上一章｜第 63 章]]
> - [[第 65 章｜AI 应用性能优化|下一章｜第 65 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#AI 可观测性]]
- [[#二、本章一句话结论]]
- [[#三、为什么 AI Agent 更需要可观测]]
- [[#四、AI 可观测性要回答的 10 个问题]]
- [[#五、普通后端可观测 vs AI Agent 可观测]]
- [[#六、AI 可观测性的三类信号]]
- [[#七、核心概念一：Trace]]
- [[#八、核心概念二：Span]]
- [[#九、核心概念三：Event]]
- [[#十、核心概念四：Metric]]
- [[#十一、企业级 Agent Trace Tree]]
- [[#十二、Agent 可观测需要记录哪些字段]]
- [[#十三、LangGraph Streaming 和 Trace]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

上一章我们讲了：

```text
第 63 章｜AI Agent 安全
```

到目前为止，企业级阶段已经讲了：

```text
第 60 章｜企业级 AI Agent 整体架构
第 61 章｜AI 应用权限体系
第 62 章｜AI 应用限流与成本控制
第 63 章｜AI Agent 安全
```

==这一章继续讲企业级 Agent 上线以后必须具备的能力：==

## AI 可观测性
也就是：

```text
Agent 为什么这么回答？
它用了哪个模型？
它消耗了多少 Token？
它检索了哪些文档？
它调用了哪些工具？
工具参数是什么？
MCP 调用了哪个 Server？
哪一步失败了？
为什么慢？
为什么贵？
为什么答错？
```

OpenTelemetry 是一个 vendor-neutral 的开源可观测框架，用于生成、采集和导出 traces、metrics、logs 等遥测数据；企业级 Agent 平台可以用它把普通服务链路和 Agent 执行链路统一到一套观测体系中。

---

## 二、本章一句话结论
一句话：

```text
AI Agent 可观测性，不是只看接口日志，而是要把一次 Agent Run 里的模型调用、RAG 检索、工具调用、MCP 调用、多智能体子任务、Token 成本、延迟、错误和最终答案全部串成一棵可追踪的 Trace Tree。
```

口语化一点：

```text
普通后端接口慢了，我们看日志、看 SQL、看接口耗时。

Agent 慢了、贵了、答错了，光看接口日志没用。

你要知道：
模型调了几次，
每次多少 Token，
RAG 召回了什么，
工具调了什么，
MCP 返回了什么，
哪个 Agent 负责哪一步，
哪一步出错，
最终答案用了哪些依据。
```

---

## 三、为什么 AI Agent 更需要可观测
普通接口：

```text
HTTP Request
 ↓
Service
 ↓
DB / Redis
 ↓
Response
```

AI Agent：

```text
HTTP Request
 ↓
Agent Runtime
 ↓
LLM
 ↓
RAG
 ↓
Tool
 ↓
MCP
 ↓
Memory
 ↓
Multi-Agent
 ↓
LLM
 ↓
Final Answer
```

问题是，Agent 的中间过程很复杂。

用户只看到：

```text
最终回答
```

但系统内部可能发生了：

```text
1. 调了 3 次模型
2. 做了 2 次 RAG 检索
3. 调了 4 个工具
4. 有一个 MCP Tool 超时
5. 有一个 Chunk 被权限过滤
6. 有一个高风险工具进入审批
7. Reviewer 发现答案缺少依据
8. 最终生成答案
```

没有可观测性，线上问题根本没法排查。

---

## 四、AI 可观测性要回答的 10 个问题
```text
1. 这次请求是谁发起的？
2. 使用的是哪个 Agent？
3. 使用的是哪个模型？
4. Prompt 是哪个版本？
5. 调用了几次 LLM？
6. 每次 LLM 消耗多少 Token？
7. RAG 检索了哪些文档？
8. Tool / MCP 调用了哪些？
9. 哪一步耗时最长？
10. 最终答案有没有依据？
```

LangSmith 的 tracing 和 cost tracking 文档说明，可以在 trace tree 中查看 run，并记录 LLM token usage、cost，也可以为额外组件提交自定义成本数据；这说明 AI 应用可观测不能只记录 LLM，还要记录 RAG、Tool、MCP 等组件。

---

## 五、普通后端可观测 vs AI Agent 可观测
| 维度 | 普通后端 | AI Agent |
| --- | --- | --- |
| 核心链路 | HTTP / DB / Cache | Agent / LLM / RAG / Tool / MCP |
| 调试重点 | 接口是否报错 | 为什么这么回答 |
| 关键指标 | QPS / RT / Error Rate | Token / Cost / Retrieval / Tool / Step |
| 日志内容 | 请求参数、SQL、错误 | Prompt、模型、Chunk、Tool 参数、答案 |
| Trace | 服务调用链 | Agent 执行树 |
| 成本 | 服务器资源 | Token、Embedding、Rerank、Tool、MCP |
| 质量 | 接口成功率 | 答案准确性、引用命中、幻觉率 |


---

## 六、AI 可观测性的三类信号
OpenTelemetry 把可观测数据分为 traces、metrics、logs 等信号，其中 trace 可以表达一次请求跨多个组件的执行路径，metrics 适合聚合统计，logs 则是带时间戳的事件记录。

在 AI Agent 里可以这样理解：

```text
Trace：一次 Agent Run 的完整执行树
Metric：Token、成本、延迟、错误率、命中率等聚合指标
Log：某个具体事件，比如工具失败、RAG 无结果、安全拦截
```

---

## 七、核心概念一：Trace

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

Trace 是一次完整请求。

比如：

```text
trace_id = trace_abc123
```

它代表：

```text
用户从发起问题到拿到答案的完整过程。
```

一次 Trace 下面会有多个 Span。

OpenTelemetry 规范里，Trace 可以被看作由多个 Span 组成的 DAG，Span 之间通过 parent / child 关系连接；这正好适合表达 Agent Run 里的 LLM、RAG、Tool、MCP 等子步骤。

---

## 八、核心概念二：Span
Span 是 Trace 里面的一个步骤。

比如：

```text
agent.run
llm.call
rag.retrieve
tool.call
mcp.call
memory.load
output.guard
```

每个 Span 至少记录：

```text
span_id
parent_span_id
trace_id
name
start_time
end_time
duration_ms
status
input
output
metadata
error
```

---

## 九、核心概念三：Event

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

==Event 是 Span 里的一个关键事件。==

比如：

```text
llm.token_delta
rag.chunk_filtered
tool.started
tool.finished
approval.required
agent.step.started
agent.step.finished
```

OpenTelemetry 文档也说明，Span Event 可以理解成附着在 Span 上的结构化日志，用来表达执行过程中的某个重要时间点。

---

## 十、核心概念四：Metric
Metric 是聚合指标。

比如：

```text
agent_run_total
agent_run_error_total
llm_token_total
llm_cost_total
rag_retrieval_latency_ms
tool_call_latency_ms
mcp_call_error_rate
agent_answer_feedback_score
```

Metric 适合看趋势：

```text
今天成本多少？
哪个 Agent 最慢？
哪个 Tool 失败率最高？
哪个知识库命中率最低？
哪个模型 Token 消耗最多？
```

---

## 十一、企业级 Agent Trace Tree
一次企业 Agent Run 可以长这样：

```text
agent.run trace_001
├── auth.check
├── permission.check
├── memory.load
├── planner.create_plan
├── rag.retrieve
│   ├── query.rewrite
│   ├── vector.search
│   ├── permission.filter
│   ├── rerank
│   └── context.build
├── llm.call
├── tool.call query_order
│   ├── tool.permission_check
│   ├── tool.execute
│   └── tool.result_sanitize
├── mcp.call order-mcp-server.query_order_status
│   ├── mcp.permission_check
│   ├── mcp.client.call
│   └── mcp.result_sanitize
├── output.guard
├── cost.record
└── final.answer
```

这棵树就是排查问题的入口。

---

## 十二、Agent 可观测需要记录哪些字段
### 1. Agent Run 级别
```text
trace_id
run_id
tenant_id
user_id
agent_id
conversation_id
status
user_input
final_answer
total_latency_ms
total_tokens
total_cost
error_message
created_at
```

---

### 2. LLM 调用级别
```text
provider
model
prompt_version
temperature
input_tokens
cached_input_tokens
output_tokens
reasoning_tokens
cost
latency_ms
stop_reason
error
```

---

### 3. RAG 检索级别
```text
query
rewritten_query
knowledge_base_ids
top_k
retrieved_chunk_ids
filtered_chunk_ids
reranked_scores
context_tokens
latency_ms
```

---

### 4. Tool 调用级别
```text
tool_name
arguments
result
risk_level
approved
latency_ms
success
error_message
```

---

### 5. MCP 调用级别
```text
server_name
tool_name
resource_uri
arguments
result
transport
latency_ms
success
risk_level
approved
```

---

### 6. Multi-Agent 级别
```text
supervisor_agent
worker_agent
task_id
task_title
task_status
handoff_from
handoff_to
retry_count
worker_output
```

---

## 十三、LangGraph Streaming 和 Trace
LangGraph streaming 文档说明，LangGraph 可以通过不同 stream modes 暴露图执行过程，例如 updates、values、messages、custom、checkpoints、tasks、debug；其中 messages 适合 token 流，tasks 适合任务开始 / 结束事件，debug 适合调试。

这对前端 Trace Timeline 很重要。

因为前端不应该只等最后答案。

它应该实时看到：

```text
Agent 开始执行
正在检索知识库
检索到 5 条资料
正在调用订单工具
工具调用完成
正在生成答案
回答完成
```

---

## 十四、本章代码目标
本章实现一个教学版可观测模块：

```text
app/ai_observability/
├── schemas.py
├── trace_collector.py
├── metrics.py
├── llm_observer.py
├── rag_observer.py
├── tool_observer.py
├── mcp_observer.py
├── agent_observer.py
├── service.py
├── demo_01_trace_tree.py
├── demo_02_llm_observe.py
├── demo_03_rag_observe.py
├── demo_04_tool_mcp_observe.py
├── demo_05_multi_agent_observe.py
├── demo_06_metrics_summary.py
└── demo_07_full_observability_flow.py
```

教学版特点：

```text
1. 不依赖真实 LLM
2. 不依赖真实 OpenTelemetry 后端
3. 用内存模拟 Trace / Span / Metric
4. 输出完整 Trace Tree
5. 后续可以替换成 OpenTelemetry + LangSmith + PostgreSQL
```

---

## 十五、创建目录和文件
执行：

```bash
mkdir -p app/ai_observability

touch app/ai_observability/__init__.py
touch app/ai_observability/schemas.py
touch app/ai_observability/trace_collector.py
touch app/ai_observability/metrics.py
touch app/ai_observability/llm_observer.py
touch app/ai_observability/rag_observer.py
touch app/ai_observability/tool_observer.py
touch app/ai_observability/mcp_observer.py
touch app/ai_observability/agent_observer.py
touch app/ai_observability/service.py
touch app/ai_observability/demo_01_trace_tree.py
touch app/ai_observability/demo_02_llm_observe.py
touch app/ai_observability/demo_03_rag_observe.py
touch app/ai_observability/demo_04_tool_mcp_observe.py
touch app/ai_observability/demo_05_multi_agent_observe.py
touch app/ai_observability/demo_06_metrics_summary.py
touch app/ai_observability/demo_07_full_observability_flow.py

touch app/api/v1/ai_observability.py

touch scripts/test_ch64_01_trace_tree.py
touch scripts/test_ch64_02_llm_observe.py
touch scripts/test_ch64_03_rag_observe.py
touch scripts/test_ch64_04_tool_mcp_observe.py
touch scripts/test_ch64_05_multi_agent_observe.py
touch scripts/test_ch64_06_metrics_summary.py
touch scripts/test_ch64_07_full_observability_flow.py
```

---

## 十六、定义 Schema
打开：

```text
app/ai_observability/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from time import time
from typing import Any


class TraceStatus(str, Enum):
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"


class SpanKind(str, Enum):
    AGENT_RUN = "agent_run"
    LLM = "llm"
    RAG = "rag"
    TOOL = "tool"
    MCP = "mcp"
    MEMORY = "memory"
    PERMISSION = "permission"
    SECURITY = "security"
    COST = "cost"
    MULTI_AGENT = "multi_agent"
    CUSTOM = "custom"


class SpanStatus(str, Enum):
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"


@dataclass
class TraceEvent:
    name: str
    timestamp: float
    data: dict[str, Any] = field(default_factory=dict)


@dataclass
class ObservabilitySpan:
    span_id: str
    trace_id: str
    name: str
    kind: SpanKind
    parent_span_id: str | None = None
    status: SpanStatus = SpanStatus.RUNNING
    start_time: float = field(default_factory=time)
    end_time: float | None = None
    duration_ms: int | None = None
    input: dict[str, Any] = field(default_factory=dict)
    output: dict[str, Any] = field(default_factory=dict)
    metadata: dict[str, Any] = field(default_factory=dict)
    events: list[TraceEvent] = field(default_factory=list)
    error_message: str | None = None


@dataclass
class ObservabilityTrace:
    trace_id: str
    run_id: str
    tenant_id: str
    user_id: str
    agent_id: str
    status: TraceStatus = TraceStatus.RUNNING
    root_span_id: str | None = None
    spans: list[ObservabilitySpan] = field(default_factory=list)
    final_answer: str | None = None
    error_message: str | None = None
    created_at: float = field(default_factory=time)
    updated_at: float = field(default_factory=time)


@dataclass
class LLMObservation:
    provider: str
    model: str
    prompt_version: str
    input_tokens: int
    output_tokens: int
    cached_input_tokens: int = 0
    reasoning_tokens: int = 0
    cost: float = 0.0
    latency_ms: int = 0
    stop_reason: str | None = None


@dataclass
class RAGObservation:
    query: str
    rewritten_query: str | None
    knowledge_base_ids: list[str]
    top_k: int
    retrieved_chunk_ids: list[str]
    filtered_chunk_ids: list[str]
    rerank_scores: dict[str, float] = field(default_factory=dict)
    context_tokens: int = 0
    latency_ms: int = 0


@dataclass
class ToolObservation:
    tool_name: str
    arguments: dict[str, Any]
    success: bool
    latency_ms: int
    result_preview: str | None = None
    risk_level: str = "low"
    approved: bool = False
    error_message: str | None = None


@dataclass
class MCPObservation:
    server_name: str
    tool_name: str | None
    resource_uri: str | None
    transport: str
    success: bool
    latency_ms: int
    result_preview: str | None = None
    risk_level: str = "low"
    approved: bool = False
    error_message: str | None = None


@dataclass
class MultiAgentObservation:
    supervisor_agent: str
    worker_agent: str
    task_id: str
    task_title: str
    task_status: str
    retry_count: int = 0
    handoff_from: str | None = None
    handoff_to: str | None = None
    output_preview: str | None = None


@dataclass
class MetricPoint:
    name: str
    value: float
    tags: dict[str, str] = field(default_factory=dict)
    timestamp: float = field(default_factory=time)


@dataclass
class TraceSummary:
    trace_id: str
    run_id: str
    agent_id: str
    status: TraceStatus
    total_latency_ms: int
    span_count: int
    llm_calls: int
    rag_calls: int
    tool_calls: int
    mcp_calls: int
    total_tokens: int
    total_cost: float
```

---

## 十七、实现 Trace Collector
打开：

```text
app/ai_observability/trace_collector.py
```

写入：

```python
import uuid
from dataclasses import asdict
from time import time

from app.ai_observability.schemas import (
    ObservabilitySpan,
    ObservabilityTrace,
    SpanKind,
    SpanStatus,
    TraceEvent,
    TraceStatus,
)


class TraceCollector:
    def __init__(self):
        self.traces: dict[str, ObservabilityTrace] = {}
        self.spans: dict[str, ObservabilitySpan] = {}

    def start_trace(
        self,
        tenant_id: str,
        user_id: str,
        agent_id: str,
        run_id: str | None = None,
    ) -> ObservabilityTrace:
        trace_id = f"trace_{uuid.uuid4().hex[:12]}"
        run_id = run_id or f"run_{uuid.uuid4().hex[:12]}"

        trace = ObservabilityTrace(
            trace_id=trace_id,
            run_id=run_id,
            tenant_id=tenant_id,
            user_id=user_id,
            agent_id=agent_id,
        )

        self.traces[trace_id] = trace

        root_span = self.start_span(
            trace_id=trace_id,
            name="agent.run",
            kind=SpanKind.AGENT_RUN,
            parent_span_id=None,
            input={
                "tenant_id": tenant_id,
                "user_id": user_id,
                "agent_id": agent_id,
            },
        )

        trace.root_span_id = root_span.span_id

        return trace

    def finish_trace(
        self,
        trace_id: str,
        status: TraceStatus,
        final_answer: str | None = None,
        error_message: str | None = None,
    ) -> ObservabilityTrace:
        trace = self._get_trace(trace_id)
        trace.status = status
        trace.final_answer = final_answer
        trace.error_message = error_message
        trace.updated_at = time()

        if trace.root_span_id:
            self.finish_span(
                span_id=trace.root_span_id,
                status=SpanStatus.SUCCESS
                if status == TraceStatus.SUCCESS
                else SpanStatus.FAILED,
                output={
                    "final_answer_preview": (final_answer or "")[:200],
                },
                error_message=error_message,
            )

        return trace

    def start_span(
        self,
        trace_id: str,
        name: str,
        kind: SpanKind,
        parent_span_id: str | None = None,
        input: dict | None = None,
        metadata: dict | None = None,
    ) -> ObservabilitySpan:
        trace = self._get_trace(trace_id)

        span = ObservabilitySpan(
            span_id=f"span_{uuid.uuid4().hex[:12]}",
            trace_id=trace_id,
            name=name,
            kind=kind,
            parent_span_id=parent_span_id or trace.root_span_id,
            input=input or {},
            metadata=metadata or {},
        )

        self.spans[span.span_id] = span
        trace.spans.append(span)
        trace.updated_at = time()

        return span

    def finish_span(
        self,
        span_id: str,
        status: SpanStatus,
        output: dict | None = None,
        error_message: str | None = None,
    ) -> ObservabilitySpan:
        span = self._get_span(span_id)
        span.status = status
        span.end_time = time()
        span.duration_ms = int(
            (span.end_time - span.start_time) * 1000
        )
        span.output = output or {}
        span.error_message = error_message

        trace = self._get_trace(span.trace_id)
        trace.updated_at = time()

        return span

    def add_event(
        self,
        span_id: str,
        name: str,
        data: dict | None = None,
    ) -> TraceEvent:
        span = self._get_span(span_id)

        event = TraceEvent(
            name=name,
            timestamp=time(),
            data=data or {},
        )

        span.events.append(event)

        return event

    def get_trace(
        self,
        trace_id: str,
    ) -> dict:
        trace = self._get_trace(trace_id)
        return asdict(trace)

    def list_traces(self) -> list[dict]:
        return [
            asdict(trace)
            for trace in self.traces.values()
        ]

    def render_trace_tree(
        self,
        trace_id: str,
    ) -> str:
        trace = self._get_trace(trace_id)

        children: dict[str | None, list[ObservabilitySpan]] = {}

        for span in trace.spans:
            children.setdefault(span.parent_span_id, []).append(span)

        lines = [
            f"Trace {trace.trace_id}｜run_id={trace.run_id}｜status={trace.status.value}",
            "",
        ]

        root_id = trace.root_span_id

        def walk(parent_id: str | None, depth: int):
            for span in children.get(parent_id, []):
                prefix = "  " * depth + "├── "
                duration = (
                    f"{span.duration_ms}ms"
                    if span.duration_ms is not None
                    else "running"
                )
                lines.append(
                    f"{prefix}{span.name} [{span.kind.value}] {span.status.value} {duration}"
                )

                for event in span.events:
                    lines.append(
                        f"{'  ' * (depth + 1)}└─ event: {event.name} {event.data}"
                    )

                walk(span.span_id, depth + 1)

        walk(None, 0)

        # 有些 span 的 parent 是 root_span_id，root_span 已经在 None 下展示；
        # walk 会递归展示子节点。
        return "\n".join(lines)

    def _get_trace(
        self,
        trace_id: str,
    ) -> ObservabilityTrace:
        if trace_id not in self.traces:
            raise ValueError(f"Trace 不存在：{trace_id}")

        return self.traces[trace_id]

    def _get_span(
        self,
        span_id: str,
    ) -> ObservabilitySpan:
        if span_id not in self.spans:
            raise ValueError(f"Span 不存在：{span_id}")

        return self.spans[span_id]


trace_collector = TraceCollector()
```

---

## 十八、实现 Metrics Registry
打开：

```text
app/ai_observability/metrics.py
```

写入：

```python
from collections import defaultdict
from dataclasses import asdict

from app.ai_observability.schemas import MetricPoint


class MetricsRegistry:
    def __init__(self):
        self.points: list[MetricPoint] = []

    def record(
        self,
        name: str,
        value: float,
        tags: dict[str, str] | None = None,
    ) -> MetricPoint:
        point = MetricPoint(
            name=name,
            value=value,
            tags=tags or {},
        )

        self.points.append(point)

        return point

    def list_points(self) -> list[dict]:
        return [
            asdict(point)
            for point in self.points
        ]

    def summary(self) -> dict:
        totals: dict[str, float] = defaultdict(float)
        counts: dict[str, int] = defaultdict(int)

        for point in self.points:
            totals[point.name] += point.value
            counts[point.name] += 1

        return {
            name: {
                "sum": round(totals[name], 6),
                "count": counts[name],
                "avg": round(totals[name] / counts[name], 6),
            }
            for name in totals
        }

    def summary_by_tag(
        self,
        metric_name: str,
        tag_name: str,
    ) -> dict[str, float]:
        result: dict[str, float] = defaultdict(float)

        for point in self.points:
            if point.name != metric_name:
                continue

            tag_value = point.tags.get(tag_name, "unknown")
            result[tag_value] += point.value

        return {
            key: round(value, 6)
            for key, value in result.items()
        }


metrics_registry = MetricsRegistry()
```

---

## 十九、实现 LLM Observer
打开：

```text
app/ai_observability/llm_observer.py
```

写入：

```python
from dataclasses import asdict

from app.ai_observability.metrics import metrics_registry
from app.ai_observability.schemas import (
    LLMObservation,
    SpanKind,
    SpanStatus,
)
from app.ai_observability.trace_collector import trace_collector


class LLMObserver:
    def observe_llm_call(
        self,
        trace_id: str,
        parent_span_id: str | None,
        observation: LLMObservation,
        prompt_preview: str,
        response_preview: str,
    ) -> dict:
        span = trace_collector.start_span(
            trace_id=trace_id,
            name="llm.call",
            kind=SpanKind.LLM,
            parent_span_id=parent_span_id,
            input={
                "provider": observation.provider,
                "model": observation.model,
                "prompt_version": observation.prompt_version,
                "prompt_preview": prompt_preview[:300],
            },
            metadata={
                "model": observation.model,
            },
        )

        trace_collector.add_event(
            span_id=span.span_id,
            name="llm.request.started",
            data={
                "model": observation.model,
            },
        )

        trace_collector.finish_span(
            span_id=span.span_id,
            status=SpanStatus.SUCCESS,
            output={
                "response_preview": response_preview[:300],
                "usage": asdict(observation),
            },
        )

        metrics_registry.record(
            name="llm.input_tokens",
            value=observation.input_tokens,
            tags={
                "model": observation.model,
            },
        )
        metrics_registry.record(
            name="llm.output_tokens",
            value=observation.output_tokens,
            tags={
                "model": observation.model,
            },
        )
        metrics_registry.record(
            name="llm.cost",
            value=observation.cost,
            tags={
                "model": observation.model,
            },
        )
        metrics_registry.record(
            name="llm.latency_ms",
            value=observation.latency_ms,
            tags={
                "model": observation.model,
            },
        )

        return asdict(span)


llm_observer = LLMObserver()
```

---

## 二十、实现 RAG Observer
打开：

```text
app/ai_observability/rag_observer.py
```

写入：

```python
from dataclasses import asdict

from app.ai_observability.metrics import metrics_registry
from app.ai_observability.schemas import (
    RAGObservation,
    SpanKind,
    SpanStatus,
)
from app.ai_observability.trace_collector import trace_collector


class RAGObserver:
    def observe_retrieval(
        self,
        trace_id: str,
        parent_span_id: str | None,
        observation: RAGObservation,
    ) -> dict:
        span = trace_collector.start_span(
            trace_id=trace_id,
            name="rag.retrieve",
            kind=SpanKind.RAG,
            parent_span_id=parent_span_id,
            input={
                "query": observation.query,
                "rewritten_query": observation.rewritten_query,
                "knowledge_base_ids": observation.knowledge_base_ids,
                "top_k": observation.top_k,
            },
        )

        trace_collector.add_event(
            span_id=span.span_id,
            name="rag.vector_search.finished",
            data={
                "retrieved_chunk_ids": observation.retrieved_chunk_ids,
            },
        )

        if observation.filtered_chunk_ids:
            trace_collector.add_event(
                span_id=span.span_id,
                name="rag.permission_filter.finished",
                data={
                    "filtered_chunk_ids": observation.filtered_chunk_ids,
                },
            )

        trace_collector.finish_span(
            span_id=span.span_id,
            status=SpanStatus.SUCCESS,
            output=asdict(observation),
        )

        metrics_registry.record(
            name="rag.retrieval_count",
            value=1,
            tags={
                "kb": ",".join(observation.knowledge_base_ids),
            },
        )
        metrics_registry.record(
            name="rag.retrieved_chunks",
            value=len(observation.retrieved_chunk_ids),
        )
        metrics_registry.record(
            name="rag.filtered_chunks",
            value=len(observation.filtered_chunk_ids),
        )
        metrics_registry.record(
            name="rag.context_tokens",
            value=observation.context_tokens,
        )
        metrics_registry.record(
            name="rag.latency_ms",
            value=observation.latency_ms,
        )

        return asdict(span)


rag_observer = RAGObserver()
```

---

## 二十一、实现 Tool Observer
打开：

```text
app/ai_observability/tool_observer.py
```

写入：

```python
from dataclasses import asdict

from app.ai_observability.metrics import metrics_registry
from app.ai_observability.schemas import (
    SpanKind,
    SpanStatus,
    ToolObservation,
)
from app.ai_observability.trace_collector import trace_collector


class ToolObserver:
    def observe_tool_call(
        self,
        trace_id: str,
        parent_span_id: str | None,
        observation: ToolObservation,
    ) -> dict:
        span = trace_collector.start_span(
            trace_id=trace_id,
            name=f"tool.call.{observation.tool_name}",
            kind=SpanKind.TOOL,
            parent_span_id=parent_span_id,
            input={
                "tool_name": observation.tool_name,
                "arguments": observation.arguments,
                "risk_level": observation.risk_level,
                "approved": observation.approved,
            },
        )

        trace_collector.add_event(
            span_id=span.span_id,
            name="tool.started",
            data={
                "tool_name": observation.tool_name,
            },
        )

        status = SpanStatus.SUCCESS if observation.success else SpanStatus.FAILED

        trace_collector.finish_span(
            span_id=span.span_id,
            status=status,
            output={
                "result_preview": observation.result_preview,
            },
            error_message=observation.error_message,
        )

        metrics_registry.record(
            name="tool.call_count",
            value=1,
            tags={
                "tool_name": observation.tool_name,
                "success": str(observation.success),
            },
        )
        metrics_registry.record(
            name="tool.latency_ms",
            value=observation.latency_ms,
            tags={
                "tool_name": observation.tool_name,
            },
        )

        return asdict(span)


tool_observer = ToolObserver()
```

---

## 二十二、实现 MCP Observer
打开：

```text
app/ai_observability/mcp_observer.py
```

写入：

```python
from dataclasses import asdict

from app.ai_observability.metrics import metrics_registry
from app.ai_observability.schemas import (
    MCPObservation,
    SpanKind,
    SpanStatus,
)
from app.ai_observability.trace_collector import trace_collector


class MCPObserver:
    def observe_mcp_call(
        self,
        trace_id: str,
        parent_span_id: str | None,
        observation: MCPObservation,
    ) -> dict:
        name = (
            f"mcp.call.{observation.server_name}.{observation.tool_name}"
            if observation.tool_name
            else f"mcp.resource.{observation.server_name}.{observation.resource_uri}"
        )

        span = trace_collector.start_span(
            trace_id=trace_id,
            name=name,
            kind=SpanKind.MCP,
            parent_span_id=parent_span_id,
            input={
                "server_name": observation.server_name,
                "tool_name": observation.tool_name,
                "resource_uri": observation.resource_uri,
                "transport": observation.transport,
                "risk_level": observation.risk_level,
                "approved": observation.approved,
            },
        )

        trace_collector.add_event(
            span_id=span.span_id,
            name="mcp.started",
            data={
                "server_name": observation.server_name,
            },
        )

        status = SpanStatus.SUCCESS if observation.success else SpanStatus.FAILED

        trace_collector.finish_span(
            span_id=span.span_id,
            status=status,
            output={
                "result_preview": observation.result_preview,
            },
            error_message=observation.error_message,
        )

        metrics_registry.record(
            name="mcp.call_count",
            value=1,
            tags={
                "server_name": observation.server_name,
                "success": str(observation.success),
            },
        )
        metrics_registry.record(
            name="mcp.latency_ms",
            value=observation.latency_ms,
            tags={
                "server_name": observation.server_name,
            },
        )

        return asdict(span)


mcp_observer = MCPObserver()
```

---

## 二十三、实现 Multi-Agent Observer
打开：

```text
app/ai_observability/agent_observer.py
```

写入：

```python
from dataclasses import asdict

from app.ai_observability.metrics import metrics_registry
from app.ai_observability.schemas import (
    MultiAgentObservation,
    SpanKind,
    SpanStatus,
)
from app.ai_observability.trace_collector import trace_collector


class AgentObserver:
    def observe_multi_agent_task(
        self,
        trace_id: str,
        parent_span_id: str | None,
        observation: MultiAgentObservation,
    ) -> dict:
        span = trace_collector.start_span(
            trace_id=trace_id,
            name=f"multi_agent.task.{observation.worker_agent}",
            kind=SpanKind.MULTI_AGENT,
            parent_span_id=parent_span_id,
            input={
                "supervisor_agent": observation.supervisor_agent,
                "worker_agent": observation.worker_agent,
                "task_id": observation.task_id,
                "task_title": observation.task_title,
                "handoff_from": observation.handoff_from,
                "handoff_to": observation.handoff_to,
            },
        )

        trace_collector.add_event(
            span_id=span.span_id,
            name="worker.task.started",
            data={
                "worker_agent": observation.worker_agent,
                "task_id": observation.task_id,
            },
        )

        status = (
            SpanStatus.SUCCESS
            if observation.task_status == "success"
            else SpanStatus.FAILED
        )

        trace_collector.finish_span(
            span_id=span.span_id,
            status=status,
            output={
                "task_status": observation.task_status,
                "retry_count": observation.retry_count,
                "output_preview": observation.output_preview,
            },
        )

        metrics_registry.record(
            name="multi_agent.task_count",
            value=1,
            tags={
                "worker_agent": observation.worker_agent,
                "status": observation.task_status,
            },
        )
        metrics_registry.record(
            name="multi_agent.retry_count",
            value=observation.retry_count,
            tags={
                "worker_agent": observation.worker_agent,
            },
        )

        return asdict(span)


agent_observer = AgentObserver()
```

---

## 二十四、封装 Observability Service
打开：

```text
app/ai_observability/service.py
```

写入：

```python
from dataclasses import asdict
from time import time

from app.ai_observability.agent_observer import agent_observer
from app.ai_observability.llm_observer import llm_observer
from app.ai_observability.mcp_observer import mcp_observer
from app.ai_observability.metrics import metrics_registry
from app.ai_observability.rag_observer import rag_observer
from app.ai_observability.schemas import (
    LLMObservation,
    MCPObservation,
    MultiAgentObservation,
    RAGObservation,
    SpanKind,
    SpanStatus,
    ToolObservation,
    TraceStatus,
    TraceSummary,
)
from app.ai_observability.tool_observer import tool_observer
from app.ai_observability.trace_collector import trace_collector


class AIObservabilityService:
    def start_demo_trace(
        self,
        tenant_id: str = "tenant_001",
        user_id: str = "user_001",
        agent_id: str = "enterprise_agent",
    ) -> dict:
        trace = trace_collector.start_trace(
            tenant_id=tenant_id,
            user_id=user_id,
            agent_id=agent_id,
        )

        return asdict(trace)

    def observe_llm_demo(
        self,
        trace_id: str,
        parent_span_id: str | None = None,
    ) -> dict:
        return llm_observer.observe_llm_call(
            trace_id=trace_id,
            parent_span_id=parent_span_id,
            observation=LLMObservation(
                provider="demo-provider",
                model="demo-smart-model",
                prompt_version="prompt_v1",
                input_tokens=1200,
                cached_input_tokens=200,
                output_tokens=500,
                cost=0.0042,
                latency_ms=850,
                stop_reason="stop",
            ),
            prompt_preview="你是企业客服 Agent，请回答用户问题。",
            response_preview="根据退款规则，未发货订单可以申请退款。",
        )

    def observe_rag_demo(
        self,
        trace_id: str,
        parent_span_id: str | None = None,
    ) -> dict:
        return rag_observer.observe_retrieval(
            trace_id=trace_id,
            parent_span_id=parent_span_id,
            observation=RAGObservation(
                query="未发货订单可以退款吗？",
                rewritten_query="未发货订单 退款规则",
                knowledge_base_ids=["kb_customer_service"],
                top_k=5,
                retrieved_chunk_ids=["chunk_001", "chunk_002", "chunk_003"],
                filtered_chunk_ids=["chunk_003"],
                rerank_scores={
                    "chunk_001": 0.92,
                    "chunk_002": 0.81,
                },
                context_tokens=860,
                latency_ms=120,
            ),
        )

    def observe_tool_demo(
        self,
        trace_id: str,
        parent_span_id: str | None = None,
    ) -> dict:
        return tool_observer.observe_tool_call(
            trace_id=trace_id,
            parent_span_id=parent_span_id,
            observation=ToolObservation(
                tool_name="query_order",
                arguments={
                    "order_id": "10001",
                },
                success=True,
                latency_ms=95,
                result_preview="订单 10001 当前状态：未发货。",
                risk_level="low",
                approved=False,
            ),
        )

    def observe_mcp_demo(
        self,
        trace_id: str,
        parent_span_id: str | None = None,
    ) -> dict:
        return mcp_observer.observe_mcp_call(
            trace_id=trace_id,
            parent_span_id=parent_span_id,
            observation=MCPObservation(
                server_name="order-mcp-server",
                tool_name="query_order_status",
                resource_uri=None,
                transport="stdio",
                success=True,
                latency_ms=140,
                result_preview="订单状态：未发货。",
                risk_level="low",
                approved=False,
            ),
        )

    def observe_multi_agent_demo(
        self,
        trace_id: str,
        parent_span_id: str | None = None,
    ) -> list[dict]:
        outputs = []

        cases = [
            MultiAgentObservation(
                supervisor_agent="supervisor_agent",
                worker_agent="research_agent",
                task_id="task_001",
                task_title="整理退款政策",
                task_status="success",
                output_preview="已整理退款政策。",
            ),
            MultiAgentObservation(
                supervisor_agent="supervisor_agent",
                worker_agent="data_agent",
                task_id="task_002",
                task_title="查询订单状态",
                task_status="success",
                output_preview="订单未发货。",
            ),
            MultiAgentObservation(
                supervisor_agent="supervisor_agent",
                worker_agent="writer_agent",
                task_id="task_003",
                task_title="生成最终答复",
                task_status="success",
                output_preview="已生成回复。",
            ),
        ]

        for item in cases:
            outputs.append(
                agent_observer.observe_multi_agent_task(
                    trace_id=trace_id,
                    parent_span_id=parent_span_id,
                    observation=item,
                )
            )

        return outputs

    def run_full_observability_flow(self) -> dict:
        trace = trace_collector.start_trace(
            tenant_id="tenant_001",
            user_id="user_001",
            agent_id="customer_service_agent",
        )

        trace_id = trace.trace_id
        root_span_id = trace.root_span_id

        self.observe_rag_demo(trace_id, root_span_id)
        self.observe_llm_demo(trace_id, root_span_id)
        self.observe_tool_demo(trace_id, root_span_id)
        self.observe_mcp_demo(trace_id, root_span_id)
        self.observe_multi_agent_demo(trace_id, root_span_id)

        final_answer = "根据退款规则和订单状态，订单 10001 未发货，可以申请退款。"

        trace_collector.finish_trace(
            trace_id=trace_id,
            status=TraceStatus.SUCCESS,
            final_answer=final_answer,
        )

        return {
            "trace": trace_collector.get_trace(trace_id),
            "tree": trace_collector.render_trace_tree(trace_id),
            "summary": self.build_trace_summary(trace_id),
            "metrics": metrics_registry.summary(),
        }

    def build_trace_summary(
        self,
        trace_id: str,
    ) -> dict:
        trace = trace_collector.traces[trace_id]

        total_latency_ms = int(
            (trace.updated_at - trace.created_at) * 1000
        )

        llm_calls = 0
        rag_calls = 0
        tool_calls = 0
        mcp_calls = 0
        total_tokens = 0
        total_cost = 0.0

        for span in trace.spans:
            if span.kind == SpanKind.LLM:
                llm_calls += 1
                usage = span.output.get("usage", {})
                total_tokens += (
                    usage.get("input_tokens", 0)
                    + usage.get("cached_input_tokens", 0)
                    + usage.get("output_tokens", 0)
                    + usage.get("reasoning_tokens", 0)
                )
                total_cost += usage.get("cost", 0.0)

            elif span.kind == SpanKind.RAG:
                rag_calls += 1

            elif span.kind == SpanKind.TOOL:
                tool_calls += 1

            elif span.kind == SpanKind.MCP:
                mcp_calls += 1

        summary = TraceSummary(
            trace_id=trace.trace_id,
            run_id=trace.run_id,
            agent_id=trace.agent_id,
            status=trace.status,
            total_latency_ms=total_latency_ms,
            span_count=len(trace.spans),
            llm_calls=llm_calls,
            rag_calls=rag_calls,
            tool_calls=tool_calls,
            mcp_calls=mcp_calls,
            total_tokens=total_tokens,
            total_cost=round(total_cost, 6),
        )

        return asdict(summary)

    def get_trace_tree(
        self,
        trace_id: str,
    ) -> str:
        return trace_collector.render_trace_tree(trace_id)

    def get_trace(
        self,
        trace_id: str,
    ) -> dict:
        return trace_collector.get_trace(trace_id)

    def list_traces(self) -> list[dict]:
        return trace_collector.list_traces()

    def list_metrics(self) -> list[dict]:
        return metrics_registry.list_points()

    def metrics_summary(self) -> dict:
        return metrics_registry.summary()


ai_observability_service = AIObservabilityService()
```

---

## 二十五、Demo 01：Trace Tree
打开：

```text
app/ai_observability/demo_01_trace_tree.py
```

写入：

```python
from app.ai_observability.service import ai_observability_service


def main():
    trace = ai_observability_service.start_demo_trace()
    trace_id = trace["trace_id"]
    root_span_id = trace["root_span_id"]

    ai_observability_service.observe_llm_demo(
        trace_id=trace_id,
        parent_span_id=root_span_id,
    )

    print(ai_observability_service.get_trace_tree(trace_id))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch64_01_trace_tree.py
```

写入：

```python
from app.ai_observability.demo_01_trace_tree import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_ch64_01_trace_tree.py
```

---

## 二十六、Demo 02：LLM 调用观测
打开：

```text
app/ai_observability/demo_02_llm_observe.py
```

写入：

```python
from app.ai_observability.service import ai_observability_service


def main():
    trace = ai_observability_service.start_demo_trace()
    trace_id = trace["trace_id"]

    result = ai_observability_service.observe_llm_demo(
        trace_id=trace_id,
        parent_span_id=trace["root_span_id"],
    )

    print(result)
    print("=" * 100)
    print(ai_observability_service.metrics_summary())


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch64_02_llm_observe.py
```

写入：

```python
from app.ai_observability.demo_02_llm_observe import main


if __name__ == "__main__":
    main()
```

---

## 二十七、Demo 03：RAG 检索观测
打开：

```text
app/ai_observability/demo_03_rag_observe.py
```

写入：

```python
from app.ai_observability.service import ai_observability_service


def main():
    trace = ai_observability_service.start_demo_trace()
    trace_id = trace["trace_id"]

    result = ai_observability_service.observe_rag_demo(
        trace_id=trace_id,
        parent_span_id=trace["root_span_id"],
    )

    print(result)
    print("=" * 100)
    print(ai_observability_service.get_trace_tree(trace_id))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch64_03_rag_observe.py
```

写入：

```python
from app.ai_observability.demo_03_rag_observe import main


if __name__ == "__main__":
    main()
```

---

## 二十八、Demo 04：Tool / MCP 观测
打开：

```text
app/ai_observability/demo_04_tool_mcp_observe.py
```

写入：

```python
from app.ai_observability.service import ai_observability_service


def main():
    trace = ai_observability_service.start_demo_trace()
    trace_id = trace["trace_id"]
    root_span_id = trace["root_span_id"]

    ai_observability_service.observe_tool_demo(
        trace_id=trace_id,
        parent_span_id=root_span_id,
    )

    ai_observability_service.observe_mcp_demo(
        trace_id=trace_id,
        parent_span_id=root_span_id,
    )

    print(ai_observability_service.get_trace_tree(trace_id))
    print("=" * 100)
    print(ai_observability_service.metrics_summary())


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch64_04_tool_mcp_observe.py
```

写入：

```python
from app.ai_observability.demo_04_tool_mcp_observe import main


if __name__ == "__main__":
    main()
```

---

## 二十九、Demo 05：Multi-Agent 观测
打开：

```text
app/ai_observability/demo_05_multi_agent_observe.py
```

写入：

```python
from app.ai_observability.service import ai_observability_service


def main():
    trace = ai_observability_service.start_demo_trace()
    trace_id = trace["trace_id"]

    ai_observability_service.observe_multi_agent_demo(
        trace_id=trace_id,
        parent_span_id=trace["root_span_id"],
    )

    print(ai_observability_service.get_trace_tree(trace_id))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch64_05_multi_agent_observe.py
```

写入：

```python
from app.ai_observability.demo_05_multi_agent_observe import main


if __name__ == "__main__":
    main()
```

---

## 三十、Demo 06：Metrics Summary
打开：

```text
app/ai_observability/demo_06_metrics_summary.py
```

写入：

```python
from app.ai_observability.service import ai_observability_service


def main():
    result = ai_observability_service.run_full_observability_flow()

    print("summary:")
    print(result["summary"])

    print("=" * 100)
    print("metrics:")
    print(result["metrics"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch64_06_metrics_summary.py
```

写入：

```python
from app.ai_observability.demo_06_metrics_summary import main


if __name__ == "__main__":
    main()
```

---

## 三十一、Demo 07：完整可观测链路
打开：

```text
app/ai_observability/demo_07_full_observability_flow.py
```

写入：

```python
from app.ai_observability.service import ai_observability_service


def main():
    result = ai_observability_service.run_full_observability_flow()

    print("trace tree:")
    print(result["tree"])

    print("=" * 100)
    print("summary:")
    print(result["summary"])

    print("=" * 100)
    print("metrics:")
    print(result["metrics"])

    print("=" * 100)
    print("trace spans:")
    for span in result["trace"]["spans"]:
        print(
            span["name"],
            span["kind"],
            span["status"],
            span["duration_ms"],
        )


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch64_07_full_observability_flow.py
```

写入：

```python
from app.ai_observability.demo_07_full_observability_flow import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_ch64_07_full_observability_flow.py
```

---

## 三十二、FastAPI Router
打开：

```text
app/api/v1/ai_observability.py
```

写入：

```python
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.ai_observability.service import ai_observability_service
from app.schemas.response import ApiResponse


router = APIRouter()


class StartTraceApiRequest(BaseModel):
    tenant_id: str = Field(default="tenant_001")
    user_id: str = Field(default="user_001")
    agent_id: str = Field(default="enterprise_agent")


class ObserveDemoApiRequest(BaseModel):
    trace_id: str = Field(..., min_length=1)
    parent_span_id: str | None = None


@router.post(
    "/ai-observability/traces/start",
    response_model=ApiResponse[dict],
)
async def start_trace(
    request: StartTraceApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_observability_service.start_demo_trace(
            tenant_id=request.tenant_id,
            user_id=request.user_id,
            agent_id=request.agent_id,
        )
    )


@router.post(
    "/ai-observability/demo/llm",
    response_model=ApiResponse[dict],
)
async def observe_llm(
    request: ObserveDemoApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_observability_service.observe_llm_demo(
            trace_id=request.trace_id,
            parent_span_id=request.parent_span_id,
        )
    )


@router.post(
    "/ai-observability/demo/rag",
    response_model=ApiResponse[dict],
)
async def observe_rag(
    request: ObserveDemoApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_observability_service.observe_rag_demo(
            trace_id=request.trace_id,
            parent_span_id=request.parent_span_id,
        )
    )


@router.post(
    "/ai-observability/demo/tool",
    response_model=ApiResponse[dict],
)
async def observe_tool(
    request: ObserveDemoApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_observability_service.observe_tool_demo(
            trace_id=request.trace_id,
            parent_span_id=request.parent_span_id,
        )
    )


@router.post(
    "/ai-observability/demo/mcp",
    response_model=ApiResponse[dict],
)
async def observe_mcp(
    request: ObserveDemoApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_observability_service.observe_mcp_demo(
            trace_id=request.trace_id,
            parent_span_id=request.parent_span_id,
        )
    )


@router.post(
    "/ai-observability/demo/full-flow",
    response_model=ApiResponse[dict],
)
async def full_flow() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_observability_service.run_full_observability_flow()
    )


@router.get(
    "/ai-observability/traces",
    response_model=ApiResponse[list[dict]],
)
async def list_traces() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=ai_observability_service.list_traces()
    )


@router.get(
    "/ai-observability/traces/{trace_id}",
    response_model=ApiResponse[dict],
)
async def get_trace(
    trace_id: str,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_observability_service.get_trace(trace_id)
    )


@router.get(
    "/ai-observability/traces/{trace_id}/tree",
    response_model=ApiResponse[dict],
)
async def get_trace_tree(
    trace_id: str,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data={
            "tree": ai_observability_service.get_trace_tree(trace_id)
        }
    )


@router.get(
    "/ai-observability/metrics",
    response_model=ApiResponse[list[dict]],
)
async def list_metrics() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=ai_observability_service.list_metrics()
    )


@router.get(
    "/ai-observability/metrics/summary",
    response_model=ApiResponse[dict],
)
async def metrics_summary() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=ai_observability_service.metrics_summary()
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
from app.api.v1.ai_observability import router as ai_observability_router
```

注册：

```python
api_router.include_router(
    ai_observability_router,
    tags=["AI Observability"],
)
```

---

## 三十四、测试 FastAPI 接口
启动：

```bash
uv run uvicorn app.main:app --reload
```

创建 Trace：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/ai-observability/traces/start" \
  -H "Content-Type: application/json" \
  -d '{
    "tenant_id": "tenant_001",
    "user_id": "user_001",
    "agent_id": "customer_service_agent"
  }'
```

执行完整演示：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/ai-observability/demo/full-flow"
```

查看 Trace 列表：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/ai-observability/traces"
```

查看 Metrics：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/ai-observability/metrics/summary"
```

---

## 三十五、生产环境 OpenTelemetry 接入思路
教学版是内存 Trace。

生产环境可以接 OpenTelemetry。

安装：

```bash
pip install opentelemetry-api opentelemetry-sdk
pip install opentelemetry-instrumentation-fastapi
pip install opentelemetry-exporter-otlp
```

FastAPI 接入：

```python
from fastapi import FastAPI

from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor


app = FastAPI()

FastAPIInstrumentor.instrument_app(app)
```

手动创建 Span：

```python
from opentelemetry import trace

tracer = trace.get_tracer(__name__)


async def run_agent():
    with tracer.start_as_current_span("agent.run") as span:
        span.set_attribute("agent.id", "customer_service_agent")
        span.set_attribute("tenant.id", "tenant_001")

        with tracer.start_as_current_span("rag.retrieve") as rag_span:
            rag_span.set_attribute("rag.top_k", 5)

        with tracer.start_as_current_span("llm.call") as llm_span:
            llm_span.set_attribute("llm.model", "demo-smart-model")
            llm_span.set_attribute("llm.input_tokens", 1200)
            llm_span.set_attribute("llm.output_tokens", 500)
```

OpenTelemetry Python 文档提供了 FastAPI instrumentation，用于自动采集 FastAPI 请求的 trace；同时自定义 span 可以记录业务属性，比如 agent.id、llm.model、rag.top_k 等。

---

## 三十六、生产环境 LangSmith 接入思路
LangSmith 更偏 AI 应用调试、评估和 Trace Tree。

适合记录：

```text
1. LLM 调用
2. Chain / Agent 执行过程
3. Prompt 输入输出
4. Tool 调用
5. Token Usage
6. Cost
7. Evaluation
8. Feedback
```

LangSmith 文档说明，它会自动记录主流 provider 的 LLM token usage 和 cost，也允许提交自定义组件成本；打开 tracing project 里的 run 可以查看 trace tree。

典型场景：

```text
开发调试：LangSmith
生产服务链路：OpenTelemetry
业务数据分析：PostgreSQL + BI
```

三者不冲突。

---

## 三十七、生产数据库表设计
### 1. Agent Trace 表
```sql
CREATE TABLE agent_traces (
    id BIGSERIAL PRIMARY KEY,
    trace_id VARCHAR(128) NOT NULL UNIQUE,
    run_id VARCHAR(128) NOT NULL,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128),
    agent_id VARCHAR(128),
    status VARCHAR(32) NOT NULL,
    final_answer TEXT,
    error_message TEXT,
    total_latency_ms INT,
    total_tokens INT DEFAULT 0,
    total_cost NUMERIC(12, 8) DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 2. Agent Span 表
```sql
CREATE TABLE agent_spans (
    id BIGSERIAL PRIMARY KEY,
    span_id VARCHAR(128) NOT NULL UNIQUE,
    trace_id VARCHAR(128) NOT NULL,
    parent_span_id VARCHAR(128),
    name VARCHAR(255) NOT NULL,
    kind VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL,
    input JSONB,
    output JSONB,
    metadata JSONB,
    error_message TEXT,
    start_time TIMESTAMP,
    end_time TIMESTAMP,
    duration_ms INT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 3. LLM Call 表
```sql
CREATE TABLE llm_call_logs (
    id BIGSERIAL PRIMARY KEY,
    call_id VARCHAR(128) NOT NULL UNIQUE,
    trace_id VARCHAR(128) NOT NULL,
    span_id VARCHAR(128) NOT NULL,
    provider VARCHAR(64),
    model VARCHAR(128),
    prompt_version VARCHAR(128),
    input_tokens INT DEFAULT 0,
    cached_input_tokens INT DEFAULT 0,
    output_tokens INT DEFAULT 0,
    reasoning_tokens INT DEFAULT 0,
    cost NUMERIC(12, 8) DEFAULT 0,
    latency_ms INT,
    stop_reason VARCHAR(64),
    error_message TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 4. RAG Retrieval Log 表
```sql
CREATE TABLE rag_retrieval_logs (
    id BIGSERIAL PRIMARY KEY,
    retrieval_id VARCHAR(128) NOT NULL UNIQUE,
    trace_id VARCHAR(128) NOT NULL,
    span_id VARCHAR(128),
    query TEXT NOT NULL,
    rewritten_query TEXT,
    knowledge_base_ids JSONB,
    top_k INT,
    retrieved_chunk_ids JSONB,
    filtered_chunk_ids JSONB,
    rerank_scores JSONB,
    context_tokens INT,
    latency_ms INT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 5. Tool / MCP Call Log 表
```sql
CREATE TABLE agent_tool_call_logs (
    id BIGSERIAL PRIMARY KEY,
    call_id VARCHAR(128) NOT NULL UNIQUE,
    trace_id VARCHAR(128) NOT NULL,
    span_id VARCHAR(128),
    call_type VARCHAR(32) NOT NULL, -- tool / mcp
    tool_name VARCHAR(255),
    mcp_server_name VARCHAR(255),
    mcp_resource_uri TEXT,
    arguments JSONB,
    result_preview TEXT,
    risk_level VARCHAR(32),
    approved BOOLEAN DEFAULT FALSE,
    success BOOLEAN,
    latency_ms INT,
    error_message TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 三十八、前端 Trace Timeline 设计
前端页面建议这样设计：

```text
Trace 详情页
├── 顶部概览
│   ├── trace_id
│   ├── run_id
│   ├── agent_id
│   ├── status
│   ├── total_latency
│   ├── total_tokens
│   └── total_cost
│
├── 左侧 Trace Tree
│   ├── agent.run
│   ├── rag.retrieve
│   ├── llm.call
│   ├── tool.call
│   ├── mcp.call
│   └── output.guard
│
├── 右侧 Span 详情
│   ├── input
│   ├── output
│   ├── metadata
│   ├── events
│   └── error
│
└── 底部 Metrics
    ├── token usage
    ├── cost
    ├── latency
    └── feedback
```

---

## 三十九、前端 Timeline 组件示例
```tsx
type Span = {
  span_id: string
  parent_span_id?: string | null
  name: string
  kind: string
  status: string
  duration_ms?: number
  input: Record<string, any>
  output: Record<string, any>
  events: Array<{
    name: string
    timestamp: number
    data: Record<string, any>
  }>
}

export function AgentTraceTimeline({ spans }: { spans: Span[] }) {
  return (
    <div>
      <h3>Agent 执行链路</h3>

      <ol>
        {spans.map((span) => (
          <li key={span.span_id}>
            <strong>{span.name}</strong>
            <span> ｜ {span.kind}</span>
            <span> ｜ {span.status}</span>
            <span> ｜ {span.duration_ms ?? 0}ms</span>

            {span.events?.length > 0 && (
              <ul>
                {span.events.map((event, index) => (
                  <li key={index}>
                    {event.name}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}
```

---

## 四十、AI 可观测核心指标

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

### 1. 成本指标
```text
llm_cost_total
embedding_cost_total
rerank_cost_total
tool_cost_total
mcp_cost_total
cost_by_tenant
cost_by_agent
cost_by_model
```

---

### 2. Token 指标
```text
llm_input_tokens_total
llm_output_tokens_total
llm_cached_input_tokens_total
llm_reasoning_tokens_total
context_tokens_total
```

---

### 3. 延迟指标
```text
agent_run_latency_ms
llm_latency_ms
rag_latency_ms
tool_latency_ms
mcp_latency_ms
first_token_latency_ms
```

---

### 4. 质量指标
```text
answer_feedback_score
source_citation_rate
rag_hit_rate
rag_no_result_rate
tool_success_rate
review_pass_rate
```

---

### 5. 安全指标
```text
prompt_injection_block_total
rag_permission_filter_total
tool_approval_required_total
output_redaction_total
security_event_total
```

---

## 四十一、线上问题排查方法
### 问题一：用户说回答错了
排查顺序：

```text
1. 查 trace_id
2. 看 user_input
3. 看 agent_id 和 prompt_version
4. 看 RAG retrieved_chunk_ids
5. 看 rerank_scores
6. 看最终 context
7. 看 LLM response
8. 看是否有 Tool / MCP 结果
9. 看 Reviewer 是否通过
10. 判断是检索问题、生成问题还是数据问题
```

---

### 问题二：回答很慢
排查顺序：

```text
1. 看 total_latency_ms
2. 找最长 span
3. 如果 llm.call 慢，看模型和输出长度
4. 如果 rag.retrieve 慢，看 vector search 和 rerank
5. 如果 tool.call 慢，看下游 API
6. 如果 mcp.call 慢，看 MCP Server
7. 如果 multi_agent 慢，看 worker 数量和并行度
```

---

### 问题三：成本突然升高
排查顺序：

```text
1. 按 tenant_id 聚合 cost
2. 按 agent_id 聚合 cost
3. 按 model 聚合 cost
4. 找高成本 trace
5. 看 input_tokens / output_tokens
6. 看 RAG context_tokens
7. 看 tool_calls / llm_calls
8. 看是否 Multi-Agent 过度拆分
9. 看是否 Agent 循环
```

---

### 问题四：工具调用失败
排查顺序：

```text
1. 找 tool.call span
2. 看 tool_name
3. 看 arguments
4. 看 permission check
5. 看 approval 状态
6. 看 error_message
7. 看 latency_ms
8. 看下游服务日志
```

---

## 四十二、生产告警设计
建议配置告警：

```text
1. agent_run_error_rate > 5%
2. llm_latency_p95 > 10s
3. rag_no_result_rate > 30%
4. tool_error_rate > 10%
5. mcp_error_rate > 10%
6. daily_cost > budget * 80%
7. prompt_injection_block_total 异常升高
8. output_redaction_total 异常升高
9. agent_run_timeout_total 异常升高
10. multi_agent_retry_count 异常升高
```

---

## 四十三、项目难点一：Trace Tree 建模
面试可以这样讲：

```text
AI Agent 可观测的第一个难点是 Trace Tree 建模。

普通接口只需要记录一次 HTTP 请求和数据库调用，但 Agent 一次请求内部可能包含 LLM、RAG、Tool、MCP、Memory、Multi-Agent 等多个步骤。所以我把一次 Agent Run 设计成一个 Trace，每个步骤设计成 Span，通过 parent_span_id 形成树结构。

这样用户说“为什么这么回答”的时候，我可以从 trace_id 反查整条执行链路。
```

---

## 四十四、项目难点二：RAG 可观测
可以这样讲：

```text
RAG 可观测很关键，因为很多答错问题不是模型本身，而是检索结果不对。

我会记录原始 query、rewrite 后的 query、knowledge_base_ids、top_k、retrieved_chunk_ids、filtered_chunk_ids、rerank_scores、context_tokens 和 latency_ms。这样可以判断是召回失败、权限过滤过多、rerank 排序错误，还是 context 拼接超长。
```

---

## 四十五、项目难点三：Tool / MCP 可观测
可以这样讲：

```text
Tool 和 MCP 调用必须记录清楚，否则 Agent 执行业务动作后很难审计。

我会记录 tool_name、mcp_server_name、resource_uri、arguments、result_preview、risk_level、approved、success、latency_ms 和 error_message。高风险工具还会关联 approval_id，这样可以追溯是谁审批、什么时候审批、执行了什么参数。
```

---

## 四十六、项目难点四：成本与质量一起看
可以这样讲：

```text
AI Agent 可观测不能只看性能，还要同时看成本和质量。

一次回答可能很快，但答错；也可能很准，但成本太高。所以我会在 Trace 里记录 token usage、cost、retrieval、tool call 和 feedback，把成本、延迟和质量放在一起分析。比如一个 Agent 成本很高，就要看是不是 RAG context 太长、模型选型过高，或者 Multi-Agent 拆分过度。
```

---

## 四十七、简历亮点怎么写
```text
AI Agent 可观测性体系：
负责设计并实现企业级 AI Agent 平台可观测模块，将一次 Agent Run 抽象为 Trace，并将 LLM 调用、RAG 检索、Tool Calling、MCP 调用、Memory、Multi-Agent 子任务、Output Guard 和 Cost Record 抽象为 Span，通过 parent_span_id 构建完整 Trace Tree，支持从 trace_id 反查用户问题、模型配置、Prompt 版本、检索文档、工具参数、MCP 返回、Token 消耗、成本和最终答案。

在工程实现上，设计 TraceCollector、MetricsRegistry、LLMObserver、RAGObserver、ToolObserver、MCPObserver 和 AgentObserver，分别记录 input_tokens、output_tokens、cost、retrieved_chunk_ids、filtered_chunk_ids、rerank_scores、tool arguments、approval 状态、latency_ms、error_message 等关键字段，并通过 FastAPI 暴露 trace tree、metrics summary 和 run detail 接口，支持前端 Trace Timeline 展示和线上问题排查。
```

---

## 四十八、面试回答：AI Agent 可观测怎么设计
```text
我会把一次 Agent 执行设计成一个 Trace，把里面的每个关键步骤设计成 Span。

比如 agent.run 是根 Span，下面会有 rag.retrieve、llm.call、tool.call、mcp.call、memory.load、output.guard、cost.record 等子 Span。每个 Span 记录 input、output、metadata、duration_ms、status 和 error_message。

同时我会记录 Metrics，比如 token 数、cost、latency、tool 成功率、RAG 命中率、MCP 错误率。这样线上出现回答错误、响应慢、成本升高或者工具失败时，可以通过 trace_id 快速定位问题。
```

---

## 四十九、面试回答：RAG 可观测记录什么
```text
RAG 可观测要记录 query、rewrite query、knowledge_base_ids、top_k、retrieved_chunk_ids、filtered_chunk_ids、rerank_scores、context_tokens 和 latency_ms。

这样可以判断问题到底出在哪里。比如没有召回结果，可能是 query rewrite 不好；召回了但没进入上下文，可能是权限过滤；进入上下文但答案错，可能是生成阶段没有正确引用；context_tokens 太多，则可能导致成本和延迟上升。
```

---

## 五十、面试回答：Tool 和 MCP 怎么做审计
```text
Tool 和 MCP 调用我会单独做 Span 和审计日志。

Tool 记录 tool_name、arguments、result_preview、risk_level、approved、success、latency_ms、error_message。MCP 额外记录 server_name、tool_name、resource_uri、transport。高风险操作要关联 approval_id。

这样后续能回答：Agent 调了什么工具、传了什么参数、返回了什么、有没有审批、是否成功、耗时多少。
```

---

## 五十一、面试回答：怎么排查 Agent 回答错误
```text
我会先通过 trace_id 找到这次 Agent Run。

然后看用户输入、Agent 配置、Prompt 版本、模型、RAG 检索结果、Tool / MCP 调用结果和最终回答。如果是 RAG 问题，就看 retrieved_chunk_ids、rerank_scores 和 filtered_chunk_ids；如果是工具问题，就看 tool arguments 和 result；如果是模型生成问题，就看 LLM 输入上下文和输出。

这样可以判断是检索错、工具错、权限过滤错，还是模型总结错。
```

---

## 五十二、常见错误一：只记录最终答案

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
只保存 user_input 和 final_answer。
```

正确：

```text
记录 Agent Run、LLM、RAG、Tool、MCP、Cost、Output Guard 全链路。
```

---

## 五十三、常见错误二：RAG 不记录 Chunk
错误：

```text
只知道走了 RAG，但不知道查了什么。
```

正确：

```text
记录 retrieved_chunk_ids、filtered_chunk_ids、rerank_scores 和 sources。
```

---

## 五十四、常见错误三：Tool 参数不落日志
错误：

```text
记录调用了 query_order，但不记录 order_id。
```

正确：

```text
记录 arguments，但敏感字段要脱敏。
```

---

## 五十五、常见错误四：只看接口耗时

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
接口耗时 12 秒，但不知道慢在哪。
```

正确：

```text
拆分 llm_latency、rag_latency、tool_latency、mcp_latency。
```

---

## 五十六、常见错误五：没有成本维度
错误：

```text
只看成功率和耗时。
```

正确：

```text
同时看 token、cost、model、agent、tenant、user。
```

---

## 五十七、本章完整复习
这一章我们完成了：

```text
1. 理解 AI 可观测性为什么重要
2. 理解 Trace / Span / Event / Metric
3. 理解 OpenTelemetry 三类信号
4. 理解 Agent Trace Tree
5. 理解 LLM 可观测字段
6. 理解 RAG 可观测字段
7. 理解 Tool 可观测字段
8. 理解 MCP 可观测字段
9. 理解 Multi-Agent 可观测字段
10. 理解 LangGraph Streaming 模式
11. 定义 TraceStatus
12. 定义 SpanKind
13. 定义 ObservabilitySpan
14. 定义 ObservabilityTrace
15. 定义 LLMObservation
16. 定义 RAGObservation
17. 定义 ToolObservation
18. 定义 MCPObservation
19. 定义 MultiAgentObservation
20. 定义 MetricPoint
21. 定义 TraceSummary
22. 实现 TraceCollector
23. 实现 MetricsRegistry
24. 实现 LLMObserver
25. 实现 RAGObserver
26. 实现 ToolObserver
27. 实现 MCPObserver
28. 实现 AgentObserver
29. 实现 AIObservabilityService
30. 跑通 Trace Tree Demo
31. 跑通 LLM Observe Demo
32. 跑通 RAG Observe Demo
33. 跑通 Tool / MCP Observe Demo
34. 跑通 Multi-Agent Observe Demo
35. 跑通 Metrics Summary Demo
36. 跑通完整可观测链路 Demo
37. 实现 FastAPI Router
38. 设计 OpenTelemetry 接入
39. 设计 LangSmith 接入
40. 设计生产数据库表
41. 设计前端 Trace Timeline
42. 设计核心指标和告警
43. 准备简历亮点
44. 准备面试话术
45. 总结常见错误
```

---

## 五十八、课后任务一：跑通 Trace Tree
要求：

```text
1. 运行 scripts/test_ch64_01_trace_tree.py
2. 查看 trace_id
3. 查看 root_span
4. 查看 llm.call span
5. 理解 parent_span_id 的作用
```

---

## 五十九、课后任务二：跑通 LLM 观测
要求：

```text
1. 运行 scripts/test_ch64_02_llm_observe.py
2. 查看 input_tokens
3. 查看 output_tokens
4. 查看 cost
5. 查看 llm.latency_ms metric
```

---

## 六十、课后任务三：跑通 RAG 观测
要求：

```text
1. 运行 scripts/test_ch64_03_rag_observe.py
2. 查看 retrieved_chunk_ids
3. 查看 filtered_chunk_ids
4. 查看 rerank_scores
5. 查看 context_tokens
```

---

## 六十一、课后任务四：跑通 Tool / MCP 观测
要求：

```text
1. 运行 scripts/test_ch64_04_tool_mcp_observe.py
2. 查看 tool.call.query_order
3. 查看 mcp.call.order-mcp-server.query_order_status
4. 查看 latency_ms
5. 查看 metrics summary
```

---

## 六十二、课后任务五：跑通 Multi-Agent 观测
要求：

```text
1. 运行 scripts/test_ch64_05_multi_agent_observe.py
2. 查看 research_agent 任务
3. 查看 data_agent 任务
4. 查看 writer_agent 任务
5. 思考 Supervisor 如何生成这些 Span
```

---

## 六十三、课后任务六：跑通完整链路
要求：

```text
1. 运行 scripts/test_ch64_07_full_observability_flow.py
2. 查看 trace tree
3. 查看 summary
4. 查看 metrics
5. 查看每个 span 的 name / kind / status / duration_ms
```

---

## 六十四、课后任务七：增加错误 Span
要求：

```text
1. 模拟 tool.call 失败
2. status 设置为 failed
3. 写入 error_message
4. metrics 记录 tool.call_count success=false
5. 前端 Trace Timeline 标红
```

---

## 六十五、课后任务八：接入 OpenTelemetry
要求：

```text
1. 安装 opentelemetry-api
2. 安装 opentelemetry-sdk
3. 安装 opentelemetry-instrumentation-fastapi
4. 为 agent.run 创建自定义 span
5. 为 llm.call / rag.retrieve / tool.call 创建子 span
6. 导出到本地 OTLP Collector 或控制台
```

---

## 六十六、课后任务九：做前端 Trace 页面
要求：

```text
1. 展示 Trace 列表
2. 点击进入 Trace 详情
3. 左侧展示 Trace Tree
4. 右侧展示 Span Input / Output / Metadata
5. 顶部展示 total_tokens / total_cost / latency
6. 对 failed span 标红
```

---

## 六十七、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 64 章我们就讲完了。

==这一章讲的是企业级 AI Agent 平台上线后最重要的能力之一：==

## AI 可观测性
大家一定要记住：

```text
AI Agent 可观测性，不是只看接口日志。
它要能还原一次 Agent Run 的完整执行过程。
```

一次完整 Agent Run 里可能包含：

```text
LLM 调用
RAG 检索
Tool Calling
MCP 调用
Memory
Multi-Agent 子任务
Output Guard
Cost Record
```

所以我们把它设计成：

```text
Trace
 └── Span
      └── Event
```

本章我们实现了：

```text
TraceCollector
MetricsRegistry
LLMObserver
RAGObserver
ToolObserver
MCPObserver
AgentObserver
AIObservabilityService
FastAPI Router
```

面试里你可以这样总结：

```text
我设计 AI Agent 可观测性时，会把一次 Agent Run 抽象为 Trace，把 LLM、RAG、Tool、MCP、Multi-Agent 子任务都抽象为 Span，通过 parent_span_id 构建 Trace Tree。LLM Span 记录 provider、model、prompt_version、token usage、cost 和 latency；RAG Span 记录 query、retrieved_chunk_ids、filtered_chunk_ids、rerank_scores 和 context_tokens；Tool / MCP Span 记录 arguments、risk_level、approved、success、latency 和 error。这样线上出现答错、响应慢、成本高、工具失败时，可以通过 trace_id 快速定位问题。
```

这就是企业级 AI Agent 可观测性的核心。

---

---

> [!success] 一句话带走
> ==没有 Trace，评估只能看到分数，线上问题只能靠猜。==

> [!quote] 关于本文档
> 由原始讲义 `第 64 章｜AI 可观测性.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
