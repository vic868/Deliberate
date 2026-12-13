---
title: "第 50 章｜DeepAgents Context 管理"
chapter: "50"
source: "第 50 章｜DeepAgents Context 管理.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - deepagents
  - context
  - 上下文工程
---

# 第 50 章｜DeepAgents Context 管理

> [!tip] 设计理念版（新增）
> [[第 50 章｜设计理念｜Context 管理]] — 只讲「为什么这样设计、不这样会怎样、什么时候不该用」；本页仍是讲义全文，未改动。

> [!abstract] 本章重点
>
> - ==Context 不等于 Prompt== — 消息、状态、工作区文件、检索结果都算上下文。
> - ==三个核心动作：裁剪、压缩、卸载到文件== — 塞不下就扔、就摘要、就写到工作区里按需读回。
> - ==Context Budget 先算清能装多少== — 模型窗口有限，预算要按重要性分配，不是先到先得。
> - ==Priority 决定谁留下、谁被移出== — 当前目标、约束、最新观察通常优先级最高。
> - ==workspace 是长任务的外部记忆== — 把中间产物落盘，比反复塞进 messages 稳得多。

> [!note] 大白话
>
> - **Context Pack**：每次调用模型前，按预算打包好的那一份上下文。
> - **卸载**：暂时用不到的内容先写到文件，需要时再读回来。

> [!info] 导航与来源
> - 原始讲义：[[第 50 章｜DeepAgents Context 管理|打开原始讲义]]
> - [[第 49 章｜DeepAgents Sub-Agent|上一章｜第 49 章]]
> - [[第 51 章｜项目四：Deep Research Agent|下一章｜第 51 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#Context 管理]]
- [[#二、本章一句话结论]]
- [[#三、为什么 DeepAgents 特别需要 Context 管理]]
- [[#四、本章学习目标]]
- [[#五、Context 不等于 Prompt]]
- [[#六、DeepAgent 常见 Context 类型]]
- [[#七、Context 管理的三个核心动作]]
- [[#八、messages、state、workspace、memory、store 怎么分工]]
- [[#九、Context Budget 是什么]]
- [[#十、Context Priority 怎么设计]]
- [[#十一、Context Pack 是什么]]
- [[#十二、本章代码目标]]
- [[#十三、本章项目结构]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

前面我们已经完成 DeepAgents 阶段的四章：

```text
第 46 章｜为什么需要 DeepAgents
第 47 章｜DeepAgents 核心架构
第 48 章｜DeepAgents Planning
第 49 章｜DeepAgents Sub-Agent
```

第 46 章讲了：

```text
为什么普通 Agent 不够，为什么需要 DeepAgents。
```

第 47 章讲了：

```text
DeepAgents 的核心架构：model、tools、system_prompt、backend、filesystem、subagents、middleware。
```

第 48 章讲了：

```text
复杂任务如何 Planning，如何 Plan-Act-Observe。
```

第 49 章讲了：

```text
主 Agent 如何委派 Sub-Agent，如何做职责隔离、上下文隔离和工具权限隔离。
```

==这一章进入 DeepAgents 的第三个核心能力：==

## Context 管理
也就是：

```text
复杂任务里，哪些信息应该放进模型上下文？
哪些信息应该写入 workspace？
哪些信息应该存 memory？
哪些信息应该交给 subagent 隔离处理？
哪些信息应该摘要后再进入上下文？
```

LangChain Deep Agents 文档把 context engineering 定义为：给 deep agent 提供正确的信息和工具，并用正确格式组织这些内容，让 agent 能可靠完成任务；官方文档也把 context isolation、filesystem、instructions 等列为 Deep Agents 的上下文管理手段。

---

## 二、本章一句话结论
一句话：

```text
DeepAgents Context 管理的核心，不是把所有信息都塞进 Prompt，而是把不同信息放到正确的位置。
```

更口语一点：

```text
messages 只放当前对话必要信息；
workspace 放长资料和中间文件；
memory 放长期稳定偏好；
store 放跨任务持久数据；
subagent 隔离重上下文任务；
最终只把当前步骤最需要的内容喂给模型。
```

---

## 三、为什么 DeepAgents 特别需要 Context 管理
普通聊天系统的上下文一般是：

```text
system prompt
user message
assistant message
```

但 DeepAgent 复杂得多。

一个 Deep Research 任务可能包含：

```markdown
1. 用户原始目标
2. 系统提示词
3. 当前计划
4. Todo List
5. 多轮工具调用结果
6. RAG 检索上下文
7. 网页搜索结果
8. Sub-Agent 返回结果
9. 中间文件
10. 草稿报告
11. Review 意见
12. 用户反馈
13. 历史记忆
14. 长期项目资料
15. 执行 trace
```

如果全部塞进 messages，会出现：

```markdown
上下文爆炸
成本上升
延迟变高
重要信息被挤掉
模型注意力分散
输出质量下降
隐私和权限风险变大
```

LangGraph 的 memory 文档也提醒，启用短期记忆后，长对话可能超过模型上下文窗口；LangChain 的短期记忆文档同样强调 short-term memory 是 agent state 的一部分，并通过 checkpointer 支持 thread 级恢复。

---

### 【重点内容】
大家一定要记住：

Context 管理不是“上下文越多越好”。

很多人做 Agent 有一个误区：

```text
我把所有历史消息、所有工具结果、所有文档全文都塞进去，模型应该就更聪明。
```

错。

复杂任务里，真正重要的是：

```text
把当前步骤真正需要的信息放进去。
```

不是全部放进去。

这就像人工作一样。

你写报告时，不会把所有原始资料全部摊在桌子上。

你会先把资料整理成笔记，再看当前要写哪一段，只拿相关部分。

DeepAgents 也是一样。

---

## 四、本章学习目标

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

学完这一章以后，学员需要掌握：

```markdown
1. DeepAgent 为什么会出现上下文爆炸
2. Context 和 Prompt 的区别
3. messages、state、files、memory、store 的分工
4. Tool Result 应该怎么处理
5. Sub-Agent Result 应该怎么摘要化
6. RAG Context 应该怎么裁剪
7. Context Budget 怎么设计
8. Context Priority 怎么设计
9. Context Compression 怎么做
10. Context Offload 是什么
11. Context Isolation 是什么
12. Workspace 在上下文管理中的作用
13. Memory 和 Store 的区别
14. 如何构造当前步骤上下文
15. 如何封装 ContextManager
16. 如何设计 FastAPI Context 接口
17. 生产环境 Context 安全注意事项
18. 面试中如何讲 DeepAgents Context 管理
```

---

## 五、Context 不等于 Prompt
很多人把 Context 和 Prompt 混在一起。

其实它们不一样。

### Prompt
Prompt 更像：

```text
模型的任务说明和行为约束。
```

比如：

```text
你是企业研究助手。
你只能根据资料回答。
你需要先规划再执行。
```

---

### Context
Context 更像：

```text
模型完成当前任务所需的信息环境。
```

包括：

```text
用户问题
当前计划
相关文档
工具结果
中间文件
历史记忆
Sub-Agent 摘要
RAG 检索片段
```

---

### 【重点内容】
一句话：

```text
Prompt 告诉模型怎么做；
Context 告诉模型用什么信息做。
```

比如你让模型写报告。

Prompt 是：

```text
你要写一份结构化报告，包含结论、依据和建议。
```

Context 是：

```text
调研资料、竞品信息、分析笔记、用户要求、报告草稿。
```

这两个不能混。

---

## 六、DeepAgent 常见 Context 类型
DeepAgent 里常见上下文可以分成 10 类：

```text
1. System Context
2. User Context
3. Message Context
4. Plan Context
5. Tool Context
6. File Context
7. Sub-Agent Context
8. RAG Context
9. Memory Context
10. Trace Context
```

---

### 1. System Context
系统规则。

```text
你是谁
你的工作方式
安全边界
输出格式
什么时候拒答
```

---

### 2. User Context
用户当前目标。

```text
用户要完成什么任务
输出要求是什么
限制条件是什么
```

---

### 3. Message Context
对话历史。

```text
最近几轮消息
关键澄清
用户新增要求
```

不要把所有历史都塞进去。

---

### 4. Plan Context
当前计划。

```text
DeepPlan
Todo
当前步骤
已完成步骤
失败步骤
```

---

### 5. Tool Context
工具调用结果。

```text
搜索结果
数据库结果
API 返回
代码执行结果
```

长结果不应该直接塞 messages。

---

### 6. File Context
workspace 文件。

```text
research_notes.md
analysis_notes.md
draft_report.md
review_notes.md
final_report.md
```

---

### 7. Sub-Agent Context
子 Agent 返回结果。

```text
summary
findings
warnings
output_file
confidence
```

不是子 Agent 完整中间过程。

---

### 8. RAG Context
知识库召回资料。

```text
chunk content
source
score
metadata
```

要按相关性和权限过滤。

---

### 9. Memory Context
长期记忆。

```text
用户稳定偏好
项目长期规范
团队术语
历史确认过的信息
```

LangChain long-term memory 文档说明，长期记忆不同于单线程 short-term memory，它跨 thread 持久存在，并可在任意时间被召回。

---

### 10. Trace Context
执行轨迹。

```text
调用了哪些工具
哪一步失败
是否重试
是否 replan
```

Trace 通常用于调试和审计，不应该全部塞进模型上下文。

---

## 七、Context 管理的三个核心动作

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

这一章我们把 Context 管理总结成三个动作：

```text
1. Offload
2. Reduce
3. Isolate
```

---

### 1. Offload：把长内容搬出去
长内容不要放 messages。

应该写入：

```text
workspace file
database
object storage
vector store
```

比如：

```text
搜索结果很长 -> 写入 /research/raw_search_result.md
只把摘要放入当前上下文
```

Deep Agents 的 backends 文档说明，Deep Agents 通过 `ls`、`read_file`、`write_file`、`edit_file`、`glob`、`grep` 等工具暴露文件系统表面给 agent，用来读写和管理工作区内容。

---

### 2. Reduce：把内容压缩
长内容可以压缩成：

```text
摘要
要点
表格
结论
引用指针
```

比如：

```text
10 页网页内容 -> 10 条事实摘要
```

LangChain 团队关于 Deep Agents 上下文管理的文章提到，当会话上下文超过模型窗口的较高比例时，可以把较老的工具调用结果替换成指向磁盘文件的指针，从而减少活跃上下文大小。

---

### 3. Isolate：把复杂子任务隔离
让 Sub-Agent 在自己的上下文里处理复杂资料。

主 Agent 只接收结果。

```text
主 Agent：
收到 Research Summary

Research Sub-Agent：
自己处理大量搜索结果、文档、来源
```

DeepAgents 官方 subagents 文档说明，subagents 可以用来委派工作；一般用途 subagent 也适合在没有特殊行为时做上下文隔离。

---

### 【重点内容】
这三个词非常适合讲课和面试：

```text
Offload：搬出去
Reduce：压缩掉
Isolate：隔离开
```

复杂 Agent 的上下文管理，基本都围绕这三个动作。

不是一股脑全塞。

---

## 八、messages、state、workspace、memory、store 怎么分工
| 容器 | 放什么 | 不适合放什么 |
| --- | --- | --- |
| messages | 当前对话必要信息、最近用户要求 | 长工具结果、全文档 |
| state | 当前任务状态、plan、current_step | 长期资料库 |
| workspace | 中间文件、长文本、草稿、报告 | 需要频繁推理的小片段 |
| memory | 稳定偏好、长期事实 | 临时任务过程 |
| store | 跨线程数据、长期文件、配置 | 当前步骤临时变量 |
| vector store | 大量知识文档、可检索资料 | 当前执行状态 |
| trace log | 执行审计、调试记录 | 模型当前推理上下文 |


---

### 【重点内容】
==这里一定要让学员形成工程意识。==

不要什么都放 messages。

messages 是最贵的位置。

因为它每次都会进入模型上下文。

长资料要放 workspace。

长期偏好要放 memory。

企业知识要放 vector store。

执行轨迹要放 trace log。

当前任务状态放 state。

这样系统才不会乱。

---

## 九、Context Budget 是什么
Context Budget 可以理解成：

```text
这次模型调用最多允许放多少上下文。
```

比如：

```text
max_context_tokens = 8000
```

那我们不能无限塞内容。

要按优先级选择：

```text
必须放：
system prompt
user goal
current step
critical instructions

尽量放：
相关文件摘要
高分 RAG chunks
最近 messages
Sub-Agent summary

可不放：
完整 trace
旧工具原始结果
低相关文档
重复内容
```

---

## 十、Context Priority 怎么设计
推荐优先级：

```text
CRITICAL：
系统规则、用户目标、当前步骤、安全约束。

HIGH：
当前步骤相关资料、高分 RAG chunk、必要文件摘要。

MEDIUM：
最近对话、Sub-Agent 摘要、历史计划结果。

LOW：
旧工具结果、完整 trace、低相关资料。
```

---

### 【重点内容】
Context 管理要像做性能优化一样，有预算。

==预算不够时，先保核心信息。==

你不能为了塞旧搜索结果，把用户当前要求挤掉。

这就是 priority 的作用。

---

## 十一、Context Pack 是什么
我们把最终喂给模型的上下文叫：

```text
Context Pack
```

它包含：

```text
system_context
task_context
plan_context
selected_messages
selected_files
selected_memories
selected_rag_chunks
subagent_summaries
warnings
```

Context Pack 不是所有信息。

而是筛选、压缩、排序后的信息包。

---

## 十二、本章代码目标
这一章我们实现一个：

```text
DeepAgents Context 管理教学版模块
```

支持：

```text
1. ContextItem 抽象
2. ContextPriority 优先级
3. ContextBudget 预算
4. Workspace 文件 offload
5. 长文本 compression
6. Memory 选择
7. RAG chunk 选择
8. Sub-Agent result 摘要化
9. Context Pack 构建
10. Context Trace
11. FastAPI Context 接口
```

注意：

```text
这一章不强依赖真实 deepagents 包。
我们用教学版代码把 Context 管理思想讲清楚。
```

---

## 十三、本章项目结构
新增目录：

```text
ai-agent-course/
├── app/
│   ├── deepagents_context/
│   │   ├── __init__.py
│   │   ├── schemas.py
│   │   ├── workspace.py
│   │   ├── memory.py
│   │   ├── compressor.py
│   │   ├── selector.py
│   │   ├── context_manager.py
│   │   ├── service.py
│   │   ├── demo_01_context_item.py
│   │   ├── demo_02_context_budget.py
│   │   ├── demo_03_offload_tool_result.py
│   │   ├── demo_04_compress_context.py
│   │   ├── demo_05_subagent_context_isolation.py
│   │   ├── demo_06_memory_selection.py
│   │   └── demo_07_full_context_pack.py
│   │
│   ├── api/
│   │   └── v1/
│   │       └── deepagents_context.py
│
├── data/
│   └── deepagents_context_workspace/
│
├── scripts/
│   ├── test_deep50_01_context_item.py
│   ├── test_deep50_02_context_budget.py
│   ├── test_deep50_03_offload_tool_result.py
│   ├── test_deep50_04_compress_context.py
│   ├── test_deep50_05_subagent_context_isolation.py
│   ├── test_deep50_06_memory_selection.py
│   └── test_deep50_07_full_context_pack.py
```

---

## 十四、创建目录和文件
执行：

```bash
mkdir -p app/deepagents_context
mkdir -p data/deepagents_context_workspace

touch app/deepagents_context/__init__.py
touch app/deepagents_context/schemas.py
touch app/deepagents_context/workspace.py
touch app/deepagents_context/memory.py
touch app/deepagents_context/compressor.py
touch app/deepagents_context/selector.py
touch app/deepagents_context/context_manager.py
touch app/deepagents_context/service.py
touch app/deepagents_context/demo_01_context_item.py
touch app/deepagents_context/demo_02_context_budget.py
touch app/deepagents_context/demo_03_offload_tool_result.py
touch app/deepagents_context/demo_04_compress_context.py
touch app/deepagents_context/demo_05_subagent_context_isolation.py
touch app/deepagents_context/demo_06_memory_selection.py
touch app/deepagents_context/demo_07_full_context_pack.py

touch app/api/v1/deepagents_context.py

touch scripts/test_deep50_01_context_item.py
touch scripts/test_deep50_02_context_budget.py
touch scripts/test_deep50_03_offload_tool_result.py
touch scripts/test_deep50_04_compress_context.py
touch scripts/test_deep50_05_subagent_context_isolation.py
touch scripts/test_deep50_06_memory_selection.py
touch scripts/test_deep50_07_full_context_pack.py
```

Windows PowerShell：

```powershell
mkdir app\deepagents_context
mkdir data\deepagents_context_workspace

New-Item app\deepagents_context\__init__.py
New-Item app\deepagents_context\schemas.py
New-Item app\deepagents_context\workspace.py
New-Item app\deepagents_context\memory.py
New-Item app\deepagents_context\compressor.py
New-Item app\deepagents_context\selector.py
New-Item app\deepagents_context\context_manager.py
New-Item app\deepagents_context\service.py
New-Item app\deepagents_context\demo_01_context_item.py
New-Item app\deepagents_context\demo_02_context_budget.py
New-Item app\deepagents_context\demo_03_offload_tool_result.py
New-Item app\deepagents_context\demo_04_compress_context.py
New-Item app\deepagents_context\demo_05_subagent_context_isolation.py
New-Item app\deepagents_context\demo_06_memory_selection.py
New-Item app\deepagents_context\demo_07_full_context_pack.py
```

---

## 十五、定义 Context Schema
打开：

```text
app/deepagents_context/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class ContextSource(str, Enum):
    SYSTEM = "system"
    USER = "user"
    MESSAGE = "message"
    PLAN = "plan"
    TOOL_RESULT = "tool_result"
    FILE = "file"
    SUBAGENT = "subagent"
    RAG = "rag"
    MEMORY = "memory"
    TRACE = "trace"


class ContextPriority(str, Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class ContextPlacement(str, Enum):
    ACTIVE_CONTEXT = "active_context"
    WORKSPACE_FILE = "workspace_file"
    MEMORY = "memory"
    STORE = "store"
    TRACE_ONLY = "trace_only"
    DROPPED = "dropped"


@dataclass
class ContextItem:
    item_id: str
    source: ContextSource
    priority: ContextPriority
    content: str
    title: str = ""
    metadata: dict[str, Any] = field(default_factory=dict)
    estimated_tokens: int = 0
    placement: ContextPlacement = ContextPlacement.ACTIVE_CONTEXT
    file_path: str | None = None
    summary: str | None = None


@dataclass
class ContextBudget:
    max_tokens: int = 4000
    reserved_for_system: int = 500
    reserved_for_user_goal: int = 500
    reserved_for_answer: int = 800

    @property
    def available_tokens(self) -> int:
        return max(
            0,
            self.max_tokens
            - self.reserved_for_system
            - self.reserved_for_user_goal
            - self.reserved_for_answer,
        )


@dataclass
class ContextPack:
    system_context: str
    user_goal: str
    active_items: list[ContextItem]
    offloaded_items: list[ContextItem]
    dropped_items: list[ContextItem]
    total_estimated_tokens: int
    warnings: list[str] = field(default_factory=list)

    def to_prompt(self) -> str:
        lines = [
            "# System Context",
            self.system_context,
            "",
            "# User Goal",
            self.user_goal,
            "",
            "# Selected Context",
        ]

        for item in self.active_items:
            lines.append("")
            lines.append(f"## {item.title or item.item_id}")
            lines.append(f"source: {item.source.value}")
            lines.append(f"priority: {item.priority.value}")

            if item.file_path:
                lines.append(f"file_path: {item.file_path}")

            lines.append("")
            lines.append(item.summary or item.content)

        if self.offloaded_items:
            lines.append("")
            lines.append("# Offloaded Context Pointers")

            for item in self.offloaded_items:
                lines.append(
                    f"- {item.title or item.item_id}: {item.file_path}"
                )

        if self.warnings:
            lines.append("")
            lines.append("# Warnings")

            for warning in self.warnings:
                lines.append(f"- {warning}")

        return "\n".join(lines)


@dataclass
class SubAgentContextResult:
    agent_name: str
    task: str
    summary: str
    output_file: str
    warnings: list[str] = field(default_factory=list)


@dataclass
class ContextRunResult:
    user_goal: str
    context_pack: ContextPack
    prompt_preview: str
    files: list[str]
    trace: list[str]
```

---

### 【重点内容】
==这里最重要的是 `ContextItem`。==

它把不同来源的上下文统一抽象成一个对象。

无论是：

```text
message
tool result
file
memory
rag chunk
subagent result
```

都可以变成 `ContextItem`。

然后我们就可以统一做：

```text
估算 token
判断优先级
决定是否进入 active context
是否写入文件
是否压缩
是否丢弃
```

这就是工程化 Context 管理。

---

## 十六、实现 Workspace
打开：

```text
app/deepagents_context/workspace.py
```

写入：

```python
from pathlib import Path


class ContextWorkspace:
    def __init__(
        self,
        root_dir: str = "data/deepagents_context_workspace",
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

## 十七、实现 Memory Store
打开：

```text
app/deepagents_context/memory.py
```

写入：

```python
from dataclasses import dataclass, field


@dataclass
class UserMemory:
    user_id: str
    preferences: list[str] = field(default_factory=list)
    project_terms: list[str] = field(default_factory=list)
    stable_facts: list[str] = field(default_factory=list)


class SimpleMemoryStore:
    """
    教学版长期记忆。

    注意：
    真实项目中不要随便存敏感信息。
    只保存用户明确同意、长期稳定、对后续任务有帮助的信息。
    """

    def __init__(self):
        self.memories: dict[str, UserMemory] = {}

    def get_or_create(
        self,
        user_id: str,
    ) -> UserMemory:
        if user_id not in self.memories:
            self.memories[user_id] = UserMemory(
                user_id=user_id
            )

        return self.memories[user_id]

    def add_preference(
        self,
        user_id: str,
        preference: str,
    ) -> None:
        memory = self.get_or_create(user_id)

        if preference not in memory.preferences:
            memory.preferences.append(preference)

    def add_project_term(
        self,
        user_id: str,
        term: str,
    ) -> None:
        memory = self.get_or_create(user_id)

        if term not in memory.project_terms:
            memory.project_terms.append(term)

    def add_stable_fact(
        self,
        user_id: str,
        fact: str,
    ) -> None:
        memory = self.get_or_create(user_id)

        if fact not in memory.stable_facts:
            memory.stable_facts.append(fact)

    def select_relevant_memories(
        self,
        user_id: str,
        query: str,
        limit: int = 5,
    ) -> list[str]:
        memory = self.get_or_create(user_id)

        candidates = (
            memory.preferences
            + memory.project_terms
            + memory.stable_facts
        )

        scored: list[tuple[int, str]] = []

        for item in candidates:
            score = self._score(item, query)

            if score > 0:
                scored.append((score, item))

        scored.sort(
            key=lambda item: item[0],
            reverse=True,
        )

        return [
            item for _score, item in scored[:limit]
        ]

    def _score(
        self,
        memory: str,
        query: str,
    ) -> int:
        score = 0

        for keyword in [
            "报告",
            "口语化",
            "代码",
            "RAG",
            "Agent",
            "DeepAgent",
            "面试",
            "简历",
            "企业知识库",
        ]:
            if keyword in memory and keyword in query:
                score += 2

        for char in set(query):
            if char in memory:
                score += 1

        return score


memory_store = SimpleMemoryStore()
```

---

### 【重点内容】
Memory 要慎重。

不是用户说过什么都存。

适合存：

```text
长期偏好
项目术语
反复出现的稳定规则
用户明确要求记住的信息
```

不适合存：

```text
临时问题
一次性任务
敏感隐私
没有长期价值的信息
```

LangGraph 的 memory overview 也把长期记忆描述为 JSON 文档形式的 store，用来保存跨会话可复用信息；这类能力应该和当前线程的短期状态区分开来。

---

## 十八、实现 Compressor
打开：

```text
app/deepagents_context/compressor.py
```

写入：

```python
class SimpleContextCompressor:
    """
    教学版上下文压缩器。

    生产环境可以替换成：
    1. LLM summarizer
    2. Map-reduce summary
    3. Embedding-based extractive summary
    4. Rule-based key point extractor
    """

    def estimate_tokens(
        self,
        text: str,
    ) -> int:
        if not text:
            return 0

        # 教学版粗略估算：
        # 中文按 1.5 字符约等于 1 token，
        # 英文按 4 字符约等于 1 token。
        chinese_chars = sum(
            1 for char in text
            if "\u4e00" <= char <= "\u9fff"
        )
        other_chars = len(text) - chinese_chars

        return int(chinese_chars / 1.5 + other_chars / 4) + 1

    def summarize(
        self,
        text: str,
        max_chars: int = 600,
    ) -> str:
        if len(text) <= max_chars:
            return text

        lines = [
            line.strip()
            for line in text.splitlines()
            if line.strip()
        ]

        important_lines = []

        for line in lines:
            if any(keyword in line for keyword in [
                "结论",
                "风险",
                "建议",
                "问题",
                "核心",
                "摘要",
                "来源",
                "TODO",
                "失败",
                "成功",
            ]):
                important_lines.append(line)

        if not important_lines:
            important_lines = lines[:8]

        summary = "\n".join(
            f"- {line[:120]}"
            for line in important_lines[:10]
        )

        if len(summary) > max_chars:
            summary = summary[:max_chars] + "..."

        return (
            "【压缩摘要】\n"
            + summary
        )

    def truncate(
        self,
        text: str,
        max_chars: int,
    ) -> str:
        if len(text) <= max_chars:
            return text

        return text[:max_chars] + "\n\n...【内容已截断】"
```

---

## 十九、实现 Context Selector
打开：

```text
app/deepagents_context/selector.py
```

写入：

```python
from app.deepagents_context.compressor import SimpleContextCompressor
from app.deepagents_context.schemas import (
    ContextBudget,
    ContextItem,
    ContextPlacement,
    ContextPriority,
)


class ContextSelector:
    def __init__(self):
        self.compressor = SimpleContextCompressor()

    def prepare_items(
        self,
        items: list[ContextItem],
    ) -> list[ContextItem]:
        for item in items:
            item.estimated_tokens = self.compressor.estimate_tokens(
                item.summary or item.content
            )

        return items

    def select(
        self,
        items: list[ContextItem],
        budget: ContextBudget,
    ) -> tuple[list[ContextItem], list[ContextItem], list[ContextItem], list[str]]:
        """
        返回：
        active_items, offloaded_items, dropped_items, warnings
        """
        warnings: list[str] = []

        prepared = self.prepare_items(items)

        priority_order = {
            ContextPriority.CRITICAL: 0,
            ContextPriority.HIGH: 1,
            ContextPriority.MEDIUM: 2,
            ContextPriority.LOW: 3,
        }

        prepared.sort(
            key=lambda item: (
                priority_order[item.priority],
                item.estimated_tokens,
            )
        )

        active: list[ContextItem] = []
        offloaded: list[ContextItem] = []
        dropped: list[ContextItem] = []

        remaining = budget.available_tokens

        for item in prepared:
            active_text = item.summary or item.content
            token_count = self.compressor.estimate_tokens(active_text)

            if item.priority == ContextPriority.CRITICAL:
                item.placement = ContextPlacement.ACTIVE_CONTEXT
                active.append(item)
                remaining -= token_count

                if remaining < 0:
                    warnings.append(
                        "CRITICAL 上下文已超过预算，需要提高 max_tokens 或压缩系统提示词。"
                    )

                continue

            if token_count <= remaining:
                item.placement = ContextPlacement.ACTIVE_CONTEXT
                active.append(item)
                remaining -= token_count
                continue

            if item.file_path:
                item.placement = ContextPlacement.WORKSPACE_FILE
                offloaded.append(item)
                warnings.append(
                    f"上下文已 offload 到文件：{item.file_path}"
                )
                continue

            if item.priority in [
                ContextPriority.HIGH,
                ContextPriority.MEDIUM,
            ]:
                compressed = self.compressor.summarize(
                    item.content,
                    max_chars=500,
                )
                compressed_tokens = self.compressor.estimate_tokens(
                    compressed
                )

                if compressed_tokens <= remaining:
                    item.summary = compressed
                    item.placement = ContextPlacement.ACTIVE_CONTEXT
                    active.append(item)
                    remaining -= compressed_tokens
                    warnings.append(
                        f"上下文已压缩：{item.title or item.item_id}"
                    )
                    continue

            item.placement = ContextPlacement.DROPPED
            dropped.append(item)
            warnings.append(
                f"上下文已丢弃：{item.title or item.item_id}"
            )

        return active, offloaded, dropped, warnings
```

---

### 【重点内容】
Selector 做的事情很像“上下文调度”。

它会按 priority 排序。

然后判断：

```text
能不能直接放进 active context？
如果太长，能不能压缩？
如果还是太长，能不能 offload 到文件？
如果都不行，就丢弃。
```

==这就是 Context Budget 的执行逻辑。==

---

## 二十、实现 Context Manager
打开：

```text
app/deepagents_context/context_manager.py
```

写入：

```python
import uuid

from app.deepagents_context.compressor import SimpleContextCompressor
from app.deepagents_context.memory import memory_store
from app.deepagents_context.schemas import (
    ContextBudget,
    ContextItem,
    ContextPack,
    ContextPriority,
    ContextSource,
    SubAgentContextResult,
)
from app.deepagents_context.selector import ContextSelector
from app.deepagents_context.workspace import ContextWorkspace


class DeepAgentContextManager:
    def __init__(
        self,
        workspace: ContextWorkspace | None = None,
    ):
        self.workspace = workspace or ContextWorkspace()
        self.selector = ContextSelector()
        self.compressor = SimpleContextCompressor()

    def build_context_pack(
        self,
        user_goal: str,
        user_id: str = "anonymous",
        system_context: str | None = None,
        messages: list[str] | None = None,
        plan_summary: str | None = None,
        tool_results: list[str] | None = None,
        subagent_results: list[SubAgentContextResult] | None = None,
        rag_chunks: list[str] | None = None,
        budget: ContextBudget | None = None,
    ) -> ContextPack:
        budget = budget or ContextBudget()

        system_context = system_context or (
            "你是企业级 DeepAgent。"
            "你需要基于当前步骤需要的信息完成任务。"
            "不要编造，不要把资料不足的内容说成确定事实。"
        )

        items: list[ContextItem] = []

        items.append(
            ContextItem(
                item_id="user_goal",
                source=ContextSource.USER,
                priority=ContextPriority.CRITICAL,
                title="用户目标",
                content=user_goal,
            )
        )

        if plan_summary:
            items.append(
                ContextItem(
                    item_id="plan_summary",
                    source=ContextSource.PLAN,
                    priority=ContextPriority.CRITICAL,
                    title="当前计划",
                    content=plan_summary,
                )
            )

        for index, message in enumerate(messages or []):
            items.append(
                ContextItem(
                    item_id=f"message_{index}",
                    source=ContextSource.MESSAGE,
                    priority=ContextPriority.MEDIUM,
                    title=f"最近对话 {index + 1}",
                    content=message,
                )
            )

        for index, memory in enumerate(
            memory_store.select_relevant_memories(
                user_id=user_id,
                query=user_goal,
            )
        ):
            items.append(
                ContextItem(
                    item_id=f"memory_{index}",
                    source=ContextSource.MEMORY,
                    priority=ContextPriority.HIGH,
                    title=f"长期记忆 {index + 1}",
                    content=memory,
                )
            )

        for index, chunk in enumerate(rag_chunks or []):
            items.append(
                ContextItem(
                    item_id=f"rag_{index}",
                    source=ContextSource.RAG,
                    priority=ContextPriority.HIGH,
                    title=f"RAG 片段 {index + 1}",
                    content=chunk,
                )
            )

        for index, result in enumerate(tool_results or []):
            item = self._build_tool_result_item(
                index=index,
                content=result,
            )
            items.append(item)

        for index, result in enumerate(subagent_results or []):
            items.append(
                ContextItem(
                    item_id=f"subagent_{index}",
                    source=ContextSource.SUBAGENT,
                    priority=ContextPriority.HIGH,
                    title=f"{result.agent_name} 子任务结果",
                    content=result.summary,
                    file_path=result.output_file,
                    metadata={
                        "agent_name": result.agent_name,
                        "task": result.task,
                        "warnings": result.warnings,
                    },
                )
            )

        active, offloaded, dropped, warnings = self.selector.select(
            items=items,
            budget=budget,
        )

        total_tokens = sum(
            self.compressor.estimate_tokens(
                item.summary or item.content
            )
            for item in active
        )

        return ContextPack(
            system_context=system_context,
            user_goal=user_goal,
            active_items=active,
            offloaded_items=offloaded,
            dropped_items=dropped,
            total_estimated_tokens=total_tokens,
            warnings=warnings,
        )

    def offload_to_file(
        self,
        title: str,
        content: str,
        directory: str = "/offloaded",
    ) -> ContextItem:
        file_name = f"{uuid.uuid4().hex[:10]}.md"
        file_path = f"{directory}/{file_name}"

        self.workspace.write_file(
            file_path,
            content,
        )

        summary = self.compressor.summarize(
            content,
            max_chars=500,
        )

        return ContextItem(
            item_id=f"offloaded_{uuid.uuid4().hex[:8]}",
            source=ContextSource.FILE,
            priority=ContextPriority.MEDIUM,
            title=title,
            content=content,
            summary=summary,
            file_path=file_path,
        )

    def create_subagent_result(
        self,
        agent_name: str,
        task: str,
        raw_output: str,
    ) -> SubAgentContextResult:
        file_path = f"/subagents/{agent_name}_{uuid.uuid4().hex[:8]}.md"

        self.workspace.write_file(
            file_path,
            raw_output,
        )

        summary = self.compressor.summarize(
            raw_output,
            max_chars=600,
        )

        warnings = []

        if len(raw_output) > 3000:
            warnings.append(
                "子 Agent 输出较长，主 Agent 只接收摘要和文件指针。"
            )

        return SubAgentContextResult(
            agent_name=agent_name,
            task=task,
            summary=summary,
            output_file=file_path,
            warnings=warnings,
        )

    def _build_tool_result_item(
        self,
        index: int,
        content: str,
    ) -> ContextItem:
        estimated = self.compressor.estimate_tokens(content)

        if estimated > 600:
            file_path = f"/tool_results/tool_result_{index + 1}.md"
            self.workspace.write_file(
                file_path,
                content,
            )

            summary = self.compressor.summarize(
                content,
                max_chars=500,
            )

            return ContextItem(
                item_id=f"tool_result_{index}",
                source=ContextSource.TOOL_RESULT,
                priority=ContextPriority.MEDIUM,
                title=f"工具结果 {index + 1}",
                content=content,
                summary=summary,
                file_path=file_path,
            )

        return ContextItem(
            item_id=f"tool_result_{index}",
            source=ContextSource.TOOL_RESULT,
            priority=ContextPriority.MEDIUM,
            title=f"工具结果 {index + 1}",
            content=content,
        )
```

---

### 【重点内容】
==这个 ContextManager 是本章核心。==

它做了几件事：

```text
把不同来源的信息变成 ContextItem；
把长工具结果写入 workspace；
把 Sub-Agent 结果摘要化；
从 Memory 里选相关记忆；
把 RAG chunk 加入候选；
最后按 budget 构建 ContextPack。
```

这就是 DeepAgents Context 管理的工程实现。

---

## 二十一、封装 Service
打开：

```text
app/deepagents_context/service.py
```

写入：

```python
from dataclasses import asdict

from app.deepagents_context.context_manager import DeepAgentContextManager
from app.deepagents_context.memory import memory_store
from app.deepagents_context.schemas import (
    ContextBudget,
    ContextRunResult,
)
from app.deepagents_context.workspace import ContextWorkspace


class DeepAgentsContextService:
    def __init__(self):
        self.workspace = ContextWorkspace()
        self.manager = DeepAgentContextManager(
            workspace=self.workspace
        )

    def setup_demo_memory(
        self,
        user_id: str,
    ) -> None:
        memory_store.add_preference(
            user_id,
            "用户偏好：输出课程章节时要口语化，方便复制，不要 AI 味。",
        )
        memory_store.add_preference(
            user_id,
            "用户偏好：代码要能直接运行，最好提供 scripts 测试入口。",
        )
        memory_store.add_project_term(
            user_id,
            "项目术语：DeepAgents 阶段包含 Planning、Sub-Agent、Context 管理和 Deep Research Agent。",
        )
        memory_store.add_project_term(
            user_id,
            "项目术语：企业知识库项目包含 RAG、Chunk、Embedding、Retrieval、Evaluation。",
        )

    def run_demo(
        self,
        user_goal: str,
        user_id: str = "anonymous",
        max_tokens: int = 3000,
    ) -> dict:
        self.setup_demo_memory(user_id)

        long_tool_result = self._mock_long_tool_result()
        long_subagent_output = self._mock_long_subagent_output()

        subagent_result = self.manager.create_subagent_result(
            agent_name="research-agent",
            task="调研 DeepAgents Context 管理",
            raw_output=long_subagent_output,
        )

        context_pack = self.manager.build_context_pack(
            user_goal=user_goal,
            user_id=user_id,
            system_context=(
                "你是企业级 DeepAgent。"
                "你需要根据当前上下文完成复杂任务，并严格区分资料、记忆和推断。"
            ),
            messages=[
                "用户上一轮要求：继续生成 DeepAgents 相关章节。",
                "用户强调：生成标准按照之前完整章节模式。",
            ],
            plan_summary=(
                "当前计划：先解释 Context 管理，再实现 ContextManager，"
                "最后输出代码、接口、面试话术和课后任务。"
            ),
            tool_results=[
                long_tool_result,
                "短工具结果：DeepAgents 使用 workspace 保存中间文件。",
            ],
            subagent_results=[
                subagent_result,
            ],
            rag_chunks=[
                "RAG 片段：DeepAgent 可以调用企业知识库检索项目资料。",
                "RAG 片段：Context Pack 应该只包含当前步骤需要的资料。",
            ],
            budget=ContextBudget(
                max_tokens=max_tokens,
                reserved_for_system=400,
                reserved_for_user_goal=300,
                reserved_for_answer=700,
            ),
        )

        result = ContextRunResult(
            user_goal=user_goal,
            context_pack=context_pack,
            prompt_preview=context_pack.to_prompt(),
            files=self.workspace.list_files(),
            trace=[
                "已创建 demo memory",
                "已模拟长工具结果",
                "已将长 Sub-Agent 输出写入 workspace",
                "已构建 ContextPack",
            ],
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

    def _mock_long_tool_result(self) -> str:
        paragraphs = []

        for index in range(1, 30):
            paragraphs.append(
                f"第 {index} 条工具结果：DeepAgents Context 管理需要处理 "
                "messages、state、workspace、memory、store、RAG chunks、"
                "subagent results、tool results、trace logs 等内容。"
                "如果全部进入 active context，会导致上下文爆炸。"
            )

        return "\n".join(paragraphs)

    def _mock_long_subagent_output(self) -> str:
        return """
# Research Agent Raw Output

## 资料一

DeepAgents Context 管理强调不能把所有信息都塞入 messages。

## 资料二

长工具结果应该写入 workspace，并在 active context 中保留摘要和文件指针。

## 资料三

Sub-Agent 可以隔离复杂任务上下文，主 Agent 只接收 summary、warnings 和 output_file。

## 资料四

Memory 应该保存长期稳定偏好，而不是保存一次性任务过程。

## 资料五

Context Pack 要根据当前步骤动态构建，而不是每次都使用全量上下文。

## 结论

DeepAgents Context 管理的核心是 Offload、Reduce、Isolate。
""" * 3


deepagents_context_service = DeepAgentsContextService()
```

---

## 二十二、示例一：ContextItem
打开：

```text
app/deepagents_context/demo_01_context_item.py
```

写入：

```python
from dataclasses import asdict

from app.deepagents_context.compressor import SimpleContextCompressor
from app.deepagents_context.schemas import (
    ContextItem,
    ContextPriority,
    ContextSource,
)


def main():
    compressor = SimpleContextCompressor()

    item = ContextItem(
        item_id="rag_001",
        source=ContextSource.RAG,
        priority=ContextPriority.HIGH,
        title="RAG 召回片段",
        content="DeepAgents Context 管理需要区分 messages、files、memory 和 store。",
    )

    item.estimated_tokens = compressor.estimate_tokens(
        item.content
    )

    print(asdict(item))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep50_01_context_item.py
```

写入：

```python
from app.deepagents_context.demo_01_context_item import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_deep50_01_context_item.py
```

---

## 二十三、示例二：Context Budget
打开：

```text
app/deepagents_context/demo_02_context_budget.py
```

写入：

```python
from app.deepagents_context.schemas import ContextBudget


def main():
    budget = ContextBudget(
        max_tokens=4000,
        reserved_for_system=500,
        reserved_for_user_goal=500,
        reserved_for_answer=800,
    )

    print("max_tokens:", budget.max_tokens)
    print("reserved_for_system:", budget.reserved_for_system)
    print("reserved_for_user_goal:", budget.reserved_for_user_goal)
    print("reserved_for_answer:", budget.reserved_for_answer)
    print("available_tokens:", budget.available_tokens)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep50_02_context_budget.py
```

写入：

```python
from app.deepagents_context.demo_02_context_budget import main


if __name__ == "__main__":
    main()
```

---

### 【重点内容】
这个例子非常简单，但很重要。

你要让学员意识到：

```text
上下文不是无限的。
```

我们要提前预留：

```text
system prompt
user goal
answer space
```

剩下的才是可以放资料的预算。

---

## 二十四、示例三：Offload 长工具结果
打开：

```text
app/deepagents_context/demo_03_offload_tool_result.py
```

写入：

```python
from dataclasses import asdict

from app.deepagents_context.context_manager import DeepAgentContextManager
from app.deepagents_context.workspace import ContextWorkspace


def main():
    workspace = ContextWorkspace(
        "data/deepagents_context_workspace_demo_03"
    )
    workspace.clear()

    manager = DeepAgentContextManager(
        workspace=workspace
    )

    long_content = "\n".join([
        f"第 {index} 条搜索结果：这是非常长的工具结果，应该写入 workspace，而不是全部放进 messages。"
        for index in range(1, 60)
    ])

    item = manager.offload_to_file(
        title="长搜索结果",
        content=long_content,
        directory="/tool_results",
    )

    print("context item:")
    print(asdict(item))

    print("=" * 80)
    print("files:")
    print(workspace.list_files())

    print("=" * 80)
    print("file content preview:")
    print(workspace.read_file(item.file_path)[:500])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep50_03_offload_tool_result.py
```

写入：

```python
from app.deepagents_context.demo_03_offload_tool_result import main


if __name__ == "__main__":
    main()
```

---

## 二十五、示例四：压缩上下文
打开：

```text
app/deepagents_context/demo_04_compress_context.py
```

写入：

```python
from app.deepagents_context.compressor import SimpleContextCompressor


def main():
    compressor = SimpleContextCompressor()

    text = """
这是第一段普通描述。
核心结论：Context 管理不能把所有信息塞进 Prompt。
这是第二段普通描述。
风险：长工具结果会导致上下文爆炸。
这是第三段普通描述。
建议：长内容写入 workspace，只把摘要放进 active context。
失败：如果上下文过长，模型可能忽略用户当前目标。
"""

    print("original:")
    print(text)

    print("=" * 80)
    print("estimated_tokens:", compressor.estimate_tokens(text))

    print("=" * 80)
    print("summary:")
    print(
        compressor.summarize(
            text,
            max_chars=300,
        )
    )


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep50_04_compress_context.py
```

写入：

```python
from app.deepagents_context.demo_04_compress_context import main


if __name__ == "__main__":
    main()
```

---

## 二十六、示例五：Sub-Agent Context Isolation
打开：

```text
app/deepagents_context/demo_05_subagent_context_isolation.py
```

写入：

```python
from dataclasses import asdict

from app.deepagents_context.context_manager import DeepAgentContextManager
from app.deepagents_context.workspace import ContextWorkspace


def main():
    workspace = ContextWorkspace(
        "data/deepagents_context_workspace_demo_05"
    )
    workspace.clear()

    manager = DeepAgentContextManager(
        workspace=workspace
    )

    raw_output = "\n".join([
        f"Research Agent 详细资料第 {index} 条：这里是大量原始搜索结果和分析过程。"
        for index in range(1, 80)
    ])

    result = manager.create_subagent_result(
        agent_name="research-agent",
        task="调研 DeepAgents Context 管理",
        raw_output=raw_output,
    )

    print("SubAgentContextResult:")
    print(asdict(result))

    print("=" * 80)
    print("workspace files:")
    print(workspace.list_files())

    print("=" * 80)
    print("main agent only receives summary:")
    print(result.summary)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep50_05_subagent_context_isolation.py
```

写入：

```python
from app.deepagents_context.demo_05_subagent_context_isolation import main


if __name__ == "__main__":
    main()
```

---

### 【重点内容】
这个例子就是上下文隔离。

Sub-Agent 处理了 80 条详细资料。

但主 Agent 不需要拿到 80 条全文。

主 Agent 只拿：

```text
summary
output_file
warnings
```

==这就是 Sub-Agent 的上下文价值。==

---

## 二十七、示例六：Memory Selection
打开：

```text
app/deepagents_context/demo_06_memory_selection.py
```

写入：

```python
from app.deepagents_context.memory import memory_store


def main():
    user_id = "u_10001"

    memory_store.add_preference(
        user_id,
        "用户偏好：生成报告时要口语化，适合课程讲解。",
    )
    memory_store.add_preference(
        user_id,
        "用户偏好：代码要能直接运行，并提供测试脚本。",
    )
    memory_store.add_project_term(
        user_id,
        "项目术语：RAG 企业知识库包含 Chunk、Embedding、Retrieval、Evaluation。",
    )
    memory_store.add_project_term(
        user_id,
        "项目术语：DeepAgent 包含 Planning、Sub-Agent、Context 管理。",
    )

    query = "继续生成 DeepAgent Context 管理章节，要求有代码和脚本。"

    memories = memory_store.select_relevant_memories(
        user_id=user_id,
        query=query,
    )

    print("query:", query)
    print("=" * 80)
    print("selected memories:")
    for item in memories:
        print("-", item)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep50_06_memory_selection.py
```

写入：

```python
from app.deepagents_context.demo_06_memory_selection import main


if __name__ == "__main__":
    main()
```

---

## 二十八、示例七：完整 Context Pack
打开：

```text
app/deepagents_context/demo_07_full_context_pack.py
```

写入：

```python
from app.deepagents_context.service import deepagents_context_service


def main():
    deepagents_context_service.clear_workspace()

    result = deepagents_context_service.run_demo(
        user_goal=(
            "继续生成第 50 章｜DeepAgents Context 管理，"
            "要求包含概念、代码、FastAPI 接口、面试话术和课后任务。"
        ),
        user_id="u_10001",
        max_tokens=2600,
    )

    print("user_goal:")
    print(result["user_goal"])

    print("=" * 80)
    print("total_estimated_tokens:")
    print(result["context_pack"]["total_estimated_tokens"])

    print("=" * 80)
    print("active_items:")
    for item in result["context_pack"]["active_items"]:
        print(
            item["item_id"],
            item["source"],
            item["priority"],
            item["placement"],
            item["title"],
        )

    print("=" * 80)
    print("offloaded_items:")
    for item in result["context_pack"]["offloaded_items"]:
        print(item["title"], item["file_path"])

    print("=" * 80)
    print("dropped_items:")
    for item in result["context_pack"]["dropped_items"]:
        print(item["title"])

    print("=" * 80)
    print("warnings:")
    for item in result["context_pack"]["warnings"]:
        print("-", item)

    print("=" * 80)
    print("files:")
    for file in result["files"]:
        print(file)

    print("=" * 80)
    print("prompt_preview:")
    print(result["prompt_preview"][:2500])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep50_07_full_context_pack.py
```

写入：

```python
from app.deepagents_context.demo_07_full_context_pack import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_deep50_07_full_context_pack.py
```

---

## 二十九、FastAPI Context 接口
本章提供 4 个接口：

```http
POST /deepagents/context/run-demo
GET  /deepagents/context/files
GET  /deepagents/context/files/read
POST /deepagents/context/clear
```

---

## 三十、实现 FastAPI Router
打开：

```text
app/api/v1/deepagents_context.py
```

写入：

```python
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.deepagents_context.service import deepagents_context_service
from app.schemas.response import ApiResponse


router = APIRouter()


class ContextDemoApiRequest(BaseModel):
    user_goal: str = Field(..., min_length=1)
    user_id: str = Field(default="anonymous")
    max_tokens: int = Field(default=3000, ge=1000, le=20000)


@router.post(
    "/deepagents/context/run-demo",
    response_model=ApiResponse[dict],
)
async def run_context_demo(
    request: ContextDemoApiRequest,
) -> ApiResponse[dict]:
    result = deepagents_context_service.run_demo(
        user_goal=request.user_goal,
        user_id=request.user_id,
        max_tokens=request.max_tokens,
    )

    return ApiResponse[dict](
        data=result
    )


@router.get(
    "/deepagents/context/files",
    response_model=ApiResponse[list[str]],
)
async def list_files() -> ApiResponse[list[str]]:
    return ApiResponse[list[str]](
        data=deepagents_context_service.list_files()
    )


@router.get(
    "/deepagents/context/files/read",
    response_model=ApiResponse[dict],
)
async def read_file(
    file_path: str,
) -> ApiResponse[dict]:
    content = deepagents_context_service.read_file(
        file_path=file_path
    )

    return ApiResponse[dict](
        data={
            "file_path": file_path,
            "content": content,
        }
    )


@router.post(
    "/deepagents/context/clear",
    response_model=ApiResponse[dict],
)
async def clear_workspace() -> ApiResponse[dict]:
    deepagents_context_service.clear_workspace()

    return ApiResponse[dict](
        data={
            "message": "workspace cleared"
        }
    )
```

---

## 三十一、注册 Router
打开：

```text
app/api/v1/api.py
```

增加：

```python
from app.api.v1.deepagents_context import router as deepagents_context_router
```

注册：

```python
api_router.include_router(
    deepagents_context_router,
    tags=["DeepAgents Context"],
)
```

---

## 三十二、测试接口
启动：

```bash
uv run uvicorn app.main:app --reload
```

运行 Context Demo：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/deepagents/context/run-demo" \
  -H "Content-Type: application/json" \
  -d '{
    "user_goal": "继续生成第 50 章｜DeepAgents Context 管理，要求包含代码、接口、面试话术和课后任务。",
    "user_id": "u_10001",
    "max_tokens": 2600
  }'
```

查看文件：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/deepagents/context/files"
```

读取 Sub-Agent 输出：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/deepagents/context/files/read?file_path=/subagents/research-agent_xxxxxxxx.md"
```

清空 workspace：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/deepagents/context/clear"
```

---

## 三十三、真实 DeepAgents 里的 Context Engineering
真实 DeepAgents 中，Context Engineering 通常由以下几部分共同完成：

```text
1. system prompt
2. todo prompt
3. filesystem prompt
4. subagents prompt
5. custom middleware
6. backend
7. store
8. checkpointer
```

DeepAgents 的 context engineering 文档说明，deep agent 的系统消息会组合自定义 instructions、todo list prompt、filesystem prompt、subagents prompt 等内容；filesystem prompt 会告诉 agent 如何使用 `ls`、`read_file`、`write_file`、`edit_file`、`delete`、`glob`、`grep` 等文件工具。

示例：

```python
from deepagents import create_deep_agent


CONTEXT_AWARE_PROMPT = """
你是企业级 Deep Research Agent。

上下文管理规则：
1. 不要把长工具结果全部放进最终回答。
2. 长资料要写入 workspace 文件。
3. 主 Agent 只保留当前步骤需要的信息。
4. Sub-Agent 负责隔离重上下文任务。
5. 最终回答引用文件路径和关键摘要。
6. 资料不足时必须说明。
"""


agent = create_deep_agent(
    model="openai:gpt-4.1",
    tools=[
        search_enterprise_kb,
        web_search,
    ],
    system_prompt=CONTEXT_AWARE_PROMPT,
)
```

---

## 三十四、Context 管理 Prompt 模板
推荐模板：

```text
你是一个具备 Context 管理能力的 DeepAgent。

上下文规则：
1. messages 只保留当前任务必要对话。
2. 长工具结果必须写入 workspace。
3. workspace 文件只在需要时读取。
4. Sub-Agent 结果只把 summary 放入主上下文。
5. RAG 资料只保留高相关片段。
6. Memory 只使用和当前任务相关的长期偏好。
7. 不要把 trace 全部放进推理上下文。
8. 如果上下文不足，要明确说明缺失信息。
9. 如果上下文过长，要先摘要再使用。
10. 最终输出要标注哪些内容来自资料，哪些是推断。
```

---

## 三十五、生产环境 Context 表设计
### Context Items 表
```sql
CREATE TABLE deep_agent_context_items (
    id BIGSERIAL PRIMARY KEY,
    item_id VARCHAR(128) NOT NULL UNIQUE,
    task_id VARCHAR(128) NOT NULL,
    thread_id VARCHAR(128) NOT NULL,
    tenant_id VARCHAR(128) NOT NULL,
    source VARCHAR(64) NOT NULL,
    priority VARCHAR(32) NOT NULL,
    title VARCHAR(255),
    content TEXT,
    summary TEXT,
    file_path TEXT,
    estimated_tokens INT,
    placement VARCHAR(64),
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### Context Packs 表
```sql
CREATE TABLE deep_agent_context_packs (
    id BIGSERIAL PRIMARY KEY,
    pack_id VARCHAR(128) NOT NULL UNIQUE,
    task_id VARCHAR(128) NOT NULL,
    thread_id VARCHAR(128) NOT NULL,
    tenant_id VARCHAR(128) NOT NULL,
    step_id VARCHAR(128),
    total_estimated_tokens INT,
    max_tokens INT,
    active_item_ids JSONB,
    offloaded_item_ids JSONB,
    dropped_item_ids JSONB,
    warnings JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### Memory 表
```sql
CREATE TABLE agent_memories (
    id BIGSERIAL PRIMARY KEY,
    memory_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    memory_type VARCHAR(64) NOT NULL,
    content TEXT NOT NULL,
    source VARCHAR(64),
    confidence FLOAT DEFAULT 1.0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 三十六、Context 安全设计
Context 管理不仅是性能问题，也是安全问题。

要考虑：

```text
1. 用户 A 的 workspace 不能被用户 B 读取
2. tenant_id 必须参与文件和 store 隔离
3. RAG context 必须先做权限过滤
4. memory 不能保存敏感信息
5. tool result 里可能有 secret，要过滤
6. trace log 不应该直接进入模型上下文
7. system prompt 不要被用户覆盖
8. workspace 读取要限制路径
9. subagent 只能访问自己被授权的 context
10. 输出前要检查是否泄露无权限资料
```

DeepAgents backends 和 filesystem 相关文档也提醒，本地文件系统后端在 Web server 或 HTTP API 中存在安全风险，生产环境要谨慎使用，并考虑受控的 StateBackend、StoreBackend 或 SandboxBackend。

---

## 三十七、Context 和 RAG 的关系
RAG 是 Context 的来源之一。

但 RAG 不等于全部 Context。

RAG 提供：

```text
知识库相关资料
文档来源
chunk 分数
metadata
```

Context Manager 负责决定：

```text
哪些 chunk 进入 active context
哪些 chunk 被丢弃
哪些 chunk 只保留来源指针
是否需要摘要
是否超出 budget
```

---

## 三十八、Context 和 Sub-Agent 的关系
Sub-Agent 是 Context Isolation 的重要方式。

第 49 章我们已经讲过：

```text
Sub-Agent 处理复杂子任务；
主 Agent 只接收摘要结果。
```

这一章再强调一遍：

```text
Sub-Agent 不只是分工工具；
它也是上下文隔离工具。
```

LangChain multi-agent subagents 文档也说明，每个 subagent invocation 在一个干净的 context window 中工作，避免主对话上下文膨胀。

---

## 三十九、Context 和 Memory 的关系
Memory 不能乱用。

推荐规则：

```text
短期上下文：
放 state / messages / checkpointer。

长期偏好：
放 memory / store。

大量知识：
放 vector store。

中间产物：
放 workspace。

执行轨迹：
放 trace log。
```

LangGraph stores 文档也说明，store 提供跨 thread 的长期记忆能力，用来补充每个 thread 内的 checkpointer 持久化。

---

## 四十、Context Compression 什么时候触发
建议这些情况触发压缩：

```text
1. tool result 太长
2. subagent result 太长
3. message history 太长
4. RAG chunks 太多
5. workspace 文件太大
6. context budget 不够
7. 模型调用成本过高
```

压缩方式：

```text
1. 提取要点
2. 提取事实
3. 提取结论
4. 提取引用
5. 生成摘要
6. 只保留文件指针
```

---

## 四十一、Context Pack 构建流程
```text
收集候选 ContextItem
 ↓
估算 token
 ↓
按 priority 排序
 ↓
CRITICAL 必须保留
 ↓
HIGH 尽量保留
 ↓
MEDIUM 可压缩
 ↓
LOW 可丢弃或 trace only
 ↓
长内容写入 workspace
 ↓
生成 ContextPack
 ↓
传给模型
```

---

## 四十二、常见错误一：把所有历史消息都塞进去

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
messages = 全部历史对话
```

正确：

```text
最近消息 + 关键摘要 + 当前目标
```

---

## 四十三、常见错误二：工具结果不处理
错误：

```text
搜索结果 1 万字，直接塞进 Prompt。
```

正确：

```text
原文写入 workspace；
active context 只放摘要和文件指针。
```

---

## 四十四、常见错误三：Sub-Agent 返回全文
错误：

```text
Sub-Agent 所有中间过程都返回给主 Agent。
```

正确：

```text
只返回 summary、findings、warnings、output_file。
```

---

## 四十五、常见错误四：Memory 当垃圾桶

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
用户说过什么都存 memory。
```

正确：

```text
只保存长期稳定、对未来有价值、用户允许保存的信息。
```

---

## 四十六、常见错误五：忽略权限过滤
错误：

```text
先全库召回，再在回答阶段过滤。
```

正确：

```text
RAG 检索前就按 tenant_id / department / role 做 filter。
```

---

## 四十七、常见错误六：Context Pack 没有预算
错误：

```text
能塞多少塞多少。
```

正确：

```text
提前设置 max_tokens、reserved_for_answer、priority。
```

---

## 四十八、面试回答：DeepAgents Context 管理是什么
```text
DeepAgents Context 管理，核心是把复杂任务中不同来源的信息放到正确位置，而不是全部塞进 prompt。

我会把上下文拆成 messages、state、workspace files、memory、store、tool results、subagent results、RAG chunks 和 trace logs。

messages 只放当前对话必要信息；state 保存当前任务状态和 plan；workspace 保存长资料、中间文件和草稿；memory 保存长期稳定偏好；store 保存跨任务持久数据；RAG chunks 提供知识库资料；trace logs 用于调试审计，不直接进入模型上下文。

最终在每次模型调用前构建 ContextPack，根据优先级和 token budget 选择当前步骤真正需要的内容。
```

---

## 四十九、面试回答：如何避免上下文爆炸
```text
我一般用三个策略：Offload、Reduce、Isolate。

Offload 是把长工具结果、长文档、草稿写入 workspace 或数据库，不直接放 messages。

Reduce 是把长内容压缩成摘要、要点、结论和来源指针。

Isolate 是把重上下文子任务交给 Sub-Agent，让子 Agent 在独立上下文里完成工作，主 Agent 只接收 summary、warnings 和 output_file。

同时我会设计 ContextBudget 和 ContextPriority，保证 system prompt、用户目标、当前步骤这些关键内容永远优先保留，低优先级旧工具结果和 trace 可以丢弃或只保留文件指针。
```

---

## 五十、面试回答：messages、memory、store、workspace 区别
```text
messages 主要保存当前对话上下文，适合最近几轮用户要求和必要澄清。

memory 保存长期稳定、跨会话可复用的信息，比如用户偏好、项目术语和长期规则。

store 更偏系统级长期存储，可以跨 thread 保存配置、文件索引、团队资料或长期状态。

workspace 主要保存当前任务产生的中间文件，比如 research_notes.md、analysis_notes.md、draft_report.md、final_report.md。

简单说，messages 是当前对话，memory 是长期偏好，store 是长期存储，workspace 是当前任务工作区。
```

---

## 五十一、面试回答：Sub-Agent 如何帮助 Context 管理
```text
Sub-Agent 可以做上下文隔离。

比如主 Agent 要调研多个竞品，如果所有搜索结果都回到主 Agent，上下文会很快膨胀。我会让 Research Sub-Agent 在自己的上下文里处理大量搜索结果和资料，然后只把结构化摘要、关键发现、风险和 output_file 返回给主 Agent。

这样主 Agent 不需要看到子 Agent 的全部中间过程，只需要拿到可用于决策的结果，既降低上下文压力，也能让不同子任务的信息互相隔离。
```

---

## 五十二、面试回答：Context Pack 怎么设计
```text
我会把每次模型调用前真正要进入上下文的信息封装成 ContextPack。

ContextPack 通常包含 system_context、user_goal、current_plan、current_step、selected_messages、selected_memories、selected_rag_chunks、subagent_summaries、file_pointers 和 warnings。

构建时会先收集所有候选 ContextItem，然后估算 token，根据 priority 排序，在 ContextBudget 内选择内容。CRITICAL 信息必须保留，HIGH 信息尽量保留，MEDIUM 信息可以压缩，LOW 信息可以丢弃或只保留在 trace 里。
```

---

## 五十三、简历亮点怎么写
可以写成：

```text
DeepAgents Context 管理模块：
负责设计复杂任务 Agent 的上下文管理体系，将任务上下文拆分为 messages、state、workspace files、memory、store、tool results、subagent results、RAG chunks 和 trace logs，并基于 ContextItem、ContextPriority、ContextBudget 和 ContextPack 实现上下文筛选、压缩、offload 和隔离。

在工程实现上，封装 DeepAgentContextManager、ContextSelector、SimpleContextCompressor、ContextWorkspace 和 SimpleMemoryStore。对于长工具结果和 Sub-Agent 原始输出，自动写入 workspace，并在 active context 中只保留摘要和文件指针；对于用户长期偏好和项目术语，通过 memory store 做相关性选择；对于 RAG 资料，根据优先级和 token budget 控制进入模型的片段数量。该模块有效降低长任务上下文膨胀，提升复杂任务执行稳定性，并为 Deep Research Agent 的长上下文管理提供基础。
```

---

## 五十四、本章知识点和后续章节对应表
| 本章知识点 | 后续用途 |
| --- | --- |
| ContextItem | 统一上下文抽象 |
| ContextPriority | 上下文优先级 |
| ContextBudget | token 预算控制 |
| ContextPack | 模型输入上下文包 |
| Offload | 长内容写入 workspace |
| Reduce | 长内容压缩 |
| Isolate | Sub-Agent 上下文隔离 |
| Workspace | 中间产物管理 |
| Memory Store | 长期偏好选择 |
| RAG Context | Deep Research 资料来源 |
| Context Selector | 上下文筛选 |
| Context Trace | 调试和审计 |
| File Pointer | 减少 active context |


---

## 五十五、本章完整复习
这一章我们完成了：

```text
1. 理解 DeepAgents 为什么需要 Context 管理
2. 区分 Context 和 Prompt
3. 理解 System Context
4. 理解 User Context
5. 理解 Message Context
6. 理解 Plan Context
7. 理解 Tool Context
8. 理解 File Context
9. 理解 Sub-Agent Context
10. 理解 RAG Context
11. 理解 Memory Context
12. 理解 Trace Context
13. 理解 Offload
14. 理解 Reduce
15. 理解 Isolate
16. 理解 messages、state、workspace、memory、store 分工
17. 理解 Context Budget
18. 理解 Context Priority
19. 理解 Context Pack
20. 定义 ContextSource
21. 定义 ContextPriority
22. 定义 ContextPlacement
23. 定义 ContextItem
24. 定义 ContextBudget
25. 定义 ContextPack
26. 定义 SubAgentContextResult
27. 实现 ContextWorkspace
28. 实现 SimpleMemoryStore
29. 实现 SimpleContextCompressor
30. 实现 ContextSelector
31. 实现 DeepAgentContextManager
32. 实现 DeepAgentsContextService
33. 跑通 ContextItem 示例
34. 跑通 ContextBudget 示例
35. 跑通长工具结果 Offload 示例
36. 跑通上下文压缩示例
37. 跑通 Sub-Agent Context Isolation 示例
38. 跑通 Memory Selection 示例
39. 跑通完整 ContextPack 示例
40. 实现 FastAPI Context Router
41. 补充真实 DeepAgents Context Engineering 思路
42. 设计生产 Context 表
43. 设计 Memory 表
44. 总结 Context 安全设计
45. 总结常见错误
46. 准备面试回答话术
47. 准备简历亮点描述
```

---

## 五十六、课后任务一：跑通 ContextItem
要求：

```text
1. 运行 scripts/test_deep50_01_context_item.py
2. 查看 source
3. 查看 priority
4. 查看 estimated_tokens
5. 新增一个 MEMORY 类型 ContextItem
```

---

## 五十七、课后任务二：理解 Context Budget
要求：

```text
1. 运行 scripts/test_deep50_02_context_budget.py
2. 修改 max_tokens
3. 修改 reserved_for_answer
4. 观察 available_tokens 变化
5. 思考为什么要给 answer 预留空间
```

---

## 五十八、课后任务三：测试 Offload
要求：

```text
1. 运行 scripts/test_deep50_03_offload_tool_result.py
2. 查看生成的 tool_results 文件
3. 查看 summary
4. 思考为什么长工具结果不能直接放 messages
```

---

## 五十九、课后任务四：测试 Compression
要求：

```text
1. 运行 scripts/test_deep50_04_compress_context.py
2. 修改文本内容
3. 增加“结论、风险、建议”等关键词
4. 查看摘要变化
5. 思考生产环境如何用 LLM 做摘要
```

---

## 六十、课后任务五：测试 Sub-Agent 隔离
要求：

```text
1. 运行 scripts/test_deep50_05_subagent_context_isolation.py
2. 查看 SubAgentContextResult
3. 查看 output_file
4. 查看主 Agent 收到的 summary
5. 说明它如何降低主 Agent 上下文压力
```

---

## 六十一、课后任务六：测试 Memory Selection
要求：

```text
1. 运行 scripts/test_deep50_06_memory_selection.py
2. 增加几条用户偏好
3. 修改 query
4. 查看选中的 memory 是否变化
5. 思考哪些信息不应该进入 memory
```

---

## 六十二、课后任务七：跑通完整 Context Pack
要求：

```text
1. 运行 scripts/test_deep50_07_full_context_pack.py
2. 查看 active_items
3. 查看 offloaded_items
4. 查看 dropped_items
5. 查看 warnings
6. 查看 prompt_preview
```

---

## 六十三、课后任务八：增加 Context Policy
要求实现：

```text
ContextPolicy
```

支持：

```text
1. max_tool_result_tokens
2. max_rag_chunks
3. max_messages
4. enable_compression
5. enable_offload
6. enable_memory
```

---

## 六十四、课后任务九：增加 Sensitive Filter
要求实现：

```text
SensitiveContextFilter
```

过滤：

```text
1. API Key
2. 密码
3. Token
4. 身份证号
5. 手机号
6. 内部密钥
```

---

## 六十五、课后任务十：接入真实 LangGraph Store
要求：

```text
1. 使用 InMemoryStore
2. 保存用户偏好
3. 按 namespace 隔离 tenant_id 和 user_id
4. 查询相关 memory
5. 替换 SimpleMemoryStore
```

---

## 六十六、课后任务十一：接入真实 DeepAgents Context Engineering
要求：

```text
1. 安装 deepagents
2. 使用 create_deep_agent
3. 增加 context-aware system_prompt
4. 让长工具结果写入文件
5. 使用 subagents 隔离资料收集
6. 对比教学版和真实版差异
```

---

## 六十七、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 50 章我们就讲完了。

这一章我们讲的是 DeepAgents Context 管理。

大家要记住：

```text
Context 管理不是把所有信息都塞进 Prompt。
Context 管理是把不同信息放到正确的位置，并且只把当前步骤真正需要的内容放进模型上下文。
```

复杂 Agent 里会有很多信息：

```text
messages
state
plan
tool results
workspace files
subagent results
RAG chunks
memory
store
trace logs
```

这些东西不能都放 messages。

==这一章我们总结了三个核心动作：==

```text
Offload：
长内容写入 workspace。

Reduce：
长内容压缩成摘要。

Isolate：
复杂子任务交给 Sub-Agent 隔离处理。
```

并且我们实现了：

```text
ContextItem
ContextPriority
ContextBudget
ContextPack
ContextWorkspace
SimpleMemoryStore
SimpleContextCompressor
ContextSelector
DeepAgentContextManager
DeepAgentsContextService
FastAPI Router
```

面试里你可以这样总结：

```text
我在 DeepAgents 中设计了 Context 管理模块，把 messages、state、workspace、memory、store、tool results、subagent results、RAG chunks 和 trace logs 分层管理。每次模型调用前，会构建 ContextPack，根据 ContextPriority 和 ContextBudget 选择当前步骤需要的信息。长工具结果和 Sub-Agent 原始输出会 offload 到 workspace，只把摘要和文件指针放入 active context；长期偏好从 memory 中按相关性选择；RAG chunk 按分数和权限过滤后进入上下文。这样可以避免上下文爆炸，降低成本，并提升复杂任务执行稳定性。
```

这就是 DeepAgents Context 管理的核心价值。

---

---

> [!success] 一句话带走
> ==长任务跑得完，靠的不是更大的窗口，而是有策略地决定「哪些内容此刻必须在场」。==

> [!quote] 关于本文档
> 由原始讲义 `第 50 章｜DeepAgents Context 管理.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
