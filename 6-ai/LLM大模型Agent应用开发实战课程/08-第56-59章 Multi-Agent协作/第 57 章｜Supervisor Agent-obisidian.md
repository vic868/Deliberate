---
title: "第 57 章｜Supervisor Agent"
chapter: "57"
source: "第 57 章｜Supervisor Agent.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - multi-agent
  - supervisor
  - 路由
---

# 第 57 章｜Supervisor Agent

> [!abstract] 本章重点
>
> - ==Supervisor 负责拆任务、选人、收结果、判断结束== — 它做调度和验收，不亲自干专业细活。
> - ==与普通 Agent 的区别在「管别人」== — 普通 Agent 直接解题，Supervisor 决定谁来解。
> - ==四种路由方式决定怎么派活== — 按角色、按能力、按负载、按条件，各有取舍。
> - ==要有终止条件，否则会无限来回== — 轮次上限、结果达标判断都得写进流程。

> [!note] 大白话
>
> - **Supervisor**：像组长：分活、催进度、验收，最后把结论交出去。

> [!info] 导航与来源
> - 原始讲义：[[第 57 章｜Supervisor Agent|打开原始讲义]]
> - [[第 56 章｜Multi-Agent 为什么出现|上一章｜第 56 章]]
> - [[第 58 章｜Multi-Agent 协作模式：串行、并行、交接与层级协作|下一章｜第 58 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#Supervisor Agent]]
- [[#二、本章一句话结论]]
- [[#三、为什么需要 Supervisor Agent]]
- [[#四、Supervisor 和普通 Agent 的区别]]
- [[#五、Supervisor 的核心职责]]
- [[#六、Supervisor 常见架构]]
- [[#七、Supervisor 的四种路由方式]]
- [[#八、本章代码目标]]
- [[#九、本章项目结构]]
- [[#十、创建目录和文件]]
- [[#十一、定义 Schema]]
- [[#十二、实现 Worker Agents]]
- [[#十三、实现 Worker Registry]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

上一章我们讲了：

```text
第 56 章｜Multi-Agent 为什么出现
```

上一章的核心结论是：

```text
Multi-Agent 不是为了炫技，而是为了解决复杂任务中的分工、上下文隔离、工具隔离、并行、审查和治理问题。
```

==这一章开始深入 Multi-Agent 里面最常见、最重要的一种模式：==

## Supervisor Agent
也就是：

```text
一个主管 Agent 负责理解用户目标、拆解任务、选择 Worker、分配任务、收集结果、处理失败、组织审查，并最终汇总输出。
```

LangGraph 官方定位是用于构建 stateful、multi-actor applications 的框架，它也单独提供了 `langgraph_supervisor` 相关能力，用于构建由 supervisor 委派给 sub-agents 的多智能体系统。

---

## 二、本章一句话结论
一句话：

```text
Supervisor Agent 是 Multi-Agent 系统里的调度中枢，它不一定亲自干所有活，而是负责把任务拆清楚、把活派给对的人、把结果收回来、把异常处理掉、把最终答案组织好。
```

口语化一点：

```text
Supervisor 就像项目经理或者技术负责人。

它不一定自己写全部代码，也不一定自己做全部数据分析。

它要做的是：
谁来干？
先干什么？
后干什么？
失败怎么办？
结果怎么合并？
最后怎么交付？
```

---

## 三、为什么需要 Supervisor Agent
上一章我们说了，一个 Agent 很难同时做好：

```text
规划
检索
分析
写作
审查
工具调用
权限控制
上下文管理
```

那多个 Agent 出现以后，又会出现新问题：

```text
这么多 Agent 谁来指挥？
谁决定下一个 Agent 是谁？
谁判断任务是否完成？
谁处理某个 Agent 的失败？
谁来合并多个 Agent 的结果？
谁来保证最终输出不是一堆碎片？
```

==这就是 Supervisor Agent 出现的原因。==

没有 Supervisor 的 Multi-Agent，很容易变成：

```text
多个 Agent 各说各话；
没人负责全局目标；
没人处理失败；
没人做最终判断；
输出结果不统一。
```

Supervisor 的价值是：

```text
让多个 Agent 从“各自执行”变成“有组织地协作”。
```

LangChain 的 Multi-Agent 文档强调，多智能体设计的核心是 context engineering，也就是决定每个 agent 看见什么、拥有什么工具、负责什么任务；Supervisor 正是用来管理这种分工和上下文边界的常见模式。

---

## 四、Supervisor 和普通 Agent 的区别
| 对比项 | 普通 Agent | Supervisor Agent |
| --- | --- | --- |
| 核心职责 | 自己完成任务 | 调度其他 Agent 完成任务 |
| 关注点 | 当前问题怎么回答 | 整个任务怎么拆、怎么派、怎么收 |
| 工具使用 | 直接调用工具 | 选择 Worker 或工具 |
| 上下文 | 关注自己的上下文 | 控制多个 Agent 的上下文 |
| 输出 | 直接输出答案 | 聚合多个 Agent 的结果 |
| 异常处理 | 自己重试 | 判断哪个子任务失败、是否重试、是否换 Agent |
| 适用场景 | 简单任务 | 复杂、多阶段、多角色任务 |


---

### 【重点内容】
这里一定要讲清楚：

```text
Supervisor 不是更强的万能 Agent。
```

它不是：

```text
我一个人全干。
```

它是：

```text
我知道谁适合干什么，然后把任务组织起来。
```

==就像技术负责人不一定每一行代码都自己写，但他要负责：==

```text
任务拆分
排期
分工
风险
验收
交付
```

Supervisor Agent 也是这个角色。

---

## 五、Supervisor 的核心职责

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

Supervisor Agent 至少有 8 个职责。

---

### 1. 理解用户目标
用户说的话通常不等于可执行任务。

比如用户说：

```text
帮我分析一下这家公司最近销售为什么下滑，并给我一个增长方案。
```

Supervisor 要先理解：

```text
这是一个经营分析任务；
需要数据分析；
需要客户反馈；
需要订单趋势；
需要归因；
需要建议；
需要报告输出。
```

---

### 2. 拆解任务
Supervisor 要把目标拆成子任务：

```text
1. 读取销售数据
2. 计算核心指标
3. 分析下降原因
4. 结合客户反馈
5. 生成增长建议
6. 输出报告
7. 审查报告
```

---

### 3. 选择 Worker Agent
不同任务交给不同 Agent：

```text
数据读取 -> Data Agent
客户反馈 -> Research Agent
归因分析 -> Analysis Agent
报告生成 -> Writer Agent
质量检查 -> Reviewer Agent
```

---

### 4. 控制上下文
Supervisor 不能把所有信息都丢给所有 Worker。

它要控制：

```text
Data Agent 看到数据要求和指标口径；
Writer Agent 看到分析结论和报告结构；
Reviewer Agent 看到最终草稿和检查标准；
Research Agent 看到调研问题和资料来源。
```

---

### 5. 处理失败和重试
如果 Data Agent 失败了，Supervisor 要判断：

```text
是否重试？
是否换一个 Agent？
是否降低任务目标？
是否请求人工介入？
是否跳过该步骤？
```

---

### 6. 聚合结果
多个 Worker 的输出不是最终答案。

Supervisor 要把它们整合成一个统一交付物：

```text
数据结论
原因分析
风险提示
增长建议
报告正文
审查意见
```

---

### 7. 做质量检查
Supervisor 可以自己检查，也可以调用 Reviewer Agent。

检查内容包括：

```text
有没有完成用户目标
有没有遗漏关键步骤
结论有没有依据
是否有冲突
是否需要补充
是否符合输出格式
```

---

### 8. 记录 Trace
Supervisor 要记录整个过程：

```text
用户目标
任务拆解
每个任务分配给谁
每个 Agent 的输入
每个 Agent 的输出
失败原因
重试次数
最终汇总
```

没有 Trace 的 Multi-Agent，很难排查问题。

---

## 六、Supervisor 常见架构
### 架构一：中心化 Supervisor
最常见。

```text
Supervisor
 ├── Research Agent
 ├── Data Agent
 ├── Writer Agent
 └── Reviewer Agent
```

所有 Worker 都回到 Supervisor。

优点：

```text
简单
可控
方便审计
适合企业系统
```

缺点：

```text
Supervisor 压力较大
并行和复杂协作要额外设计
```

---

### 架构二：Supervisor + Handoff
Supervisor 可以把任务交给某个 Agent，某个 Agent 再把控制权转给另一个 Agent。

```text
Supervisor
 ↓
Customer Agent
 ↓
Refund Agent
 ↓
Reviewer Agent
 ↓
Supervisor
```

LangChain handoffs 文档说明，handoff tools 可以让一个 agent 把对话控制权转交给另一个 agent；这适合多阶段对话、顺序约束和需要不同 agent 直接面向用户的场景。

---

### 架构三：层级 Supervisor
复杂组织里可能有多级 Supervisor。

```text
Root Supervisor
 ├── Data Supervisor
 │    ├── SQL Agent
 │    └── Chart Agent
 ├── Research Supervisor
 │    ├── Web Agent
 │    └── KB Agent
 └── Report Supervisor
      ├── Writer Agent
      └── Reviewer Agent
```

这种适合大型复杂系统，但成本和调试难度更高。

---

## 七、Supervisor 的四种路由方式
==Supervisor 最核心的能力之一就是路由。==

也就是：

```text
下一步该派给哪个 Agent？
```

常见有 4 种路由方式。

---

### 1. Rule-based Routing
基于规则。

```text
包含“数据 / 指标 / SQL” -> Data Agent
包含“报告 / 总结 / 文档” -> Writer Agent
包含“风险 / 审查 / 检查” -> Reviewer Agent
```

优点：

```text
稳定
可控
成本低
容易调试
```

缺点：

```text
灵活性差
覆盖复杂语义较弱
```

---

### 2. LLM Routing
用模型判断。

比如让模型输出：

```json
{
  "next_agent": "data_analyst",
  "reason": "用户需要分析销售数据",
  "confidence": 0.91
}
```

优点：

```text
灵活
能理解复杂语义
```

缺点：

```text
成本高
可能不稳定
需要结构化输出校验
```

---

### 3. Hybrid Routing
规则 + LLM。

推荐企业使用。

```text
高风险和高确定场景用规则；
复杂语义判断用 LLM；
最终结果再做 schema 校验。
```

---

### 4. Tool-based Handoff
Supervisor 把每个 Worker 看成一个 tool。

比如：

```text
transfer_to_data_agent
transfer_to_writer_agent
transfer_to_reviewer_agent
```

`langgraph_supervisor` 提供 `create_handoff_tool` 这类能力，用来创建可以把控制权交给指定 agent 的 handoff tool；官方 reference 也提供 `create_supervisor` 来创建 multi-agent supervisor。

---

## 八、本章代码目标
这一章我们实现一个更完整的教学版 Supervisor Agent。

比第 56 章更进一步：

```text
1. 支持 Task Plan
2. 支持 Worker Registry
3. 支持 Rule-based Routing
4. 支持任务依赖
5. 支持失败重试
6. 支持动态 Replan
7. 支持 Reviewer 审查
8. 支持 Trace 记录
9. 支持 FastAPI 接口
10. 提供 LangGraph Supervisor 真实写法参考
```

---

## 九、本章项目结构
新增目录：

```text
ai-agent-course/
├── app/
│   ├── supervisor_agent/
│   │   ├── __init__.py
│   │   ├── schemas.py
│   │   ├── workers.py
│   │   ├── registry.py
│   │   ├── planner.py
│   │   ├── router.py
│   │   ├── reviewer.py
│   │   ├── supervisor.py
│   │   ├── service.py
│   │   ├── langgraph_example.py
│   │   ├── demo_01_plan.py
│   │   ├── demo_02_worker_registry.py
│   │   ├── demo_03_route.py
│   │   ├── demo_04_supervisor_run.py
│   │   ├── demo_05_retry.py
│   │   ├── demo_06_review.py
│   │   └── demo_07_full_flow.py
│   │
│   ├── api/
│   │   └── v1/
│   │       └── supervisor_agent.py
│
├── scripts/
│   ├── test_multi57_01_plan.py
│   ├── test_multi57_02_worker_registry.py
│   ├── test_multi57_03_route.py
│   ├── test_multi57_04_supervisor_run.py
│   ├── test_multi57_05_retry.py
│   ├── test_multi57_06_review.py
│   └── test_multi57_07_full_flow.py
```

---

## 十、创建目录和文件
执行：

```bash
mkdir -p app/supervisor_agent

touch app/supervisor_agent/__init__.py
touch app/supervisor_agent/schemas.py
touch app/supervisor_agent/workers.py
touch app/supervisor_agent/registry.py
touch app/supervisor_agent/planner.py
touch app/supervisor_agent/router.py
touch app/supervisor_agent/reviewer.py
touch app/supervisor_agent/supervisor.py
touch app/supervisor_agent/service.py
touch app/supervisor_agent/langgraph_example.py
touch app/supervisor_agent/demo_01_plan.py
touch app/supervisor_agent/demo_02_worker_registry.py
touch app/supervisor_agent/demo_03_route.py
touch app/supervisor_agent/demo_04_supervisor_run.py
touch app/supervisor_agent/demo_05_retry.py
touch app/supervisor_agent/demo_06_review.py
touch app/supervisor_agent/demo_07_full_flow.py

touch app/api/v1/supervisor_agent.py

touch scripts/test_multi57_01_plan.py
touch scripts/test_multi57_02_worker_registry.py
touch scripts/test_multi57_03_route.py
touch scripts/test_multi57_04_supervisor_run.py
touch scripts/test_multi57_05_retry.py
touch scripts/test_multi57_06_review.py
touch scripts/test_multi57_07_full_flow.py
```

---

## 十一、定义 Schema
打开：

```text
app/supervisor_agent/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class SupervisorWorkerRole(str, Enum):
    RESEARCHER = "researcher"
    DATA_ANALYST = "data_analyst"
    WRITER = "writer"
    REVIEWER = "reviewer"
    GENERAL = "general"


class SupervisorTaskStatus(str, Enum):
    PENDING = "pending"
    READY = "ready"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"
    SKIPPED = "skipped"


class SupervisorRunStatus(str, Enum):
    SUCCESS = "success"
    FAILED = "failed"
    PARTIAL_SUCCESS = "partial_success"


@dataclass
class SupervisorTask:
    task_id: str
    title: str
    description: str
    preferred_role: SupervisorWorkerRole
    dependencies: list[str] = field(default_factory=list)
    status: SupervisorTaskStatus = SupervisorTaskStatus.PENDING
    retry_count: int = 0
    max_retries: int = 1
    result: str | None = None
    error_message: str | None = None


@dataclass
class SupervisorPlan:
    plan_id: str
    user_goal: str
    tasks: list[SupervisorTask]


@dataclass
class WorkerCapability:
    role: SupervisorWorkerRole
    name: str
    description: str
    skills: list[str]
    tools: list[str] = field(default_factory=list)


@dataclass
class WorkerRunInput:
    task: SupervisorTask
    user_goal: str
    context: str


@dataclass
class WorkerRunOutput:
    role: SupervisorWorkerRole
    task_id: str
    success: bool
    summary: str
    details: str
    error_message: str | None = None
    warnings: list[str] = field(default_factory=list)


@dataclass
class SupervisorRouteDecision:
    task_id: str
    selected_role: SupervisorWorkerRole
    reason: str
    confidence: float = 0.8


@dataclass
class SupervisorReviewResult:
    passed: bool
    score: int
    issues: list[str]
    suggestions: list[str]


@dataclass
class SupervisorTrace:
    event: str
    message: str
    data: dict[str, Any] = field(default_factory=dict)


@dataclass
class SupervisorState:
    user_goal: str
    plan: SupervisorPlan | None = None
    worker_outputs: list[WorkerRunOutput] = field(default_factory=list)
    review: SupervisorReviewResult | None = None
    final_answer: str | None = None
    traces: list[SupervisorTrace] = field(default_factory=list)


@dataclass
class SupervisorRunRequest:
    user_goal: str
    enable_review: bool = True
    enable_retry: bool = True


@dataclass
class SupervisorRunResult:
    status: SupervisorRunStatus
    user_goal: str
    plan: SupervisorPlan
    worker_outputs: list[WorkerRunOutput]
    review: SupervisorReviewResult | None
    final_answer: str
    traces: list[SupervisorTrace]
```

---

### 【重点内容】
这一章的 `SupervisorTask` 比上一章更完整。

它支持：

```text
dependencies
status
retry_count
max_retries
result
error_message
```

这才像一个真正的任务调度系统。

Supervisor 不只是简单 for 循环执行。

它要关心：

```text
任务是否 ready
依赖是否完成
失败能不能重试
最终是否部分成功
```

---

## 十二、实现 Worker Agents
打开：

```text
app/supervisor_agent/workers.py
```

写入：

```python
from app.supervisor_agent.schemas import (
    SupervisorWorkerRole,
    WorkerRunInput,
    WorkerRunOutput,
)


class BaseSupervisorWorker:
    role: SupervisorWorkerRole

    def run(
        self,
        run_input: WorkerRunInput,
    ) -> WorkerRunOutput:
        raise NotImplementedError


class ResearchWorker(BaseSupervisorWorker):
    role = SupervisorWorkerRole.RESEARCHER

    def run(
        self,
        run_input: WorkerRunInput,
    ) -> WorkerRunOutput:
        details = f"""
Research Worker 输出：

任务：
{run_input.task.title}

研究结果：
1. 复杂任务往往需要多个专业角色协作。
2. Supervisor 适合负责任务拆解、调度、结果聚合和异常处理。
3. Worker Agent 应该只关注自己的任务边界。
4. 企业级系统中，Supervisor 需要配合 Trace、权限和审查机制。

上下文摘要：
{run_input.context[:300]}
""".strip()

        return WorkerRunOutput(
            role=self.role,
            task_id=run_input.task.task_id,
            success=True,
            summary="Research Worker 已完成背景研究。",
            details=details,
        )


class DataAnalystWorker(BaseSupervisorWorker):
    role = SupervisorWorkerRole.DATA_ANALYST

    def run(
        self,
        run_input: WorkerRunInput,
    ) -> WorkerRunOutput:
        if "失败测试" in run_input.user_goal and run_input.task.retry_count == 0:
            return WorkerRunOutput(
                role=self.role,
                task_id=run_input.task.task_id,
                success=False,
                summary="Data Analyst Worker 执行失败。",
                details="",
                error_message="模拟数据源超时，首次执行失败。",
            )

        details = f"""
Data Analyst Worker 输出：

分析思路：
1. 先确认指标口径：收入、订单量、转化率、客单价。
2. 再比较趋势：环比、同比、渠道维度、客户分层。
3. 再定位异常：哪个渠道、哪个产品、哪个客户群下降明显。
4. 最后输出经营建议：修复漏斗、优化活动、召回高价值客户。

任务说明：
{run_input.task.description}
""".strip()

        return WorkerRunOutput(
            role=self.role,
            task_id=run_input.task.task_id,
            success=True,
            summary="Data Analyst Worker 已完成数据分析。",
            details=details,
        )


class WriterWorker(BaseSupervisorWorker):
    role = SupervisorWorkerRole.WRITER

    def run(
        self,
        run_input: WorkerRunInput,
    ) -> WorkerRunOutput:
        details = f"""
Writer Worker 输出：

# 结构化报告草稿

## 一、任务目标

{run_input.user_goal}

## 二、已有结论摘要

{run_input.context[:800]}

## 三、初步结论

Supervisor Agent 的价值是把复杂任务拆成多个可执行子任务，并把子任务交给合适的 Worker Agent。
在这个过程中，Supervisor 负责调度、上下文控制、失败重试、结果聚合和最终交付。

## 四、建议

1. 简单任务不要使用 Supervisor。
2. 复杂任务要明确 Agent 职责。
3. 每个 Worker 的上下文要尽量精简。
4. 高风险工具要有审批。
5. 每一步都要记录 Trace。
""".strip()

        return WorkerRunOutput(
            role=self.role,
            task_id=run_input.task.task_id,
            success=True,
            summary="Writer Worker 已完成报告草稿。",
            details=details,
        )


class GeneralWorker(BaseSupervisorWorker):
    role = SupervisorWorkerRole.GENERAL

    def run(
        self,
        run_input: WorkerRunInput,
    ) -> WorkerRunOutput:
        return WorkerRunOutput(
            role=self.role,
            task_id=run_input.task.task_id,
            success=True,
            summary="General Worker 已完成通用任务。",
            details=(
                f"通用处理结果：{run_input.task.title}\n"
                f"任务描述：{run_input.task.description}"
            ),
        )
```

---

## 十三、实现 Worker Registry
打开：

```text
app/supervisor_agent/registry.py
```

写入：

```python
from app.supervisor_agent.schemas import (
    SupervisorWorkerRole,
    WorkerCapability,
)
from app.supervisor_agent.workers import (
    BaseSupervisorWorker,
    DataAnalystWorker,
    GeneralWorker,
    ResearchWorker,
    WriterWorker,
)


class WorkerRegistry:
    def __init__(self):
        self.workers: dict[SupervisorWorkerRole, BaseSupervisorWorker] = {}
        self.capabilities: dict[SupervisorWorkerRole, WorkerCapability] = {}

        self.register(
            ResearchWorker(),
            WorkerCapability(
                role=SupervisorWorkerRole.RESEARCHER,
                name="Research Worker",
                description="负责背景资料整理、资料检索思路、业务调研。",
                skills=["research", "summary", "background"],
                tools=["search_kb", "web_search"],
            ),
        )

        self.register(
            DataAnalystWorker(),
            WorkerCapability(
                role=SupervisorWorkerRole.DATA_ANALYST,
                name="Data Analyst Worker",
                description="负责指标分析、数据口径、趋势和异常归因。",
                skills=["data_analysis", "metrics", "sql", "insight"],
                tools=["query_sql", "read_csv", "chart"],
            ),
        )

        self.register(
            WriterWorker(),
            WorkerCapability(
                role=SupervisorWorkerRole.WRITER,
                name="Writer Worker",
                description="负责结构化报告、总结、最终表达。",
                skills=["writing", "report", "markdown"],
                tools=["write_report"],
            ),
        )

        self.register(
            GeneralWorker(),
            WorkerCapability(
                role=SupervisorWorkerRole.GENERAL,
                name="General Worker",
                description="负责无法归类的通用任务。",
                skills=["general"],
                tools=[],
            ),
        )

    def register(
        self,
        worker: BaseSupervisorWorker,
        capability: WorkerCapability,
    ) -> None:
        self.workers[capability.role] = worker
        self.capabilities[capability.role] = capability

    def get_worker(
        self,
        role: SupervisorWorkerRole,
    ) -> BaseSupervisorWorker | None:
        return self.workers.get(role)

    def list_capabilities(self) -> list[WorkerCapability]:
        return list(self.capabilities.values())


worker_registry = WorkerRegistry()
```

---

### 【重点内容】
Registry 是 Supervisor 的“组织架构表”。

它告诉 Supervisor：

```text
系统里有哪些 Worker；
每个 Worker 擅长什么；
每个 Worker 有哪些工具；
每个 Worker 的角色是什么。
```

==后面 Supervisor 选 Worker，本质上就是查这个 Registry。==

---

## 十四、实现 Planner
打开：

```text
app/supervisor_agent/planner.py
```

写入：

```python
import uuid

from app.supervisor_agent.schemas import (
    SupervisorPlan,
    SupervisorTask,
    SupervisorWorkerRole,
)


class SupervisorPlanner:
    def create_plan(
        self,
        user_goal: str,
    ) -> SupervisorPlan:
        tasks: list[SupervisorTask] = []

        research_task_id = self._new_task_id()
        tasks.append(
            SupervisorTask(
                task_id=research_task_id,
                title="背景和任务理解",
                description="理解用户目标，整理任务背景、关键问题和资料需求。",
                preferred_role=SupervisorWorkerRole.RESEARCHER,
                dependencies=[],
            )
        )

        data_task_id = None

        if any(keyword in user_goal for keyword in ["数据", "指标", "销售", "经营", "收入", "分析"]):
            data_task_id = self._new_task_id()
            tasks.append(
                SupervisorTask(
                    task_id=data_task_id,
                    title="数据和指标分析",
                    description="分析关键指标、趋势变化、异常原因和可能的业务解释。",
                    preferred_role=SupervisorWorkerRole.DATA_ANALYST,
                    dependencies=[research_task_id],
                    max_retries=2,
                )
            )

        writer_dependencies = [research_task_id]

        if data_task_id:
            writer_dependencies.append(data_task_id)

        tasks.append(
            SupervisorTask(
                task_id=self._new_task_id(),
                title="结构化报告生成",
                description="基于已有研究和分析结果，生成结构化报告和建议。",
                preferred_role=SupervisorWorkerRole.WRITER,
                dependencies=writer_dependencies,
            )
        )

        return SupervisorPlan(
            plan_id=f"supervisor_plan_{uuid.uuid4().hex[:12]}",
            user_goal=user_goal,
            tasks=tasks,
        )

    def _new_task_id(self) -> str:
        return f"task_{uuid.uuid4().hex[:10]}"
```

---

## 十五、实现 Router
打开：

```text
app/supervisor_agent/router.py
```

写入：

```python
from app.supervisor_agent.schemas import (
    SupervisorRouteDecision,
    SupervisorTask,
    SupervisorWorkerRole,
    WorkerCapability,
)


class SupervisorRouter:
    def route(
        self,
        task: SupervisorTask,
        capabilities: list[WorkerCapability],
    ) -> SupervisorRouteDecision:
        available_roles = {
            capability.role
            for capability in capabilities
        }

        if task.preferred_role in available_roles:
            return SupervisorRouteDecision(
                task_id=task.task_id,
                selected_role=task.preferred_role,
                reason=f"任务 preferred_role 为 {task.preferred_role.value}，且 Worker 可用。",
                confidence=0.9,
            )

        selected_role = self._fallback_route(
            task=task,
            available_roles=available_roles,
        )

        return SupervisorRouteDecision(
            task_id=task.task_id,
            selected_role=selected_role,
            reason="preferred_role 不可用，已使用 fallback 路由。",
            confidence=0.6,
        )

    def _fallback_route(
        self,
        task: SupervisorTask,
        available_roles: set[SupervisorWorkerRole],
    ) -> SupervisorWorkerRole:
        text = f"{task.title} {task.description}"

        if any(keyword in text for keyword in ["数据", "指标", "分析"]):
            if SupervisorWorkerRole.DATA_ANALYST in available_roles:
                return SupervisorWorkerRole.DATA_ANALYST

        if any(keyword in text for keyword in ["报告", "总结", "输出"]):
            if SupervisorWorkerRole.WRITER in available_roles:
                return SupervisorWorkerRole.WRITER

        if SupervisorWorkerRole.RESEARCHER in available_roles:
            return SupervisorWorkerRole.RESEARCHER

        return SupervisorWorkerRole.GENERAL
```

---

## 十六、实现 Reviewer
打开：

```text
app/supervisor_agent/reviewer.py
```

写入：

```python
from app.supervisor_agent.schemas import SupervisorReviewResult


class SupervisorReviewer:
    def review(
        self,
        user_goal: str,
        final_answer: str,
    ) -> SupervisorReviewResult:
        issues: list[str] = []
        suggestions: list[str] = []

        score = 100

        if "Supervisor" not in final_answer:
            issues.append("最终回答没有明确说明 Supervisor 的价值。")
            score -= 20

        if "任务" not in final_answer:
            issues.append("最终回答缺少任务拆解相关内容。")
            score -= 15

        if "Trace" not in final_answer:
            suggestions.append("建议补充 Trace 和可观测性设计。")
            score -= 5

        if any(keyword in user_goal for keyword in ["数据", "销售", "经营"]) and "数据" not in final_answer:
            issues.append("用户目标涉及数据分析，但最终回答缺少数据分析内容。")
            score -= 20

        if not suggestions:
            suggestions.append("整体结构完整，可以继续补充真实 LangGraph 版本和生产落地细节。")

        return SupervisorReviewResult(
            passed=len(issues) == 0,
            score=max(score, 0),
            issues=issues,
            suggestions=suggestions,
        )
```

---

## 十七、实现 Supervisor Agent
打开：

```text
app/supervisor_agent/supervisor.py
```

写入：

```python
from dataclasses import asdict

from app.supervisor_agent.planner import SupervisorPlanner
from app.supervisor_agent.registry import worker_registry
from app.supervisor_agent.reviewer import SupervisorReviewer
from app.supervisor_agent.router import SupervisorRouter
from app.supervisor_agent.schemas import (
    SupervisorRunRequest,
    SupervisorRunResult,
    SupervisorRunStatus,
    SupervisorState,
    SupervisorTask,
    SupervisorTaskStatus,
    SupervisorTrace,
    WorkerRunInput,
)


class SupervisorAgent:
    def __init__(self):
        self.planner = SupervisorPlanner()
        self.registry = worker_registry
        self.router = SupervisorRouter()
        self.reviewer = SupervisorReviewer()

    def run(
        self,
        request: SupervisorRunRequest,
    ) -> SupervisorRunResult:
        state = SupervisorState(
            user_goal=request.user_goal
        )

        self._trace(
            state,
            "run_started",
            "Supervisor 开始执行。",
            {
                "user_goal": request.user_goal,
            },
        )

        plan = self.planner.create_plan(
            request.user_goal
        )
        state.plan = plan

        self._trace(
            state,
            "plan_created",
            f"已创建任务计划：{plan.plan_id}",
            {
                "tasks": [asdict(task) for task in plan.tasks],
            },
        )

        self._refresh_ready_tasks(plan.tasks)

        while True:
            ready_task = self._get_next_ready_task(plan.tasks)

            if not ready_task:
                break

            self._execute_task(
                state=state,
                task=ready_task,
                enable_retry=request.enable_retry,
            )

            self._refresh_ready_tasks(plan.tasks)

        final_answer = self._build_final_answer(state)

        if request.enable_review:
            review = self.reviewer.review(
                user_goal=request.user_goal,
                final_answer=final_answer,
            )
            state.review = review

            self._trace(
                state,
                "review_completed",
                f"Review 完成，score={review.score}, passed={review.passed}",
                asdict(review),
            )

            if review.suggestions:
                final_answer += "\n\n## Review 建议\n"
                for suggestion in review.suggestions:
                    final_answer += f"- {suggestion}\n"

        state.final_answer = final_answer

        status = self._determine_status(plan.tasks)

        self._trace(
            state,
            "run_finished",
            f"Supervisor 执行完成，status={status.value}",
            {
                "status": status.value,
            },
        )

        return SupervisorRunResult(
            status=status,
            user_goal=state.user_goal,
            plan=plan,
            worker_outputs=state.worker_outputs,
            review=state.review,
            final_answer=state.final_answer,
            traces=state.traces,
        )

    def _execute_task(
        self,
        state: SupervisorState,
        task: SupervisorTask,
        enable_retry: bool,
    ) -> None:
        task.status = SupervisorTaskStatus.RUNNING

        capabilities = self.registry.list_capabilities()
        decision = self.router.route(
            task=task,
            capabilities=capabilities,
        )

        self._trace(
            state,
            "task_routed",
            f"任务 {task.title} 路由给 {decision.selected_role.value}",
            asdict(decision),
        )

        worker = self.registry.get_worker(decision.selected_role)

        if not worker:
            task.status = SupervisorTaskStatus.FAILED
            task.error_message = f"未找到 Worker：{decision.selected_role.value}"

            self._trace(
                state,
                "worker_not_found",
                task.error_message,
                {},
            )
            return

        context = self._build_task_context(
            state=state,
            task=task,
        )

        while True:
            output = worker.run(
                WorkerRunInput(
                    task=task,
                    user_goal=state.user_goal,
                    context=context,
                )
            )

            if output.success:
                state.worker_outputs.append(output)
                task.status = SupervisorTaskStatus.SUCCESS
                task.result = output.summary

                self._trace(
                    state,
                    "task_success",
                    f"任务成功：{task.title}",
                    {
                        "task_id": task.task_id,
                        "role": output.role.value,
                        "summary": output.summary,
                    },
                )
                return

            task.retry_count += 1
            task.error_message = output.error_message

            self._trace(
                state,
                "task_failed",
                f"任务失败：{task.title}",
                {
                    "task_id": task.task_id,
                    "retry_count": task.retry_count,
                    "error_message": output.error_message,
                },
            )

            if not enable_retry or task.retry_count > task.max_retries:
                task.status = SupervisorTaskStatus.FAILED
                return

            self._trace(
                state,
                "task_retry",
                f"准备重试任务：{task.title}",
                {
                    "task_id": task.task_id,
                    "retry_count": task.retry_count,
                },
            )

    def _refresh_ready_tasks(
        self,
        tasks: list[SupervisorTask],
    ) -> None:
        success_ids = {
            task.task_id
            for task in tasks
            if task.status == SupervisorTaskStatus.SUCCESS
        }

        for task in tasks:
            if task.status != SupervisorTaskStatus.PENDING:
                continue

            if all(dep in success_ids for dep in task.dependencies):
                task.status = SupervisorTaskStatus.READY

    def _get_next_ready_task(
        self,
        tasks: list[SupervisorTask],
    ) -> SupervisorTask | None:
        for task in tasks:
            if task.status == SupervisorTaskStatus.READY:
                return task

        return None

    def _build_task_context(
        self,
        state: SupervisorState,
        task: SupervisorTask,
    ) -> str:
        previous = "\n\n".join(
            f"{output.role.value}：{output.summary}\n{output.details}"
            for output in state.worker_outputs
        )

        return f"""
用户目标：
{state.user_goal}

当前任务：
{task.title}
{task.description}

依赖任务：
{", ".join(task.dependencies) or "无"}

已有 Worker 输出：
{previous or "暂无"}
""".strip()

    def _build_final_answer(
        self,
        state: SupervisorState,
    ) -> str:
        assert state.plan is not None

        lines = [
            "# Supervisor Agent 执行报告",
            "",
            f"用户目标：{state.user_goal}",
            "",
            "## 一、任务计划",
        ]

        for task in state.plan.tasks:
            lines.append(
                f"- {task.title}｜{task.preferred_role.value}｜{task.status.value}"
            )

        lines.extend([
            "",
            "## 二、Worker 输出",
        ])

        for output in state.worker_outputs:
            lines.extend([
                "",
                f"### {output.role.value}",
                output.details,
            ])

        failed_tasks = [
            task for task in state.plan.tasks
            if task.status == SupervisorTaskStatus.FAILED
        ]

        if failed_tasks:
            lines.extend([
                "",
                "## 三、失败任务",
            ])

            for task in failed_tasks:
                lines.append(
                    f"- {task.title}：{task.error_message}"
                )

        lines.extend([
            "",
            "## 四、Supervisor 总结",
            (
                "Supervisor Agent 的核心价值在于：它把复杂目标拆成多个可执行任务，"
                "根据 Worker 能力进行路由，控制每个 Worker 的上下文，"
                "处理失败和重试，并最终把多个 Worker 的结果合并成统一交付物。"
            ),
            "",
            "## 五、Trace 价值",
            (
                "在企业级 Multi-Agent 系统里，Trace 非常关键。"
                "它可以记录每一步任务拆解、路由、执行、失败、重试、审查和最终交付，"
                "方便调试、审计和持续优化。"
            ),
        ])

        return "\n".join(lines)

    def _determine_status(
        self,
        tasks: list[SupervisorTask],
    ) -> SupervisorRunStatus:
        success_count = sum(
            1 for task in tasks
            if task.status == SupervisorTaskStatus.SUCCESS
        )
        failed_count = sum(
            1 for task in tasks
            if task.status == SupervisorTaskStatus.FAILED
        )

        if failed_count == 0:
            return SupervisorRunStatus.SUCCESS

        if success_count > 0:
            return SupervisorRunStatus.PARTIAL_SUCCESS

        return SupervisorRunStatus.FAILED

    def _trace(
        self,
        state: SupervisorState,
        event: str,
        message: str,
        data: dict,
    ) -> None:
        state.traces.append(
            SupervisorTrace(
                event=event,
                message=message,
                data=data,
            )
        )
```

---

### 【重点内容】
这一版 Supervisor 已经比上一章完整很多。

它支持：

```text
任务计划
依赖检查
READY 状态
Worker 路由
失败重试
最终状态判断
Reviewer 审查
Trace 记录
```

==这就是一个企业级 Supervisor Agent 的最小雏形。==

---

## 十八、封装 Service
打开：

```text
app/supervisor_agent/service.py
```

写入：

```python
from dataclasses import asdict

from app.supervisor_agent.planner import SupervisorPlanner
from app.supervisor_agent.registry import worker_registry
from app.supervisor_agent.router import SupervisorRouter
from app.supervisor_agent.schemas import SupervisorRunRequest
from app.supervisor_agent.supervisor import SupervisorAgent


class SupervisorAgentService:
    def __init__(self):
        self.supervisor = SupervisorAgent()
        self.planner = SupervisorPlanner()
        self.router = SupervisorRouter()
        self.registry = worker_registry

    def create_plan(
        self,
        user_goal: str,
    ) -> dict:
        return asdict(
            self.planner.create_plan(user_goal)
        )

    def list_workers(self) -> list[dict]:
        return [
            asdict(item)
            for item in self.registry.list_capabilities()
        ]

    def route_task(
        self,
        task_title: str,
        task_description: str,
        preferred_role: str = "general",
    ) -> dict:
        from app.supervisor_agent.schemas import (
            SupervisorTask,
            SupervisorWorkerRole,
        )

        task = SupervisorTask(
            task_id="task_demo",
            title=task_title,
            description=task_description,
            preferred_role=SupervisorWorkerRole(preferred_role),
        )

        decision = self.router.route(
            task=task,
            capabilities=self.registry.list_capabilities(),
        )

        return asdict(decision)

    def run(
        self,
        user_goal: str,
        enable_review: bool = True,
        enable_retry: bool = True,
    ) -> dict:
        result = self.supervisor.run(
            SupervisorRunRequest(
                user_goal=user_goal,
                enable_review=enable_review,
                enable_retry=enable_retry,
            )
        )

        return asdict(result)


supervisor_agent_service = SupervisorAgentService()
```

---

## 十九、真实 LangGraph Supervisor 示例
打开：

```text
app/supervisor_agent/langgraph_example.py
```

写入：

```python
"""
真实 LangGraph Supervisor 参考写法。

说明：
1. 这个文件用于讲课展示。
2. 真正运行需要安装：
   uv add langgraph langgraph-supervisor langchain-openai
3. 需要配置真实模型 API Key。
4. 本课程主流程仍使用教学版 Supervisor，保证下载后可直接运行。
"""


def langgraph_supervisor_example_code() -> str:
    return r'''
from langchain_openai import ChatOpenAI
from langgraph.prebuilt import create_react_agent
from langgraph_supervisor import create_supervisor


model = ChatOpenAI(model="gpt-4.1")


research_agent = create_react_agent(
    model=model,
    tools=[search_web, search_enterprise_kb],
    name="research_agent",
    prompt="你是 Research Agent，只负责资料检索和事实整理，不负责写最终报告。",
)

data_agent = create_react_agent(
    model=model,
    tools=[query_sales_data, calculate_metrics],
    name="data_agent",
    prompt="你是 Data Agent，只负责数据查询、指标计算和异常分析。",
)

writer_agent = create_react_agent(
    model=model,
    tools=[],
    name="writer_agent",
    prompt="你是 Writer Agent，只负责把已有结论写成结构化报告。",
)

workflow = create_supervisor(
    agents=[
        research_agent,
        data_agent,
        writer_agent,
    ],
    model=model,
    prompt=(
        "你是 Supervisor Agent。"
        "你的职责是理解用户目标、选择合适的 Agent、分配任务、"
        "收集结果，并最终输出结构化答案。"
    ),
)

app = workflow.compile()

result = app.invoke({
    "messages": [
        {
            "role": "user",
            "content": "分析最近 3 个月销售下滑原因，并输出经营分析报告。",
        }
    ]
})
'''
```

`create_supervisor` 的官方 reference 显示它用于创建 multi-agent supervisor，并支持传入 agents、model、tools、prompt、response_format、parallel_tool_calls、handoff_tool_prefix、add_handoff_messages 等参数。

---

## 二十、Demo 01：创建计划
打开：

```text
app/supervisor_agent/demo_01_plan.py
```

写入：

```python
from app.supervisor_agent.service import supervisor_agent_service


def main():
    plan = supervisor_agent_service.create_plan(
        "帮我分析最近 3 个月销售数据，找出收入下降原因，并输出经营分析报告。"
    )

    print(plan)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi57_01_plan.py
```

写入：

```python
from app.supervisor_agent.demo_01_plan import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_multi57_01_plan.py
```

---

## 二十一、Demo 02：Worker Registry
打开：

```text
app/supervisor_agent/demo_02_worker_registry.py
```

写入：

```python
from app.supervisor_agent.service import supervisor_agent_service


def main():
    workers = supervisor_agent_service.list_workers()

    for worker in workers:
        print(worker)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi57_02_worker_registry.py
```

写入：

```python
from app.supervisor_agent.demo_02_worker_registry import main


if __name__ == "__main__":
    main()
```

---

## 二十二、Demo 03：任务路由
打开：

```text
app/supervisor_agent/demo_03_route.py
```

写入：

```python
from app.supervisor_agent.service import supervisor_agent_service


def main():
    cases = [
        {
            "task_title": "分析销售数据",
            "task_description": "计算收入、订单量和转化率变化。",
            "preferred_role": "data_analyst",
        },
        {
            "task_title": "生成报告",
            "task_description": "输出结构化经营分析报告。",
            "preferred_role": "writer",
        },
        {
            "task_title": "整理背景",
            "task_description": "整理行业背景和业务上下文。",
            "preferred_role": "researcher",
        },
    ]

    for case in cases:
        decision = supervisor_agent_service.route_task(**case)
        print(decision)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi57_03_route.py
```

写入：

```python
from app.supervisor_agent.demo_03_route import main


if __name__ == "__main__":
    main()
```

---

## 二十三、Demo 04：Supervisor Run
打开：

```text
app/supervisor_agent/demo_04_supervisor_run.py
```

写入：

```python
from app.supervisor_agent.service import supervisor_agent_service


def main():
    result = supervisor_agent_service.run(
        user_goal="帮我解释 Supervisor Agent 的作用，并输出一份结构化说明。",
        enable_review=True,
        enable_retry=True,
    )

    print("status:", result["status"])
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
scripts/test_multi57_04_supervisor_run.py
```

写入：

```python
from app.supervisor_agent.demo_04_supervisor_run import main


if __name__ == "__main__":
    main()
```

---

## 二十四、Demo 05：失败重试
打开：

```text
app/supervisor_agent/demo_05_retry.py
```

写入：

```python
from app.supervisor_agent.service import supervisor_agent_service


def main():
    result = supervisor_agent_service.run(
        user_goal=(
            "失败测试：帮我分析最近 3 个月销售数据，"
            "找出收入下降原因，并输出经营分析报告。"
        ),
        enable_review=True,
        enable_retry=True,
    )

    print("status:", result["status"])
    print("=" * 100)
    print("tasks:")
    for task in result["plan"]["tasks"]:
        print(
            task["title"],
            task["status"],
            "retry_count=",
            task["retry_count"],
            "error=",
            task["error_message"],
        )

    print("=" * 100)
    print("traces:")
    for trace in result["traces"]:
        print(trace["event"], trace["message"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi57_05_retry.py
```

写入：

```python
from app.supervisor_agent.demo_05_retry import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_multi57_05_retry.py
```

---

## 二十五、Demo 06：Review
打开：

```text
app/supervisor_agent/demo_06_review.py
```

写入：

```python
from dataclasses import asdict

from app.supervisor_agent.reviewer import SupervisorReviewer


def main():
    reviewer = SupervisorReviewer()

    answer = """
# Supervisor Agent 执行报告

Supervisor 负责任务拆解、Worker 调度和结果汇总。
任务拆解可以让复杂目标更容易执行。
Trace 可以帮助排查问题。
"""

    review = reviewer.review(
        user_goal="解释 Supervisor Agent 的价值",
        final_answer=answer,
    )

    print(asdict(review))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi57_06_review.py
```

写入：

```python
from app.supervisor_agent.demo_06_review import main


if __name__ == "__main__":
    main()
```

---

## 二十六、Demo 07：完整流程
打开：

```text
app/supervisor_agent/demo_07_full_flow.py
```

写入：

```python
from app.supervisor_agent.service import supervisor_agent_service


def main():
    result = supervisor_agent_service.run(
        user_goal=(
            "帮我分析最近 3 个月销售数据，找出收入下降原因，"
            "并输出一份经营分析报告，同时说明 Supervisor Agent 如何调度多个 Worker。"
        ),
        enable_review=True,
        enable_retry=True,
    )

    print("status:", result["status"])
    print("=" * 100)

    print("plan:")
    print("plan_id:", result["plan"]["plan_id"])
    for task in result["plan"]["tasks"]:
        print(
            "-",
            task["title"],
            task["preferred_role"],
            task["dependencies"],
            task["status"],
        )

    print("=" * 100)
    print("worker_outputs:")
    for output in result["worker_outputs"]:
        print(output["role"], output["summary"])

    print("=" * 100)
    print("review:")
    print(result["review"])

    print("=" * 100)
    print("traces:")
    for trace in result["traces"]:
        print(trace["event"], trace["message"])

    print("=" * 100)
    print("final_answer:")
    print(result["final_answer"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi57_07_full_flow.py
```

写入：

```python
from app.supervisor_agent.demo_07_full_flow import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_multi57_07_full_flow.py
```

---

## 二十七、FastAPI 接口设计
本章提供 5 个接口：

```http
POST /supervisor-agent/plan
GET  /supervisor-agent/workers
POST /supervisor-agent/route
POST /supervisor-agent/run
GET  /supervisor-agent/health
```

---

## 二十八、实现 FastAPI Router
打开：

```text
app/api/v1/supervisor_agent.py
```

写入：

```python
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.schemas.response import ApiResponse
from app.supervisor_agent.service import supervisor_agent_service


router = APIRouter()


class SupervisorPlanApiRequest(BaseModel):
    user_goal: str = Field(..., min_length=1)


class SupervisorRouteApiRequest(BaseModel):
    task_title: str = Field(..., min_length=1)
    task_description: str = Field(..., min_length=1)
    preferred_role: str = Field(default="general")


class SupervisorRunApiRequest(BaseModel):
    user_goal: str = Field(..., min_length=1)
    enable_review: bool = True
    enable_retry: bool = True


@router.post(
    "/supervisor-agent/plan",
    response_model=ApiResponse[dict],
)
async def create_plan(
    request: SupervisorPlanApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=supervisor_agent_service.create_plan(
            request.user_goal
        )
    )


@router.get(
    "/supervisor-agent/workers",
    response_model=ApiResponse[list[dict]],
)
async def list_workers() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=supervisor_agent_service.list_workers()
    )


@router.post(
    "/supervisor-agent/route",
    response_model=ApiResponse[dict],
)
async def route_task(
    request: SupervisorRouteApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=supervisor_agent_service.route_task(
            task_title=request.task_title,
            task_description=request.task_description,
            preferred_role=request.preferred_role,
        )
    )


@router.post(
    "/supervisor-agent/run",
    response_model=ApiResponse[dict],
)
async def run_supervisor(
    request: SupervisorRunApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=supervisor_agent_service.run(
            user_goal=request.user_goal,
            enable_review=request.enable_review,
            enable_retry=request.enable_retry,
        )
    )


@router.get(
    "/supervisor-agent/health",
    response_model=ApiResponse[dict],
)
async def health() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data={
            "status": "ok",
            "service": "Supervisor Agent",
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
from app.api.v1.supervisor_agent import router as supervisor_agent_router
```

注册：

```python
api_router.include_router(
    supervisor_agent_router,
    tags=["Supervisor Agent"],
)
```

---

## 三十、测试 FastAPI 接口
启动：

```bash
uv run uvicorn app.main:app --reload
```

创建计划：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/supervisor-agent/plan" \
  -H "Content-Type: application/json" \
  -d '{
    "user_goal": "帮我分析最近 3 个月销售数据，找出收入下降原因，并输出经营分析报告。"
  }'
```

查看 Worker：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/supervisor-agent/workers"
```

测试路由：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/supervisor-agent/route" \
  -H "Content-Type: application/json" \
  -d '{
    "task_title": "分析销售数据",
    "task_description": "计算收入、订单量和转化率变化。",
    "preferred_role": "data_analyst"
  }'
```

完整运行：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/supervisor-agent/run" \
  -H "Content-Type: application/json" \
  -d '{
    "user_goal": "帮我分析最近 3 个月销售数据，找出收入下降原因，并输出经营分析报告，同时说明 Supervisor Agent 如何调度多个 Worker。",
    "enable_review": true,
    "enable_retry": true
  }'
```

---

## 三十一、Supervisor Agent 生产设计重点

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

---

### 1. Supervisor 不应该干所有活
错误：

```text
Supervisor 自己检索、自己查数据、自己写报告、自己审查。
```

正确：

```text
Supervisor 只负责拆解、路由、调度、聚合、异常处理。
```

---

### 2. Worker 输出必须结构化
不要让 Worker 随便输出一大段文字。

推荐：

```json
{
  "summary": "完成了什么",
  "details": "详细结果",
  "confidence": 0.86,
  "warnings": [],
  "sources": []
}
```

---

### 3. Supervisor 必须限制 Worker 上下文
不要全量广播。

要按任务构建上下文：

```text
当前任务
用户目标
依赖任务结果
必要文件指针
输出格式要求
```

---

### 4. Supervisor 必须处理失败
失败策略：

```text
重试
换 Agent
降低任务范围
跳过
请求人工确认
终止任务
```

---

### 5. Supervisor 必须有 Trace
至少记录：

```text
plan_created
task_routed
task_started
task_success
task_failed
task_retry
review_completed
run_finished
```

---

## 三十二、生产数据库表设计
### Supervisor Plan 表
```sql
CREATE TABLE supervisor_plans (
    id BIGSERIAL PRIMARY KEY,
    plan_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    user_goal TEXT NOT NULL,
    status VARCHAR(32),
    plan_json JSONB NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### Supervisor Task 表
```sql
CREATE TABLE supervisor_tasks (
    id BIGSERIAL PRIMARY KEY,
    task_id VARCHAR(128) NOT NULL UNIQUE,
    plan_id VARCHAR(128) NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    preferred_role VARCHAR(64),
    assigned_role VARCHAR(64),
    dependencies JSONB,
    status VARCHAR(32),
    retry_count INT DEFAULT 0,
    max_retries INT DEFAULT 1,
    result TEXT,
    error_message TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### Supervisor Trace 表
```sql
CREATE TABLE supervisor_traces (
    id BIGSERIAL PRIMARY KEY,
    trace_id VARCHAR(128) NOT NULL UNIQUE,
    plan_id VARCHAR(128),
    task_id VARCHAR(128),
    event VARCHAR(128) NOT NULL,
    message TEXT,
    data JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 三十三、面试回答：Supervisor Agent 是什么
```text
Supervisor Agent 是多智能体系统里的调度中枢。

它不一定自己完成所有任务，而是负责理解用户目标、拆解任务、选择合适的 Worker Agent、分配任务、收集结果、处理失败和重试，最后把多个 Worker 的结果汇总成统一答案。

比如一个经营分析任务，Supervisor 会把任务拆成背景整理、数据分析、报告写作和审查几个阶段，然后分别交给 Research Agent、Data Analyst Agent、Writer Agent 和 Reviewer Agent，最终由 Supervisor 汇总结果并输出报告。
```

---

## 三十四、面试回答：Supervisor 和普通 Agent 有什么区别
```text
普通 Agent 更偏执行者，它接到任务后自己调用工具、自己分析、自己回答。

Supervisor Agent 更偏调度者，它关注的是整个任务如何完成。它会先拆任务，再根据 Worker 的能力选择谁来执行，每个 Worker 只负责自己的部分，最后 Supervisor 再做结果聚合和质量控制。

所以普通 Agent 解决的是“我怎么完成这个任务”，Supervisor 解决的是“这个复杂任务应该由哪些 Agent 共同完成”。
```

---

## 三十五、面试回答：Supervisor 如何选择 Worker
```text
我一般会设计一个 Worker Registry，记录每个 Worker 的 role、description、skills 和 tools。Supervisor 创建任务后，会根据任务的 preferred_role、任务描述和 Worker 能力做路由。

简单场景可以用规则路由，比如数据任务给 Data Agent，写作任务给 Writer Agent，研究任务给 Research Agent。复杂场景可以用 LLM structured output，让模型输出 next_agent、reason 和 confidence，但最终要做 schema 校验和权限校验。
```

---

## 三十六、面试回答：Supervisor 如何处理失败
```text
Supervisor 不能只考虑成功路径，还要处理失败。

每个任务都应该有 status、retry_count、max_retries 和 error_message。如果 Worker 执行失败，Supervisor 会先记录 trace，然后判断是否允许重试。如果重试仍然失败，可以选择换 Agent、降低任务范围、跳过非关键任务、请求人工介入，或者终止整个流程。

生产环境里，这些失败记录会写入数据库和可观测系统，方便排查。
```

---

## 三十七、面试回答：Supervisor 最大难点是什么
```text
Supervisor 最大难点是任务拆解和结果聚合。

任务拆得太粗，Worker 还是很难完成；拆得太细，通信成本和调用成本会很高。结果聚合也很关键，因为多个 Worker 的输出可能重复、冲突或者质量不一致，Supervisor 必须判断哪些内容可信，哪些需要 Review，哪些需要补充。

另外上下文控制也很重要。Supervisor 不应该把全量上下文发给每个 Worker，而是要按任务构建最小必要上下文。
```

---

## 三十八、简历亮点怎么写
```text
Supervisor Agent 多智能体调度模块：
负责设计并实现 Multi-Agent 系统中的 Supervisor Agent，用于解决复杂任务中任务拆解、Worker 路由、上下文隔离、失败重试和结果聚合问题。系统抽象 SupervisorPlan、SupervisorTask、WorkerCapability、WorkerRunInput、WorkerRunOutput、SupervisorRouteDecision 和 SupervisorTrace，支持将用户目标拆解为依赖任务，并根据 Worker Registry 自动选择 Research、Data Analyst、Writer 等 Worker 执行。

在工程实现上，Supervisor 支持任务状态流转、依赖检查、READY 队列、失败重试、结果合并、Reviewer 审查和 Trace 记录。对于复杂经营分析、Deep Research、AI 数据分析等任务，可以由 Supervisor 负责任务规划和调度，由不同 Worker 负责资料整理、指标分析、报告写作和结果审查，从而降低单 Agent 上下文污染和工具过载问题。
```

---

## 三十九、常见错误一：Supervisor 什么都自己做

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
Supervisor 自己完成所有检索、分析、写作。
```

正确：

```text
Supervisor 负责调度，Worker 负责执行。
```

---

## 四十、常见错误二：没有 Worker Registry
错误：

```text
代码里 if else 写死所有 Agent。
```

正确：

```text
用 Worker Registry 管理 Worker 能力。
```

---

## 四十一、常见错误三：失败不重试
错误：

```text
Worker 一失败，整个任务直接失败。
```

正确：

```text
记录失败 -> 判断是否可重试 -> 必要时换策略。
```

---

## 四十二、常见错误四：结果不审查

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
Worker 输出直接拼起来返回。
```

正确：

```text
Supervisor 聚合后交给 Reviewer 或自检。
```

---

## 四十三、本章完整复习
这一章我们完成了：

```text
1. 理解 Supervisor Agent 的定位
2. 理解为什么 Multi-Agent 需要 Supervisor
3. 理解 Supervisor 和普通 Agent 的区别
4. 理解 Supervisor 的 8 个核心职责
5. 理解中心化 Supervisor
6. 理解 Supervisor + Handoff
7. 理解层级 Supervisor
8. 理解 Rule-based Routing
9. 理解 LLM Routing
10. 理解 Hybrid Routing
11. 理解 Tool-based Handoff
12. 定义 SupervisorWorkerRole
13. 定义 SupervisorTaskStatus
14. 定义 SupervisorRunStatus
15. 定义 SupervisorTask
16. 定义 SupervisorPlan
17. 定义 WorkerCapability
18. 定义 WorkerRunInput
19. 定义 WorkerRunOutput
20. 定义 SupervisorRouteDecision
21. 定义 SupervisorReviewResult
22. 定义 SupervisorState
23. 实现 ResearchWorker
24. 实现 DataAnalystWorker
25. 实现 WriterWorker
26. 实现 GeneralWorker
27. 实现 WorkerRegistry
28. 实现 SupervisorPlanner
29. 实现 SupervisorRouter
30. 实现 SupervisorReviewer
31. 实现 SupervisorAgent
32. 实现 SupervisorAgentService
33. 提供真实 LangGraph Supervisor 示例
34. 跑通 Plan Demo
35. 跑通 Worker Registry Demo
36. 跑通 Route Demo
37. 跑通 Supervisor Run Demo
38. 跑通 Retry Demo
39. 跑通 Review Demo
40. 跑通完整流程 Demo
41. 实现 FastAPI Router
42. 设计生产数据库表
43. 准备面试回答话术
44. 准备简历亮点描述
45. 总结常见错误
```

---

## 四十四、课后任务一：跑通计划生成
要求：

```text
1. 运行 scripts/test_multi57_01_plan.py
2. 查看 plan_id
3. 查看 tasks
4. 查看 dependencies
5. 修改 user_goal，观察是否生成 Data Analyst 任务
```

---

## 四十五、课后任务二：查看 Worker Registry
要求：

```text
1. 运行 scripts/test_multi57_02_worker_registry.py
2. 查看每个 Worker 的 role
3. 查看 skills
4. 查看 tools
5. 思考 Worker 能力描述为什么重要
```

---

## 四十六、课后任务三：测试任务路由
要求：

```text
1. 运行 scripts/test_multi57_03_route.py
2. 查看每个任务的 selected_role
3. 修改 preferred_role
4. 观察 fallback route
5. 思考生产环境如何接 LLM Router
```

---

## 四十七、课后任务四：跑通 Supervisor
要求：

```text
1. 运行 scripts/test_multi57_04_supervisor_run.py
2. 查看最终回答
3. 查看 traces
4. 查看每个 task 状态
5. 说明 Supervisor 做了哪些动作
```

---

## 四十八、课后任务五：测试失败重试
要求：

```text
1. 运行 scripts/test_multi57_05_retry.py
2. 查看 Data Analyst 首次失败
3. 查看 retry_count
4. 查看最终是否成功
5. 思考生产环境哪些失败可以重试
```

---

## 四十九、课后任务六：测试 Review
要求：

```text
1. 运行 scripts/test_multi57_06_review.py
2. 删除 final_answer 中的 Supervisor
3. 查看 issues
4. 查看 score
5. 修改 Review 规则
```

---

## 五十、课后任务七：跑通完整流程
要求：

```text
1. 运行 scripts/test_multi57_07_full_flow.py
2. 查看 plan
3. 查看 worker_outputs
4. 查看 review
5. 查看 traces
6. 查看 final_answer
```

---

## 五十一、课后任务八：接入 LangGraph Supervisor
要求：

```text
1. 安装 langgraph-supervisor
2. 使用 create_react_agent 创建 Research Agent
3. 使用 create_react_agent 创建 Data Agent
4. 使用 create_supervisor 创建 Supervisor
5. compile 后 invoke
6. 对比教学版 Supervisor 和真实 LangGraph Supervisor
```

---

## 五十二、课后任务九：增加 Worker 替换机制
要求：

```text
1. DataAnalystWorker 连续失败后
2. Supervisor 自动切换到 GeneralWorker
3. Trace 记录 fallback_worker
4. 最终状态为 partial_success 或 success
```

---

## 五十三、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 57 章我们就讲完了。

这一章我们专门讲了 Multi-Agent 里面非常重要的一个角色：

## Supervisor Agent
大家要记住：

```text
Supervisor 不是万能助手。
Supervisor 是调度中枢。
```

它负责：

```text
理解目标
拆解任务
选择 Worker
分配任务
控制上下文
处理失败
收集结果
组织 Review
最终汇总
记录 Trace
```

我们这一章实现了一个教学版 Supervisor Agent：

```text
SupervisorPlanner
WorkerRegistry
SupervisorRouter
ResearchWorker
DataAnalystWorker
WriterWorker
SupervisorReviewer
SupervisorAgent
SupervisorAgentService
FastAPI Router
```

并且支持：

```text
任务依赖
READY 状态
Worker 路由
失败重试
Reviewer 审查
Trace 记录
```

面试里你可以这样总结：

```text
我设计过 Supervisor Agent 多智能体调度模块。Supervisor 负责任务拆解、Worker 路由、上下文构建、失败重试、结果聚合和 Review。系统通过 Worker Registry 管理不同 Worker 的能力，根据任务类型选择 Research、Data Analyst、Writer 等 Worker 执行，并记录 plan_created、task_routed、task_success、task_failed、task_retry、review_completed 等 Trace，解决复杂任务中单 Agent 上下文污染、工具过载和缺少审查的问题。
```

==这就是 Supervisor Agent 的核心价值。==

---

---

> [!success] 一句话带走
> ==Supervisor 模式把「编排」从 Agent 里抽出来，专业 Agent 只管把自己那块做好。==

> [!quote] 关于本文档
> 由原始讲义 `第 57 章｜Supervisor Agent.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
