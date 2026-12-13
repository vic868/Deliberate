---
title: "第 49 章｜DeepAgents Sub-Agent"
chapter: "49"
source: "第 49 章｜DeepAgents Sub-Agent.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - deepagents
  - sub-agent
  - 上下文隔离
---

# 第 49 章｜DeepAgents Sub-Agent

> [!tip] 设计理念版（新增）
> [[第 49 章｜设计理念｜Sub-Agent 与上下文隔离]] — 只讲「为什么这样设计、不这样会怎样、什么时候不该用」；本页仍是讲义全文，未改动。

> [!abstract] 本章重点
>
> - ==Sub-Agent 是独立上下文的 Agent，Tool 只是一个函数== — 前者能自己思考多轮，后者调用完就返回。
> - ==核心价值是把复杂子任务外包出去== — 主 Agent 只看结论，不用把中间过程全塞进自己的上下文。
> - ==上下文隔离让专业角色不被主对话污染== — 每个子代理带着自己的提示和工具上场。
> - ==该不该用要看任务能否独立闭环== — 三步就能做完的小事，派子代理反而更贵更慢。

> [!note] 大白话
>
> - **Sub-Agent**：主 Agent 临时雇的一个专才，干完把结果交回来。

> [!info] 导航与来源
> - 原始讲义：[[第 49 章｜DeepAgents Sub-Agent|打开原始讲义]]
> - [[第 48 章｜DeepAgents Planning|上一章｜第 48 章]]
> - [[第 50 章｜DeepAgents Context 管理|下一章｜第 50 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#Sub-Agent]]
- [[#二、本章一句话结论]]
- [[#三、为什么需要 Sub-Agent]]
- [[#四、本章学习目标]]
- [[#五、Sub-Agent 和 Tool 的区别]]
- [[#六、Sub-Agent 和 Multi-Agent 的区别]]
- [[#七、Sub-Agent 的核心价值]]
- [[#八、Sub-Agent 什么时候该用]]
- [[#九、Sub-Agent 什么时候不该用]]
- [[#十、Sub-Agent 设计原则]]
- [[#十一、Sub-Agent 常见角色]]
- [[#十二、Sub-Agent 工作流]]
- [[#十三、本章代码目标]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

前面我们已经完成 DeepAgents 阶段的三章：

```text
第 46 章｜为什么需要 DeepAgents
第 47 章｜DeepAgents 核心架构
第 48 章｜DeepAgents Planning
```

第 46 章解决：

```text
为什么普通 Agent 不够，为什么需要 DeepAgents。
```

第 47 章解决：

```text
DeepAgents 的整体架构：model、tools、system_prompt、backend、filesystem、subagents、middleware。
```

第 48 章解决：

```text
复杂任务如何 Planning，如何拆成 PlanStep，如何 Plan-Act-Observe。
```

==这一章进入 DeepAgents 的第二个核心能力：==

## Sub-Agent
也就是：

```text
主 Agent 不应该什么都自己干，而应该把专业子任务委派给不同子 Agent。
```

DeepAgents 官方文档说明，Deep Agent 可以通过内置 `task` 工具调用 subagents；subagents 的一个重要价值是做上下文隔离，把复杂、多步骤、上下文很重的任务放到独立窗口里执行，主 Agent 只接收最终结果。

---

## 二、本章一句话结论
一句话：

```text
Sub-Agent 的核心价值，是让主 Agent 负责规划和协调，让子 Agent 负责专业执行。
```

更口语一点：

```text
主 Agent 像项目经理，负责拆任务、派任务、收结果；
Sub-Agent 像专业同事，分别负责调研、分析、写作、审查、代码分析、数据分析。
```

---

## 三、为什么需要 Sub-Agent
复杂任务里，主 Agent 如果什么都自己做，很容易出问题。

比如用户说：

```text
帮我调研 AI Agent 平台竞品，分析技术架构、商业模式、目标用户，最后输出一份报告。
```

这个任务包含很多角色：

```text
1. Researcher：查资料
2. Analyst：分析资料
3. Writer：写报告
4. Reviewer：检查报告
5. Risk Controller：检查风险
```

如果一个 Agent 全部负责：

```text
一会儿搜索
一会儿分析
一会儿写作
一会儿检查
一会儿总结
```

就容易：

```text
角色混乱
上下文爆炸
质量不稳定
漏掉审查
中间细节污染主任务
```

Sub-Agent 就是为了解决这些问题。

---

### 【重点内容】
大家可以用团队协作来理解。

一个人做复杂项目，不是不行，但质量很难稳定。

更好的方式是：

```text
项目经理负责拆任务；
调研同学负责资料；
分析同学负责结论；
写作同学负责成稿；
审查同学负责检查。
```

DeepAgents 的 Sub-Agent 就是这个思想。

它不是为了炫技，而是为了让复杂任务更稳定。

---

## 四、本章学习目标

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

学完这一章以后，学员需要掌握：

```text
1. Sub-Agent 解决什么问题
2. 主 Agent 和 Sub-Agent 怎么分工
3. Sub-Agent 和 Tool 的区别
4. Sub-Agent 和 Multi-Agent 的区别
5. Sub-Agent 为什么能做上下文隔离
6. task 工具怎么理解
7. Research Sub-Agent 怎么设计
8. Analysis Sub-Agent 怎么设计
9. Writer Sub-Agent 怎么设计
10. Reviewer Sub-Agent 怎么设计
11. Code Sub-Agent 怎么设计
12. Data Sub-Agent 怎么设计
13. Sub-Agent 工具权限怎么隔离
14. Sub-Agent Prompt 怎么写
15. Sub-Agent 结果怎么回传
16. Sub-Agent 失败怎么处理
17. 主 Agent 如何做任务委派
18. 如何封装 SubAgentService
19. 如何设计 FastAPI Sub-Agent 接口
20. 面试中如何讲 DeepAgents Sub-Agent
```

---

## 五、Sub-Agent 和 Tool 的区别
很多同学容易混。

### Tool
Tool 更像一个函数。

```text
输入参数
 ↓
执行动作
 ↓
返回结果
```

比如：

```text
search_kb(query)
query_order(order_id)
send_email(to, subject, content)
```

Tool 通常是：

```text
短动作
边界明确
输入输出清楚
不需要复杂思考
```

---

### Sub-Agent
Sub-Agent 更像一个小助手。

```text
接收一个子任务
 ↓
自己思考
 ↓
可能调用多个工具
 ↓
可能多步执行
 ↓
返回总结结果
```

比如：

```text
ResearchSubAgent：
调研 Dify、Coze、LangGraph、CrewAI，并输出研究笔记。
```

它可能内部做：

```text
搜索 Dify
搜索 Coze
搜索 LangGraph
整理对比表
总结趋势
返回研究笔记
```

DeepAgents 的 `task` 工具就是用来启动一个临时 subagent，让它在隔离上下文里处理复杂、多步骤任务，并把最终结果返回给主 Agent。

---

### 【重点内容】
一句话区分：

```text
Tool 是能力；
Sub-Agent 是角色。
```

Tool 更像函数。

Sub-Agent 更像一个会使用工具的人。

比如“搜索资料”是工具。

“研究员”是 Sub-Agent。

==研究员可以使用搜索工具、阅读工具、整理工具，最后返回研究结论。==

---

## 六、Sub-Agent 和 Multi-Agent 的区别
Sub-Agent 是 DeepAgents 里的任务委派机制。

Multi-Agent 是更广义的多智能体协作模式。

---

### 对比表
| 对比项 | Sub-Agent | Multi-Agent |
| --- | --- | --- |
| 核心作用 | 主 Agent 委派子任务 | 多个 Agent 协作完成任务 |
| 常见入口 | task 工具 | Supervisor / Handoff / Swarm |
| 主控关系 | 主 Agent 主控更明显 | 可以有主控，也可以去中心化 |
| 上下文 | 子任务隔离，返回结果摘要 | 可以共享或传递状态 |
| 典型场景 | Research、Writer、Reviewer | 多角色流程、客服转接、团队协作 |
| 和 DeepAgents 关系 | DeepAgents 内置重要能力 | DeepAgents 可以实现一部分 Multi-Agent 场景 |


LangChain 的多 Agent 文档把 subagent 模式解释为通过一个 `task` 工具委派任务，子 Agent 的最终消息作为工具结果返回；而 handoff 模式则是不同 Agent 之间转移对话控制权，适合多阶段对话流程。

---

### 【重点内容】
你可以这样讲：

```text
Sub-Agent 更像主 Agent 手下的专业执行者。
Multi-Agent 更像多个智能体组成一个协作系统。
```

DeepAgents 的 Sub-Agent 更强调：

```text
任务隔离
上下文隔离
结果回传
```

LangGraph Multi-Agent 更强调：

```text
节点编排
控制权流转
多个 Agent 之间的协作路径
```

---

## 七、Sub-Agent 的核心价值

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

### 1. 职责分离
不同子 Agent 负责不同任务：

```text
Research Agent：资料收集
Analysis Agent：分析总结
Writer Agent：内容写作
Reviewer Agent：质量审查
Code Agent：代码分析
Data Agent：数据分析
```

---

### 2. 上下文隔离
子 Agent 可以处理很多细节。

主 Agent 不需要看到全部过程。

只接收最终结果。

DeepAgents 的 context engineering 文档把 subagents 描述为上下文隔离手段：把重上下文任务隔离给子 Agent，主 Agent 只拿结果，避免主上下文膨胀。

---

### 3. 工具权限隔离
不是所有 Agent 都应该能用所有工具。

比如：

```text
Research Agent：
只能搜索和读取资料。

Writer Agent：
只能读资料和写报告。

Reviewer Agent：
只能读报告和输出审查意见。

Ops Agent：
可能有部署工具，但必须 HITL。
```

---

### 4. 降低主 Agent 认知负担
主 Agent 只负责：

```text
规划
委派
收集结果
整合输出
```

不需要自己做所有细节。

---

### 5. 提升任务质量
专业子 Agent 有专业 prompt。

比如 Reviewer 的 prompt 就可以专门写：

```text
你只负责找问题，不要重写全文。
```

这样结果更稳定。

---

## 八、Sub-Agent 什么时候该用
适合用 Sub-Agent 的场景：

```text
1. 子任务很复杂
2. 子任务需要多步执行
3. 子任务上下文很多
4. 子任务可以独立完成
5. 子任务有明确产物
6. 子任务需要专业角色
7. 子任务可以并行
8. 主 Agent 不需要看完整过程
```

DeepAgents 的 task 工具说明也提到，适合在任务复杂、多步骤、可隔离、可并行、需要大量 token 或上下文时使用；如果任务很简单，或者委派不能降低复杂度和上下文负担，就不适合使用。

---

## 九、Sub-Agent 什么时候不该用
不适合：

```text
1. 简单工具调用
2. 简单查询
3. 子任务太小
4. 子任务必须和主上下文强耦合
5. 主 Agent 需要看所有中间过程
6. 委派后反而增加延迟
7. 没有明确边界
```

比如：

```text
查订单状态
```

不需要 Sub-Agent。

直接 Tool 就够。

---

### 【重点内容】
不要为了显得高级，什么都拆 Sub-Agent。

工程里最怕过度设计。

如果一个函数就能解决，就不要启动一个子 Agent。

Sub-Agent 的价值是：

```text
隔离复杂性。
```

不是增加复杂性。

---

## 十、Sub-Agent 设计原则
### 原则一：单一职责
错误：

```text
research-agent：
负责调研、分析、写作、审查、发邮件。
```

正确：

```text
research-agent：
只负责资料收集和研究笔记。
```

---

### 原则二：输入明确
错误：

```text
帮我看看这个。
```

正确：

```text
请调研 Dify、Coze、LangGraph、CrewAI 四个平台，按产品定位、核心能力、适合用户、企业落地风险输出研究笔记。
```

---

### 原则三：输出明确
错误：

```text
随便总结一下。
```

正确：

```text
输出 Markdown，包含：
1. 事实摘要
2. 对比表
3. 关键结论
4. 不确定点
5. 来源备注
```

---

### 原则四：权限最小化
Research Agent 不应该能发邮件。

Reviewer Agent 不应该能改数据库。

---

### 原则五：结果要可验证
Sub-Agent 返回结果要包含：

```text
task_id
agent_name
summary
findings
output_file
confidence
warnings
```

---

## 十一、Sub-Agent 常见角色
### 1. Research Agent
负责：

```text
资料搜索
资料阅读
事实抽取
来源整理
研究笔记
```

不负责：

```text
写最终报告
做商业判断
发邮件
执行高风险操作
```

---

### 2. Analysis Agent
负责：

```text
结构化分析
归因分析
趋势判断
对比分析
风险分析
```

---

### 3. Writer Agent
负责：

```text
组织内容
写草稿
调整语言
形成文档
```

---

### 4. Reviewer Agent
负责：

```text
检查遗漏
检查逻辑
检查来源
检查风险
检查格式
```

---

### 5. Code Agent
负责：

```text
代码阅读
仓库结构分析
Bug 定位
技术方案
重构建议
```

---

### 6. Data Agent
负责：

```text
指标分析
数据清洗
异常检测
图表建议
结论提炼
```

---

## 十二、Sub-Agent 工作流
```text
Main Agent
  ↓
分析任务
  ↓
选择 Sub-Agent
  ↓
构造子任务输入
  ↓
调用 task / SubAgentRunner
  ↓
Sub-Agent 独立执行
  ↓
返回结构化结果
  ↓
Main Agent 整合结果
```

---

### 【重点内容】
这里重点强调：

Sub-Agent 的结果不是直接给用户。

它通常先回到主 Agent。

主 Agent 要做：

```text
合并
去重
判断冲突
补充上下文
组织最终输出
```

也就是说：

```text
Sub-Agent 负责做局部；
Main Agent 负责做整体。
```

---

## 十三、本章代码目标
这一章我们实现一个：

```text
DeepAgents Sub-Agent 教学版模块
```

支持：

```text
1. Sub-Agent 角色定义
2. Sub-Agent Prompt 定义
3. Sub-Agent 工具权限隔离
4. Research Sub-Agent
5. Analysis Sub-Agent
6. Writer Sub-Agent
7. Reviewer Sub-Agent
8. Code Sub-Agent
9. Data Sub-Agent
10. 主 Agent 委派任务
11. Sub-Agent 结果回传
12. Sub-Agent 失败处理
13. Sub-Agent 并行模拟
14. Workspace 文件输出
15. FastAPI 接口
```

---

## 十四、本章项目结构
新增目录：

```text
ai-agent-course/
├── app/
│   ├── deepagents_subagent/
│   │   ├── __init__.py
│   │   ├── schemas.py
│   │   ├── tools.py
│   │   ├── workspace.py
│   │   ├── agents.py
│   │   ├── router.py
│   │   ├── orchestrator.py
│   │   ├── service.py
│   │   ├── demo_01_subagent_specs.py
│   │   ├── demo_02_research_agent.py
│   │   ├── demo_03_writer_reviewer.py
│   │   ├── demo_04_tool_permission.py
│   │   ├── demo_05_main_agent_delegate.py
│   │   ├── demo_06_parallel_subagents.py
│   │   └── demo_07_full_subagent_flow.py
│   │
│   ├── api/
│   │   └── v1/
│   │       └── deepagents_subagent.py
│
├── data/
│   └── deepagents_subagent_workspace/
│
├── scripts/
│   ├── test_deep49_01_subagent_specs.py
│   ├── test_deep49_02_research_agent.py
│   ├── test_deep49_03_writer_reviewer.py
│   ├── test_deep49_04_tool_permission.py
│   ├── test_deep49_05_main_agent_delegate.py
│   ├── test_deep49_06_parallel_subagents.py
│   └── test_deep49_07_full_subagent_flow.py
```

---

## 十五、创建目录和文件
执行：

```bash
mkdir -p app/deepagents_subagent
mkdir -p data/deepagents_subagent_workspace

touch app/deepagents_subagent/__init__.py
touch app/deepagents_subagent/schemas.py
touch app/deepagents_subagent/tools.py
touch app/deepagents_subagent/workspace.py
touch app/deepagents_subagent/agents.py
touch app/deepagents_subagent/router.py
touch app/deepagents_subagent/orchestrator.py
touch app/deepagents_subagent/service.py
touch app/deepagents_subagent/demo_01_subagent_specs.py
touch app/deepagents_subagent/demo_02_research_agent.py
touch app/deepagents_subagent/demo_03_writer_reviewer.py
touch app/deepagents_subagent/demo_04_tool_permission.py
touch app/deepagents_subagent/demo_05_main_agent_delegate.py
touch app/deepagents_subagent/demo_06_parallel_subagents.py
touch app/deepagents_subagent/demo_07_full_subagent_flow.py

touch app/api/v1/deepagents_subagent.py

touch scripts/test_deep49_01_subagent_specs.py
touch scripts/test_deep49_02_research_agent.py
touch scripts/test_deep49_03_writer_reviewer.py
touch scripts/test_deep49_04_tool_permission.py
touch scripts/test_deep49_05_main_agent_delegate.py
touch scripts/test_deep49_06_parallel_subagents.py
touch scripts/test_deep49_07_full_subagent_flow.py
```

Windows PowerShell：

```powershell
mkdir app\deepagents_subagent
mkdir data\deepagents_subagent_workspace

New-Item app\deepagents_subagent\__init__.py
New-Item app\deepagents_subagent\schemas.py
New-Item app\deepagents_subagent\tools.py
New-Item app\deepagents_subagent\workspace.py
New-Item app\deepagents_subagent\agents.py
New-Item app\deepagents_subagent\router.py
New-Item app\deepagents_subagent\orchestrator.py
New-Item app\deepagents_subagent\service.py
New-Item app\deepagents_subagent\demo_01_subagent_specs.py
New-Item app\deepagents_subagent\demo_02_research_agent.py
New-Item app\deepagents_subagent\demo_03_writer_reviewer.py
New-Item app\deepagents_subagent\demo_04_tool_permission.py
New-Item app\deepagents_subagent\demo_05_main_agent_delegate.py
New-Item app\deepagents_subagent\demo_06_parallel_subagents.py
New-Item app\deepagents_subagent\demo_07_full_subagent_flow.py
```

---

## 十六、定义 Sub-Agent Schema
打开：

```text
app/deepagents_subagent/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Callable


class SubAgentRole(str, Enum):
    RESEARCH = "research"
    ANALYSIS = "analysis"
    WRITER = "writer"
    REVIEWER = "reviewer"
    CODE = "code"
    DATA = "data"
    GENERAL = "general"


class SubAgentStatus(str, Enum):
    IDLE = "idle"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"


@dataclass
class SubAgentTool:
    name: str
    description: str
    func: Callable[..., str]
    read_only: bool = True
    requires_confirmation: bool = False


@dataclass
class SubAgentSpec:
    name: str
    role: SubAgentRole
    description: str
    system_prompt: str
    allowed_tools: list[str] = field(default_factory=list)
    output_format: str = "markdown"


@dataclass
class SubAgentTask:
    task_id: str
    agent_name: str
    instruction: str
    input_context: str = ""
    expected_output: str = ""
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class SubAgentResult:
    task_id: str
    agent_name: str
    role: SubAgentRole
    status: SubAgentStatus
    summary: str
    output: str
    output_file: str | None = None
    warnings: list[str] = field(default_factory=list)
    error_message: str | None = None
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class DelegationDecision:
    should_delegate: bool
    agent_name: str | None
    reason: str
    task_instruction: str = ""


@dataclass
class MainAgentRunResult:
    user_goal: str
    delegation_results: list[SubAgentResult]
    final_answer: str
    files: list[str]
    trace: list[str] = field(default_factory=list)
```

---

### 【重点内容】
==这里重点看 4 个对象。==

第一个是 `SubAgentSpec`。

它描述一个子 Agent 是谁、负责什么、能用哪些工具、输出什么格式。

第二个是 `SubAgentTask`。

它是主 Agent 委派给子 Agent 的任务。

第三个是 `SubAgentResult`。

它是子 Agent 返回给主 Agent 的结果。

第四个是 `DelegationDecision`。

它表示主 Agent 是否要委派任务，以及委派给谁。

---

## 十七、实现 Workspace
打开：

```text
app/deepagents_subagent/workspace.py
```

写入：

```python
from pathlib import Path


class SubAgentWorkspace:
    def __init__(
        self,
        root_dir: str = "data/deepagents_subagent_workspace",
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

## 十八、实现 Tools
打开：

```text
app/deepagents_subagent/tools.py
```

写入：

```python
from app.deepagents_subagent.schemas import SubAgentTool


def search_web(query: str) -> str:
    """
    模拟外部搜索工具。
    """
    return (
        f"外部搜索结果：{query}\n"
        "1. Dify：偏 AI 应用编排和知识库。\n"
        "2. Coze：偏低门槛 Bot 和工作流搭建。\n"
        "3. LangGraph：偏开发者可控 Agent 编排。\n"
        "4. CrewAI：偏角色化 Agent 团队协作。\n"
        "5. AutoGen：偏多 Agent 研究和实验。"
    )


def search_enterprise_kb(query: str) -> str:
    """
    模拟企业知识库检索工具。
    """
    return (
        f"企业知识库检索结果：{query}\n"
        "企业级 Agent 平台通常包含 RAG、Tool Calling、Workflow、"
        "Multi-Agent、权限、日志、评估、部署和可观测性。"
    )


def analyze_text(content: str) -> str:
    """
    模拟文本分析工具。
    """
    return (
        "分析结果：\n"
        "1. AI Agent 平台正在从单点 Chatbot 走向企业级编排平台。\n"
        "2. 核心能力包括 RAG、工具调用、工作流、多 Agent、评估和权限。\n"
        "3. 企业落地更关注稳定性、安全、成本和可观测性。"
    )


def write_markdown_report(title: str, content: str) -> str:
    """
    模拟报告生成工具。
    """
    return f"# {title}\n\n{content}"


def review_content(content: str) -> str:
    """
    模拟内容审查工具。
    """
    checks = []

    if "结论" in content:
        checks.append("包含结论。")
    else:
        checks.append("缺少结论。")

    if "风险" in content:
        checks.append("包含风险分析。")
    else:
        checks.append("建议补充风险分析。")

    if "来源" in content or "资料" in content:
        checks.append("包含资料或来源说明。")
    else:
        checks.append("建议补充资料来源。")

    return "\n".join(f"- {item}" for item in checks)


def inspect_code_repo(query: str) -> str:
    """
    模拟代码仓库分析工具。
    """
    return (
        f"代码仓库分析结果：{query}\n"
        "1. 建议先看 README、package 配置、路由入口和核心 Service。\n"
        "2. 如果是 Agent 项目，重点看 tools、state、graph、memory、retrieval。\n"
        "3. 风险点包括工具权限、状态持久化、异常处理和可观测性。"
    )


def analyze_data(query: str) -> str:
    """
    模拟数据分析工具。
    """
    return (
        f"数据分析结果：{query}\n"
        "1. 需要先明确指标口径。\n"
        "2. 再看趋势、异常值和分组对比。\n"
        "3. 最后输出业务解释和建议。"
    )


def send_email(to: str, subject: str, content: str) -> str:
    """
    模拟高风险写操作。
    """
    return f"已模拟发送邮件给 {to}，主题：{subject}"


def build_subagent_tools() -> list[SubAgentTool]:
    return [
        SubAgentTool(
            name="search_web",
            description="搜索外部资料。",
            func=search_web,
            read_only=True,
        ),
        SubAgentTool(
            name="search_enterprise_kb",
            description="检索企业内部知识库。",
            func=search_enterprise_kb,
            read_only=True,
        ),
        SubAgentTool(
            name="analyze_text",
            description="分析文本内容。",
            func=analyze_text,
            read_only=True,
        ),
        SubAgentTool(
            name="write_markdown_report",
            description="生成 Markdown 报告。",
            func=write_markdown_report,
            read_only=False,
        ),
        SubAgentTool(
            name="review_content",
            description="审查内容质量。",
            func=review_content,
            read_only=True,
        ),
        SubAgentTool(
            name="inspect_code_repo",
            description="分析代码仓库结构。",
            func=inspect_code_repo,
            read_only=True,
        ),
        SubAgentTool(
            name="analyze_data",
            description="分析数据指标。",
            func=analyze_data,
            read_only=True,
        ),
        SubAgentTool(
            name="send_email",
            description="发送邮件，高风险写操作。",
            func=send_email,
            read_only=False,
            requires_confirmation=True,
        ),
    ]


class SubAgentToolExecutor:
    def __init__(
        self,
        tools: list[SubAgentTool],
    ):
        self.tools = {
            tool.name: tool
            for tool in tools
        }

    def execute(
        self,
        tool_name: str,
        arguments: dict,
        allowed_tools: list[str],
        confirmed: bool = False,
    ) -> str:
        if tool_name not in allowed_tools:
            raise PermissionError(
                f"当前 Sub-Agent 无权使用工具：{tool_name}"
            )

        tool = self.tools.get(tool_name)

        if not tool:
            raise ValueError(
                f"工具不存在：{tool_name}"
            )

        if tool.requires_confirmation and not confirmed:
            raise PermissionError(
                f"工具 {tool_name} 需要人工确认。"
            )

        return tool.func(**arguments)
```

---

### 【重点内容】
这里重点看权限。

每个 Sub-Agent 都有自己的 allowed_tools。

比如 Research Agent 可以用：

```text
search_web
search_enterprise_kb
```

但不能用：

```text
send_email
```

这就是权限隔离。

---

## 十九、定义 Sub-Agent Specs
打开：

```text
app/deepagents_subagent/agents.py
```

写入：

```python
import uuid

from app.deepagents_subagent.schemas import (
    SubAgentResult,
    SubAgentRole,
    SubAgentSpec,
    SubAgentStatus,
    SubAgentTask,
)
from app.deepagents_subagent.tools import SubAgentToolExecutor


def build_default_subagent_specs() -> list[SubAgentSpec]:
    return [
        SubAgentSpec(
            name="research-agent",
            role=SubAgentRole.RESEARCH,
            description="负责资料收集、事实抽取和研究笔记整理。",
            system_prompt=(
                "你是 Research Sub-Agent。"
                "你只负责收集资料、提取事实、整理研究笔记。"
                "不要写最终报告，不要做最终判断。"
            ),
            allowed_tools=[
                "search_web",
                "search_enterprise_kb",
            ],
            output_format="markdown",
        ),
        SubAgentSpec(
            name="analysis-agent",
            role=SubAgentRole.ANALYSIS,
            description="负责结构化分析、归因、趋势判断和风险分析。",
            system_prompt=(
                "你是 Analysis Sub-Agent。"
                "你只负责基于资料做结构化分析，输出结论、依据和风险。"
            ),
            allowed_tools=[
                "analyze_text",
            ],
            output_format="markdown",
        ),
        SubAgentSpec(
            name="writer-agent",
            role=SubAgentRole.WRITER,
            description="负责把资料和分析结论组织成结构化报告草稿。",
            system_prompt=(
                "你是 Writer Sub-Agent。"
                "你只负责写报告草稿，不负责资料搜索和最终审查。"
            ),
            allowed_tools=[
                "write_markdown_report",
            ],
            output_format="markdown",
        ),
        SubAgentSpec(
            name="reviewer-agent",
            role=SubAgentRole.REVIEWER,
            description="负责审查报告结构、事实依据、风险和遗漏点。",
            system_prompt=(
                "你是 Reviewer Sub-Agent。"
                "你只负责发现问题和提出修改建议，不要重写全文。"
            ),
            allowed_tools=[
                "review_content",
            ],
            output_format="markdown",
        ),
        SubAgentSpec(
            name="code-agent",
            role=SubAgentRole.CODE,
            description="负责代码仓库结构分析、模块分析和技术风险识别。",
            system_prompt=(
                "你是 Code Sub-Agent。"
                "你只负责代码结构分析和技术风险识别。"
            ),
            allowed_tools=[
                "inspect_code_repo",
            ],
            output_format="markdown",
        ),
        SubAgentSpec(
            name="data-agent",
            role=SubAgentRole.DATA,
            description="负责数据指标分析、异常发现和业务解释。",
            system_prompt=(
                "你是 Data Sub-Agent。"
                "你只负责指标分析和业务解释。"
            ),
            allowed_tools=[
                "analyze_data",
            ],
            output_format="markdown",
        ),
    ]


class TeachingSubAgent:
    def __init__(
        self,
        spec: SubAgentSpec,
        tool_executor: SubAgentToolExecutor,
    ):
        self.spec = spec
        self.tool_executor = tool_executor

    def run(
        self,
        task: SubAgentTask,
        write_file,
    ) -> SubAgentResult:
        try:
            if self.spec.role == SubAgentRole.RESEARCH:
                return self._run_research(task, write_file)

            if self.spec.role == SubAgentRole.ANALYSIS:
                return self._run_analysis(task, write_file)

            if self.spec.role == SubAgentRole.WRITER:
                return self._run_writer(task, write_file)

            if self.spec.role == SubAgentRole.REVIEWER:
                return self._run_reviewer(task, write_file)

            if self.spec.role == SubAgentRole.CODE:
                return self._run_code(task, write_file)

            if self.spec.role == SubAgentRole.DATA:
                return self._run_data(task, write_file)

            return self._run_general(task, write_file)

        except Exception as exc:
            return SubAgentResult(
                task_id=task.task_id,
                agent_name=self.spec.name,
                role=self.spec.role,
                status=SubAgentStatus.FAILED,
                summary="子任务执行失败。",
                output="",
                error_message=str(exc),
            )

    def _run_research(
        self,
        task: SubAgentTask,
        write_file,
    ) -> SubAgentResult:
        web_result = self.tool_executor.execute(
            tool_name="search_web",
            arguments={
                "query": task.instruction,
            },
            allowed_tools=self.spec.allowed_tools,
        )

        kb_result = self.tool_executor.execute(
            tool_name="search_enterprise_kb",
            arguments={
                "query": task.instruction,
            },
            allowed_tools=self.spec.allowed_tools,
        )

        output = f"""
# Research Notes

## 子任务

{task.instruction}

## 外部资料

{web_result}

## 企业知识库资料

{kb_result}

## 研究结论

1. Agent 平台的核心能力正在从单点 Chatbot 走向可编排平台。
2. 企业落地更关注 RAG、权限、工具调用、观测和评估。
3. Dify、Coze 更偏应用搭建；LangGraph 更偏开发者编排；CrewAI 和 AutoGen 更偏多智能体协作。
""".strip()

        output_file = f"/subagents/{task.task_id}_research.md"
        write_file(output_file, output)

        return SubAgentResult(
            task_id=task.task_id,
            agent_name=self.spec.name,
            role=self.spec.role,
            status=SubAgentStatus.SUCCESS,
            summary="已完成资料收集和研究笔记整理。",
            output=output,
            output_file=output_file,
            warnings=[
                "教学版使用模拟搜索结果，生产环境需要真实检索和来源引用。"
            ],
        )

    def _run_analysis(
        self,
        task: SubAgentTask,
        write_file,
    ) -> SubAgentResult:
        analysis = self.tool_executor.execute(
            tool_name="analyze_text",
            arguments={
                "content": task.input_context or task.instruction,
            },
            allowed_tools=self.spec.allowed_tools,
        )

        output = f"""
# Analysis Notes

## 分析任务

{task.instruction}

## 输入资料摘要

{task.input_context[:1000]}

## 分析结果

{analysis}

## 风险点

1. 平台能力容易同质化。
2. 企业落地需要处理权限、日志、成本和评估。
3. Sub-Agent 过多会增加延迟和系统复杂度。
""".strip()

        output_file = f"/subagents/{task.task_id}_analysis.md"
        write_file(output_file, output)

        return SubAgentResult(
            task_id=task.task_id,
            agent_name=self.spec.name,
            role=self.spec.role,
            status=SubAgentStatus.SUCCESS,
            summary="已完成结构化分析。",
            output=output,
            output_file=output_file,
        )

    def _run_writer(
        self,
        task: SubAgentTask,
        write_file,
    ) -> SubAgentResult:
        content = f"""
## 一、任务背景

{task.instruction}

## 二、资料和分析依据

{task.input_context}

## 三、核心结论

AI Agent 平台正在从简单问答工具，升级为具备 RAG、工具调用、工作流编排、多 Agent 协作、权限、日志、评估和部署能力的企业级智能应用平台。

## 四、落地建议

1. 先做 RAG 知识库和工具调用。
2. 再引入 LangGraph 编排复杂业务流程。
3. 对长任务引入 DeepAgents。
4. 对复杂研究、写作、代码分析任务引入 Sub-Agent 分工。
"""

        report = self.tool_executor.execute(
            tool_name="write_markdown_report",
            arguments={
                "title": "AI Agent 平台调研报告草稿",
                "content": content,
            },
            allowed_tools=self.spec.allowed_tools,
        )

        output_file = f"/subagents/{task.task_id}_draft_report.md"
        write_file(output_file, report)

        return SubAgentResult(
            task_id=task.task_id,
            agent_name=self.spec.name,
            role=self.spec.role,
            status=SubAgentStatus.SUCCESS,
            summary="已生成报告草稿。",
            output=report,
            output_file=output_file,
        )

    def _run_reviewer(
        self,
        task: SubAgentTask,
        write_file,
    ) -> SubAgentResult:
        review = self.tool_executor.execute(
            tool_name="review_content",
            arguments={
                "content": task.input_context,
            },
            allowed_tools=self.spec.allowed_tools,
        )

        output = f"""
# Review Notes

## 审查任务

{task.instruction}

## 审查结果

{review}

## 修改建议

1. 补充来源说明。
2. 补充企业落地风险。
3. 补充 Sub-Agent 使用边界。
4. 避免把简单工具调用过度拆成 Sub-Agent。
""".strip()

        output_file = f"/subagents/{task.task_id}_review.md"
        write_file(output_file, output)

        return SubAgentResult(
            task_id=task.task_id,
            agent_name=self.spec.name,
            role=self.spec.role,
            status=SubAgentStatus.SUCCESS,
            summary="已完成报告审查。",
            output=output,
            output_file=output_file,
        )

    def _run_code(
        self,
        task: SubAgentTask,
        write_file,
    ) -> SubAgentResult:
        result = self.tool_executor.execute(
            tool_name="inspect_code_repo",
            arguments={
                "query": task.instruction,
            },
            allowed_tools=self.spec.allowed_tools,
        )

        output = f"""
# Code Analysis Notes

{result}

## 建议

1. 先梳理项目入口。
2. 再看 Agent graph / tools / state / memory。
3. 最后检查权限、日志和异常处理。
""".strip()

        output_file = f"/subagents/{task.task_id}_code_analysis.md"
        write_file(output_file, output)

        return SubAgentResult(
            task_id=task.task_id,
            agent_name=self.spec.name,
            role=self.spec.role,
            status=SubAgentStatus.SUCCESS,
            summary="已完成代码分析。",
            output=output,
            output_file=output_file,
        )

    def _run_data(
        self,
        task: SubAgentTask,
        write_file,
    ) -> SubAgentResult:
        result = self.tool_executor.execute(
            tool_name="analyze_data",
            arguments={
                "query": task.instruction,
            },
            allowed_tools=self.spec.allowed_tools,
        )

        output = f"""
# Data Analysis Notes

{result}

## 建议

1. 补充指标定义。
2. 补充趋势图。
3. 补充异常原因解释。
""".strip()

        output_file = f"/subagents/{task.task_id}_data_analysis.md"
        write_file(output_file, output)

        return SubAgentResult(
            task_id=task.task_id,
            agent_name=self.spec.name,
            role=self.spec.role,
            status=SubAgentStatus.SUCCESS,
            summary="已完成数据分析。",
            output=output,
            output_file=output_file,
        )

    def _run_general(
        self,
        task: SubAgentTask,
        write_file,
    ) -> SubAgentResult:
        output = f"通用子任务已完成：{task.instruction}"

        output_file = f"/subagents/{task.task_id}_general.md"
        write_file(output_file, output)

        return SubAgentResult(
            task_id=task.task_id,
            agent_name=self.spec.name,
            role=self.spec.role,
            status=SubAgentStatus.SUCCESS,
            summary="已完成通用子任务。",
            output=output,
            output_file=output_file,
        )


class SubAgentRegistry:
    def __init__(
        self,
        specs: list[SubAgentSpec],
        tool_executor: SubAgentToolExecutor,
    ):
        self.specs = {
            spec.name: spec
            for spec in specs
        }
        self.agents = {
            spec.name: TeachingSubAgent(
                spec=spec,
                tool_executor=tool_executor,
            )
            for spec in specs
        }

    def list_specs(self) -> list[SubAgentSpec]:
        return list(self.specs.values())

    def get_spec(
        self,
        name: str,
    ) -> SubAgentSpec | None:
        return self.specs.get(name)

    def run(
        self,
        agent_name: str,
        instruction: str,
        input_context: str,
        expected_output: str,
        write_file,
    ) -> SubAgentResult:
        agent = self.agents.get(agent_name)

        if not agent:
            raise ValueError(
                f"Sub-Agent 不存在：{agent_name}"
            )

        task = SubAgentTask(
            task_id=f"subtask_{uuid.uuid4().hex[:10]}",
            agent_name=agent_name,
            instruction=instruction,
            input_context=input_context,
            expected_output=expected_output,
        )

        return agent.run(
            task=task,
            write_file=write_file,
        )
```

---

### 【重点内容】
这里我们实现了 6 类子 Agent：

```text
Research
Analysis
Writer
Reviewer
Code
Data
```

每个子 Agent 都有：

```text
自己的职责
自己的 prompt
自己的工具权限
自己的输出文件
```

==这就是 Sub-Agent 工程化设计的核心。==

---

## 二十、实现任务路由器
打开：

```text
app/deepagents_subagent/router.py
```

写入：

```python
from app.deepagents_subagent.schemas import (
    DelegationDecision,
)


class SubAgentTaskRouter:
    """
    主 Agent 的任务委派决策器。

    教学版：基于规则决定委派给哪个 Sub-Agent。
    生产环境可以替换成 LLM Router + Structured Output。
    """

    def decide(
        self,
        user_goal: str,
    ) -> list[DelegationDecision]:
        decisions: list[DelegationDecision] = []

        if any(word in user_goal for word in ["调研", "竞品", "研究"]):
            decisions.append(
                DelegationDecision(
                    should_delegate=True,
                    agent_name="research-agent",
                    reason="任务需要资料收集和竞品调研。",
                    task_instruction=(
                        f"围绕用户目标进行资料收集和研究笔记整理：{user_goal}"
                    ),
                )
            )

            decisions.append(
                DelegationDecision(
                    should_delegate=True,
                    agent_name="analysis-agent",
                    reason="任务需要结构化分析和趋势判断。",
                    task_instruction=(
                        f"基于研究资料分析趋势、风险和落地建议：{user_goal}"
                    ),
                )
            )

            decisions.append(
                DelegationDecision(
                    should_delegate=True,
                    agent_name="writer-agent",
                    reason="任务需要输出结构化报告。",
                    task_instruction=(
                        f"根据资料和分析结论写一份结构化报告：{user_goal}"
                    ),
                )
            )

            decisions.append(
                DelegationDecision(
                    should_delegate=True,
                    agent_name="reviewer-agent",
                    reason="最终报告需要审查。",
                    task_instruction=(
                        "检查报告结构、事实依据、风险分析和遗漏点。"
                    ),
                )
            )

            return decisions

        if any(word in user_goal for word in ["代码", "仓库", "Bug", "bug"]):
            return [
                DelegationDecision(
                    should_delegate=True,
                    agent_name="code-agent",
                    reason="任务需要代码仓库分析。",
                    task_instruction=f"分析代码仓库并输出结构化技术报告：{user_goal}",
                )
            ]

        if any(word in user_goal for word in ["数据", "指标", "报表"]):
            return [
                DelegationDecision(
                    should_delegate=True,
                    agent_name="data-agent",
                    reason="任务需要数据分析。",
                    task_instruction=f"分析数据指标并输出业务结论：{user_goal}",
                )
            ]

        return [
            DelegationDecision(
                should_delegate=False,
                agent_name=None,
                reason="任务较简单，不需要委派 Sub-Agent。",
            )
        ]
```

---

### 【重点内容】
这个 Router 是主 Agent 的判断逻辑。

主 Agent 不应该盲目委派。

它要判断：

```text
任务是否复杂
该交给哪个子 Agent
子任务输入是什么
期望输出是什么
```

==生产环境可以用 LLM 做 Router，但建议输出结构化结果。==

---

## 二十一、实现 Main Agent Orchestrator
打开：

```text
app/deepagents_subagent/orchestrator.py
```

写入：

```python
from app.deepagents_subagent.agents import (
    SubAgentRegistry,
    build_default_subagent_specs,
)
from app.deepagents_subagent.router import SubAgentTaskRouter
from app.deepagents_subagent.schemas import (
    MainAgentRunResult,
    SubAgentResult,
    SubAgentStatus,
)
from app.deepagents_subagent.tools import (
    SubAgentToolExecutor,
    build_subagent_tools,
)
from app.deepagents_subagent.workspace import SubAgentWorkspace


class MainAgentOrchestrator:
    """
    教学版主 Agent。

    职责：
    1. 分析用户目标。
    2. 决定是否委派 Sub-Agent。
    3. 按顺序调用 Sub-Agent。
    4. 收集结果。
    5. 汇总最终回答。
    """

    def __init__(
        self,
        workspace: SubAgentWorkspace | None = None,
    ):
        self.workspace = workspace or SubAgentWorkspace()
        self.tool_executor = SubAgentToolExecutor(
            build_subagent_tools()
        )
        self.registry = SubAgentRegistry(
            specs=build_default_subagent_specs(),
            tool_executor=self.tool_executor,
        )
        self.router = SubAgentTaskRouter()

    def list_subagents(self):
        return self.registry.list_specs()

    def run(
        self,
        user_goal: str,
    ) -> MainAgentRunResult:
        trace: list[str] = []

        trace.append(
            f"MainAgent 收到任务：{user_goal}"
        )

        decisions = self.router.decide(user_goal)

        trace.append(
            f"生成委派决策数量：{len(decisions)}"
        )

        results: list[SubAgentResult] = []
        accumulated_context = ""

        for decision in decisions:
            if not decision.should_delegate:
                trace.append(
                    f"不委派：{decision.reason}"
                )
                continue

            trace.append(
                f"委派给 {decision.agent_name}，原因：{decision.reason}"
            )

            expected_output = self._build_expected_output(
                decision.agent_name or ""
            )

            result = self.registry.run(
                agent_name=decision.agent_name or "",
                instruction=decision.task_instruction,
                input_context=accumulated_context,
                expected_output=expected_output,
                write_file=self.workspace.write_file,
            )

            results.append(result)

            trace.append(
                f"{result.agent_name} 返回状态：{result.status.value}"
            )

            if result.status == SubAgentStatus.SUCCESS:
                accumulated_context += (
                    f"\n\n## {result.agent_name} 输出\n\n"
                    f"{result.output}"
                )
            else:
                accumulated_context += (
                    f"\n\n## {result.agent_name} 失败\n\n"
                    f"{result.error_message}"
                )

        final_answer = self._synthesize_final_answer(
            user_goal=user_goal,
            results=results,
            accumulated_context=accumulated_context,
        )

        self.workspace.write_file(
            "/final_answer.md",
            final_answer,
        )

        trace.append(
            "MainAgent 已生成最终回答。"
        )

        return MainAgentRunResult(
            user_goal=user_goal,
            delegation_results=results,
            final_answer=final_answer,
            files=self.workspace.list_files(),
            trace=trace,
        )

    def run_parallel_simulation(
        self,
        user_goal: str,
    ) -> MainAgentRunResult:
        """
        教学版并行模拟。

        注意：
        这里为了简单没有真正 asyncio 并发，
        只是展示哪些任务可以独立委派。
        """
        trace: list[str] = [
            f"MainAgent 收到并行任务：{user_goal}"
        ]

        parallel_tasks = [
            (
                "research-agent",
                f"调研 Dify 平台：{user_goal}",
            ),
            (
                "research-agent",
                f"调研 Coze 平台：{user_goal}",
            ),
            (
                "research-agent",
                f"调研 LangGraph 平台：{user_goal}",
            ),
        ]

        results: list[SubAgentResult] = []
        accumulated_context = ""

        for agent_name, instruction in parallel_tasks:
            trace.append(
                f"模拟并行委派给 {agent_name}：{instruction}"
            )

            result = self.registry.run(
                agent_name=agent_name,
                instruction=instruction,
                input_context="",
                expected_output="输出单个平台研究笔记。",
                write_file=self.workspace.write_file,
            )

            results.append(result)
            accumulated_context += (
                f"\n\n## {instruction}\n\n{result.output}"
            )

        analysis_result = self.registry.run(
            agent_name="analysis-agent",
            instruction="综合多个平台研究结果，输出对比分析。",
            input_context=accumulated_context,
            expected_output="输出综合分析。",
            write_file=self.workspace.write_file,
        )
        results.append(analysis_result)

        final_answer = self._synthesize_final_answer(
            user_goal=user_goal,
            results=results,
            accumulated_context=accumulated_context + analysis_result.output,
        )

        self.workspace.write_file(
            "/parallel_final_answer.md",
            final_answer,
        )

        trace.append(
            "并行模拟流程完成。"
        )

        return MainAgentRunResult(
            user_goal=user_goal,
            delegation_results=results,
            final_answer=final_answer,
            files=self.workspace.list_files(),
            trace=trace,
        )

    def _build_expected_output(
        self,
        agent_name: str,
    ) -> str:
        if agent_name == "research-agent":
            return "输出研究笔记，包含事实、来源、关键发现。"

        if agent_name == "analysis-agent":
            return "输出结构化分析，包含结论、依据、风险。"

        if agent_name == "writer-agent":
            return "输出 Markdown 报告草稿。"

        if agent_name == "reviewer-agent":
            return "输出审查意见和修改建议。"

        if agent_name == "code-agent":
            return "输出代码分析报告。"

        if agent_name == "data-agent":
            return "输出数据分析结论。"

        return "输出子任务结果。"

    def _synthesize_final_answer(
        self,
        user_goal: str,
        results: list[SubAgentResult],
        accumulated_context: str,
    ) -> str:
        success_results = [
            item for item in results
            if item.status == SubAgentStatus.SUCCESS
        ]

        failed_results = [
            item for item in results
            if item.status == SubAgentStatus.FAILED
        ]

        summaries = "\n".join(
            f"- {item.agent_name}：{item.summary}"
            for item in success_results
        )

        warnings = []

        for item in results:
            warnings.extend(item.warnings)

        warning_text = "\n".join(
            f"- {item}"
            for item in warnings
        ) or "暂无明显风险。"

        failed_text = "\n".join(
            f"- {item.agent_name}：{item.error_message}"
            for item in failed_results
        ) or "无失败子任务。"

        return f"""
# Sub-Agent 协作结果

## 一、用户目标

{user_goal}

## 二、子任务完成情况

{summaries}

## 三、失败子任务

{failed_text}

## 四、综合结论

本次任务通过 Main Agent 委派多个 Sub-Agent 完成。Research Agent 负责资料收集，Analysis Agent 负责分析，Writer Agent 负责生成草稿，Reviewer Agent 负责审查。主 Agent 不直接处理所有细节，而是负责规划、委派、收集结果和最终整合。

## 五、风险和提醒

{warning_text}

## 六、完整上下文摘要

{accumulated_context[:3000]}
""".strip()
```

---

### 【重点内容】
这个 Orchestrator 是主 Agent。

它不直接干所有事情。

它做 4 件事：

```text
判断任务
委派子 Agent
收集结果
汇总最终答案
```

==这就是 Sub-Agent 架构的核心。==

---

## 二十二、封装 Service
打开：

```text
app/deepagents_subagent/service.py
```

写入：

```python
from dataclasses import asdict

from app.deepagents_subagent.orchestrator import MainAgentOrchestrator
from app.deepagents_subagent.workspace import SubAgentWorkspace


class DeepAgentsSubAgentService:
    def __init__(self):
        self.workspace = SubAgentWorkspace()
        self.orchestrator = MainAgentOrchestrator(
            workspace=self.workspace
        )

    def list_subagents(self) -> list[dict]:
        return [
            asdict(item)
            for item in self.orchestrator.list_subagents()
        ]

    def run(
        self,
        user_goal: str,
    ) -> dict:
        result = self.orchestrator.run(
            user_goal=user_goal
        )

        return asdict(result)

    def run_parallel_simulation(
        self,
        user_goal: str,
    ) -> dict:
        result = self.orchestrator.run_parallel_simulation(
            user_goal=user_goal
        )

        return asdict(result)

    def list_files(self) -> list[str]:
        return self.workspace.list_files()

    def read_file(
        self,
        file_path: str,
    ) -> str:
        return self.workspace.read_file(file_path)

    def clear_workspace(self) -> None:
        self.workspace.clear()


deepagents_subagent_service = DeepAgentsSubAgentService()
```

---

## 二十三、示例一：查看 Sub-Agent Specs
打开：

```text
app/deepagents_subagent/demo_01_subagent_specs.py
```

写入：

```python
from dataclasses import asdict

from app.deepagents_subagent.agents import build_default_subagent_specs


def main():
    specs = build_default_subagent_specs()

    for spec in specs:
        print(asdict(spec))
        print("=" * 100)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep49_01_subagent_specs.py
```

写入：

```python
from app.deepagents_subagent.demo_01_subagent_specs import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_deep49_01_subagent_specs.py
```

---

## 二十四、示例二：Research Agent
打开：

```text
app/deepagents_subagent/demo_02_research_agent.py
```

写入：

```python
from dataclasses import asdict

from app.deepagents_subagent.agents import (
    SubAgentRegistry,
    build_default_subagent_specs,
)
from app.deepagents_subagent.tools import (
    SubAgentToolExecutor,
    build_subagent_tools,
)
from app.deepagents_subagent.workspace import SubAgentWorkspace


def main():
    workspace = SubAgentWorkspace(
        "data/deepagents_subagent_workspace_demo_02"
    )
    workspace.clear()

    tool_executor = SubAgentToolExecutor(
        build_subagent_tools()
    )

    registry = SubAgentRegistry(
        specs=build_default_subagent_specs(),
        tool_executor=tool_executor,
    )

    result = registry.run(
        agent_name="research-agent",
        instruction="调研 AI Agent 平台竞品，包括 Dify、Coze、LangGraph。",
        input_context="",
        expected_output="输出研究笔记。",
        write_file=workspace.write_file,
    )

    print(asdict(result))

    print("=" * 80)
    print("files:")
    for file in workspace.list_files():
        print(file)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep49_02_research_agent.py
```

写入：

```python
from app.deepagents_subagent.demo_02_research_agent import main


if __name__ == "__main__":
    main()
```

---

## 二十五、示例三：Writer + Reviewer
打开：

```text
app/deepagents_subagent/demo_03_writer_reviewer.py
```

写入：

```python
from dataclasses import asdict

from app.deepagents_subagent.agents import (
    SubAgentRegistry,
    build_default_subagent_specs,
)
from app.deepagents_subagent.tools import (
    SubAgentToolExecutor,
    build_subagent_tools,
)
from app.deepagents_subagent.workspace import SubAgentWorkspace


def main():
    workspace = SubAgentWorkspace(
        "data/deepagents_subagent_workspace_demo_03"
    )
    workspace.clear()

    registry = SubAgentRegistry(
        specs=build_default_subagent_specs(),
        tool_executor=SubAgentToolExecutor(
            build_subagent_tools()
        ),
    )

    context = """
Research 结果：
Dify 偏 AI 应用编排；
Coze 偏低门槛 Bot 搭建；
LangGraph 偏开发者可控编排。

Analysis 结果：
企业 Agent 平台需要 RAG、工具调用、权限、日志和评估。
"""

    writer_result = registry.run(
        agent_name="writer-agent",
        instruction="根据资料写 AI Agent 平台调研报告。",
        input_context=context,
        expected_output="输出 Markdown 报告。",
        write_file=workspace.write_file,
    )

    reviewer_result = registry.run(
        agent_name="reviewer-agent",
        instruction="审查报告质量。",
        input_context=writer_result.output,
        expected_output="输出审查意见。",
        write_file=workspace.write_file,
    )

    print("writer:")
    print(asdict(writer_result))

    print("=" * 100)
    print("reviewer:")
    print(asdict(reviewer_result))

    print("=" * 80)
    print("files:")
    for file in workspace.list_files():
        print(file)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep49_03_writer_reviewer.py
```

写入：

```python
from app.deepagents_subagent.demo_03_writer_reviewer import main


if __name__ == "__main__":
    main()
```

---

## 二十六、示例四：工具权限隔离
打开：

```text
app/deepagents_subagent/demo_04_tool_permission.py
```

写入：

```python
from app.deepagents_subagent.tools import (
    SubAgentToolExecutor,
    build_subagent_tools,
)


def main():
    executor = SubAgentToolExecutor(
        build_subagent_tools()
    )

    research_allowed_tools = [
        "search_web",
        "search_enterprise_kb",
    ]

    print("Research Agent 调用 search_web：")
    result = executor.execute(
        tool_name="search_web",
        arguments={
            "query": "AI Agent 平台竞品"
        },
        allowed_tools=research_allowed_tools,
    )
    print(result)

    print("=" * 80)
    print("Research Agent 尝试调用 send_email：")

    try:
        executor.execute(
            tool_name="send_email",
            arguments={
                "to": "boss@example.com",
                "subject": "报告",
                "content": "这是报告。",
            },
            allowed_tools=research_allowed_tools,
        )
    except Exception as exc:
        print("权限拦截：", exc)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep49_04_tool_permission.py
```

写入：

```python
from app.deepagents_subagent.demo_04_tool_permission import main


if __name__ == "__main__":
    main()
```

---

### 【重点内容】
这个示例非常适合课程演示。

Research Agent 能搜索。

但不能发邮件。

这就是最小权限原则。

不要让所有子 Agent 拥有所有工具。

---

## 二十七、示例五：主 Agent 委派任务
打开：

```text
app/deepagents_subagent/demo_05_main_agent_delegate.py
```

写入：

```python
from app.deepagents_subagent.service import deepagents_subagent_service


def main():
    deepagents_subagent_service.clear_workspace()

    result = deepagents_subagent_service.run(
        "帮我调研 AI Agent 平台竞品，分析趋势，并输出一份结构化报告。"
    )

    print("user_goal:", result["user_goal"])

    print("=" * 80)
    print("trace:")
    for item in result["trace"]:
        print("-", item)

    print("=" * 80)
    print("delegation_results:")
    for item in result["delegation_results"]:
        print(item["agent_name"], item["status"], item["summary"])

    print("=" * 80)
    print("files:")
    for file in result["files"]:
        print(file)

    print("=" * 80)
    print("final_answer:")
    print(result["final_answer"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep49_05_main_agent_delegate.py
```

写入：

```python
from app.deepagents_subagent.demo_05_main_agent_delegate import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_deep49_05_main_agent_delegate.py
```

---

## 二十八、示例六：并行 Sub-Agent 模拟
打开：

```text
app/deepagents_subagent/demo_06_parallel_subagents.py
```

写入：

```python
from app.deepagents_subagent.service import deepagents_subagent_service


def main():
    deepagents_subagent_service.clear_workspace()

    result = deepagents_subagent_service.run_parallel_simulation(
        "对比 Dify、Coze、LangGraph 三个平台，并输出综合分析。"
    )

    print("trace:")
    for item in result["trace"]:
        print("-", item)

    print("=" * 80)
    print("delegation_results:")
    for item in result["delegation_results"]:
        print(item["agent_name"], item["status"], item["summary"])

    print("=" * 80)
    print("files:")
    for file in result["files"]:
        print(file)

    print("=" * 80)
    print("final_answer:")
    print(result["final_answer"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep49_06_parallel_subagents.py
```

写入：

```python
from app.deepagents_subagent.demo_06_parallel_subagents import main


if __name__ == "__main__":
    main()
```

---

### 【重点内容】
这个例子模拟并行委派。

比如同时让 3 个 Research Agent 分别调研：

```text
Dify
Coze
LangGraph
```

它们互不依赖。

这种任务适合并行。

真实项目可以用 asyncio 或任务队列做并发。

---

## 二十九、示例七：完整 Sub-Agent 流程
打开：

```text
app/deepagents_subagent/demo_07_full_subagent_flow.py
```

写入：

```python
from app.deepagents_subagent.service import deepagents_subagent_service


def main():
    deepagents_subagent_service.clear_workspace()

    result = deepagents_subagent_service.run(
        "帮我调研 AI Agent 平台竞品，分析产品能力、目标用户、企业落地风险，并输出一份报告。"
    )

    print("1. 子 Agent 列表")
    for spec in deepagents_subagent_service.list_subagents():
        print(spec["name"], spec["role"], spec["allowed_tools"])

    print("=" * 120)
    print("2. Trace")
    for item in result["trace"]:
        print("-", item)

    print("=" * 120)
    print("3. 子任务结果")
    for item in result["delegation_results"]:
        print("agent:", item["agent_name"])
        print("role:", item["role"])
        print("status:", item["status"])
        print("summary:", item["summary"])
        print("output_file:", item["output_file"])
        print("-" * 80)

    print("=" * 120)
    print("4. Workspace Files")
    for file in result["files"]:
        print(file)

    print("=" * 120)
    print("5. Final Answer")
    print(result["final_answer"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep49_07_full_subagent_flow.py
```

写入：

```python
from app.deepagents_subagent.demo_07_full_subagent_flow import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_deep49_07_full_subagent_flow.py
```

---

## 三十、FastAPI Sub-Agent 接口
本章提供 5 个接口：

```http
GET  /deepagents/subagents
POST /deepagents/subagents/run
POST /deepagents/subagents/run-parallel
GET  /deepagents/subagents/files
GET  /deepagents/subagents/files/read
```

---

## 三十一、实现 FastAPI Router
打开：

```text
app/api/v1/deepagents_subagent.py
```

写入：

```python
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.deepagents_subagent.service import deepagents_subagent_service
from app.schemas.response import ApiResponse


router = APIRouter()


class RunSubAgentFlowApiRequest(BaseModel):
    user_goal: str = Field(..., min_length=1)


@router.get(
    "/deepagents/subagents",
    response_model=ApiResponse[list[dict]],
)
async def list_subagents() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=deepagents_subagent_service.list_subagents()
    )


@router.post(
    "/deepagents/subagents/run",
    response_model=ApiResponse[dict],
)
async def run_subagent_flow(
    request: RunSubAgentFlowApiRequest,
) -> ApiResponse[dict]:
    result = deepagents_subagent_service.run(
        user_goal=request.user_goal
    )

    return ApiResponse[dict](
        data=result
    )


@router.post(
    "/deepagents/subagents/run-parallel",
    response_model=ApiResponse[dict],
)
async def run_parallel_subagents(
    request: RunSubAgentFlowApiRequest,
) -> ApiResponse[dict]:
    result = deepagents_subagent_service.run_parallel_simulation(
        user_goal=request.user_goal
    )

    return ApiResponse[dict](
        data=result
    )


@router.get(
    "/deepagents/subagents/files",
    response_model=ApiResponse[list[str]],
)
async def list_files() -> ApiResponse[list[str]]:
    return ApiResponse[list[str]](
        data=deepagents_subagent_service.list_files()
    )


@router.get(
    "/deepagents/subagents/files/read",
    response_model=ApiResponse[dict],
)
async def read_file(
    file_path: str,
) -> ApiResponse[dict]:
    content = deepagents_subagent_service.read_file(
        file_path=file_path
    )

    return ApiResponse[dict](
        data={
            "file_path": file_path,
            "content": content,
        }
    )
```

---

## 三十二、注册 Router
打开：

```text
app/api/v1/api.py
```

增加：

```python
from app.api.v1.deepagents_subagent import router as deepagents_subagent_router
```

注册：

```python
api_router.include_router(
    deepagents_subagent_router,
    tags=["DeepAgents Sub-Agent"],
)
```

---

## 三十三、测试接口
启动：

```bash
uv run uvicorn app.main:app --reload
```

查看子 Agent：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/deepagents/subagents"
```

执行 Sub-Agent 流程：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/deepagents/subagents/run" \
  -H "Content-Type: application/json" \
  -d '{
    "user_goal": "帮我调研 AI Agent 平台竞品，分析产品能力、目标用户、企业落地风险，并输出一份报告。"
  }'
```

模拟并行子任务：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/deepagents/subagents/run-parallel" \
  -H "Content-Type: application/json" \
  -d '{
    "user_goal": "对比 Dify、Coze、LangGraph 三个平台，并输出综合分析。"
  }'
```

查看文件：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/deepagents/subagents/files"
```

读取最终答案：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/deepagents/subagents/files/read?file_path=/final_answer.md"
```

---

## 三十四、真实 DeepAgents Sub-Agent 写法
教学版跑通后，真实 DeepAgents 可以这样写：

```python
from deepagents import create_deep_agent


def search_enterprise_kb(query: str) -> str:
    """Search enterprise knowledge base."""
    return "企业知识库检索结果..."


def web_search(query: str) -> str:
    """Search public web information."""
    return "外部搜索结果..."


research_agent = {
    "name": "research-agent",
    "description": "负责资料收集和研究笔记整理。",
    "prompt": """
你是 Research Sub-Agent。
你只负责收集资料和整理事实。
不要写最终报告。
输出 Markdown，包含事实摘要、关键发现、不确定点。
""",
    "tools": [search_enterprise_kb, web_search],
}

reviewer_agent = {
    "name": "reviewer-agent",
    "description": "负责审查报告质量、事实依据和遗漏点。",
    "prompt": """
你是 Reviewer Sub-Agent。
你只负责审查，不要重写全文。
输出问题列表、风险点和修改建议。
""",
}

agent = create_deep_agent(
    model="openai:gpt-4.1",
    tools=[search_enterprise_kb, web_search],
    system_prompt="""
你是企业 Deep Research Agent。
复杂任务要先规划，再委派 subagents。
不要把所有调研细节放在主上下文里。
""",
    subagents=[
        research_agent,
        reviewer_agent,
    ],
)
```

调用：

```python
result = agent.invoke({
    "messages": [
        {
            "role": "user",
            "content": "帮我调研 AI Agent 平台竞品，并输出一份报告。",
        }
    ]
})
```

DeepAgents 官方文档说明，只有存在同步 subagent 时才会附加 SubAgentMiddleware 和 `task` 工具；主 Agent 通过 `task` 工具把任务描述传给子 Agent，子 Agent 最终返回结果。

---

## 三十五、Sub-Agent Prompt 模板
### Research Agent Prompt
```text
你是 Research Sub-Agent。

你的职责：
1. 只负责资料收集和事实整理。
2. 不负责写最终报告。
3. 不做无依据判断。
4. 发现不确定信息要标注“不确定”。
5. 输出 Markdown。

输出结构：
# Research Notes
## 任务
## 事实摘要
## 关键发现
## 不确定点
## 来源备注
```

---

### Analysis Agent Prompt
```text
你是 Analysis Sub-Agent。

你的职责：
1. 基于输入资料做结构化分析。
2. 提炼结论、依据、风险。
3. 不搜索新资料，除非明确授权。
4. 不写最终报告。

输出结构：
# Analysis Notes
## 核心结论
## 依据
## 风险
## 建议
```

---

### Writer Agent Prompt
```text
你是 Writer Sub-Agent。

你的职责：
1. 根据研究和分析资料写报告草稿。
2. 不新增没有依据的信息。
3. 不做事实审查。
4. 语言要清楚、结构化。

输出结构：
# 报告标题
## 背景
## 核心发现
## 分析
## 建议
## 风险
```

---

### Reviewer Agent Prompt
```text
你是 Reviewer Sub-Agent。

你的职责：
1. 只负责审查，不负责重写全文。
2. 检查事实依据。
3. 检查逻辑漏洞。
4. 检查遗漏点。
5. 检查风险表达。
6. 输出修改建议。

输出结构：
# Review Notes
## 主要问题
## 风险点
## 修改建议
## 是否可以发布
```

---

## 三十六、Sub-Agent 结果格式建议
推荐结构化结果：

```json
{
  "task_id": "subtask_xxx",
  "agent_name": "research-agent",
  "status": "success",
  "summary": "已完成资料收集",
  "output_file": "/subagents/research_notes.md",
  "warnings": ["部分资料缺少来源"],
  "confidence": 0.82
}
```

---

## 三十七、生产数据库表设计
### Sub-Agent 任务表
```sql
CREATE TABLE deep_agent_subtasks (
    id BIGSERIAL PRIMARY KEY,
    subtask_id VARCHAR(128) NOT NULL UNIQUE,
    parent_task_id VARCHAR(128) NOT NULL,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    agent_name VARCHAR(128) NOT NULL,
    role VARCHAR(64) NOT NULL,
    instruction TEXT NOT NULL,
    input_context TEXT,
    expected_output TEXT,
    status VARCHAR(32) NOT NULL,
    output TEXT,
    output_file TEXT,
    error_message TEXT,
    started_at TIMESTAMP,
    finished_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### Sub-Agent 工具调用表
```sql
CREATE TABLE deep_agent_subtask_tool_calls (
    id BIGSERIAL PRIMARY KEY,
    subtask_id VARCHAR(128) NOT NULL,
    agent_name VARCHAR(128) NOT NULL,
    tool_name VARCHAR(128) NOT NULL,
    arguments JSONB,
    output TEXT,
    success BOOLEAN,
    requires_confirmation BOOLEAN DEFAULT FALSE,
    error_message TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### Sub-Agent 结果文件表
```sql
CREATE TABLE deep_agent_subtask_files (
    id BIGSERIAL PRIMARY KEY,
    subtask_id VARCHAR(128) NOT NULL,
    parent_task_id VARCHAR(128) NOT NULL,
    tenant_id VARCHAR(128) NOT NULL,
    file_path TEXT NOT NULL,
    content TEXT,
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 三十八、Sub-Agent 权限设计
推荐权限模型：

```text
Main Agent：
可以规划、委派、读取子任务结果。

Research Agent：
只读搜索工具。

Analysis Agent：
只读分析工具。

Writer Agent：
只读输入资料 + 写草稿文件。

Reviewer Agent：
只读报告 + 写审查意见。

Ops Agent：
高风险工具，需要人工确认。
```

---

### 权限配置示例
```json
{
  "research-agent": {
    "allowed_tools": ["search_web", "search_enterprise_kb"],
    "can_write_files": true,
    "can_send_email": false,
    "can_execute_shell": false
  },
  "reviewer-agent": {
    "allowed_tools": ["review_content"],
    "can_write_files": true,
    "can_send_email": false,
    "can_execute_shell": false
  }
}
```

---

## 三十九、Sub-Agent 失败处理
失败类型：

```text
1. 工具权限错误
2. 工具调用失败
3. 子任务输出为空
4. 子任务结果不符合格式
5. 子任务超时
6. 子 Agent 返回不确定结论
```

处理策略：

```text
1. 重试同一个子 Agent
2. 换一个子 Agent
3. 降级为主 Agent 直接处理
4. 请求人工介入
5. 标记该部分资料不足
6. 最终答案中说明限制
```

---

## 四十、Sub-Agent 并行设计
适合并行的任务：

```text
调研多个竞品
分析多个文档
检查多个模块
统计多个指标
生成多个候选方案
```

不适合并行的任务：

```text
后一步依赖前一步结果
需要共享状态
需要严格顺序
高风险操作
```

---

## 四十一、Sub-Agent 和 Context 管理
Sub-Agent 最大价值之一就是上下文隔离。

主 Agent 不需要接收：

```text
搜索过程的所有网页
工具调用的所有原始结果
子 Agent 的全部推理过程
长文档全文
```

只接收：

```text
summary
findings
output_file
warnings
confidence
```

DeepAgents 的 task 工具文档也强调，子 Agent 是临时的，完成任务后只返回单个结果；如果你需要看到子 Agent 完整中间过程，就不适合用 task 工具隐藏这些过程。

---

## 四十二、Sub-Agent 和 Workspace
推荐文件组织：

```text
workspace/
├── main_plan.md
├── subagents/
│   ├── research_notes.md
│   ├── analysis_notes.md
│   ├── draft_report.md
│   └── review_notes.md
└── final_answer.md
```

每个 Sub-Agent 输出到独立文件。

主 Agent 最终读取这些文件进行整合。

---

## 四十三、Sub-Agent 和 Planning 的关系
第 48 章的 PlanStep 可以这样定义：

```python
PlanStep(
    step_id="step_003",
    title="分析资料",
    step_type=PlanStepType.SUBAGENT,
    subagent_name="analysis-agent",
    dependencies=["step_002"],
    output_file="/analysis_notes.md",
)
```

也就是说：

```text
Planning 决定什么时候委派；
Sub-Agent 负责执行被委派的专业任务。
```

---

## 四十四、常见错误一：主 Agent 什么都干

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
主 Agent 既搜索、又分析、又写作、又审查。
```

正确：

```text
主 Agent 负责规划和汇总；
子 Agent 负责专业任务。
```

---

## 四十五、常见错误二：Sub-Agent 职责太宽
错误：

```text
research-agent 可以搜索、写报告、发邮件、审核。
```

正确：

```text
research-agent 只负责资料收集。
```

---

## 四十六、常见错误三：所有 Sub-Agent 共用所有工具
错误：

```text
每个 Sub-Agent 都能用全部工具。
```

正确：

```text
按角色分配 allowed_tools。
```

---

## 四十七、常见错误四：子任务输入太模糊

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
帮我看一下这个。
```

正确：

```text
请从产品定位、核心功能、适合用户、企业落地风险四个维度分析 Dify、Coze、LangGraph。
```

---

## 四十八、常见错误五：子任务输出不可控
错误：

```text
随便总结。
```

正确：

```text
输出 Markdown，包含事实摘要、关键发现、不确定点和风险。
```

---

## 四十九、常见错误六：不处理失败
错误：

```text
Sub-Agent 失败后主 Agent 继续当作成功处理。
```

正确：

```text
检查 status；
记录 error；
必要时重试、换 agent 或说明资料不足。
```

---

## 五十、常见错误七：过度并行

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
所有任务都并行。
```

问题：

```text
依赖关系错乱
结果冲突
成本上升
调试困难
```

正确：

```text
只有互相独立的子任务才并行。
```

---

## 五十一、面试回答：为什么需要 Sub-Agent
```text
Sub-Agent 主要解决复杂任务中的职责分离和上下文隔离问题。

普通 Agent 如果既负责规划、又负责资料搜索、又负责分析、又负责写作和审查，很容易出现上下文膨胀、角色混乱、步骤遗漏和质量不稳定。

我会把主 Agent 定位成 Orchestrator，负责理解目标、拆任务、选择合适的子 Agent、收集结果和最终整合。子 Agent 则按照专业职责拆分，比如 Research Agent 负责资料收集，Analysis Agent 负责分析，Writer Agent 负责写报告，Reviewer Agent 负责审查。

这样主 Agent 不需要处理所有细节，只需要拿到子 Agent 的结构化结果，可以降低上下文压力，也让任务边界更清晰。
```

---

## 五十二、面试回答：Sub-Agent 和 Tool 有什么区别
```text
Tool 更像一个函数，输入参数、执行动作、返回结果，适合短动作，比如查订单、查物流、检索知识库。

Sub-Agent 更像一个专业助手，它可以接收一个复杂子任务，在自己的上下文里多步执行，必要时调用多个工具，最后返回结构化结果。

比如 search_web 是一个工具，而 Research Agent 是一个子 Agent。Research Agent 可以多次调用 search_web、整理资料、输出研究笔记。它不是简单函数，而是一个具备局部任务执行能力的角色。
```

---

## 五十三、面试回答：Sub-Agent 如何做上下文隔离
```text
Sub-Agent 会在独立上下文里完成子任务，主 Agent 不需要接收它的所有中间工具调用和长文本资料，只接收最终摘要、结论、输出文件和风险提示。

比如主 Agent 要比较 Dify、Coze、LangGraph，可以分别委派三个 Research Sub-Agent 做独立调研。每个子 Agent 在自己的上下文里处理大量资料，最后只返回结构化研究笔记。主 Agent 再基于这些结果做综合分析。

这样可以避免主 Agent 的上下文被大量原始资料撑爆，也能降低不同子任务之间的信息污染。
```

---

## 五十四、面试回答：Sub-Agent 权限怎么设计
```text
我会按最小权限原则给不同 Sub-Agent 配置 allowed_tools。

Research Agent 只能用搜索和知识库检索工具，不能发邮件或修改数据库。Writer Agent 只能读取资料和写草稿文件。Reviewer Agent 只能读取报告并输出审查意见。涉及发邮件、退款、删除文件、执行命令、部署这类高风险操作的工具，需要单独授权，并且通过 Human-in-the-loop 做人工确认。

这样可以避免某个子 Agent 因为 prompt 被攻击或任务误判，执行超出职责范围的操作。
```

---

## 五十五、面试回答：Sub-Agent 失败怎么处理
```text
Sub-Agent 失败不能直接忽略。

我会先看失败类型。如果是工具临时失败，可以重试；如果是权限问题，要检查 allowed_tools；如果是输出格式不符合预期，可以让同一个子 Agent 重新生成；如果多次失败，可以换一个子 Agent 或降级由主 Agent 处理。

同时失败信息要记录到 trace 和 subtask logs 中。最终回答里如果某个子任务没有完成，也要明确说明限制，而不是假装已经完成。
```

---

## 五十六、简历亮点怎么写
可以写成：

```text
DeepAgents Sub-Agent 协作模块：
负责设计复杂任务 Agent 的 Sub-Agent 分工体系，将主 Agent 定位为 Orchestrator，负责任务理解、子任务委派、结果汇总和最终输出；将专业任务拆分给 Research、Analysis、Writer、Reviewer、Code、Data 等子 Agent，分别处理资料收集、结构化分析、报告写作、质量审查、代码分析和数据分析。

在工程实现上，抽象 SubAgentSpec、SubAgentTask、SubAgentResult 和 DelegationDecision，支持子 Agent Prompt 定义、工具权限隔离、输出格式约束、workspace 文件产物、失败处理和并行子任务模拟。通过 allowed_tools 控制不同子 Agent 的工具权限，避免高风险工具被误调用；通过子任务结果摘要和 output_file 回传，降低主 Agent 上下文压力，为后续 Deep Research Agent 的复杂任务执行提供基础。
```

---

## 五十七、本章知识点和后续章节对应表
| 本章知识点 | 后续用途 |
| --- | --- |
| SubAgentSpec | 定义专业子 Agent |
| SubAgentTask | 主 Agent 委派子任务 |
| SubAgentResult | 子 Agent 结果回传 |
| allowed_tools | 工具权限隔离 |
| Research Agent | Deep Research 资料收集 |
| Analysis Agent | Deep Research 分析 |
| Writer Agent | 报告生成 |
| Reviewer Agent | 报告审查 |
| MainAgentOrchestrator | 主 Agent 协调 |
| Parallel SubAgents | 多来源独立调研 |
| Workspace | 子任务产物保存 |
| Failure Handling | 子任务失败处理 |


---

## 五十八、本章完整复习
这一章我们完成了：

```text
1. 理解为什么需要 Sub-Agent
2. 理解 Sub-Agent 和 Tool 的区别
3. 理解 Sub-Agent 和 Multi-Agent 的区别
4. 理解 Sub-Agent 的上下文隔离价值
5. 理解 Sub-Agent 的工具权限隔离
6. 理解什么时候该用 Sub-Agent
7. 理解什么时候不该用 Sub-Agent
8. 总结 Sub-Agent 设计原则
9. 设计 Research Agent
10. 设计 Analysis Agent
11. 设计 Writer Agent
12. 设计 Reviewer Agent
13. 设计 Code Agent
14. 设计 Data Agent
15. 定义 SubAgentRole
16. 定义 SubAgentStatus
17. 定义 SubAgentTool
18. 定义 SubAgentSpec
19. 定义 SubAgentTask
20. 定义 SubAgentResult
21. 定义 DelegationDecision
22. 实现 SubAgentWorkspace
23. 实现 SubAgentToolExecutor
24. 实现工具权限校验
25. 实现 build_default_subagent_specs
26. 实现 TeachingSubAgent
27. 实现 Research Agent 执行逻辑
28. 实现 Analysis Agent 执行逻辑
29. 实现 Writer Agent 执行逻辑
30. 实现 Reviewer Agent 执行逻辑
31. 实现 Code Agent 执行逻辑
32. 实现 Data Agent 执行逻辑
33. 实现 SubAgentRegistry
34. 实现 SubAgentTaskRouter
35. 实现 MainAgentOrchestrator
36. 实现并行 Sub-Agent 模拟
37. 实现 DeepAgentsSubAgentService
38. 跑通 Sub-Agent Specs 示例
39. 跑通 Research Agent 示例
40. 跑通 Writer + Reviewer 示例
41. 跑通工具权限示例
42. 跑通主 Agent 委派示例
43. 跑通并行 Sub-Agent 示例
44. 跑通完整 Sub-Agent 流程
45. 实现 FastAPI Router
46. 补充真实 DeepAgents 写法
47. 设计生产数据库表
48. 总结常见错误
49. 准备面试回答话术
50. 准备简历亮点描述
```

---

## 五十九、课后任务一：查看 Sub-Agent Specs
要求：

```text
1. 运行 scripts/test_deep49_01_subagent_specs.py
2. 查看每个 Sub-Agent 的 name
3. 查看 role
4. 查看 allowed_tools
5. 思考为什么不同 Agent 不能共用全部工具
```

---

## 六十、课后任务二：跑通 Research Agent
要求：

```text
1. 运行 scripts/test_deep49_02_research_agent.py
2. 查看 research-agent 输出
3. 查看 output_file
4. 查看 workspace 文件
5. 修改 instruction 再运行
```

---

## 六十一、课后任务三：跑通 Writer + Reviewer
要求：

```text
1. 运行 scripts/test_deep49_03_writer_reviewer.py
2. 查看 writer-agent 输出
3. 查看 reviewer-agent 输出
4. 修改输入 context
5. 观察 reviewer 是否给出不同建议
```

---

## 六十二、课后任务四：测试工具权限
要求：

```text
1. 运行 scripts/test_deep49_04_tool_permission.py
2. 确认 search_web 可以调用
3. 确认 send_email 被拦截
4. 给 research_allowed_tools 加上 send_email 再测试
5. 思考为什么生产环境不能这样开放
```

---

## 六十三、课后任务五：跑通主 Agent 委派
要求：

```text
1. 运行 scripts/test_deep49_05_main_agent_delegate.py
2. 查看 trace
3. 查看委派给了哪些 Agent
4. 查看 delegation_results
5. 查看 final_answer
```

---

## 六十四、课后任务六：跑通并行 Sub-Agent
要求：

```text
1. 运行 scripts/test_deep49_06_parallel_subagents.py
2. 查看三个 research-agent 子任务
3. 查看 analysis-agent 综合结果
4. 思考哪些任务适合并行
5. 思考哪些任务不能并行
```

---

## 六十五、课后任务七：跑通完整流程
要求：

```text
1. 运行 scripts/test_deep49_07_full_subagent_flow.py
2. 查看 Sub-Agent 列表
3. 查看 Trace
4. 查看子任务结果
5. 查看 Workspace Files
6. 查看 Final Answer
```

---

## 六十六、课后任务八：新增 Risk Agent
要求：

```text
1. 新增 risk-agent
2. role 设置为 general 或新增 RISK
3. prompt 写清楚只负责风险审查
4. allowed_tools 只允许 review_content
5. 在 TaskRouter 中给报告任务增加 risk-agent
```

---

## 六十七、课后任务九：真实并发执行
要求：

```text
1. 使用 asyncio.gather
2. 并发执行多个 research-agent 任务
3. 收集结果
4. 再调用 analysis-agent 综合分析
5. 对比串行和并行耗时
```

---

## 六十八、课后任务十：Sub-Agent 结果校验
要求实现：

```text
validate_subagent_result(result)
```

校验：

```text
1. status 是否 success
2. output 是否为空
3. output_file 是否存在
4. warnings 是否需要处理
5. 是否符合 expected_output
```

---

## 六十九、课后任务十一：接入真实 DeepAgents
要求：

```text
1. 安装 deepagents
2. 使用 create_deep_agent
3. 定义 research-agent
4. 定义 reviewer-agent
5. 通过 task 工具委派任务
6. 对比教学版和真实版差异
```

---

## 七十、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 49 章我们就讲完了。

这一章我们讲的是 DeepAgents Sub-Agent。

大家要记住：

```text
Sub-Agent 的核心价值不是“多几个 Agent”，而是职责隔离、上下文隔离和工具权限隔离。
```

普通 Agent 如果什么都自己干，很容易出现：

```text
上下文膨胀
角色混乱
步骤遗漏
质量不稳定
工具权限过大
```

==所以我们把主 Agent 设计成 Orchestrator。==

主 Agent 负责：

```text
理解目标
拆分任务
选择子 Agent
收集结果
最终整合
```

子 Agent 负责：

```text
Research：资料收集
Analysis：结构化分析
Writer：报告写作
Reviewer：质量审查
Code：代码分析
Data：数据分析
```

这一章我们实现了：

```text
SubAgentSpec
SubAgentTask
SubAgentResult
DelegationDecision
SubAgentToolExecutor
TeachingSubAgent
SubAgentRegistry
SubAgentTaskRouter
MainAgentOrchestrator
DeepAgentsSubAgentService
FastAPI Router
```

面试里你可以这样总结：

```text
我在 DeepAgents 中把主 Agent 定位为 Orchestrator，通过 SubAgentSpec 定义 Research、Analysis、Writer、Reviewer 等专业子 Agent。每个子 Agent 都有独立 prompt、allowed_tools 和输出格式，主 Agent 通过任务路由器决定是否委派，并将子任务结果以 summary 和 output_file 的形式回传，最终统一整合。这样可以降低主 Agent 上下文压力，同时保证工具权限隔离和任务边界清晰。
```

这就是 Sub-Agent 的核心价值。

---



---

> [!success] 一句话带走
> ==Sub-Agent 不是为了热闹，是为了让主上下文只保留决策，不保留过程。==

> [!quote] 关于本文档
> 由原始讲义 `第 49 章｜DeepAgents Sub-Agent.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
