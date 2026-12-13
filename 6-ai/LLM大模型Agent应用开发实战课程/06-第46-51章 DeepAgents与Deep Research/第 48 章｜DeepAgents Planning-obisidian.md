---
title: "第 48 章｜DeepAgents Planning"
chapter: "48"
source: "第 48 章｜DeepAgents Planning.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - deepagents
  - planning
  - todo
---

# 第 48 章｜DeepAgents Planning

> [!tip] 设计理念版（新增）
> [[第 48 章｜设计理念｜Planning 与 Todo]] — 只讲「为什么这样设计、不这样会怎样、什么时候不该用」；本页仍是讲义全文，未改动。

> [!abstract] 本章重点
>
> - ==Plan-Act-Observe 是 Planning 的基本循环== — 先定计划，做一步，观察结果，再改计划。
> - ==静态计划与动态计划要分清== — 任务稳定用前者，中途会变就必须允许重规划。
> - ==Todo List 是可执行状态，不是普通清单== — 每项有状态、有依赖，模型靠它知道自己做到哪了。
> - ==Planning 解决目标漂移与步骤遗漏== — 长任务里，「忘了原本要干嘛」比答错一句更常见。

> [!note] 大白话
>
> - **Planning**：让 Agent 先把任务拆成步骤写下来，再按计划推进并随时修订。

> [!info] 导航与来源
> - 原始讲义：[[第 48 章｜DeepAgents Planning|打开原始讲义]]
> - [[第 47 章｜DeepAgents 核心架构|上一章｜第 47 章]]
> - [[第 49 章｜DeepAgents Sub-Agent|下一章｜第 49 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#Planning]]
- [[#二、本章一句话结论]]
- [[#三、为什么 Planning 很重要]]
- [[#四、本章学习目标]]
- [[#五、普通 Agent 和 Planning Agent 对比]]
- [[#六、Planning 解决的 7 个问题]]
- [[#七、DeepAgent Planning 的核心流程]]
- [[#八、Planning 的 4 个层次]]
- [[#九、Plan-Act-Observe 模式]]
- [[#十、Static Plan 和 Dynamic Plan]]
- [[#十一、Todo List 不是简单清单]]
- [[#十二、计划粒度怎么定]]
- [[#十三、本章代码目标]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

前面两章我们已经进入 DeepAgents 阶段：

```text
第 46 章｜为什么需要 DeepAgents
第 47 章｜DeepAgents 核心架构
```

第 46 章解决的是：

```text
为什么普通 Agent 不够，为什么需要 DeepAgents。
```

第 47 章解决的是：

```text
DeepAgents 的核心架构是什么，create_deep_agent 如何把 model、tools、system_prompt、backend、subagents、middleware 组装起来。
```

==这一章进入 DeepAgents 的第一个核心能力：==

## Planning
也就是：

```text
复杂任务怎么拆？
计划怎么生成？
Todo 怎么维护？
执行中计划怎么更新？
失败后怎么重试？
```

DeepAgents 官方文档中把 planning、filesystem、subagents 等能力作为 deep agent 处理复杂任务的重要组成部分；DeepAgents Quickstart 里也展示了使用 todo list 来规划研究任务的工作方式。

---

## 二、本章一句话结论
一句话：

```text
Planning 是 DeepAgent 能稳定处理复杂任务的核心能力。
```

更口语一点：

```text
普通 Agent 是“边想边干”；
带 Planning 的 DeepAgent 是“先拆任务，再按步骤干，过程中还能检查和调整”。
```

---

## 三、为什么 Planning 很重要
复杂任务不是一步完成的。

比如用户说：

```text
帮我调研 AI Agent 平台竞品，分析趋势，最后输出一份报告。
```

普通 Agent 很容易直接开始写：

```text
AI Agent 平台发展很快，主要有 Dify、Coze、LangGraph……
```

看起来也能回答。

但是问题很多：

```text
1. 没有明确分析维度
2. 没有拆任务
3. 没有资料收集过程
4. 没有中间笔记
5. 没有检查遗漏
6. 没有失败重试
7. 最终报告容易空泛
```

DeepAgent 需要先做 Planning：

```text
1. 明确研究目标
2. 拆分研究维度
3. 收集竞品资料
4. 分析产品能力
5. 分析商业模式
6. 总结趋势
7. 输出报告
8. 自检和修订
```

---

### 【重点内容】
==大家要记住，DeepAgent 最大的变化不是“多调几个工具”。==

真正的变化是：

```text
它开始像人一样做复杂任务。
```

人做复杂任务不会上来就写最终答案。

人会先列计划：

```text
我要先查哪些资料？
我要按什么维度分析？
我要输出什么结构？
哪些地方需要检查？
```

这就是 Planning。

---

## 四、本章学习目标

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

学完这一章以后，学员需要掌握：

```text
1. Planning 在 DeepAgents 中解决什么问题
2. 普通 Agent 为什么容易跳步骤
3. Todo List 应该怎么设计
4. Plan-Act-Observe 是什么
5. Static Plan 和 Dynamic Plan 的区别
6. 如何设计 PlanStep
7. 如何设计 PlanStatus
8. 如何设计任务依赖关系
9. 如何设计失败重试
10. 如何设计计划更新
11. 如何把计划写入 workspace
12. 如何记录执行 trace
13. 如何把 Planning 和工具调用结合
14. 如何把 Planning 和 SubAgent 结合
15. 如何封装 PlanningService
16. 如何设计 FastAPI Planning 接口
17. 生产环境 Planning 要注意什么
18. 面试中怎么讲 DeepAgents Planning
```

---

## 五、普通 Agent 和 Planning Agent 对比
### 普通 Agent
```text
用户目标
 ↓
模型直接思考
 ↓
调用工具
 ↓
输出答案
```

特点：

```text
快
简单
适合短任务
但复杂任务容易漏步骤
```

---

### Planning Agent
```text
用户目标
 ↓
生成计划
 ↓
拆成 Todo
 ↓
按步骤执行
 ↓
每步记录结果
 ↓
失败时重试或调整
 ↓
检查未完成项
 ↓
输出最终结果
```

特点：

```text
更稳定
更可控
更适合长任务
更方便排查
```

---

### 【重点内容】
如果用户只是问：

```text
订单 10001 到哪了？
```

没必要 Planning。

但如果用户说：

```text
帮我分析我们公司知识库问答为什么不准，并给出优化方案。
```

这个任务就需要 Planning。

因为它包含：

```text
诊断
分析
对比
建议
输出方案
```

不是一步工具调用能解决的。

---

## 六、Planning 解决的 7 个问题
### 1. 防止任务遗漏
没有计划，模型容易漏掉步骤。

比如竞品调研，可能只讲产品，不讲商业模式。

---

### 2. 防止任务跑偏
计划可以把目标固定下来。

Agent 每一步都围绕 plan 执行。

---

### 3. 方便中间结果沉淀
每一步都可以写入 workspace：

```text
plan.md
research_notes.md
analysis_notes.md
draft.md
review.md
final_report.md
```

DeepAgents 的文件系统能力就是为了让复杂任务把中间内容放到工作区，而不是全部挤在模型上下文中。

---

### 4. 方便失败重试
如果某一步失败，只重试这一小步。

不用整个任务从头来。

---

### 5. 方便人工介入
计划可以展示给用户或审核人员。

比如：

```text
第 4 步要发邮件
第 6 步要修改数据库
```

这些可以提前做人工确认。

LangGraph 的 checkpointer 可以保存每一步状态，并支持 human-in-the-loop、故障恢复和断点继续；运行时通常要通过 `thread_id` 找回对应线程状态。

---

### 6. 方便调试
RAG 答错，可以看召回日志。

DeepAgent 任务失败，可以看：

```text
计划是什么
执行到哪一步
哪一步失败
工具返回了什么
有没有重试
最后为什么输出这个结果
```

---

### 7. 方便评估
有计划以后，可以评估：

```text
计划是否完整
步骤顺序是否合理
执行是否覆盖所有步骤
最终结果是否符合计划
```

---

## 七、DeepAgent Planning 的核心流程

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

```text
User Goal
 ↓
Task Analysis
 ↓
Create Plan
 ↓
Create Todo List
 ↓
Execute Step
 ↓
Observe Result
 ↓
Update Step Status
 ↓
Need Replan?
 ↓
Continue / Retry / Skip / Ask Human
 ↓
Final Answer
```

---

### 【重点内容】
==这一章的核心不是“生成一个列表”。==

而是：

```text
计划要能执行。
```

很多人写 Agent Planning，只会让模型输出：

```text
第一步，第二步，第三步。
```

但后面并没有真正按步骤执行，也没有记录状态。

那不叫工程化 Planning。

工程化 Planning 至少要有：

```text
PlanStep
Status
Result
Retry
Trace
Workspace
```

---

## 八、Planning 的 4 个层次
### 第一层：Plan
任务计划。

```text
我要做哪些事？
```

---

### 第二层：Step
计划中的具体步骤。

```text
第 1 步：明确目标
第 2 步：收集资料
第 3 步：分析资料
```

---

### 第三层：Action
每一步要做的动作。

```text
调用搜索工具
读取文件
写入笔记
调用子 Agent
生成报告
```

---

### 第四层：Observation
动作执行后的结果。

```text
工具返回了什么？
文件写入成功了吗？
这一步是否完成？
是否需要重试？
```

---

## 九、Plan-Act-Observe 模式
Planning Agent 常见执行模式：

```text
Plan：
先制定计划。

Act：
按计划执行某一步。

Observe：
观察工具或子任务结果。

Update：
更新计划状态。

Repeat：
继续下一步。
```

---

### 【屏幕展示】
```text
while not plan.done:
    step = plan.next_step()
    action = decide_action(step)
    observation = run_action(action)
    plan.update(step, observation)
```

---

### 【重点内容】
这段伪代码很重要。

它说明 DeepAgent 不应该一次性把最终答案说完。

而是要形成循环：

```text
计划
执行
观察
更新
继续
```

这才是复杂任务的基本执行方式。

---

## 十、Static Plan 和 Dynamic Plan
### Static Plan
一次性生成计划，然后严格执行。

适合：

```text
流程明确
步骤稳定
风险较低
任务不复杂
```

比如：

```text
生成一份固定格式周报。
```

---

### Dynamic Plan
执行过程中根据结果调整计划。

适合：

```text
调研任务
代码修复
数据分析
复杂排障
信息不确定
工具可能失败
```

比如：

```text
调研时发现资料不足，需要新增“补充资料搜索”步骤。
```

---

### 【重点内容】
真实 DeepAgent 更需要 Dynamic Plan。

因为复杂任务一开始不可能什么都知道。

比如：

```text
你让 Agent 分析一个代码仓库。
```

它刚开始不知道项目结构。

只有读完目录以后，才知道：

```text
应该分析 API 层
应该分析数据库层
应该分析前端页面
应该分析部署文件
```

所以计划要能更新。

---

## 十一、Todo List 不是简单清单
Todo List 至少要包含：

```text
step_id
title
description
status
priority
dependencies
tool_name
subagent_name
retry_count
max_retries
result
error_message
output_file
```

不要只存：

```text
["查资料", "写报告"]
```

这太粗糙。

---

## 十二、计划粒度怎么定
计划太粗：

```text
1. 调研
2. 写报告
```

问题：

```text
不可执行
不好追踪
不好重试
```

计划太细：

```text
1. 搜索 Dify
2. 搜索 Coze
3. 搜索 LangGraph
4. 搜索 CrewAI
5. 搜索 AutoGen
6. 复制第一段
7. 复制第二段
```

问题：

```text
步骤太多
管理成本高
执行慢
```

推荐粒度：

```text
一个步骤应该对应一个明确产物。
```

比如：

```text
收集竞品资料 -> research_notes.md
分析竞品能力 -> analysis_notes.md
生成报告草稿 -> draft_report.md
审查报告质量 -> review_notes.md
输出最终报告 -> final_report.md
```

---

## 十三、本章代码目标
这一章我们实现一个：

```text
DeepAgents Planning 教学版模块
```

它要支持：

```text
1. 任务分析
2. 静态计划生成
3. 动态计划更新
4. Todo 状态管理
5. Plan-Act-Observe
6. 工具动作执行
7. 子任务动作执行
8. 失败重试
9. 计划写入 workspace
10. 执行 trace
11. FastAPI 接口
```

注意：

```text
这一章不强依赖真实 deepagents 包。
我们用教学版代码把 Planning 思想讲清楚。
```

真实 DeepAgents 中 planning/todo 能力和 middleware 版本可能会随着库更新发生变化；课程中把 Planning 抽象成独立业务能力，是为了避免绑定某个版本的默认工具行为。DeepAgents 参考文档目前仍把 `write_todos`、filesystem、task/subagent 等列为典型能力。

---

## 十四、本章项目结构
新增目录：

```text
ai-agent-course/
├── app/
│   ├── deepagents_planning/
│   │   ├── __init__.py
│   │   ├── schemas.py
│   │   ├── planner.py
│   │   ├── workspace.py
│   │   ├── actions.py
│   │   ├── executor.py
│   │   ├── service.py
│   │   ├── demo_01_create_plan.py
│   │   ├── demo_02_todo_status.py
│   │   ├── demo_03_plan_act_observe.py
│   │   ├── demo_04_dynamic_replan.py
│   │   ├── demo_05_retry_failed_step.py
│   │   └── demo_06_full_planning_flow.py
│   │
│   ├── api/
│   │   └── v1/
│   │       └── deepagents_planning.py
│
├── data/
│   └── deepagents_planning_workspace/
│
├── scripts/
│   ├── test_deep48_01_create_plan.py
│   ├── test_deep48_02_todo_status.py
│   ├── test_deep48_03_plan_act_observe.py
│   ├── test_deep48_04_dynamic_replan.py
│   ├── test_deep48_05_retry_failed_step.py
│   └── test_deep48_06_full_planning_flow.py
```

---

## 十五、创建目录和文件
执行：

```bash
mkdir -p app/deepagents_planning
mkdir -p data/deepagents_planning_workspace

touch app/deepagents_planning/__init__.py
touch app/deepagents_planning/schemas.py
touch app/deepagents_planning/planner.py
touch app/deepagents_planning/workspace.py
touch app/deepagents_planning/actions.py
touch app/deepagents_planning/executor.py
touch app/deepagents_planning/service.py
touch app/deepagents_planning/demo_01_create_plan.py
touch app/deepagents_planning/demo_02_todo_status.py
touch app/deepagents_planning/demo_03_plan_act_observe.py
touch app/deepagents_planning/demo_04_dynamic_replan.py
touch app/deepagents_planning/demo_05_retry_failed_step.py
touch app/deepagents_planning/demo_06_full_planning_flow.py

touch app/api/v1/deepagents_planning.py

touch scripts/test_deep48_01_create_plan.py
touch scripts/test_deep48_02_todo_status.py
touch scripts/test_deep48_03_plan_act_observe.py
touch scripts/test_deep48_04_dynamic_replan.py
touch scripts/test_deep48_05_retry_failed_step.py
touch scripts/test_deep48_06_full_planning_flow.py
```

Windows PowerShell：

```powershell
mkdir app\deepagents_planning
mkdir data\deepagents_planning_workspace

New-Item app\deepagents_planning\__init__.py
New-Item app\deepagents_planning\schemas.py
New-Item app\deepagents_planning\planner.py
New-Item app\deepagents_planning\workspace.py
New-Item app\deepagents_planning\actions.py
New-Item app\deepagents_planning\executor.py
New-Item app\deepagents_planning\service.py
New-Item app\deepagents_planning\demo_01_create_plan.py
New-Item app\deepagents_planning\demo_02_todo_status.py
New-Item app\deepagents_planning\demo_03_plan_act_observe.py
New-Item app\deepagents_planning\demo_04_dynamic_replan.py
New-Item app\deepagents_planning\demo_05_retry_failed_step.py
New-Item app\deepagents_planning\demo_06_full_planning_flow.py
```

---

## 十六、定义 Planning Schema
打开：

```text
app/deepagents_planning/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class PlanStepStatus(str, Enum):
    PENDING = "pending"
    READY = "ready"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"
    SKIPPED = "skipped"


class PlanStepType(str, Enum):
    THINK = "think"
    TOOL = "tool"
    SUBAGENT = "subagent"
    WRITE_FILE = "write_file"
    REVIEW = "review"
    FINAL = "final"


class PlanningTaskType(str, Enum):
    RESEARCH = "research"
    REPORT = "report"
    CODE_ANALYSIS = "code_analysis"
    DATA_ANALYSIS = "data_analysis"
    GENERAL = "general"


@dataclass
class PlanStep:
    step_id: str
    title: str
    description: str
    step_type: PlanStepType
    status: PlanStepStatus = PlanStepStatus.PENDING
    dependencies: list[str] = field(default_factory=list)
    tool_name: str | None = None
    tool_input: dict[str, Any] = field(default_factory=dict)
    subagent_name: str | None = None
    output_file: str | None = None
    result: str | None = None
    error_message: str | None = None
    retry_count: int = 0
    max_retries: int = 1


@dataclass
class DeepPlan:
    plan_id: str
    task_type: PlanningTaskType
    user_goal: str
    steps: list[PlanStep]
    summary: str = ""
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class PlanObservation:
    step_id: str
    success: bool
    output: str
    error_message: str | None = None
    need_replan: bool = False


@dataclass
class PlanExecutionTrace:
    event: str
    step_id: str | None = None
    message: str = ""


@dataclass
class PlanRunResult:
    plan_id: str
    user_goal: str
    final_answer: str
    steps: list[PlanStep]
    files: list[str]
    trace: list[PlanExecutionTrace]
```

---

### 【重点内容】
这里几个对象要讲清楚。

`PlanStep` 是计划中的一步。

它有：

```text
step_id
title
description
step_type
status
dependencies
tool_name
subagent_name
output_file
retry_count
max_retries
```

这就不是简单 Todo 了。

它是一个可执行步骤。

`DeepPlan` 是完整计划。

`PlanObservation` 是执行某一步之后观察到的结果。

`PlanRunResult` 是最终运行结果。

---

## 十七、实现 Workspace
打开：

```text
app/deepagents_planning/workspace.py
```

写入：

```python
from pathlib import Path


class PlanningWorkspace:
    def __init__(
        self,
        root_dir: str = "data/deepagents_planning_workspace",
    ):
        self.root_dir = Path(root_dir)
        self.root_dir.mkdir(
            parents=True,
            exist_ok=True,
        )

    def write_file(
        self,
        file_path: str,
        content: str,
    ) -> str:
        path = self.root_dir / file_path.lstrip("/")
        path.parent.mkdir(
            parents=True,
            exist_ok=True,
        )

        path.write_text(
            content,
            encoding="utf-8",
        )

        return str(path)

    def append_file(
        self,
        file_path: str,
        content: str,
    ) -> str:
        path = self.root_dir / file_path.lstrip("/")

        old_content = ""

        if path.exists():
            old_content = path.read_text(
                encoding="utf-8",
            )

        return self.write_file(
            file_path=file_path,
            content=old_content + content,
        )

    def read_file(
        self,
        file_path: str,
    ) -> str:
        path = self.root_dir / file_path.lstrip("/")

        if not path.exists():
            raise FileNotFoundError(
                f"文件不存在：{path}"
            )

        return path.read_text(
            encoding="utf-8",
        )

    def list_files(self) -> list[str]:
        return [
            "/" + str(path.relative_to(self.root_dir))
            for path in self.root_dir.rglob("*")
            if path.is_file()
        ]

    def clear(self) -> None:
        for path in self.root_dir.rglob("*"):
            if path.is_file():
                path.unlink()
```

---

### 【重点内容】
Planning 和 Workspace 是绑在一起的。

计划不能只存在内存里。

应该能写成文件。

比如：

```text
plan.md
todo.md
research_notes.md
analysis_notes.md
review_notes.md
final_report.md
```

这样后面排查任务时，就知道每一步做了什么。

---

## 十八、实现 Planner
打开：

```text
app/deepagents_planning/planner.py
```

写入：

```python
import uuid

from app.deepagents_planning.schemas import (
    DeepPlan,
    PlanStep,
    PlanStepStatus,
    PlanStepType,
    PlanningTaskType,
)


class RuleBasedDeepPlanner:
    """
    教学版 Planner。

    生产环境可以替换成 LLM + Structured Output。
    """

    def create_plan(
        self,
        user_goal: str,
    ) -> DeepPlan:
        task_type = self._classify_task(user_goal)

        if task_type in [
            PlanningTaskType.RESEARCH,
            PlanningTaskType.REPORT,
        ]:
            steps = self._create_research_report_steps(user_goal)

        elif task_type == PlanningTaskType.CODE_ANALYSIS:
            steps = self._create_code_analysis_steps(user_goal)

        elif task_type == PlanningTaskType.DATA_ANALYSIS:
            steps = self._create_data_analysis_steps(user_goal)

        else:
            steps = self._create_general_steps(user_goal)

        plan = DeepPlan(
            plan_id=f"plan_{uuid.uuid4().hex[:12]}",
            task_type=task_type,
            user_goal=user_goal,
            steps=steps,
            summary=f"针对任务「{user_goal}」生成执行计划。",
        )

        self.refresh_step_status(plan)

        return plan

    def refresh_step_status(
        self,
        plan: DeepPlan,
    ) -> None:
        success_ids = {
            step.step_id
            for step in plan.steps
            if step.status == PlanStepStatus.SUCCESS
        }

        for step in plan.steps:
            if step.status in [
                PlanStepStatus.SUCCESS,
                PlanStepStatus.FAILED,
                PlanStepStatus.SKIPPED,
                PlanStepStatus.RUNNING,
            ]:
                continue

            if all(dep in success_ids for dep in step.dependencies):
                step.status = PlanStepStatus.READY
            else:
                step.status = PlanStepStatus.PENDING

    def next_ready_step(
        self,
        plan: DeepPlan,
    ) -> PlanStep | None:
        self.refresh_step_status(plan)

        for step in plan.steps:
            if step.status == PlanStepStatus.READY:
                return step

        return None

    def should_replan(
        self,
        plan: DeepPlan,
    ) -> bool:
        failed_steps = [
            step for step in plan.steps
            if step.status == PlanStepStatus.FAILED
        ]

        return len(failed_steps) > 0

    def replan_after_failure(
        self,
        plan: DeepPlan,
        failed_step: PlanStep,
    ) -> DeepPlan:
        """
        教学版动态 Replan。

        如果资料收集失败，就追加一个备用资料收集步骤。
        """

        if failed_step.step_type == PlanStepType.TOOL:
            new_step_id = f"step_backup_{uuid.uuid4().hex[:6]}"

            backup_step = PlanStep(
                step_id=new_step_id,
                title="使用备用方式补充资料",
                description="原工具失败后，使用备用搜索策略补充资料。",
                step_type=PlanStepType.TOOL,
                dependencies=[],
                tool_name="backup_search",
                tool_input={
                    "query": plan.user_goal,
                },
                output_file="/backup_research_notes.md",
                max_retries=1,
            )

            plan.steps.insert(
                0,
                backup_step,
            )

            failed_step.status = PlanStepStatus.SKIPPED
            failed_step.error_message = (
                failed_step.error_message or "已跳过失败步骤，改用备用步骤。"
            )

        self.refresh_step_status(plan)

        return plan

    def _classify_task(
        self,
        user_goal: str,
    ) -> PlanningTaskType:
        if any(word in user_goal for word in ["调研", "竞品", "研究"]):
            return PlanningTaskType.RESEARCH

        if any(word in user_goal for word in ["报告", "方案", "文档"]):
            return PlanningTaskType.REPORT

        if any(word in user_goal for word in ["代码", "仓库", "Bug", "bug"]):
            return PlanningTaskType.CODE_ANALYSIS

        if any(word in user_goal for word in ["数据", "指标", "报表"]):
            return PlanningTaskType.DATA_ANALYSIS

        return PlanningTaskType.GENERAL

    def _create_research_report_steps(
        self,
        user_goal: str,
    ) -> list[PlanStep]:
        return [
            PlanStep(
                step_id="step_001",
                title="明确任务目标",
                description="分析用户目标，确定输出格式和研究范围。",
                step_type=PlanStepType.THINK,
                output_file="/task_brief.md",
            ),
            PlanStep(
                step_id="step_002",
                title="收集资料",
                description="调用资料检索工具，收集和任务相关的信息。",
                step_type=PlanStepType.TOOL,
                dependencies=["step_001"],
                tool_name="search",
                tool_input={
                    "query": user_goal,
                },
                output_file="/research_notes.md",
                max_retries=2,
            ),
            PlanStep(
                step_id="step_003",
                title="分析资料",
                description="把资料交给分析子 Agent，提炼结构化结论。",
                step_type=PlanStepType.SUBAGENT,
                dependencies=["step_002"],
                subagent_name="analysis-agent",
                output_file="/analysis_notes.md",
            ),
            PlanStep(
                step_id="step_004",
                title="生成报告草稿",
                description="根据任务目标、研究资料和分析结论生成报告草稿。",
                step_type=PlanStepType.WRITE_FILE,
                dependencies=["step_003"],
                output_file="/draft_report.md",
            ),
            PlanStep(
                step_id="step_005",
                title="审查报告",
                description="检查报告是否有结构缺失、结论空泛、来源不足等问题。",
                step_type=PlanStepType.REVIEW,
                dependencies=["step_004"],
                subagent_name="reviewer-agent",
                output_file="/review_notes.md",
            ),
            PlanStep(
                step_id="step_006",
                title="输出最终报告",
                description="结合草稿和审查意见，输出最终报告。",
                step_type=PlanStepType.FINAL,
                dependencies=["step_005"],
                output_file="/final_report.md",
            ),
        ]

    def _create_code_analysis_steps(
        self,
        user_goal: str,
    ) -> list[PlanStep]:
        return [
            PlanStep(
                step_id="step_001",
                title="读取项目结构",
                description="分析代码仓库目录结构。",
                step_type=PlanStepType.TOOL,
                tool_name="inspect_project",
                tool_input={
                    "query": user_goal,
                },
                output_file="/project_structure.md",
            ),
            PlanStep(
                step_id="step_002",
                title="分析核心模块",
                description="根据目录结构分析核心模块和调用关系。",
                step_type=PlanStepType.SUBAGENT,
                dependencies=["step_001"],
                subagent_name="code-analysis-agent",
                output_file="/code_analysis.md",
            ),
            PlanStep(
                step_id="step_003",
                title="输出分析报告",
                description="输出代码仓库分析报告。",
                step_type=PlanStepType.FINAL,
                dependencies=["step_002"],
                output_file="/final_report.md",
            ),
        ]

    def _create_data_analysis_steps(
        self,
        user_goal: str,
    ) -> list[PlanStep]:
        return [
            PlanStep(
                step_id="step_001",
                title="明确分析指标",
                description="明确要分析的数据指标和口径。",
                step_type=PlanStepType.THINK,
                output_file="/metric_brief.md",
            ),
            PlanStep(
                step_id="step_002",
                title="分析数据",
                description="调用数据分析子 Agent 生成分析结论。",
                step_type=PlanStepType.SUBAGENT,
                dependencies=["step_001"],
                subagent_name="data-analysis-agent",
                output_file="/data_analysis.md",
            ),
            PlanStep(
                step_id="step_003",
                title="输出数据报告",
                description="输出数据分析报告。",
                step_type=PlanStepType.FINAL,
                dependencies=["step_002"],
                output_file="/final_report.md",
            ),
        ]

    def _create_general_steps(
        self,
        user_goal: str,
    ) -> list[PlanStep]:
        return [
            PlanStep(
                step_id="step_001",
                title="理解问题",
                description="理解用户目标。",
                step_type=PlanStepType.THINK,
                output_file="/task_brief.md",
            ),
            PlanStep(
                step_id="step_002",
                title="输出结果",
                description="输出最终回答。",
                step_type=PlanStepType.FINAL,
                dependencies=["step_001"],
                output_file="/final_answer.md",
            ),
        ]
```

---

### 【重点内容】
这里我们实现了一个规则版 Planner。

生产环境可以换成 LLM：

```text
用户目标
 ↓
LLM Structured Output
 ↓
DeepPlan
```

但教学阶段先用规则版。

这样稳定、可运行、方便讲流程。

重点看：

```text
PlanStep
dependencies
status
next_ready_step
replan_after_failure
```

==这几个才是 Planning 的工程核心。==

---

## 十九、实现 Actions
打开：

```text
app/deepagents_planning/actions.py
```

写入：

```python
from app.deepagents_planning.schemas import (
    PlanObservation,
    PlanStep,
    PlanStepType,
)


class PlanningActionExecutor:
    """
    教学版动作执行器。

    根据 step_type 执行不同动作。
    """

    def execute(
        self,
        step: PlanStep,
        user_goal: str,
        read_file,
        write_file,
    ) -> PlanObservation:
        try:
            if step.step_type == PlanStepType.THINK:
                return self._execute_think(
                    step,
                    user_goal,
                    write_file,
                )

            if step.step_type == PlanStepType.TOOL:
                return self._execute_tool(
                    step,
                    write_file,
                )

            if step.step_type == PlanStepType.SUBAGENT:
                return self._execute_subagent(
                    step,
                    read_file,
                    write_file,
                )

            if step.step_type == PlanStepType.WRITE_FILE:
                return self._execute_write_file(
                    step,
                    user_goal,
                    read_file,
                    write_file,
                )

            if step.step_type == PlanStepType.REVIEW:
                return self._execute_review(
                    step,
                    read_file,
                    write_file,
                )

            if step.step_type == PlanStepType.FINAL:
                return self._execute_final(
                    step,
                    user_goal,
                    read_file,
                    write_file,
                )

            return PlanObservation(
                step_id=step.step_id,
                success=False,
                output="",
                error_message=f"不支持的 step_type：{step.step_type}",
            )

        except Exception as exc:
            return PlanObservation(
                step_id=step.step_id,
                success=False,
                output="",
                error_message=str(exc),
            )

    def _execute_think(
        self,
        step: PlanStep,
        user_goal: str,
        write_file,
    ) -> PlanObservation:
        content = f"""
# 任务理解

用户目标：
{user_goal}

当前步骤：
{step.title}

执行说明：
本任务需要先拆解目标，再收集资料、分析资料、生成结果并进行审查。
""".strip()

        if step.output_file:
            write_file(
                step.output_file,
                content,
            )

        return PlanObservation(
            step_id=step.step_id,
            success=True,
            output=content,
        )

    def _execute_tool(
        self,
        step: PlanStep,
        write_file,
    ) -> PlanObservation:
        query = step.tool_input.get(
            "query",
            "",
        )

        # 教学用：模拟失败。
        if "失败测试" in query and step.retry_count == 0:
            return PlanObservation(
                step_id=step.step_id,
                success=False,
                output="",
                error_message="模拟搜索工具第一次失败。",
            )

        if step.tool_name == "backup_search":
            content = (
                "备用搜索结果：补充找到 DeepAgents Planning 的关键资料："
                "任务拆解、Todo、Plan-Act-Observe、动态计划更新、失败重试。"
            )
        else:
            content = (
                f"资料检索结果：围绕「{query}」找到以下信息：\n"
                "1. DeepAgents 适合复杂长任务。\n"
                "2. Planning 用于任务拆解和步骤管理。\n"
                "3. Todo List 用于记录任务状态。\n"
                "4. Workspace 用于保存中间结果。\n"
                "5. SubAgent 可以处理专业子任务。\n"
            )

        if step.output_file:
            write_file(
                step.output_file,
                content,
            )

        return PlanObservation(
            step_id=step.step_id,
            success=True,
            output=content,
        )

    def _execute_subagent(
        self,
        step: PlanStep,
        read_file,
        write_file,
    ) -> PlanObservation:
        research = self._safe_read(
            read_file,
            "/research_notes.md",
        ) + self._safe_read(
            read_file,
            "/backup_research_notes.md",
        )

        if "analysis" in (step.subagent_name or ""):
            content = (
                "AnalysisSubAgent 结论：\n"
                "1. Planning 可以让复杂任务更稳定。\n"
                "2. Todo 状态让任务执行过程可追踪。\n"
                "3. 失败重试和 Replan 可以提升复杂任务鲁棒性。\n"
                "4. Workspace 能减少上下文堆积。\n\n"
                f"参考资料：\n{research}"
            )
        elif "code" in (step.subagent_name or ""):
            content = "CodeAnalysisSubAgent 结论：项目结构需要按 API、Service、Repository、Model 分层分析。"
        elif "data" in (step.subagent_name or ""):
            content = "DataAnalysisSubAgent 结论：需要明确指标口径、数据来源和异常值处理。"
        else:
            content = "SubAgent 子任务已完成。"

        if step.output_file:
            write_file(
                step.output_file,
                content,
            )

        return PlanObservation(
            step_id=step.step_id,
            success=True,
            output=content,
        )

    def _execute_write_file(
        self,
        step: PlanStep,
        user_goal: str,
        read_file,
        write_file,
    ) -> PlanObservation:
        research = self._safe_read(
            read_file,
            "/research_notes.md",
        )

        analysis = self._safe_read(
            read_file,
            "/analysis_notes.md",
        )

        content = f"""
# DeepAgents Planning 报告草稿

## 一、任务目标

{user_goal}

## 二、资料整理

{research}

## 三、分析结论

{analysis}

## 四、初步结论

DeepAgents Planning 的核心不是简单生成步骤列表，而是让 Agent 能按照计划执行、记录观察结果、更新状态，并在失败时重试或重新规划。
""".strip()

        if step.output_file:
            write_file(
                step.output_file,
                content,
            )

        return PlanObservation(
            step_id=step.step_id,
            success=True,
            output=content,
        )

    def _execute_review(
        self,
        step: PlanStep,
        read_file,
        write_file,
    ) -> PlanObservation:
        draft = self._safe_read(
            read_file,
            "/draft_report.md",
        )

        checks = []

        if "任务目标" in draft:
            checks.append("已包含任务目标。")
        else:
            checks.append("缺少任务目标。")

        if "资料整理" in draft:
            checks.append("已包含资料整理。")
        else:
            checks.append("缺少资料整理。")

        if "分析结论" in draft:
            checks.append("已包含分析结论。")
        else:
            checks.append("缺少分析结论。")

        if "失败" in draft or "重试" in draft or "重新规划" in draft:
            checks.append("已提到失败处理或动态规划。")
        else:
            checks.append("建议补充失败处理和动态规划说明。")

        content = "\n".join(
            f"- {item}"
            for item in checks
        )

        if step.output_file:
            write_file(
                step.output_file,
                content,
            )

        return PlanObservation(
            step_id=step.step_id,
            success=True,
            output=content,
        )

    def _execute_final(
        self,
        step: PlanStep,
        user_goal: str,
        read_file,
        write_file,
    ) -> PlanObservation:
        draft = self._safe_read(
            read_file,
            "/draft_report.md",
        )

        review = self._safe_read(
            read_file,
            "/review_notes.md",
        )

        if not draft:
            draft = f"# 最终回答\n\n任务：{user_goal}"

        content = f"""
{draft}

## 五、Review 结果

{review}

## 六、最终总结

本次任务通过 Planning 拆解为多个可执行步骤，每一步都有状态、产物和执行结果。相比普通 Agent，Planning Agent 更适合复杂长任务，因为它可以追踪进度、沉淀中间文件、处理失败重试，并在必要时动态更新计划。
""".strip()

        if step.output_file:
            write_file(
                step.output_file,
                content,
            )

        return PlanObservation(
            step_id=step.step_id,
            success=True,
            output=content,
        )

    def _safe_read(
        self,
        read_file,
        file_path: str,
    ) -> str:
        try:
            return read_file(file_path)
        except FileNotFoundError:
            return ""
```

---

### 【重点内容】
ActionExecutor 负责真正执行每一步。

这里要重点给学生讲：

```text
Planner 只负责生成计划。
Executor 才负责执行计划。
```

这两者不要混在一起。

否则代码会越来越乱。

---

## 二十、实现 Plan Executor
打开：

```text
app/deepagents_planning/executor.py
```

写入：

```python
from app.deepagents_planning.actions import PlanningActionExecutor
from app.deepagents_planning.planner import RuleBasedDeepPlanner
from app.deepagents_planning.schemas import (
    DeepPlan,
    PlanExecutionTrace,
    PlanRunResult,
    PlanStep,
    PlanStepStatus,
)
from app.deepagents_planning.workspace import PlanningWorkspace


class DeepPlanningExecutor:
    def __init__(
        self,
        workspace: PlanningWorkspace | None = None,
    ):
        self.planner = RuleBasedDeepPlanner()
        self.action_executor = PlanningActionExecutor()
        self.workspace = workspace or PlanningWorkspace()

    def run_plan(
        self,
        plan: DeepPlan,
        allow_replan: bool = True,
    ) -> PlanRunResult:
        trace: list[PlanExecutionTrace] = []

        trace.append(
            PlanExecutionTrace(
                event="plan_started",
                message=f"开始执行计划：{plan.plan_id}",
            )
        )

        self._write_plan_file(plan)

        while True:
            step = self.planner.next_ready_step(plan)

            if not step:
                break

            trace.append(
                PlanExecutionTrace(
                    event="step_started",
                    step_id=step.step_id,
                    message=f"开始执行步骤：{step.title}",
                )
            )

            step.status = PlanStepStatus.RUNNING

            observation = self.action_executor.execute(
                step=step,
                user_goal=plan.user_goal,
                read_file=self.workspace.read_file,
                write_file=self.workspace.write_file,
            )

            if observation.success:
                step.status = PlanStepStatus.SUCCESS
                step.result = observation.output
                step.error_message = None

                trace.append(
                    PlanExecutionTrace(
                        event="step_success",
                        step_id=step.step_id,
                        message=f"步骤成功：{step.title}",
                    )
                )

            else:
                step.retry_count += 1
                step.error_message = observation.error_message

                trace.append(
                    PlanExecutionTrace(
                        event="step_failed",
                        step_id=step.step_id,
                        message=observation.error_message or "步骤失败",
                    )
                )

                if step.retry_count <= step.max_retries:
                    step.status = PlanStepStatus.READY

                    trace.append(
                        PlanExecutionTrace(
                            event="step_retry",
                            step_id=step.step_id,
                            message=(
                                f"准备重试：{step.retry_count}/"
                                f"{step.max_retries}"
                            ),
                        )
                    )

                else:
                    step.status = PlanStepStatus.FAILED

                    if allow_replan:
                        trace.append(
                            PlanExecutionTrace(
                                event="replan_started",
                                step_id=step.step_id,
                                message="步骤失败次数超过上限，开始动态 Replan。",
                            )
                        )

                        self.planner.replan_after_failure(
                            plan=plan,
                            failed_step=step,
                        )

                        trace.append(
                            PlanExecutionTrace(
                                event="replan_finished",
                                step_id=step.step_id,
                                message="动态 Replan 完成。",
                            )
                        )

            self.planner.refresh_step_status(plan)
            self._write_plan_file(plan)

        final_answer = self._build_final_answer(plan)

        trace.append(
            PlanExecutionTrace(
                event="plan_finished",
                message=f"计划执行完成：{plan.plan_id}",
            )
        )

        return PlanRunResult(
            plan_id=plan.plan_id,
            user_goal=plan.user_goal,
            final_answer=final_answer,
            steps=plan.steps,
            files=self.workspace.list_files(),
            trace=trace,
        )

    def run_goal(
        self,
        user_goal: str,
        allow_replan: bool = True,
    ) -> PlanRunResult:
        plan = self.planner.create_plan(user_goal)

        return self.run_plan(
            plan=plan,
            allow_replan=allow_replan,
        )

    def _write_plan_file(
        self,
        plan: DeepPlan,
    ) -> None:
        content = self._format_plan(plan)

        self.workspace.write_file(
            "/plan.md",
            content,
        )

    def _format_plan(
        self,
        plan: DeepPlan,
    ) -> str:
        lines = [
            "# DeepAgent Plan",
            "",
            f"Plan ID：{plan.plan_id}",
            f"Task Type：{plan.task_type.value}",
            f"User Goal：{plan.user_goal}",
            "",
            "## Steps",
            "",
        ]

        for step in plan.steps:
            lines.append(
                f"### {step.step_id}｜{step.title}"
            )
            lines.append(
                f"- status：{step.status.value}"
            )
            lines.append(
                f"- type：{step.step_type.value}"
            )
            lines.append(
                f"- dependencies：{step.dependencies}"
            )
            lines.append(
                f"- output_file：{step.output_file}"
            )
            lines.append(
                f"- retry：{step.retry_count}/{step.max_retries}"
            )

            if step.error_message:
                lines.append(
                    f"- error：{step.error_message}"
                )

            if step.result:
                lines.append(
                    f"- result：{step.result[:200]}"
                )

            lines.append("")

        return "\n".join(lines)

    def _build_final_answer(
        self,
        plan: DeepPlan,
    ) -> str:
        final_files = [
            "/final_report.md",
            "/final_answer.md",
        ]

        for file_path in final_files:
            try:
                return self.workspace.read_file(file_path)
            except FileNotFoundError:
                continue

        success_steps = [
            step for step in plan.steps
            if step.status == PlanStepStatus.SUCCESS
        ]

        failed_steps = [
            step for step in plan.steps
            if step.status == PlanStepStatus.FAILED
        ]

        return (
            f"计划 {plan.plan_id} 执行完成。"
            f"成功步骤：{len(success_steps)}，失败步骤：{len(failed_steps)}。"
        )
```

---

### 【重点内容】
==这个 Executor 是本章最核心的代码。==

它实现了：

```text
next_ready_step
execute
observe
update status
retry
replan
write plan file
final answer
```

这就是工程化 Planning。

---

## 二十一、封装 Service
打开：

```text
app/deepagents_planning/service.py
```

写入：

```python
from dataclasses import asdict

from app.deepagents_planning.executor import DeepPlanningExecutor
from app.deepagents_planning.planner import RuleBasedDeepPlanner
from app.deepagents_planning.schemas import DeepPlan, PlanRunResult
from app.deepagents_planning.workspace import PlanningWorkspace


class DeepAgentsPlanningService:
    def __init__(self):
        self.workspace = PlanningWorkspace()
        self.planner = RuleBasedDeepPlanner()
        self.executor = DeepPlanningExecutor(
            workspace=self.workspace
        )

    def create_plan(
        self,
        user_goal: str,
    ) -> dict:
        plan = self.planner.create_plan(
            user_goal
        )

        return self._plan_to_dict(plan)

    def run_goal(
        self,
        user_goal: str,
        allow_replan: bool = True,
    ) -> dict:
        result = self.executor.run_goal(
            user_goal=user_goal,
            allow_replan=allow_replan,
        )

        return self._result_to_dict(result)

    def run_plan(
        self,
        plan: DeepPlan,
        allow_replan: bool = True,
    ) -> dict:
        result = self.executor.run_plan(
            plan=plan,
            allow_replan=allow_replan,
        )

        return self._result_to_dict(result)

    def list_files(self) -> list[str]:
        return self.workspace.list_files()

    def read_file(
        self,
        file_path: str,
    ) -> str:
        return self.workspace.read_file(
            file_path
        )

    def clear_workspace(self) -> None:
        self.workspace.clear()

    def _plan_to_dict(
        self,
        plan: DeepPlan,
    ) -> dict:
        return asdict(plan)

    def _result_to_dict(
        self,
        result: PlanRunResult,
    ) -> dict:
        return asdict(result)


deepagents_planning_service = DeepAgentsPlanningService()
```

---

## 二十二、示例一：生成计划
打开：

```text
app/deepagents_planning/demo_01_create_plan.py
```

写入：

```python
from dataclasses import asdict

from app.deepagents_planning.planner import RuleBasedDeepPlanner


def main():
    planner = RuleBasedDeepPlanner()

    plan = planner.create_plan(
        "帮我调研 AI Agent 平台竞品，并输出一份结构化分析报告。"
    )

    print("plan_id:", plan.plan_id)
    print("task_type:", plan.task_type.value)
    print("user_goal:", plan.user_goal)
    print("=" * 80)

    for step in plan.steps:
        print(asdict(step))
        print("-" * 80)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep48_01_create_plan.py
```

写入：

```python
from app.deepagents_planning.demo_01_create_plan import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_deep48_01_create_plan.py
```

---

## 二十三、示例二：Todo 状态流转
打开：

```text
app/deepagents_planning/demo_02_todo_status.py
```

写入：

```python
from app.deepagents_planning.planner import RuleBasedDeepPlanner
from app.deepagents_planning.schemas import PlanStepStatus


def print_steps(title, plan):
    print(title)
    print("=" * 80)

    for step in plan.steps:
        print(step.step_id, step.status.value, step.title)

    print("=" * 120)


def main():
    planner = RuleBasedDeepPlanner()

    plan = planner.create_plan(
        "帮我调研 DeepAgents Planning，并输出一份报告。"
    )

    print_steps("初始状态", plan)

    first_step = planner.next_ready_step(plan)
    first_step.status = PlanStepStatus.SUCCESS
    first_step.result = "目标已明确。"

    planner.refresh_step_status(plan)

    print_steps("第一步完成后", plan)

    second_step = planner.next_ready_step(plan)
    second_step.status = PlanStepStatus.SUCCESS
    second_step.result = "资料已收集。"

    planner.refresh_step_status(plan)

    print_steps("第二步完成后", plan)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep48_02_todo_status.py
```

写入：

```python
from app.deepagents_planning.demo_02_todo_status import main


if __name__ == "__main__":
    main()
```

---

### 【重点内容】
这个例子专门看状态流转。

一开始只有没有依赖的步骤是 READY。

第一步成功以后，依赖它的第二步才会变成 READY。

这就是依赖驱动执行。

---

## 二十四、示例三：Plan-Act-Observe
打开：

```text
app/deepagents_planning/demo_03_plan_act_observe.py
```

写入：

```python
from app.deepagents_planning.executor import DeepPlanningExecutor
from app.deepagents_planning.workspace import PlanningWorkspace


def main():
    workspace = PlanningWorkspace(
        "data/deepagents_planning_workspace_demo_03"
    )
    workspace.clear()

    executor = DeepPlanningExecutor(
        workspace=workspace
    )

    result = executor.run_goal(
        "帮我调研 DeepAgents Planning，并输出一份结构化报告。",
        allow_replan=True,
    )

    print("plan_id:", result.plan_id)
    print("final_answer:")
    print(result.final_answer)

    print("=" * 80)
    print("files:")
    for file in result.files:
        print(file)

    print("=" * 80)
    print("trace:")
    for item in result.trace:
        print(item.event, item.step_id, item.message)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep48_03_plan_act_observe.py
```

写入：

```python
from app.deepagents_planning.demo_03_plan_act_observe import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_deep48_03_plan_act_observe.py
```

---

## 二十五、示例四：动态 Replan
打开：

```text
app/deepagents_planning/demo_04_dynamic_replan.py
```

写入：

```python
from app.deepagents_planning.executor import DeepPlanningExecutor
from app.deepagents_planning.workspace import PlanningWorkspace


def main():
    workspace = PlanningWorkspace(
        "data/deepagents_planning_workspace_demo_04"
    )
    workspace.clear()

    executor = DeepPlanningExecutor(
        workspace=workspace
    )

    result = executor.run_goal(
        "帮我做一个失败测试：调研 DeepAgents Planning，并输出报告。",
        allow_replan=True,
    )

    print("plan_id:", result.plan_id)

    print("=" * 80)
    print("steps:")
    for step in result.steps:
        print(
            step.step_id,
            step.status.value,
            step.title,
            "retry=",
            f"{step.retry_count}/{step.max_retries}",
            "error=",
            step.error_message,
        )

    print("=" * 80)
    print("trace:")
    for item in result.trace:
        print(item.event, item.step_id, item.message)

    print("=" * 80)
    print("files:")
    for file in result.files:
        print(file)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep48_04_dynamic_replan.py
```

写入：

```python
from app.deepagents_planning.demo_04_dynamic_replan import main


if __name__ == "__main__":
    main()
```

---

### 【重点内容】
这个例子会模拟搜索工具第一次失败。

然后系统会先重试。

如果超过最大重试次数，就可以动态 Replan。

实际项目里，Replan 可以做很多事：

```text
换工具
换查询词
换子 Agent
请求人工帮助
缩小任务范围
跳过失败步骤
```

---

## 二十六、示例五：失败重试
打开：

```text
app/deepagents_planning/demo_05_retry_failed_step.py
```

写入：

```python
from app.deepagents_planning.planner import RuleBasedDeepPlanner
from app.deepagents_planning.schemas import PlanStepStatus


def main():
    planner = RuleBasedDeepPlanner()

    plan = planner.create_plan(
        "帮我做一个失败测试：调研 DeepAgents Planning。"
    )

    step = plan.steps[1]

    print("before:")
    print(step.step_id, step.status.value, step.retry_count, step.max_retries)

    step.status = PlanStepStatus.FAILED
    step.retry_count += 1
    step.error_message = "模拟工具失败"

    if step.retry_count <= step.max_retries:
        step.status = PlanStepStatus.READY
        print("准备重试")
    else:
        print("超过最大重试次数")

    print("after:")
    print(step.step_id, step.status.value, step.retry_count, step.max_retries)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep48_05_retry_failed_step.py
```

写入：

```python
from app.deepagents_planning.demo_05_retry_failed_step import main


if __name__ == "__main__":
    main()
```

---

## 二十七、示例六：完整 Planning 流程
打开：

```text
app/deepagents_planning/demo_06_full_planning_flow.py
```

写入：

```python
from app.deepagents_planning.service import deepagents_planning_service


def main():
    deepagents_planning_service.clear_workspace()

    result = deepagents_planning_service.run_goal(
        user_goal=(
            "帮我调研 DeepAgents Planning 的设计思路，"
            "要求输出包含任务拆解、Todo、Plan-Act-Observe、失败重试、动态 Replan 的报告。"
        ),
        allow_replan=True,
    )

    print("plan_id:", result["plan_id"])
    print("user_goal:", result["user_goal"])

    print("=" * 80)
    print("steps:")
    for step in result["steps"]:
        print(
            step["step_id"],
            step["status"],
            step["title"],
            "output_file=",
            step["output_file"],
        )

    print("=" * 80)
    print("files:")
    for file in result["files"]:
        print(file)

    print("=" * 80)
    print("trace:")
    for item in result["trace"]:
        print(item["event"], item["step_id"], item["message"])

    print("=" * 80)
    print("final_answer:")
    print(result["final_answer"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep48_06_full_planning_flow.py
```

写入：

```python
from app.deepagents_planning.demo_06_full_planning_flow import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_deep48_06_full_planning_flow.py
```

---

## 二十八、FastAPI Planning 接口
这一章提供 4 个接口：

```http
POST /deepagents/planning/plan
POST /deepagents/planning/run
GET  /deepagents/planning/files
GET  /deepagents/planning/files/read
```

---

## 二十九、实现 FastAPI Router
打开：

```text
app/api/v1/deepagents_planning.py
```

写入：

```python
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.deepagents_planning.service import deepagents_planning_service
from app.schemas.response import ApiResponse


router = APIRouter()


class CreatePlanApiRequest(BaseModel):
    user_goal: str = Field(..., min_length=1)


class RunPlanningApiRequest(BaseModel):
    user_goal: str = Field(..., min_length=1)
    allow_replan: bool = True


@router.post(
    "/deepagents/planning/plan",
    response_model=ApiResponse[dict],
)
async def create_plan(
    request: CreatePlanApiRequest,
) -> ApiResponse[dict]:
    plan = deepagents_planning_service.create_plan(
        request.user_goal
    )

    return ApiResponse[dict](
        data=plan
    )


@router.post(
    "/deepagents/planning/run",
    response_model=ApiResponse[dict],
)
async def run_planning(
    request: RunPlanningApiRequest,
) -> ApiResponse[dict]:
    result = deepagents_planning_service.run_goal(
        user_goal=request.user_goal,
        allow_replan=request.allow_replan,
    )

    return ApiResponse[dict](
        data=result
    )


@router.get(
    "/deepagents/planning/files",
    response_model=ApiResponse[list[str]],
)
async def list_files() -> ApiResponse[list[str]]:
    return ApiResponse[list[str]](
        data=deepagents_planning_service.list_files()
    )


@router.get(
    "/deepagents/planning/files/read",
    response_model=ApiResponse[dict],
)
async def read_file(
    file_path: str,
) -> ApiResponse[dict]:
    content = deepagents_planning_service.read_file(
        file_path
    )

    return ApiResponse[dict](
        data={
            "file_path": file_path,
            "content": content,
        }
    )
```

---

## 三十、注册 Router
打开：

```text
app/api/v1/api.py
```

增加：

```python
from app.api.v1.deepagents_planning import router as deepagents_planning_router
```

注册：

```python
api_router.include_router(
    deepagents_planning_router,
    tags=["DeepAgents Planning"],
)
```

---

## 三十一、测试接口
启动：

```bash
uv run uvicorn app.main:app --reload
```

生成计划：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/deepagents/planning/plan" \
  -H "Content-Type: application/json" \
  -d '{
    "user_goal": "帮我调研 DeepAgents Planning，并输出一份结构化报告。"
  }'
```

执行计划：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/deepagents/planning/run" \
  -H "Content-Type: application/json" \
  -d '{
    "user_goal": "帮我调研 DeepAgents Planning，并输出一份结构化报告。",
    "allow_replan": true
  }'
```

查看文件：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/deepagents/planning/files"
```

读取最终报告：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/deepagents/planning/files/read?file_path=/final_report.md"
```

---

## 三十二、真实 DeepAgents 中 Planning 怎么接
真实 DeepAgents 中，Planning 通常通过系统提示词、todo 工具、middleware 和文件系统一起完成。官方 Context Engineering 文档说明，deep agent 的系统消息会组合用户自定义 prompt、todo list prompt、filesystem prompt、subagents prompt 等内容，用来指导模型如何规划、管理文件和委派任务。

示例：

```python
from deepagents import create_deep_agent


DEEP_AGENT_PLANNING_PROMPT = """
你是企业级 Deep Research Agent。

工作方式：
1. 遇到复杂任务，必须先制定 Todo List。
2. 每个 Todo 要有明确产物。
3. 不要跳过资料收集直接写结论。
4. 中间结果要写入 workspace。
5. 失败时先重试，再考虑重新规划。
6. 最终输出前必须进行 Review。
"""


agent = create_deep_agent(
    model="openai:gpt-4.1",
    tools=[
        search_enterprise_knowledge_base,
        web_research,
    ],
    system_prompt=DEEP_AGENT_PLANNING_PROMPT,
)
```

调用：

```python
result = agent.invoke({
    "messages": [
        {
            "role": "user",
            "content": "帮我调研 AI Agent 平台竞品，并输出报告。",
        }
    ]
})
```

---

## 三十三、Planning Prompt 怎么写
推荐模板：

```text
你是一个复杂任务规划型 Agent。

当用户任务比较复杂时，你必须先制定计划。

计划要求：
1. 每个步骤必须有明确目标。
2. 每个步骤最好对应一个中间产物。
3. 不要把多个大动作混在一个步骤里。
4. 先收集资料，再分析，再写作，再检查。
5. 如果资料不足，要新增补充资料步骤。
6. 如果工具失败，要重试或重新规划。
7. 高风险操作必须等待人工确认。
8. 最终输出前要检查计划是否全部完成。
```

---

### 【重点内容】
Planning Prompt 不能只写：

```text
请一步一步思考。
```

这太弱了。

要明确告诉 Agent：

```text
如何拆步骤
每步要有什么产物
失败怎么办
什么时候 replan
什么时候 review
```

---

## 三十四、计划如何持久化
生产环境不能只把 plan 放内存。

至少要保存：

```text
plan_id
task_id
thread_id
user_goal
steps
status
current_step_id
created_at
updated_at
```

表设计：

```sql
CREATE TABLE deep_agent_plans (
    id BIGSERIAL PRIMARY KEY,
    plan_id VARCHAR(128) NOT NULL UNIQUE,
    task_id VARCHAR(128) NOT NULL,
    thread_id VARCHAR(128) NOT NULL,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    user_goal TEXT NOT NULL,
    task_type VARCHAR(64),
    status VARCHAR(32) NOT NULL,
    current_step_id VARCHAR(128),
    plan_json JSONB NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 三十五、步骤执行日志表
```sql
CREATE TABLE deep_agent_plan_step_logs (
    id BIGSERIAL PRIMARY KEY,
    plan_id VARCHAR(128) NOT NULL,
    step_id VARCHAR(128) NOT NULL,
    step_title VARCHAR(255),
    step_type VARCHAR(64),
    status VARCHAR(32),
    tool_name VARCHAR(128),
    subagent_name VARCHAR(128),
    retry_count INT,
    input JSONB,
    output TEXT,
    error_message TEXT,
    started_at TIMESTAMP,
    finished_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 三十六、Planning 和 Checkpoint 的关系
Planning 保存的是：

```text
我要做什么，以及每一步做到了什么状态。
```

Checkpoint 保存的是：

```text
Agent 执行过程中的完整状态快照。
```

二者关系：

```text
Plan：
业务可读，适合展示和审计。

Checkpoint：
系统可恢复，适合断点续跑。
```

LangGraph persistence 文档强调，checkpointer 会在 graph step 级别保存状态，从而支持 human-in-the-loop、故障恢复、时间旅行等能力。

---

## 三十七、Planning 和 Workspace 的关系
Plan 负责：

```text
步骤安排。
```

Workspace 负责：

```text
中间产物。
```

推荐约定：

| Step | Output File |
| --- | --- |
| 明确目标 | `/task_brief.md` |
| 收集资料 | `/research_notes.md` |
| 分析资料 | `/analysis_notes.md` |
| 生成草稿 | `/draft_report.md` |
| 审查报告 | `/review_notes.md` |
| 输出结果 | `/final_report.md` |


---

## 三十八、Planning 和 SubAgent 的关系
Planning 决定：

```text
哪些任务需要委派。
```

SubAgent 执行：

```text
专业子任务。
```

例如：

```text
step_003：
分析资料
subagent_name=analysis-agent
output_file=/analysis_notes.md
```

DeepAgents 的 subagent 机制适合把复杂子任务隔离给专门 Agent，主 Agent 只接收结果摘要，从而降低主上下文压力。

---

## 三十九、Planning 和 Human-in-the-loop 的关系
高风险步骤不应该自动执行。

比如：

```text
发送邮件
删除文件
执行 shell
修改数据库
触发退款
上线部署
```

这些步骤可以在 PlanStep 上标记：

```python
requires_approval = True
```

执行前中断：

```text
step status = waiting_approval
```

人工确认后再继续。

---

## 四十、失败重试策略
失败重试要考虑：

```text
1. 最大重试次数
2. 是否换查询词
3. 是否换工具
4. 是否降级处理
5. 是否请求人工介入
6. 是否跳过该步骤
7. 是否重新规划
```

不要无限重试。

示例：

```text
第一次失败：
原参数重试。

第二次失败：
换 query 或换工具。

第三次失败：
Replan 或请求人工介入。
```

---

## 四十一、动态 Replan 的触发条件
可以在这些情况下触发：

```text
1. 工具连续失败
2. 召回资料为空
3. 子 Agent 返回不完整
4. 当前步骤无法推进
5. 用户新增需求
6. 外部环境变化
7. Review 发现重大遗漏
```

---

## 四十二、动态 Replan 的常见动作
```text
1. 新增步骤
2. 删除步骤
3. 跳过步骤
4. 调整步骤顺序
5. 修改工具参数
6. 更换工具
7. 委派不同 SubAgent
8. 请求人工确认
```

---

## 四十三、Planning 质量如何评估
可以从 5 个维度评估：

```text
1. Completeness：
计划是否覆盖用户目标。

2. Executability：
每一步是否可执行。

3. Granularity：
步骤粒度是否合适。

4. Dependency：
依赖关系是否正确。

5. Recoverability：
失败后是否能重试或调整。
```

---

## 四十四、Planning Evaluation 示例
评估表：

| 维度 | 问题 |
| --- | --- |
| 完整性 | 有没有覆盖资料收集、分析、写作、审查 |
| 可执行性 | 每一步是否有明确动作 |
| 粒度 | 步骤是否过粗或过细 |
| 依赖 | 是否先收集再分析 |
| 可恢复 | 失败后是否有重试或 replan |


---

## 四十五、生产环境 Planning Service
推荐封装：

```text
PlanningService
├── create_plan()
├── update_plan()
├── get_next_step()
├── mark_step_running()
├── mark_step_success()
├── mark_step_failed()
├── retry_step()
├── replan()
├── save_plan()
├── load_plan()
└── export_plan_markdown()
```

不要把这些逻辑散落在 Agent 调用里。

---

## 四十六、常见错误一：只生成计划，不执行计划

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
模型输出：
1. 收集资料
2. 分析资料
3. 输出报告

然后直接生成最终答案。
```

正确：

```text
计划要进入执行器；
执行器按步骤推进；
每一步有状态和结果。
```

---

## 四十七、常见错误二：步骤没有产物
错误：

```text
step：分析一下
```

正确：

```text
step：分析资料并输出 /analysis_notes.md
```

每一步最好对应一个产物。

---

## 四十八、常见错误三：失败后不处理
错误：

```text
工具失败，直接结束。
```

正确：

```text
先重试；
再换工具；
再 replan；
必要时请求人工介入。
```

---

## 四十九、常见错误四：计划过细

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
一个报告拆成 50 个步骤。
```

问题：

```text
执行慢
上下文乱
管理成本高
```

正确：

```text
一个步骤对应一个明确阶段产物。
```

---

## 五十、常见错误五：计划不可变
错误：

```text
一开始计划是什么，后面就死板执行。
```

正确：

```text
复杂任务需要支持动态 Replan。
```

---

## 五十一、常见错误六：没有 trace
没有 trace，任务失败后无法排查。

至少记录：

```text
plan_started
step_started
step_success
step_failed
step_retry
replan_started
replan_finished
plan_finished
```

---

## 五十二、面试回答：DeepAgents Planning 是什么
```text
DeepAgents Planning 是让 Agent 在执行复杂任务前，先把用户目标拆解成多个可执行步骤，并在执行过程中维护步骤状态、记录中间结果、处理失败重试和动态调整计划的能力。

它不是简单让模型输出“第一步、第二步、第三步”，而是要把计划变成可执行结构。每个 PlanStep 都应该有 step_id、title、description、status、dependencies、step_type、tool_name、subagent_name、output_file、retry_count 等字段。

这样 Agent 就可以按照 Plan-Act-Observe 的模式持续推进复杂任务，执行一步、观察结果、更新状态，必要时重试或 Replan，最后输出可追踪的结果。
```

---

## 五十三、面试回答：为什么普通 Agent 需要 Planning
```text
普通 Tool Calling Agent 更适合短任务，比如查订单、查物流、简单知识库问答。但复杂任务通常包含多个阶段，比如调研、分析、写作、审查和修订。

如果没有 Planning，Agent 很容易想到哪做到哪，出现步骤遗漏、任务跑偏、上下文混乱和中间结果丢失。

Planning 可以把复杂任务拆成多个可执行步骤，每一步都有状态和产物。这样不仅执行更稳定，也方便失败重试、人工介入、日志追踪和结果评估。
```

---

## 五十四、面试回答：Plan-Act-Observe 怎么理解
```text
Plan-Act-Observe 是 Planning Agent 的基本执行模式。

Plan 是先生成任务计划，把用户目标拆成多个步骤。

Act 是执行当前可执行步骤，比如调用工具、读取文件、写入报告、委派子 Agent。

Observe 是观察执行结果，比如工具是否成功、返回内容是否满足要求、有没有错误。

然后根据 observation 更新步骤状态。如果成功就进入下一步，如果失败就重试或重新规划。

这个模式可以让 Agent 不再一次性输出答案，而是像一个任务执行系统一样持续推进复杂工作。
```

---

## 五十五、面试回答：动态 Replan 怎么做
```text
动态 Replan 是指执行过程中根据实际结果调整计划。

比如某一步调用搜索工具失败，或者召回资料为空，或者 Review 发现报告缺少关键部分，这时就不能继续死板执行原计划，而应该新增补充资料步骤、换工具、调整执行顺序，或者请求人工确认。

工程上我会给每个 PlanStep 设计 retry_count 和 max_retries。失败后先按规则重试，如果超过重试次数，就触发 replan_after_failure，更新计划结构，并把 replan 过程写入 trace 和 plan.md，保证后续可追踪。
```

---

## 五十六、面试回答：计划怎么持久化
```text
生产环境里，计划不能只放在内存里。

我会把 Plan 存到 deep_agent_plans 表里，包括 plan_id、task_id、thread_id、tenant_id、user_id、user_goal、task_type、status、current_step_id 和 plan_json。

每一步执行也会记录到 deep_agent_plan_step_logs 表，包括 step_id、step_type、status、tool_name、subagent_name、retry_count、input、output、error_message、started_at、finished_at。

这样任务失败后可以恢复，用户也能看到任务执行进度，开发人员也能根据日志排查问题。
```

---

## 五十七、简历亮点怎么写
可以写成：

```text
DeepAgents Planning 任务规划模块：
负责设计复杂任务 Agent 的 Planning 能力，将用户目标拆解为可执行的 DeepPlan 和 PlanStep，并支持步骤依赖、状态流转、工具执行、SubAgent 委派、失败重试、动态 Replan、workspace 中间产物沉淀和执行 trace 记录。

在工程实现上，抽象 RuleBasedDeepPlanner、DeepPlanningExecutor、PlanningActionExecutor 和 PlanningWorkspace，采用 Plan-Act-Observe 模式推进任务执行。每个 PlanStep 包含 step_id、step_type、status、dependencies、tool_name、subagent_name、output_file、retry_count 等字段，确保复杂任务可执行、可追踪、可恢复。该模块为后续 Deep Research Agent 的资料收集、分析、写作、Review 和最终报告生成提供了稳定任务编排基础。
```

---

## 五十八、本章知识点和后续章节对应表
| 本章知识点 | 后续用途 |
| --- | --- |
| DeepPlan | Deep Research Agent 任务计划 |
| PlanStep | 复杂任务步骤 |
| PlanStepStatus | 任务进度展示 |
| dependencies | 步骤依赖 |
| Plan-Act-Observe | Agent 执行循环 |
| retry_count | 失败重试 |
| replan_after_failure | 动态规划 |
| output_file | 中间产物 |
| PlanningWorkspace | DeepAgent 文件系统 |
| PlanExecutionTrace | 任务审计 |
| PlanningService | 企业级任务编排 |


---

## 五十九、本章完整复习
这一章我们完成了：

```text
1. 理解 Planning 在 DeepAgents 中的作用
2. 理解普通 Agent 为什么容易漏步骤
3. 理解 Plan-Act-Observe
4. 理解 Static Plan 和 Dynamic Plan
5. 理解 Todo List 的工程结构
6. 理解计划粒度怎么定
7. 设计 PlanStepStatus
8. 设计 PlanStepType
9. 设计 PlanningTaskType
10. 设计 PlanStep
11. 设计 DeepPlan
12. 设计 PlanObservation
13. 设计 PlanExecutionTrace
14. 实现 PlanningWorkspace
15. 实现 RuleBasedDeepPlanner
16. 实现任务分类
17. 实现研究报告计划
18. 实现代码分析计划
19. 实现数据分析计划
20. 实现依赖状态刷新
21. 实现 next_ready_step
22. 实现 replan_after_failure
23. 实现 PlanningActionExecutor
24. 实现 Think 动作
25. 实现 Tool 动作
26. 实现 SubAgent 动作
27. 实现 WriteFile 动作
28. 实现 Review 动作
29. 实现 Final 动作
30. 实现 DeepPlanningExecutor
31. 实现 retry 逻辑
32. 实现动态 Replan
33. 实现 plan.md 写入
34. 实现 final_report.md 输出
35. 实现 DeepAgentsPlanningService
36. 跑通生成计划 Demo
37. 跑通 Todo 状态流转 Demo
38. 跑通 Plan-Act-Observe Demo
39. 跑通动态 Replan Demo
40. 跑通失败重试 Demo
41. 跑通完整 Planning 流程 Demo
42. 实现 FastAPI Planning Router
43. 补充真实 DeepAgents Planning Prompt
44. 设计生产计划表
45. 设计步骤执行日志表
46. 讲清楚 Planning 和 Checkpoint 的关系
47. 讲清楚 Planning 和 Workspace 的关系
48. 讲清楚 Planning 和 SubAgent 的关系
49. 总结常见错误
50. 准备面试回答话术
51. 准备简历亮点描述
```

---

## 六十、课后任务一：跑通生成计划
要求：

```text
1. 运行 scripts/test_deep48_01_create_plan.py
2. 查看 plan_id
3. 查看 task_type
4. 查看 steps
5. 修改用户目标为“分析代码仓库”，观察计划变化
```

---

## 六十一、课后任务二：跑通状态流转
要求：

```text
1. 运行 scripts/test_deep48_02_todo_status.py
2. 查看初始 READY 步骤
3. 标记第一步成功
4. 查看第二步是否变成 READY
5. 理解 dependencies 的作用
```

---

## 六十二、课后任务三：跑通 Plan-Act-Observe
要求：

```text
1. 运行 scripts/test_deep48_03_plan_act_observe.py
2. 查看 trace
3. 查看 plan_started
4. 查看 step_success
5. 查看 workspace 里的 plan.md 和 final_report.md
```

---

## 六十三、课后任务四：跑通动态 Replan
要求：

```text
1. 运行 scripts/test_deep48_04_dynamic_replan.py
2. 查看失败步骤
3. 查看是否触发 step_retry
4. 查看是否触发 replan_started
5. 查看是否新增 backup step
```

---

## 六十四、课后任务五：测试失败重试
要求：

```text
1. 运行 scripts/test_deep48_05_retry_failed_step.py
2. 修改 max_retries
3. 观察 retry_count
4. 思考哪些失败适合重试
5. 哪些失败应该直接人工介入
```

---

## 六十五、课后任务六：跑通完整流程
要求：

```text
1. 运行 scripts/test_deep48_06_full_planning_flow.py
2. 查看 steps
3. 查看 files
4. 查看 trace
5. 查看 final_answer
6. 说明每个文件由哪个步骤生成
```

---

## 六十六、课后任务七：新增 Approval Step
要求：

```text
1. 给 PlanStep 增加 requires_approval 字段
2. 增加 WAITING_APPROVAL 状态
3. 在执行高风险步骤前中断
4. 增加 approve_step 方法
5. 说明它和 HITL 的关系
```

---

## 六十七、课后任务八：新增 Planning Evaluation
要求实现：

```text
evaluate_plan_quality(plan)
```

返回：

```text
completeness
executability
granularity
dependency_correctness
recoverability
```

每项 0～1 分。

---

## 六十八、课后任务九：接入真实 LLM Planner
要求：

```text
1. 新建 LLMDeepPlanner
2. 使用 Structured Output 生成 DeepPlan
3. 保持 DeepPlanningExecutor 不变
4. 对比规则版和 LLM 版计划
5. 思考如何防止 LLM 生成不可执行步骤
```

---

## 六十九、课后任务十：计划持久化
要求：

```text
1. 设计 deep_agent_plans 表
2. 设计 deep_agent_plan_step_logs 表
3. 实现 save_plan
4. 实现 load_plan
5. 支持任务失败后继续执行
```

---

## 七十、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 48 章我们就讲完了。

这一章我们专门讲了 DeepAgents Planning。

大家一定要记住：

```text
Planning 不是让模型输出一个步骤列表。
Planning 是把复杂任务拆成可执行、可追踪、可恢复的任务结构。
```

普通 Agent 很容易：

```text
想到哪做到哪
漏步骤
任务跑偏
失败后不知道怎么办
```

DeepAgent 通过 Planning 解决这些问题。

这一章我们实现了：

```text
DeepPlan
PlanStep
PlanStepStatus
PlanStepType
PlanningWorkspace
RuleBasedDeepPlanner
PlanningActionExecutor
DeepPlanningExecutor
DeepAgentsPlanningService
FastAPI Planning Router
```

并跑通了：

```text
生成计划
状态流转
Plan-Act-Observe
失败重试
动态 Replan
完整 Planning 流程
```

面试里你可以这样总结：

```text
我在 DeepAgents 中把 Planning 抽象成 DeepPlan 和 PlanStep，每个步骤都有状态、依赖、动作类型、工具、子 Agent、输出文件和重试配置。执行器采用 Plan-Act-Observe 模式逐步推进任务，执行后根据 observation 更新状态，失败时先重试，超过阈值后触发动态 Replan，并把 plan、trace 和中间产物写入 workspace，保证复杂任务可执行、可追踪、可恢复。
```

==这就是 DeepAgents Planning 的核心价值。==

---

---

> [!success] 一句话带走
> ==会规划的 Agent，关键是能把计划当状态维护，而不是只在开头写一段漂亮话。==

> [!quote] 关于本文档
> 由原始讲义 `第 48 章｜DeepAgents Planning.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
