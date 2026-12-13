---
title: "第 56 章｜Multi-Agent 为什么出现"
chapter: "56"
source: "第 56 章｜Multi-Agent 为什么出现.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - multi-agent
  - 架构演进
  - 分工
---

# 第 56 章｜Multi-Agent 为什么出现

> [!abstract] 本章重点
>
> - ==单 Agent 的瓶颈：角色混杂、上下文膨胀、提示互相干扰== — 把所有职责塞进一个提示词，越写越难维护。
> - ==Multi-Agent 解决的不是「更炫」而是「可拆」== — 任务本身能拆成独立角色，才值得拆成多个 Agent。
> - ==三种典型形态与各自适用场景== — 先认清形态，再决定架构。
> - ==什么时候不该用：步骤少、强耦合、延迟敏感== — 多一次协调就多一次模型调用和一份不确定性。

> [!note] 大白话
>
> - **Multi-Agent**：多个各有分工的 Agent 协作完成一件事，靠共享状态或消息传递对齐。

> [!info] 导航与来源
> - 原始讲义：[[第 56 章｜Multi-Agent 为什么出现|打开原始讲义]]
> - [[第 55 章｜项目五：企业 MCP Agent|上一章｜第 55 章]]
> - [[第 57 章｜Supervisor Agent|下一章｜第 57 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#Multi-Agent 多智能体协作]]
- [[#二、本章一句话结论]]
- [[#三、先看单 Agent 的问题]]
- [[#四、Multi-Agent 解决的不是“更炫”，而是“分工”]]
- [[#五、为什么一个 Agent 不够用]]
- [[#六、Multi-Agent 到底是什么]]
- [[#七、Multi-Agent 的三种典型形态]]
- [[#八、Multi-Agent 和前面章节的关系]]
- [[#九、什么时候应该用 Multi-Agent]]
- [[#十、什么时候不要用 Multi-Agent]]
- [[#十一、本章代码目标]]
- [[#十二、本章项目结构]]
- [[#十三、创建目录和文件]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

前面我们已经完成了很多能力：

```text
第 1～12 章：Python + FastAPI 后端基础
第 13～19 章：LLM API + Tool Calling + AI Chat
第 20～28 章：LangChain
第 29～38 章：LangGraph
第 39～45 章：RAG 企业知识库
第 46～51 章：DeepAgents
第 52～55 章：MCP 企业工具生态
```

从这一章开始，进入第九阶段：

## Multi-Agent 多智能体协作
这一阶段包含：

```text
第 56 章｜Multi-Agent 为什么出现
第 57 章｜Supervisor Agent
第 58 章｜Multi-Agent 协作模式
第 59 章｜项目六：AI 数据分析 Multi-Agent
```

前面我们已经做过单 Agent：

```text
AI Chat Agent
LangChain Agent
LangGraph Agent
DeepAgent
MCP Agent
```

==这一章要回答一个核心问题：==

```text
既然一个 Agent 已经能规划、调用工具、检索知识库、接 MCP，为什么还要 Multi-Agent？
```

LangChain 的 Multi-Agent 文档把多智能体设计的核心放在 context engineering 上，也就是决定每个 agent 看见哪些信息、拥有哪些工具、负责哪些任务；同时文档把常见模式分成 subagents、handoffs 等形式。

---

## 二、本章一句话结论
一句话：

```text
Multi-Agent 出现，是因为复杂任务里，一个 Agent 很难同时做好规划、执行、检索、分析、写作、审查、工具调用和上下文管理。
```

口语一点：

```text
一个人可以干活，但公司不会只招一个人。
复杂任务需要分工，需要协作，需要有人统筹，也需要有人专门负责某个环节。
Multi-Agent 就是把这种分工思想放到 AI Agent 系统里。
```

---

## 三、先看单 Agent 的问题
一个单 Agent 通常是这样：

```text
用户问题
 ↓
Agent 理解任务
 ↓
Agent 选择工具
 ↓
Agent 调用工具
 ↓
Agent 整合结果
 ↓
返回答案
```

这对简单任务没有问题。

比如：

```text
查订单
查物流
问规则
查知识库
生成一段文案
总结一篇文档
```

但是复杂任务就不一样了。

比如用户说：

```text
帮我分析公司最近 3 个月销售数据，
找出收入下降原因，
结合客户反馈和订单数据，
输出一份经营分析报告，
并给出下个月增长建议。
```

这个任务至少包含：

```text
1. 需求理解
2. 数据读取
3. 数据清洗
4. 指标计算
5. 趋势分析
6. 异常定位
7. 客户反馈归因
8. 经营建议
9. 报告写作
10. 报告审查
```

如果都交给一个 Agent，它很容易出现：

```text
任务步骤遗漏
上下文太长
工具选择混乱
分析不够深入
报告结构不稳定
错误无法互相校验
复杂任务串行执行太慢
```

Anthropic 关于什么时候使用多智能体系统的文章总结了三个常见适用场景：上下文污染影响表现、任务可以并行、专业化能提升工具选择或任务聚焦；它还把多智能体系统定义为多个 LLM 实例在独立对话上下文中运行，并通过代码协调。

---

## 四、Multi-Agent 解决的不是“更炫”，而是“分工”
很多同学一听 Multi-Agent，就觉得它很高级。

但我希望大家先不要把它神化。

==Multi-Agent 的核心不是：==

```text
我起 10 个 Agent，看起来很酷。
```

而是：

```text
把复杂任务拆成多个明确角色，每个 Agent 只负责自己擅长的部分。
```

比如一个数据分析任务，可以拆成：

```text
Planner Agent：
负责拆解分析任务。

Data Agent：
负责取数和清洗。

Analysis Agent：
负责指标计算和归因分析。

Insight Agent：
负责总结洞察。

Writer Agent：
负责写报告。

Reviewer Agent：
负责审查结论是否有数据支撑。
```

这就是 Multi-Agent 的价值。

---

### 【重点内容】
大家记住一句话：

```text
Multi-Agent 不是为了多，而是为了分工。
```

如果一个 Agent 能稳定完成任务，就不要强行拆。

但如果任务复杂到：

```text
步骤多
工具多
上下文长
角色能力差异大
需要并行
需要互相审查
```

这时候 Multi-Agent 就有价值。

---

## 五、为什么一个 Agent 不够用
我们从 8 个角度讲。

---

### 1. 一个 Agent 容易上下文污染
单 Agent 的上下文里可能混着：

```text
用户需求
历史消息
工具调用记录
RAG 资料
数据库结果
中间分析
错误重试
报告草稿
审查意见
```

所有东西都放一起，模型很容易混乱。

比如它正在写报告，但上下文里还有大量数据库原始结果、搜索结果、旧推理过程。

这就叫：

```text
Context Pollution
```

也就是上下文污染。

LangChain 的 Multi-Agent 文档强调，多智能体设计的中心是 context engineering：决定每个 agent 看见什么信息；subagent 也常被用于上下文隔离，避免主 agent 历史膨胀。

---

### 2. 一个 Agent 不擅长同时承担多个角色
一个 Agent 既要做：

```text
产品经理
数据分析师
后端工程师
前端工程师
测试
安全审查
报告写手
```

它就会变得很不稳定。

人的工作也是一样。

你不会让一个人同时负责：

```text
需求调研
架构设计
代码开发
测试验收
上线运维
财务分析
法务审查
```

Multi-Agent 的思想是：

```text
让不同 Agent 有不同角色、不同 Prompt、不同工具、不同上下文。
```

---

### 3. 一个 Agent 的工具太多会选错
如果一个 Agent 同时拥有 50 个工具：

```text
search_kb
query_order
query_customer
run_sql
create_ticket
send_email
refund_order
read_file
write_file
deploy_service
query_sales_data
query_feedback
...
```

模型选工具会越来越难。

问题类似：

```text
工具越多，选择空间越大，错误概率越高。
```

Multi-Agent 可以把工具分配给不同角色：

```text
Data Agent：
只拿数据库工具。

CRM Agent：
只拿客户工具。

KB Agent：
只拿知识库检索工具。

Ops Agent：
只拿日志和监控工具。
```

这样每个 Agent 的工具空间更小，选择更稳定。

---

### 4. 一个 Agent 串行执行太慢
复杂任务里很多子任务可以并行。

比如调研 5 个竞品：

```text
竞品 A 分析
竞品 B 分析
竞品 C 分析
竞品 D 分析
竞品 E 分析
```

一个 Agent 串行做：

```text
A -> B -> C -> D -> E
```

很慢。

Multi-Agent 可以：

```text
Agent A 调研竞品 A
Agent B 调研竞品 B
Agent C 调研竞品 C
Agent D 调研竞品 D
Agent E 调研竞品 E
```

最后由 Supervisor 汇总。

Anthropic 的多智能体研究系统文章提到，多智能体适合需要大量并行化、信息超出单一上下文窗口、并且要和大量复杂工具交互的任务；其研究系统使用子 agent 并行探索不同方向，再把结果交给 lead agent 汇总。

---

### 5. 一个 Agent 很难做自我审查
单 Agent 自己写、自己审，容易出现：

```text
自己发现不了自己的问题
错误结论没有被挑战
没有第二视角
报告看起来顺，但依据不足
```

Multi-Agent 可以引入 Reviewer Agent。

比如：

```text
Writer Agent：
负责写报告。

Reviewer Agent：
负责挑错。

Verifier Agent：
负责检查结论是否有数据支撑。
```

这样系统有内部审查机制。

---

### 6. 一个 Agent 不方便做权限隔离
不同角色的 Agent 可以有不同权限。

比如：

```text
Analysis Agent：
只能读数据。

Writer Agent：
只能写报告。

Operation Agent：
可以创建工单。

Admin Agent：
才允许执行退款、发邮件、写数据库。
```

如果一个 Agent 拥有所有权限，风险很高。

Multi-Agent 可以让权限更细。

---

### 7. 一个 Agent 难以复用
如果你把所有能力写在一个 Agent 里：

```text
客服能力
数据分析能力
代码分析能力
RAG 能力
MCP 工具能力
报告写作能力
```

后面很难复用。

Multi-Agent 可以把能力组件化：

```text
Research Agent 可以用于：
Deep Research
竞品分析
市场调研
知识库问答增强

Data Agent 可以用于：
经营分析
销售报表
异常检测
BI 助手
```

---

### 8. 一个 Agent 不利于工程维护
单 Agent 代码容易变成：

```text
一个巨大的 system prompt
几十个工具
一堆 if else
复杂状态
难以测试
难以排查
```

Multi-Agent 可以模块化：

```text
每个 Agent 单独测试
每个 Agent 单独 Prompt
每个 Agent 单独工具权限
每个 Agent 单独评估指标
```

---

## 六、Multi-Agent 到底是什么
一句话：

```text
Multi-Agent 是多个 Agent 在一个系统中协作完成任务的架构。
```

每个 Agent 可以有自己的：

```text
角色
目标
Prompt
工具
Memory
Context
权限
输出格式
```

它们之间可以通过：

```text
Supervisor 调度
Router 分发
Handoff 转交
Message 交流
Shared State 共享状态
Workspace 共享文件
Blackboard 共享任务板
```

来协作。

LangGraph 被定位为构建 stateful、multi-actor LLM applications 的图框架，并提供 checkpoint、store、supervisor、swarm 等多智能体相关能力；这也是它特别适合实现 Multi-Agent 工作流的原因。

---

## 七、Multi-Agent 的三种典型形态
先给学员建立整体认知。

---

### 1. Supervisor 模式
一个主管 Agent 负责调度多个 Worker Agent。

```text
Supervisor
 ├── Research Agent
 ├── Data Agent
 ├── Writer Agent
 └── Reviewer Agent
```

Supervisor 负责：

```text
理解任务
拆解任务
选择子 Agent
分配任务
收集结果
决定下一步
最终汇总
```

LangGraph Supervisor 相关参考文档提供 `create_supervisor`，用于创建一个可以委派到子 agent 的 multi-agent supervisor；也提供 handoff tool 相关函数来实现控制权转交。

---

### 2. Handoff 模式
Agent 之间可以转交控制权。

比如：

```text
客服 Agent 处理到一半发现是退款问题
 ↓
转交给 Refund Agent
 ↓
Refund Agent 处理完成
 ↓
必要时再转回客服 Agent
```

LangChain handoffs 文档中举例说明，销售 agent 和支持 agent 可以作为不同节点，通过 handoff tools 把对话控制权转交给另一个 agent。

---

### 3. Collaborative / Debate 模式
多个 Agent 同时对一个问题给出观点，然后互相补充或审查。

比如：

```text
Strategy Agent：给战略建议
Risk Agent：指出风险
Finance Agent：评估财务影响
Legal Agent：审查合规问题
Final Agent：综合输出
```

这种模式适合：

```text
方案评审
投资分析
法律审查
架构评审
复杂决策
```

---

## 八、Multi-Agent 和前面章节的关系
### 和 LangChain 的关系
LangChain 可以实现每个 Agent 的基本能力：

```text
model
prompt
tools
structured output
agent loop
```

Multi-Agent 是把多个 LangChain Agent 组合起来。

---

### 和 LangGraph 的关系
LangGraph 更适合做 Multi-Agent 编排：

```text
每个 Agent 是一个 node
handoff 是 edge
supervisor 是 router node
state 保存全局任务状态
checkpoint 支持断点恢复
```

---

### 和 DeepAgents 的关系
DeepAgents 已经有 subagents 思想。

但 Multi-Agent 阶段更强调：

```text
多个 Agent 的协作模式
Supervisor
Handoff
Shared State
并行执行
结果聚合
冲突解决
评估和可观测
```

---

### 和 MCP 的关系
MCP 解决工具接入。

Multi-Agent 解决协作分工。

组合起来就是：

```text
Data Agent -> 调 database MCP Server
CRM Agent -> 调 CRM MCP Server
KB Agent -> 调 KB MCP Server
Ops Agent -> 调 log MCP Server
Supervisor -> 汇总结果
```

---

## 九、什么时候应该用 Multi-Agent
推荐在这些场景使用：

```text
1. 任务明显可以拆成多个专业角色
2. 子任务可以并行执行
3. 上下文太长，需要隔离
4. 工具太多，需要按角色分配
5. 输出需要内部审查
6. 任务需要多轮协作
7. 任务结果需要汇总多个来源
8. 权限需要分角色控制
```

典型业务场景：

```text
1. 深度研究报告
2. 企业经营分析
3. 数据分析助手
4. 代码审查与修复
5. 智能客服升级
6. 运维故障排查
7. 招聘简历筛选
8. 投资分析
9. 法务合同审查
10. 企业项目管理助手
```

---

## 十、什么时候不要用 Multi-Agent
Multi-Agent 不是万能药。

不推荐这些场景：

```text
1. 简单问答
2. 简单工具调用
3. 一步能完成的任务
4. 对延迟非常敏感
5. 成本预算很低
6. 子任务之间强依赖且不能并行
7. 系统还没有做好日志和评估
8. 团队还无法维护复杂 Agent 编排
```

否则会出现：

```text
架构过度设计
调用成本上升
延迟变高
调试困难
错误链路变长
Agent 之间互相甩锅
```

---

### 【重点内容】
这个地方要讲得很实在。

Multi-Agent 不是越多越好。

如果用户只是问：

```text
订单 10001 到哪了？
```

你启动 5 个 Agent，是浪费。

一个订单 Agent 就够了。

如果用户说：

```text
帮我做一份销售经营分析报告，找原因，给建议，还要审查数据依据。
```

这时候 Multi-Agent 才合理。

---

## 十一、本章代码目标
这一章先不做复杂 LangGraph。

我们先实现一个教学版 Multi-Agent Intro 项目。

目标是让学员先看懂：

```text
1. 单 Agent 为什么吃力
2. 多 Agent 如何分工
3. Supervisor 如何分配任务
4. Worker Agent 如何执行
5. Reviewer Agent 如何审查
6. Shared State 如何保存过程
7. Trace 如何记录
8. FastAPI 如何暴露接口
```

---

## 十二、本章项目结构
新增目录：

```text
ai-agent-course/
├── app/
│   ├── multi_agent_intro/
│   │   ├── __init__.py
│   │   ├── schemas.py
│   │   ├── agents.py
│   │   ├── task_decomposer.py
│   │   ├── supervisor.py
│   │   ├── service.py
│   │   ├── demo_01_single_agent_problem.py
│   │   ├── demo_02_task_decompose.py
│   │   ├── demo_03_worker_agents.py
│   │   ├── demo_04_supervisor_flow.py
│   │   ├── demo_05_reviewer_agent.py
│   │   └── demo_06_full_multi_agent_flow.py
│   │
│   ├── api/
│   │   └── v1/
│   │       └── multi_agent_intro.py
│
├── scripts/
│   ├── test_multi56_01_single_agent_problem.py
│   ├── test_multi56_02_task_decompose.py
│   ├── test_multi56_03_worker_agents.py
│   ├── test_multi56_04_supervisor_flow.py
│   ├── test_multi56_05_reviewer_agent.py
│   └── test_multi56_06_full_multi_agent_flow.py
```

---

## 十三、创建目录和文件
执行：

```bash
mkdir -p app/multi_agent_intro

touch app/multi_agent_intro/__init__.py
touch app/multi_agent_intro/schemas.py
touch app/multi_agent_intro/agents.py
touch app/multi_agent_intro/task_decomposer.py
touch app/multi_agent_intro/supervisor.py
touch app/multi_agent_intro/service.py
touch app/multi_agent_intro/demo_01_single_agent_problem.py
touch app/multi_agent_intro/demo_02_task_decompose.py
touch app/multi_agent_intro/demo_03_worker_agents.py
touch app/multi_agent_intro/demo_04_supervisor_flow.py
touch app/multi_agent_intro/demo_05_reviewer_agent.py
touch app/multi_agent_intro/demo_06_full_multi_agent_flow.py

touch app/api/v1/multi_agent_intro.py

touch scripts/test_multi56_01_single_agent_problem.py
touch scripts/test_multi56_02_task_decompose.py
touch scripts/test_multi56_03_worker_agents.py
touch scripts/test_multi56_04_supervisor_flow.py
touch scripts/test_multi56_05_reviewer_agent.py
touch scripts/test_multi56_06_full_multi_agent_flow.py
```

---

## 十四、定义 Schema
打开：

```text
app/multi_agent_intro/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class AgentRole(str, Enum):
    SUPERVISOR = "supervisor"
    RESEARCHER = "researcher"
    DATA_ANALYST = "data_analyst"
    WRITER = "writer"
    REVIEWER = "reviewer"


class TaskStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"
    SKIPPED = "skipped"


@dataclass
class MultiAgentTask:
    task_id: str
    title: str
    description: str
    assigned_role: AgentRole
    status: TaskStatus = TaskStatus.PENDING
    result: str | None = None
    error_message: str | None = None


@dataclass
class AgentMessage:
    agent_role: AgentRole
    content: str
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class WorkerAgentResult:
    agent_role: AgentRole
    task_id: str
    success: bool
    summary: str
    details: str
    warnings: list[str] = field(default_factory=list)


@dataclass
class ReviewResult:
    passed: bool
    issues: list[str]
    suggestions: list[str]


@dataclass
class MultiAgentState:
    user_goal: str
    tasks: list[MultiAgentTask] = field(default_factory=list)
    messages: list[AgentMessage] = field(default_factory=list)
    worker_results: list[WorkerAgentResult] = field(default_factory=list)
    review: ReviewResult | None = None
    final_answer: str | None = None
    trace: list[str] = field(default_factory=list)


@dataclass
class MultiAgentRunRequest:
    user_goal: str
    enable_review: bool = True


@dataclass
class MultiAgentRunResult:
    user_goal: str
    final_answer: str
    tasks: list[MultiAgentTask]
    worker_results: list[WorkerAgentResult]
    review: ReviewResult | None
    trace: list[str]
```

---

### 【重点内容】
==这里的核心是 `MultiAgentState`。==

它保存整个多智能体任务的全局状态：

```text
用户目标
任务列表
Agent 消息
Worker 结果
Review 结果
最终回答
Trace
```

后面如果用 LangGraph，这个 State 就可以变成图的 State。

---

## 十五、实现 Worker Agents
打开：

```text
app/multi_agent_intro/agents.py
```

写入：

```python
from app.multi_agent_intro.schemas import (
    AgentRole,
    MultiAgentTask,
    ReviewResult,
    WorkerAgentResult,
)


class BaseWorkerAgent:
    role: AgentRole

    def run(
        self,
        task: MultiAgentTask,
        context: str,
    ) -> WorkerAgentResult:
        raise NotImplementedError


class ResearchAgent(BaseWorkerAgent):
    role = AgentRole.RESEARCHER

    def run(
        self,
        task: MultiAgentTask,
        context: str,
    ) -> WorkerAgentResult:
        details = """
研究结论：
1. 企业 AI Agent 正在从单点问答走向工作流自动化。
2. 复杂任务通常需要规划、工具调用、知识库检索和结果审查。
3. Multi-Agent 适合把研究、分析、写作、审查拆开处理。
4. MCP 可以为不同 Agent 提供标准化企业工具。
""".strip()

        return WorkerAgentResult(
            agent_role=self.role,
            task_id=task.task_id,
            success=True,
            summary="Research Agent 已完成背景资料整理。",
            details=details,
        )


class DataAnalystAgent(BaseWorkerAgent):
    role = AgentRole.DATA_ANALYST

    def run(
        self,
        task: MultiAgentTask,
        context: str,
    ) -> WorkerAgentResult:
        details = """
数据分析结论：
1. 如果任务涉及多个指标，建议先拆成收入、订单、客户、转化四类指标。
2. 异常分析需要对比环比、同比、渠道、客户分层。
3. 经营分析报告不能只给结论，还要保留指标口径和数据来源。
4. 数据 Agent 适合只负责数据读取、清洗、计算和异常定位。
""".strip()

        return WorkerAgentResult(
            agent_role=self.role,
            task_id=task.task_id,
            success=True,
            summary="Data Analyst Agent 已完成指标分析思路。",
            details=details,
        )


class WriterAgent(BaseWorkerAgent):
    role = AgentRole.WRITER

    def run(
        self,
        task: MultiAgentTask,
        context: str,
    ) -> WorkerAgentResult:
        details = f"""
报告草稿：
基于当前任务目标和已有分析结果，本报告建议采用以下结构：

一、任务背景
说明为什么需要 Multi-Agent。

二、核心问题
单 Agent 在复杂任务中容易遇到上下文污染、工具选择混乱、任务遗漏和缺少审查。

三、解决方案
通过 Supervisor 拆解任务，并让 Research、Data、Writer、Reviewer 等 Agent 分工协作。

四、落地建议
简单任务不要滥用 Multi-Agent；复杂任务要设计角色、权限、上下文和 Trace。

参考上下文：
{context[:500]}
""".strip()

        return WorkerAgentResult(
            agent_role=self.role,
            task_id=task.task_id,
            success=True,
            summary="Writer Agent 已完成报告草稿。",
            details=details,
        )


class ReviewerAgent(BaseWorkerAgent):
    role = AgentRole.REVIEWER

    def review(
        self,
        final_draft: str,
    ) -> ReviewResult:
        issues: list[str] = []
        suggestions: list[str] = []

        if "单 Agent" not in final_draft:
            issues.append("报告没有说明单 Agent 的问题。")
            suggestions.append("补充单 Agent 的局限。")

        if "Multi-Agent" not in final_draft:
            issues.append("报告没有明确解释 Multi-Agent 的价值。")
            suggestions.append("补充 Multi-Agent 的定义和适用场景。")

        if "Trace" not in final_draft:
            suggestions.append("建议补充 Trace 和可观测性设计。")

        return ReviewResult(
            passed=len(issues) == 0,
            issues=issues,
            suggestions=suggestions,
        )
```

---

## 十六、实现任务拆解器
打开：

```text
app/multi_agent_intro/task_decomposer.py
```

写入：

```python
import uuid

from app.multi_agent_intro.schemas import (
    AgentRole,
    MultiAgentTask,
)


class MultiAgentTaskDecomposer:
    """
    教学版任务拆解器。

    生产环境可以替换成：
    1. LLM Structured Output
    2. LangGraph Planner Node
    3. DeepAgents Planning
    """

    def decompose(
        self,
        user_goal: str,
    ) -> list[MultiAgentTask]:
        tasks: list[MultiAgentTask] = []

        tasks.append(
            MultiAgentTask(
                task_id=self._new_task_id(),
                title="背景资料整理",
                description=(
                    "从业务背景和技术架构角度，整理这个任务为什么需要多智能体。"
                ),
                assigned_role=AgentRole.RESEARCHER,
            )
        )

        if any(keyword in user_goal for keyword in ["数据", "指标", "经营", "销售", "分析"]):
            tasks.append(
                MultiAgentTask(
                    task_id=self._new_task_id(),
                    title="数据分析思路",
                    description=(
                        "分析任务中的关键指标、数据口径和可能的异常归因方向。"
                    ),
                    assigned_role=AgentRole.DATA_ANALYST,
                )
            )

        tasks.append(
            MultiAgentTask(
                task_id=self._new_task_id(),
                title="报告草稿生成",
                description=(
                    "基于前面 Agent 的结果，生成结构化报告草稿。"
                ),
                assigned_role=AgentRole.WRITER,
            )
        )

        return tasks

    def _new_task_id(self) -> str:
        return f"task_{uuid.uuid4().hex[:10]}"
```

---

### 【重点内容】
任务拆解器是 Supervisor 的前置能力。

它要把一个复杂目标拆成多个子任务。

教学版用规则拆。

生产环境可以换成 LLM structured output。

==重点不是实现多复杂，而是让学员理解：==

```text
Multi-Agent 的第一步，是把任务拆出来。
```

---

## 十七、实现 Supervisor
打开：

```text
app/multi_agent_intro/supervisor.py
```

写入：

```python
from app.multi_agent_intro.agents import (
    DataAnalystAgent,
    ResearchAgent,
    ReviewerAgent,
    WriterAgent,
)
from app.multi_agent_intro.schemas import (
    AgentMessage,
    AgentRole,
    MultiAgentRunRequest,
    MultiAgentRunResult,
    MultiAgentState,
    MultiAgentTask,
    TaskStatus,
)
from app.multi_agent_intro.task_decomposer import MultiAgentTaskDecomposer


class MultiAgentSupervisor:
    def __init__(self):
        self.decomposer = MultiAgentTaskDecomposer()
        self.workers = {
            AgentRole.RESEARCHER: ResearchAgent(),
            AgentRole.DATA_ANALYST: DataAnalystAgent(),
            AgentRole.WRITER: WriterAgent(),
        }
        self.reviewer = ReviewerAgent()

    def run(
        self,
        request: MultiAgentRunRequest,
    ) -> MultiAgentRunResult:
        state = MultiAgentState(
            user_goal=request.user_goal
        )

        self._trace(
            state,
            "Supervisor 接收到用户目标。"
        )

        tasks = self.decomposer.decompose(
            request.user_goal
        )
        state.tasks = tasks

        self._trace(
            state,
            f"Supervisor 已拆解任务数量：{len(tasks)}"
        )

        for task in tasks:
            self._execute_task(
                state=state,
                task=task,
            )

        final_draft = self._merge_results(
            state
        )

        if request.enable_review:
            review = self.reviewer.review(final_draft)
            state.review = review

            self._trace(
                state,
                f"Reviewer 审查完成：passed={review.passed}"
            )

            if review.suggestions:
                final_draft += "\n\n## Review 建议\n"
                for item in review.suggestions:
                    final_draft += f"- {item}\n"

        state.final_answer = final_draft

        return MultiAgentRunResult(
            user_goal=state.user_goal,
            final_answer=state.final_answer,
            tasks=state.tasks,
            worker_results=state.worker_results,
            review=state.review,
            trace=state.trace,
        )

    def _execute_task(
        self,
        state: MultiAgentState,
        task: MultiAgentTask,
    ) -> None:
        worker = self.workers.get(task.assigned_role)

        if not worker:
            task.status = TaskStatus.SKIPPED
            task.error_message = f"没有找到对应 Agent：{task.assigned_role.value}"

            self._trace(
                state,
                task.error_message,
            )
            return

        task.status = TaskStatus.RUNNING

        self._trace(
            state,
            f"开始执行任务：{task.title} -> {task.assigned_role.value}"
        )

        context = self._build_context_for_task(
            state=state,
            task=task,
        )

        try:
            result = worker.run(
                task=task,
                context=context,
            )

            state.worker_results.append(result)

            state.messages.append(
                AgentMessage(
                    agent_role=task.assigned_role,
                    content=result.summary,
                    metadata={
                        "task_id": task.task_id,
                    },
                )
            )

            task.status = TaskStatus.SUCCESS
            task.result = result.summary

            self._trace(
                state,
                f"任务执行成功：{task.title}"
            )

        except Exception as exc:
            task.status = TaskStatus.FAILED
            task.error_message = str(exc)

            self._trace(
                state,
                f"任务执行失败：{task.title}，原因：{exc}"
            )

    def _build_context_for_task(
        self,
        state: MultiAgentState,
        task: MultiAgentTask,
    ) -> str:
        previous_results = "\n\n".join(
            f"{result.agent_role.value}：{result.summary}\n{result.details}"
            for result in state.worker_results
        )

        return f"""
用户目标：
{state.user_goal}

当前任务：
{task.title}
{task.description}

已有结果：
{previous_results}
""".strip()

    def _merge_results(
        self,
        state: MultiAgentState,
    ) -> str:
        lines = [
            "# Multi-Agent 执行结果",
            "",
            f"用户目标：{state.user_goal}",
            "",
            "## 一、任务拆解",
        ]

        for task in state.tasks:
            lines.append(
                f"- {task.title}｜{task.assigned_role.value}｜{task.status.value}"
            )

        lines.extend([
            "",
            "## 二、各 Agent 输出",
        ])

        for result in state.worker_results:
            lines.extend([
                "",
                f"### {result.agent_role.value}",
                result.details,
            ])

        lines.extend([
            "",
            "## 三、Supervisor 总结",
            (
                "这个案例说明，Multi-Agent 的价值不是简单增加 Agent 数量，"
                "而是通过角色分工、上下文隔离、工具权限隔离和审查机制，"
                "提升复杂任务的稳定性和可维护性。"
            ),
        ])

        return "\n".join(lines)

    def _trace(
        self,
        state: MultiAgentState,
        message: str,
    ) -> None:
        state.trace.append(message)
```

---

### 【重点内容】
==这个 Supervisor 已经有 Multi-Agent 的核心味道了。==

它负责：

```text
接收用户目标
拆解任务
选择 Worker Agent
构建子任务上下文
执行 Worker
收集结果
交给 Reviewer 审查
最终汇总
```

虽然是教学版，但流程是对的。

第 57 章我们会专门深入 Supervisor Agent。

---

## 十八、封装 Service
打开：

```text
app/multi_agent_intro/service.py
```

写入：

```python
from dataclasses import asdict

from app.multi_agent_intro.schemas import MultiAgentRunRequest
from app.multi_agent_intro.supervisor import MultiAgentSupervisor


class MultiAgentIntroService:
    def __init__(self):
        self.supervisor = MultiAgentSupervisor()

    def explain_single_agent_problem(self) -> dict:
        return {
            "single_agent_flow": [
                "接收任务",
                "理解需求",
                "调用工具",
                "分析结果",
                "生成答案",
                "自我审查",
            ],
            "problems": [
                "上下文容易污染",
                "工具太多容易选错",
                "复杂任务容易遗漏步骤",
                "串行执行效率低",
                "自我审查不稳定",
                "权限隔离困难",
            ],
            "multi_agent_solution": [
                "Supervisor 负责拆解和调度",
                "Research Agent 负责资料整理",
                "Data Agent 负责数据分析",
                "Writer Agent 负责报告写作",
                "Reviewer Agent 负责审查",
            ],
        }

    def run(
        self,
        user_goal: str,
        enable_review: bool = True,
    ) -> dict:
        result = self.supervisor.run(
            MultiAgentRunRequest(
                user_goal=user_goal,
                enable_review=enable_review,
            )
        )

        return asdict(result)


multi_agent_intro_service = MultiAgentIntroService()
```

---

## 十九、Demo 01：单 Agent 的问题
打开：

```text
app/multi_agent_intro/demo_01_single_agent_problem.py
```

写入：

```python
from app.multi_agent_intro.service import multi_agent_intro_service


def main():
    result = multi_agent_intro_service.explain_single_agent_problem()

    print("single_agent_flow:")
    for item in result["single_agent_flow"]:
        print("-", item)

    print("=" * 100)
    print("problems:")
    for item in result["problems"]:
        print("-", item)

    print("=" * 100)
    print("multi_agent_solution:")
    for item in result["multi_agent_solution"]:
        print("-", item)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi56_01_single_agent_problem.py
```

写入：

```python
from app.multi_agent_intro.demo_01_single_agent_problem import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_multi56_01_single_agent_problem.py
```

---

## 二十、Demo 02：任务拆解
打开：

```text
app/multi_agent_intro/demo_02_task_decompose.py
```

写入：

```python
from dataclasses import asdict

from app.multi_agent_intro.task_decomposer import MultiAgentTaskDecomposer


def main():
    decomposer = MultiAgentTaskDecomposer()

    tasks = decomposer.decompose(
        "帮我分析最近 3 个月销售数据，找出收入下降原因，并输出经营分析报告。"
    )

    for task in tasks:
        print(asdict(task))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi56_02_task_decompose.py
```

写入：

```python
from app.multi_agent_intro.demo_02_task_decompose import main


if __name__ == "__main__":
    main()
```

---

## 二十一、Demo 03：Worker Agents
打开：

```text
app/multi_agent_intro/demo_03_worker_agents.py
```

写入：

```python
from dataclasses import asdict

from app.multi_agent_intro.agents import (
    DataAnalystAgent,
    ResearchAgent,
    WriterAgent,
)
from app.multi_agent_intro.schemas import AgentRole, MultiAgentTask


def main():
    context = "用户想了解 Multi-Agent 为什么出现，以及它如何解决复杂任务分工问题。"

    tasks = [
        MultiAgentTask(
            task_id="task_research",
            title="背景资料整理",
            description="整理 Multi-Agent 出现的原因。",
            assigned_role=AgentRole.RESEARCHER,
        ),
        MultiAgentTask(
            task_id="task_data",
            title="数据分析思路",
            description="整理复杂数据分析任务为什么适合 Multi-Agent。",
            assigned_role=AgentRole.DATA_ANALYST,
        ),
        MultiAgentTask(
            task_id="task_writer",
            title="报告写作",
            description="生成报告草稿。",
            assigned_role=AgentRole.WRITER,
        ),
    ]

    workers = [
        ResearchAgent(),
        DataAnalystAgent(),
        WriterAgent(),
    ]

    for worker, task in zip(workers, tasks):
        result = worker.run(
            task=task,
            context=context,
        )
        print(asdict(result))
        print("=" * 100)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi56_03_worker_agents.py
```

写入：

```python
from app.multi_agent_intro.demo_03_worker_agents import main


if __name__ == "__main__":
    main()
```

---

## 二十二、Demo 04：Supervisor Flow
打开：

```text
app/multi_agent_intro/demo_04_supervisor_flow.py
```

写入：

```python
from app.multi_agent_intro.supervisor import MultiAgentSupervisor
from app.multi_agent_intro.schemas import MultiAgentRunRequest


def main():
    supervisor = MultiAgentSupervisor()

    result = supervisor.run(
        MultiAgentRunRequest(
            user_goal="帮我解释 Multi-Agent 为什么出现，并生成一份结构化说明。",
            enable_review=False,
        )
    )

    print("final_answer:")
    print(result.final_answer)

    print("=" * 100)
    print("trace:")
    for item in result.trace:
        print("-", item)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi56_04_supervisor_flow.py
```

写入：

```python
from app.multi_agent_intro.demo_04_supervisor_flow import main


if __name__ == "__main__":
    main()
```

---

## 二十三、Demo 05：Reviewer Agent
打开：

```text
app/multi_agent_intro/demo_05_reviewer_agent.py
```

写入：

```python
from dataclasses import asdict

from app.multi_agent_intro.agents import ReviewerAgent


def main():
    draft = """
# 报告草稿

Multi-Agent 的价值在于分工。
单 Agent 在复杂任务中容易遇到上下文污染和工具选择问题。
Trace 可以帮助系统排查执行过程。
"""

    reviewer = ReviewerAgent()
    review = reviewer.review(draft)

    print(asdict(review))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi56_05_reviewer_agent.py
```

写入：

```python
from app.multi_agent_intro.demo_05_reviewer_agent import main


if __name__ == "__main__":
    main()
```

---

## 二十四、Demo 06：完整 Multi-Agent Flow
打开：

```text
app/multi_agent_intro/demo_06_full_multi_agent_flow.py
```

写入：

```python
from app.multi_agent_intro.service import multi_agent_intro_service


def main():
    result = multi_agent_intro_service.run(
        user_goal=(
            "帮我分析最近 3 个月销售数据，找出收入下降原因，"
            "并输出一份经营分析报告，说明为什么这个任务适合 Multi-Agent。"
        ),
        enable_review=True,
    )

    print("user_goal:")
    print(result["user_goal"])

    print("=" * 100)
    print("tasks:")
    for task in result["tasks"]:
        print(task["title"], task["assigned_role"], task["status"])

    print("=" * 100)
    print("worker_results:")
    for item in result["worker_results"]:
        print(item["agent_role"], item["summary"])

    print("=" * 100)
    print("review:")
    print(result["review"])

    print("=" * 100)
    print("trace:")
    for item in result["trace"]:
        print("-", item)

    print("=" * 100)
    print("final_answer:")
    print(result["final_answer"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi56_06_full_multi_agent_flow.py
```

写入：

```python
from app.multi_agent_intro.demo_06_full_multi_agent_flow import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_multi56_06_full_multi_agent_flow.py
```

---

## 二十五、FastAPI 接口设计
本章提供 3 个接口：

```http
GET  /multi-agent-intro/single-agent-problem
POST /multi-agent-intro/run
GET  /multi-agent-intro/health
```

---

## 二十六、实现 FastAPI Router
打开：

```text
app/api/v1/multi_agent_intro.py
```

写入：

```python
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.multi_agent_intro.service import multi_agent_intro_service
from app.schemas.response import ApiResponse


router = APIRouter()


class MultiAgentIntroRunApiRequest(BaseModel):
    user_goal: str = Field(..., min_length=1)
    enable_review: bool = True


@router.get(
    "/multi-agent-intro/single-agent-problem",
    response_model=ApiResponse[dict],
)
async def single_agent_problem() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=multi_agent_intro_service.explain_single_agent_problem()
    )


@router.post(
    "/multi-agent-intro/run",
    response_model=ApiResponse[dict],
)
async def run_multi_agent_intro(
    request: MultiAgentIntroRunApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=multi_agent_intro_service.run(
            user_goal=request.user_goal,
            enable_review=request.enable_review,
        )
    )


@router.get(
    "/multi-agent-intro/health",
    response_model=ApiResponse[dict],
)
async def health() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data={
            "status": "ok",
            "service": "Multi-Agent Intro"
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
from app.api.v1.multi_agent_intro import router as multi_agent_intro_router
```

注册：

```python
api_router.include_router(
    multi_agent_intro_router,
    tags=["Multi-Agent Intro"],
)
```

---

## 二十八、测试接口
启动：

```bash
uv run uvicorn app.main:app --reload
```

查看单 Agent 问题：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/multi-agent-intro/single-agent-problem"
```

运行 Multi-Agent：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/multi-agent-intro/run" \
  -H "Content-Type: application/json" \
  -d '{
    "user_goal": "帮我分析最近 3 个月销售数据，找出收入下降原因，并输出经营分析报告，说明为什么适合 Multi-Agent。",
    "enable_review": true
  }'
```

---

## 二十九、生产环境 Multi-Agent 架构
教学版是：

```text
Supervisor
 ↓
TaskDecomposer
 ↓
ResearchAgent / DataAgent / WriterAgent
 ↓
ReviewerAgent
 ↓
Final Answer
```

生产版会更复杂：

```text
User
 ↓
FastAPI
 ↓
LangGraph Supervisor
 ↓
Planner Node
 ↓
Agent Router
 ↓
Parallel Workers
 ├── Research Agent
 ├── Data Agent
 ├── SQL Agent
 ├── Chart Agent
 ├── Writer Agent
 └── Reviewer Agent
 ↓
Aggregator
 ↓
Final Answer
```

---

## 三十、Multi-Agent 生产设计重点

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

### 1. 每个 Agent 必须有清晰职责
不要写：

```text
你是一个万能助手。
```

要写：

```text
你是 Data Analyst Agent。
你只负责数据读取、指标计算和异常分析。
不要生成最终报告。
```

---

### 2. 每个 Agent 必须限制工具
错误：

```text
所有 Agent 都拥有所有工具。
```

正确：

```text
Data Agent：
SQL / BI / CSV 工具。

Writer Agent：
报告生成工具。

Reviewer Agent：
只读报告和资料。
```

---

### 3. 每个 Agent 必须控制上下文
不要让每个 Agent 都看全量上下文。

应该按任务给：

```text
当前任务
必要资料
上一阶段摘要
允许使用的工具说明
输出格式
```

---

### 4. 必须有 Trace
要记录：

```text
谁分配了任务
分配给哪个 Agent
Agent 输入是什么
Agent 输出是什么
是否失败
是否重试
谁做了最终汇总
```

---

### 5. 必须有评估
Multi-Agent 不是跑起来就完事。

要评估：

```text
任务完成率
子任务成功率
工具调用成功率
报告质量
事实一致性
成本
延迟
人工干预次数
```

---

## 三十一、生产数据库表设计
### Agent 任务表
```sql
CREATE TABLE multi_agent_tasks (
    id BIGSERIAL PRIMARY KEY,
    task_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    user_goal TEXT NOT NULL,
    status VARCHAR(32) NOT NULL,
    final_answer TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 子任务表
```sql
CREATE TABLE multi_agent_subtasks (
    id BIGSERIAL PRIMARY KEY,
    subtask_id VARCHAR(128) NOT NULL UNIQUE,
    task_id VARCHAR(128) NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    assigned_agent VARCHAR(128),
    status VARCHAR(32),
    result TEXT,
    error_message TEXT,
    started_at TIMESTAMP,
    finished_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### Agent Trace 表
```sql
CREATE TABLE multi_agent_traces (
    id BIGSERIAL PRIMARY KEY,
    trace_id VARCHAR(128) NOT NULL UNIQUE,
    task_id VARCHAR(128) NOT NULL,
    agent_name VARCHAR(128),
    event VARCHAR(128) NOT NULL,
    input JSONB,
    output JSONB,
    error_message TEXT,
    latency_ms INT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 三十二、面试回答：Multi-Agent 为什么出现
```text
Multi-Agent 出现主要是为了解决单 Agent 在复杂任务中的几个问题。

第一是上下文问题。复杂任务会有很多资料、工具结果和中间过程，如果全部塞给一个 Agent，容易出现上下文污染和重点丢失。

第二是专业化问题。一个 Agent 同时负责检索、分析、写作、审查和工具调用，角色太混乱。Multi-Agent 可以让 Research、Data、Writer、Reviewer 等 Agent 各自负责自己擅长的部分。

第三是工具治理问题。不同 Agent 可以拥有不同工具和权限，避免一个 Agent 拥有过多工具导致选择混乱和安全风险。

第四是并行效率问题。复杂任务里很多子任务可以并行执行，比如同时分析多个竞品、多个数据维度，多个 Agent 可以提高覆盖面和效率。

所以 Multi-Agent 不是为了炫技，而是为了分工、隔离、并行和审查。
```

---

## 三十三、面试回答：什么时候该用 Multi-Agent
```text
我一般会看几个条件。

如果任务复杂、步骤多、需要不同专业角色、上下文很长、工具很多、需要并行或者需要内部审查，就适合 Multi-Agent。

比如深度研究、经营分析、代码审查、故障排查、投研分析、合同审查，这些任务都适合拆成多个 Agent。

但如果只是简单问答或者简单工具调用，比如查订单、查物流、问一个规则，一个 Agent 就够了。Multi-Agent 会增加成本和延迟，不应该滥用。
```

---

## 三十四、面试回答：Supervisor 在 Multi-Agent 里做什么
```text
Supervisor 是多智能体系统里的调度者。

它负责理解用户目标、拆解任务、选择合适的 Worker Agent、分配任务、收集每个 Agent 的结果，并决定下一步怎么走。最终它还要负责汇总结果，生成最终回答。

比如一个经营分析任务，Supervisor 可以先把任务拆成数据分析、客户反馈分析、报告写作、审查几个子任务，然后分别交给 Data Agent、Research Agent、Writer Agent 和 Reviewer Agent。
```

---

## 三十五、面试回答：Multi-Agent 最大难点是什么
```text
我认为最大难点不是写多个 Agent，而是协作治理。

第一，任务怎么拆。如果拆得太粗，Agent 还是很累；拆得太细，通信成本会很高。

第二，上下文怎么分配。每个 Agent 不应该看到全量上下文，而应该只看到当前任务需要的信息。

第三，工具和权限怎么隔离。不同 Agent 应该有不同工具权限，尤其是高风险工具。

第四，结果怎么聚合和校验。多个 Agent 的输出可能冲突，需要 Supervisor 或 Reviewer 做最终判断。

第五，可观测性。必须记录每个 Agent 的输入、输出、工具调用、失败和耗时，否则出了问题很难排查。
```

---

## 三十六、简历亮点怎么写
```text
Multi-Agent 多智能体协作框架设计：
负责设计并实现多智能体任务协作框架，用于解决单 Agent 在复杂任务中上下文污染、工具选择混乱、任务遗漏和缺少审查的问题。系统基于 Supervisor + Worker 架构，将复杂任务拆分为 Research、Data Analyst、Writer、Reviewer 等角色，由 Supervisor 负责任务拆解、Agent 调度、上下文构建、结果聚合和 Trace 记录。

在工程实现上，抽象 MultiAgentTask、AgentRole、MultiAgentState、WorkerAgentResult 和 ReviewResult，支持任务拆解、角色分配、Worker 执行、结果汇总和 Reviewer 审查。每个 Agent 拥有独立职责、独立上下文和独立输出格式，为后续基于 LangGraph 的 Supervisor Agent、Handoff 协作模式和 AI 数据分析 Multi-Agent 项目打下基础。
```

---

## 三十七、常见错误一：为了多而多

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
查订单也启动 5 个 Agent。
```

正确：

```text
简单任务用单 Agent，复杂任务再用 Multi-Agent。
```

---

## 三十八、常见错误二：每个 Agent 都是万能助手
错误：

```text
你是一个强大的 AI 助手。
```

正确：

```text
你是 Data Analyst Agent。
你只负责数据分析，不负责写最终报告。
```

---

## 三十九、常见错误三：所有 Agent 共享全量上下文
错误：

```text
所有 Agent 都看到所有资料。
```

正确：

```text
每个 Agent 只看到自己任务需要的上下文。
```

---

## 四十、常见错误四：所有 Agent 都拥有所有工具

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
Research Agent 也能退款、发邮件、执行 SQL 写操作。
```

正确：

```text
按角色限制工具权限。
```

---

## 四十一、常见错误五：没有 Reviewer
错误：

```text
Writer Agent 写完直接返回。
```

正确：

```text
Reviewer Agent 审查结构、事实、依据和风险。
```

---

## 四十二、本章完整复习
这一章我们完成了：

```text
1. 理解第九阶段 Multi-Agent 的定位
2. 理解为什么一个 Agent 不够用
3. 理解单 Agent 的 8 个问题
4. 理解 Multi-Agent 的本质是分工
5. 理解 Supervisor 模式
6. 理解 Handoff 模式
7. 理解 Collaborative / Debate 模式
8. 理解 Multi-Agent 和 LangChain 的关系
9. 理解 Multi-Agent 和 LangGraph 的关系
10. 理解 Multi-Agent 和 DeepAgents 的关系
11. 理解 Multi-Agent 和 MCP 的关系
12. 理解什么时候该用 Multi-Agent
13. 理解什么时候不该用 Multi-Agent
14. 定义 AgentRole
15. 定义 MultiAgentTask
16. 定义 MultiAgentState
17. 定义 WorkerAgentResult
18. 定义 ReviewResult
19. 实现 ResearchAgent
20. 实现 DataAnalystAgent
21. 实现 WriterAgent
22. 实现 ReviewerAgent
23. 实现 MultiAgentTaskDecomposer
24. 实现 MultiAgentSupervisor
25. 实现 MultiAgentIntroService
26. 跑通单 Agent 问题 Demo
27. 跑通任务拆解 Demo
28. 跑通 Worker Agent Demo
29. 跑通 Supervisor Flow Demo
30. 跑通 Reviewer Demo
31. 跑通完整 Multi-Agent Flow
32. 实现 FastAPI Router
33. 设计生产数据库表
34. 准备面试回答话术
35. 准备简历亮点描述
36. 总结常见错误
```

---

## 四十三、课后任务一：跑通单 Agent 问题
要求：

```text
1. 运行 scripts/test_multi56_01_single_agent_problem.py
2. 查看 single_agent_flow
3. 查看 problems
4. 查看 multi_agent_solution
5. 用自己的话解释为什么单 Agent 不够
```

---

## 四十四、课后任务二：跑通任务拆解
要求：

```text
1. 运行 scripts/test_multi56_02_task_decompose.py
2. 查看任务数量
3. 查看 assigned_role
4. 修改 user_goal
5. 看是否增加 Data Analyst 任务
```

---

## 四十五、课后任务三：跑通 Worker Agents
要求：

```text
1. 运行 scripts/test_multi56_03_worker_agents.py
2. 查看 ResearchAgent 输出
3. 查看 DataAnalystAgent 输出
4. 查看 WriterAgent 输出
5. 思考每个 Agent 的职责边界
```

---

## 四十六、课后任务四：跑通 Supervisor Flow
要求：

```text
1. 运行 scripts/test_multi56_04_supervisor_flow.py
2. 查看任务执行顺序
3. 查看 trace
4. 查看 final_answer
5. 思考 Supervisor 做了哪些事情
```

---

## 四十七、课后任务五：跑通 Reviewer
要求：

```text
1. 运行 scripts/test_multi56_05_reviewer_agent.py
2. 修改 draft
3. 删除“单 Agent”
4. 查看 issues 是否变化
5. 思考 Reviewer 的价值
```

---

## 四十八、课后任务六：跑通完整 Multi-Agent Flow
要求：

```text
1. 运行 scripts/test_multi56_06_full_multi_agent_flow.py
2. 查看 tasks
3. 查看 worker_results
4. 查看 review
5. 查看 trace
6. 查看 final_answer
```

---

## 四十九、课后任务七：新增一个 RiskAgent
要求：

```text
1. 新增 RiskAgent
2. AgentRole 增加 RISK_ANALYST
3. 当用户目标包含“风险”时自动拆出风险分析任务
4. Supervisor 能调度 RiskAgent
5. final_answer 中展示风险分析结果
```

---

## 五十、课后任务八：改成并行执行
要求：

```text
1. 使用 asyncio.gather
2. 让 ResearchAgent 和 DataAnalystAgent 并行执行
3. WriterAgent 等前两个结果完成后执行
4. 对比串行和并行耗时
```

---

## 五十一、课后任务九：接入 LangGraph
要求：

```text
1. 用 StateGraph 重写 Supervisor
2. 每个 Agent 变成一个 node
3. Supervisor route 到不同 node
4. Writer 汇总所有结果
5. Reviewer 审查最终报告
```

---

## 五十二、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 56 章我们就讲完了。

这一章我们正式进入 Multi-Agent 阶段。

大家一定要记住：

```text
Multi-Agent 出现，不是为了炫技，也不是为了让系统看起来复杂。
它真正解决的是复杂任务里的分工、隔离、并行、审查和治理问题。
```

一个单 Agent 在复杂任务中很容易遇到：

```text
上下文污染
工具选择混乱
任务步骤遗漏
串行执行慢
自我审查不稳定
权限隔离困难
工程维护困难
```

==Multi-Agent 的核心是：==

```text
Supervisor 负责拆解和调度；
Worker Agent 负责专业任务；
Reviewer Agent 负责审查；
共享 State 负责记录过程；
Trace 负责排查问题。
```

这一章我们实现了一个教学版：

```text
ResearchAgent
DataAnalystAgent
WriterAgent
ReviewerAgent
MultiAgentTaskDecomposer
MultiAgentSupervisor
MultiAgentIntroService
FastAPI Router
```

面试里你可以这样总结：

```text
Multi-Agent 主要解决单 Agent 在复杂任务中的上下文污染、工具过载、任务遗漏和缺少审查的问题。我的设计是 Supervisor + Worker 架构，Supervisor 负责任务拆解和调度，Research、Data、Writer、Reviewer 等 Agent 分别负责资料整理、数据分析、报告写作和审查，每个 Agent 拥有独立上下文和工具权限，最终由 Supervisor 聚合结果并记录 Trace。
```

这就是 Multi-Agent 为什么出现。

---

---

> [!success] 一句话带走
> ==先问任务能不能拆、拆完能不能合，再决定要不要上多智能体。==

> [!quote] 关于本文档
> 由原始讲义 `第 56 章｜Multi-Agent 为什么出现.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
