---
title: "第 47 章｜DeepAgents 核心架构"
chapter: "47"
source: "第 47 章｜DeepAgents 核心架构.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - deepagents
  - 架构
  - tools
---

# 第 47 章｜DeepAgents 核心架构

> [!tip] 设计理念版（新增）
> [[第 47 章｜设计理念｜核心架构与 middleware]] — 只讲「为什么这样设计、不这样会怎样、什么时候不该用」；本页仍是讲义全文，未改动。

> [!abstract] 本章重点
>
> - ==create_deep_agent 是统一入口== — 把模型、工具、提示、后端、子代理一次配齐。
> - ==关键参数：model / tools / system_prompt / backend / subagents== — 分别决定谁来想、能干什么、边界在哪、东西存哪、能派谁。
> - ==backend 决定工作区形态== — 内存、文件系统还是持久化，直接影响长任务能不能续跑。
> - ==工具要小而明确，描述要写给模型看== — 一个工具干一件事，反例是把一堆 if 塞进一个函数。
> - ==system_prompt 写清职责与禁区== — DeepAgent 自由度更高，边界越要提前说死。

> [!note] 大白话
>
> - **Backend**：Agent 读写文件、存放中间产物的那层「工作区」。
> - **工具描述**：模型的工具说明书，写不清它就不会用、也不会用对。

> [!info] 导航与来源
> - 原始讲义：[[第 47 章｜DeepAgents 核心架构|打开原始讲义]]
> - [[第 46 章｜为什么需要 DeepAgents|上一章｜第 46 章]]
> - [[第 48 章｜DeepAgents Planning|下一章｜第 48 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#二、本章一句话结论]]
- [[#三、本章学习目标]]
- [[#四、DeepAgents 整体架构图]]
- [[#五、create_deep_agent 是什么]]
- [[#六、create_deep_agent 常见参数]]
- [[#七、最小 DeepAgent 示例]]
- [[#八、model 参数怎么设计]]
- [[#九、tools 参数怎么设计]]
- [[#十、工具设计反例]]
- [[#十一、system_prompt 怎么写]]
- [[#十二、backend 是什么]]
- [[#十三、常见 Backend 类型]]
- [[#十四、Filesystem Tools 怎么理解]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

上一章我们讲了：

```text
第 46 章｜为什么需要 DeepAgents
```

核心结论是：

```text
普通 Agent 适合短任务；
DeepAgents 更适合长任务、复杂任务、多步骤任务。
```

从这一章开始，我们进入 DeepAgents 的正式工程结构。

也就是：

```text
DeepAgents 到底怎么创建？
核心参数有哪些？
默认工具有哪些？
文件系统怎么接？
子 Agent 怎么定义？
后端怎么保存状态？
FastAPI 项目里怎么封装？
```

LangChain 官方文档把 Deep Agents 定位为一种 agent harness，它仍然是工具调用循环，但内置了更适合真实任务的执行环境和上下文管理能力；官方也说明 `deepagents` 是独立库，建立在 LangChain 的 Agent 核心构建块上，并使用 LangGraph runtime 提供 durable execution、streaming、human-in-the-loop 等能力。

---

## 二、本章一句话结论
一句话：

```text
DeepAgents 的核心架构，就是用 create_deep_agent 把模型、工具、系统提示词、文件系统、子 Agent、上下文管理、状态后端和 LangGraph Runtime 组装成一个复杂任务 Agent。
```

更口语一点：

```text
create_deep_agent 就像一个复杂 Agent 的组装工厂。
你把模型、工具、提示词、文件系统、子 Agent、后端存储传进去，它帮你生成一个能执行复杂任务的 Agent。
```

---

## 三、本章学习目标

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

学完这一章以后，学员需要掌握：

```text
1. DeepAgents 的整体架构
2. create_deep_agent 是什么
3. model 参数怎么理解
4. tools 参数怎么设计
5. system_prompt 怎么写
6. backend 是什么
7. filesystem tools 怎么工作
8. todo 工具怎么工作
9. subagents 怎么定义
10. task 工具怎么委派任务
11. middleware 在 DeepAgents 中的作用
12. checkpointer 和 store 分别解决什么问题
13. thread_id 为什么重要
14. DeepAgents 和 LangGraph Runtime 的关系
15. DeepAgentService 怎么封装
16. FastAPI 如何暴露 DeepAgents 接口
17. 如何写一个可运行的教学版 DeepAgents 架构
18. 面试中如何讲 DeepAgents 核心架构
```

---

## 四、DeepAgents 整体架构图
```text
User Request
    ↓
FastAPI Router
    ↓
DeepAgentService
    ↓
create_deep_agent
    ↓
┌──────────────────────────────────────────────┐
│                Deep Agent                     │
│                                              │
│  Model                                       │
│  System Prompt                               │
│  Tools                                       │
│  Todo / Planning                             │
│  Filesystem                                  │
│  SubAgents                                   │
│  Middleware                                  │
│  Checkpointer                                │
│  Store                                       │
└──────────────────────────────────────────────┘
    ↓
LangGraph Runtime
    ↓
Tool Calls / Files / State / Streaming / HITL
    ↓
Final Answer / Files / Trace / Sources
```

---

### 【重点内容】
这一章建立一个整体感觉。

DeepAgents 不是单独一个模型。

也不是单独一个 Prompt。

它是一个复杂任务 Agent 的运行架构。

里面至少包含：

```text
模型
工具
提示词
文件系统
子 Agent
中间状态
持久化
执行轨迹
```

==所以它比普通 Tool Calling Agent 更像一个完整的工作台。==

---

## 五、create_deep_agent 是什么
### 【实操】
```python
from deepagents import create_deep_agent

agent = create_deep_agent(
    model="openai:gpt-4.1",
    tools=[search_tool],
    system_prompt="你是一个企业研究助手。",
)
```

`create_deep_agent` 是 DeepAgents 的主要入口函数。官方 reference 里也把它标为创建 deep agent 的 main entry point。

---

### 【重点内容】
大家可以把 `create_deep_agent` 理解成：

```text
DeepAgents 的工程入口。
```

你不是自己从零写：

```text
while True:
    调模型
    判断工具
    调工具
    拼上下文
    再调模型
```

而是把配置交给 `create_deep_agent`。

它帮你组装好 Agent。

这和前面 LangGraph 手写 StateGraph 不一样。

LangGraph 是你自己搭图。

DeepAgents 是给你一个复杂任务 Agent 的默认骨架。

---

## 六、create_deep_agent 常见参数
这一章先重点掌握这些参数：

```text
model
tools
system_prompt
backend
subagents
middleware
checkpointer
store
interrupt_on
response_format
state_schema
context_schema
debug
name
```

不要一上来背参数。

要先理解它们分别解决什么问题。

| 参数 | 解决的问题 |
| --- | --- |
| model | 用哪个大模型执行推理 |
| tools | Agent 可以调用哪些业务工具 |
| system_prompt | Agent 的角色、规则、工作方式 |
| backend | 文件系统、执行环境、状态后端 |
| subagents | 可以委派哪些子 Agent |
| middleware | 给 Agent 增加额外能力 |
| checkpointer | 多轮任务断点和状态恢复 |
| store | 长期存储和跨会话数据 |
| interrupt_on | 哪些工具调用需要人工确认 |
| response_format | 结构化输出 |
| state_schema | 自定义状态结构 |
| context_schema | 自定义运行时上下文 |
| debug | 调试模式 |
| name | Agent 名称 |


官方参考和架构说明里也提到，`create_deep_agent` 会围绕模型解析、backend 设置、middleware stack、system prompt 组合和 graph 编译来组装 Agent；DeepAgents 的内置 middleware 会贡献 todo、filesystem、subagent delegation 等标准能力。

---

## 七、最小 DeepAgent 示例
安装：

```bash
uv add deepagents langchain-openai
```

示例：

```python
from deepagents import create_deep_agent


def search_enterprise_kb(query: str) -> str:
    """Search enterprise knowledge base."""
    return (
        "知识库检索结果：订单未发货时，用户可以申请取消订单并退款。"
    )


agent = create_deep_agent(
    model="openai:gpt-4.1",
    tools=[search_enterprise_kb],
    system_prompt=(
        "你是企业知识库研究助手。"
        "遇到复杂任务时，先制定计划，再调用工具收集资料，"
        "最后输出结构化结论。"
    ),
)

result = agent.invoke({
    "messages": [
        {
            "role": "user",
            "content": "帮我整理一下售后退款规则，并输出结构化说明。",
        }
    ]
})

print(result)
```

---

### 【重点内容】
这个就是 DeepAgents 最小形态。

它包含三件事：

```text
model：
用哪个模型。

tools：
能调用哪些工具。

system_prompt：
以什么身份、什么规则执行任务。
```

但真正企业项目里，只写这三个还不够。

还要加：

```text
backend
subagents
checkpointer
store
interrupt_on
response_format
```

---

## 八、model 参数怎么设计
`model` 表示 DeepAgent 使用的大模型。

常见写法：

```python
agent = create_deep_agent(
    model="openai:gpt-4.1",
    tools=[...],
    system_prompt="...",
)
```

也可以结合 LangChain 的模型对象：

```python
from langchain_openai import ChatOpenAI
from deepagents import create_deep_agent

model = ChatOpenAI(
    model="gpt-4.1",
    temperature=0,
)

agent = create_deep_agent(
    model=model,
    tools=[...],
    system_prompt="...",
)
```

---

### 【重点内容】
模型选择不要只看“聪明”。

==DeepAgents 通常处理复杂任务，所以模型要看：==

```text
1. 工具调用能力
2. 长上下文能力
3. 指令遵循能力
4. 结构化输出能力
5. 成本
6. 延迟
7. 稳定性
8. 是否支持流式输出
```

复杂任务里，模型如果指令遵循差，很容易跳步骤。

模型如果工具调用不稳定，就容易乱调工具。

---

## 九、tools 参数怎么设计
`tools` 表示 Agent 能调用的外部能力。

比如：

```python
def search_knowledge_base(query: str) -> str:
    """Search internal enterprise knowledge base."""
    return "..."


def query_order(order_id: str) -> str:
    """Query order status by order id."""
    return "..."


def write_report(title: str, content: str) -> str:
    """Write report content."""
    return "..."
```

传入：

```python
agent = create_deep_agent(
    model="openai:gpt-4.1",
    tools=[
        search_knowledge_base,
        query_order,
        write_report,
    ],
    system_prompt="...",
)
```

---

### 【重点内容】
工具设计有三个重点。

第一个：

```text
工具名要清楚。
```

比如不要叫：

```python
def tool1(x): ...
```

要叫：

```python
def search_enterprise_knowledge_base(query: str): ...
```

第二个：

```text
工具描述要清楚。
```

模型是通过工具名、参数、docstring 来判断怎么用工具的。

第三个：

```text
工具边界要清楚。
```

不要一个工具什么都干。

查知识库就是查知识库。

写文件就是写文件。

发邮件就是发邮件。

高风险工具要单独做权限和人工确认。

---

## 十、工具设计反例
错误写法：

```python
def process(data: str) -> str:
    return "done"
```

问题：

```text
1. 工具名太模糊
2. 参数太模糊
3. 描述不清楚
4. 模型不知道什么时候调用
```

正确写法：

```python
def search_refund_policy(query: str) -> str:
    """
    Search refund policy documents from the enterprise knowledge base.

    Use this tool when the user asks about refund, order cancellation,
    after-sales service, return policy, or refund time.
    """
    return "..."
```

---

## 十一、system_prompt 怎么写
DeepAgents 的 system prompt 不只是角色设定。

它要告诉 Agent：

```text
1. 你是谁
2. 你的目标是什么
3. 遇到复杂任务怎么拆解
4. 什么时候写 todo
5. 什么时候使用文件
6. 什么时候调用工具
7. 什么时候委派 subagent
8. 输出格式是什么
9. 什么情况下必须拒答
10. 哪些操作需要人工确认
```

---

### 示例 Prompt
```python
DEEP_RESEARCH_SYSTEM_PROMPT = """
你是企业级 Deep Research Agent。

你的工作方式：
1. 遇到复杂任务，先制定 Todo List。
2. 不要直接输出最终答案，除非任务非常简单。
3. 调研类任务要先收集资料，再分析，再写报告。
4. 中间资料要写入 workspace 文件，不要全部堆在上下文中。
5. 如果需要专业分析，可以委派 subagent。
6. 最终输出要包含结论、依据、风险和下一步建议。
7. 不要编造没有资料支持的内容。
8. 资料不足时，要明确说明“根据当前资料无法确认”。
"""
```

---

### 【重点内容】
Prompt 不能只写：

```text
你是一个有帮助的助手。
```

这对 DeepAgent 不够。

DeepAgent 要处理复杂任务。

==所以 Prompt 要描述工作方法。==

尤其要写清楚：

```text
先规划
再执行
再检查
最后输出
```

---

## 十二、backend 是什么
Backend 可以理解成：

```text
DeepAgent 的工作区后端。
```

它决定：

```text
文件存在哪里
状态怎么保存
能不能执行命令
是否可持久化
不同任务如何隔离
```

DeepAgents 官方 Backends 文档中给出了本地文件系统持久化和 StoreBackend 等用法；官方 Context Engineering 文档也说明，内置 filesystem prompt 会为 `ls`、`read_file`、`write_file`、`edit_file`、`delete`、`glob`、`grep` 等文件工具提供使用说明，使用 sandbox backend 时还可以有 `execute`。

---

## 十三、常见 Backend 类型
| Backend | 适合场景 | 说明 |
| --- | --- | --- |
| StateBackend | 简单任务、状态内文件 | 文件存在 Agent state 中 |
| StoreBackend | 长期持久化、跨会话 | 基于 LangGraph Store |
| FilesystemBackend | 本地开发、CLI | 文件写到本地目录 |
| SandboxBackend | 需要安全执行命令 | 支持隔离执行环境 |


---

### 【重点内容】
这里一定要提醒学员：

不要在 Web API 生产环境里随便用本地文件系统。

因为文件权限、路径穿越、用户隔离都很麻烦。

尤其 DeepAgents 可能会读写文件甚至执行命令。

生产环境要优先考虑：

```text
StateBackend
StoreBackend
SandboxBackend
```

本地开发和 CLI 可以用 FilesystemBackend。

DeepAgents filesystem reference 也明确提醒，本地文件系统 backend 不适合 Web servers 或 HTTP APIs；它可能读取可访问文件，包括 secrets，生产环境更推荐 StateBackend、StoreBackend 或 SandboxBackend，并建议配合 HITL 或沙箱环境。

---

## 十四、Filesystem Tools 怎么理解
DeepAgents 的文件工具可以理解成：

```text
Agent 的工作区操作能力。
```

常见工具：

```text
ls：
查看文件列表

read_file：
读取文件

write_file：
写入文件

edit_file：
编辑文件

delete：
删除文件

glob：
按模式查找文件

grep：
按关键词搜索文件

execute：
执行命令，通常需要 sandbox backend
```

官方 Context Engineering 文档也说明，Deep Agent 内置工具会通过 middleware 自动向系统提示词追加工具使用说明，其中 filesystem prompt 会说明这些文件工具。

---

### 【重点内容】
文件系统工具的价值是：

```text
把中间结果从上下文里搬出去。
```

比如 Deep Research 任务：

```text
research_notes.md
outline.md
draft.md
review_notes.md
final_report.md
```

这些文件可以存到 workspace。

主 Agent 不需要每轮都带上所有内容。

只在需要时读文件。

这样能降低上下文压力。

---

## 十五、SubAgents 怎么理解
SubAgents 是给 DeepAgent 委派任务用的。

比如：

```text
主 Agent：
负责规划、协调、验收。

Research SubAgent：
负责资料收集。

Analysis SubAgent：
负责分析。

Writer SubAgent：
负责写报告。

Reviewer SubAgent：
负责审查。
```

DeepAgents 官方 Subagents 文档解释了为什么使用 subagents：当工具输出很大时，主 Agent 的上下文很快会膨胀，subagent 可以把详细工作隔离起来，主 Agent 只接收最终结果。

---

## 十六、SubAgent 定义示例
示例：

```python
research_subagent = {
    "name": "research-agent",
    "description": "负责资料检索、阅读和整理，只返回结构化研究笔记。",
    "prompt": """
你是 Research SubAgent。
你的任务是收集资料、提取事实、整理来源。
不要写最终报告，只输出研究笔记。
""",
    "tools": [search_enterprise_kb],
}
```

传入：

```python
agent = create_deep_agent(
    model="openai:gpt-4.1",
    tools=[search_enterprise_kb],
    system_prompt=MAIN_AGENT_PROMPT,
    subagents=[
        research_subagent,
    ],
)
```

---

### 【重点内容】
SubAgent 要有明确边界。

不要写成：

```text
你是万能助手，什么都能做。
```

要写成：

```text
你只负责资料收集，不负责最终写作。
你只返回结构化研究笔记。
```

这样主 Agent 才好协调。

---

## 十七、task 工具怎么理解
当存在 subagents 时，DeepAgents 会给主 Agent 提供类似 `task` 的委派能力。

主 Agent 可以把一段任务交给子 Agent。

比如：

```text
请 Research SubAgent 调研 Dify、Coze、LangGraph、CrewAI 的核心能力，并输出对比摘要。
```

子 Agent 完成后，主 Agent 只拿到结果摘要。

DeepAgents Subagents 文档也说明，只有存在同步 subagent 时，才会附加 `SubAgentMiddleware` 和 `task` 工具；如果没有默认或用户提供的同步 subagent，Agent 就不会带委派能力。

---

## 十八、Middleware 是什么
Middleware 可以理解成：

```text
给 Agent 扩展能力的中间层。
```

比如：

```text
FilesystemMiddleware：
提供文件系统工具。

SubAgentMiddleware：
提供 subagent 委派能力。

SummarizationMiddleware：
压缩消息历史。

HumanInTheLoopMiddleware：
高风险工具前中断确认。

SkillsMiddleware：
加载技能说明。
```

DeepAgents customization 文档提到，middleware 可以添加特殊工具，例如 filesystem tools，并把相关说明追加到 system prompt；它也列举了 SubAgentMiddleware、SummarizationMiddleware 等能力。

---

### 【重点内容】
这里大家可以和后端框架对比。

FastAPI Middleware 是在请求前后做增强。

DeepAgents Middleware 是在 Agent 执行过程中做增强。

比如加文件工具、加子 Agent、加上下文压缩、加人工确认。

---

## 十九、checkpointer 是什么
checkpointer 解决：

```text
Agent 执行状态的断点保存。
```

复杂任务可能不是一口气完成。

可能会：

```text
中途等待人工确认
工具调用失败
服务重启
用户稍后继续
```

checkpointer 可以保存状态，后续用同一个 `thread_id` 继续。

这和我们第 34 章讲的 LangGraph Persistence 是同一类思想。

---

### 【实操】
```python
from langgraph.checkpoint.memory import InMemorySaver
from deepagents import create_deep_agent

checkpointer = InMemorySaver()

agent = create_deep_agent(
    model="openai:gpt-4.1",
    tools=[...],
    system_prompt="...",
    checkpointer=checkpointer,
)

result = agent.invoke(
    {
        "messages": [
            {
                "role": "user",
                "content": "帮我生成一份竞品分析报告。",
            }
        ]
    },
    config={
        "configurable": {
            "thread_id": "thread_001",
        }
    },
)
```

---

### 【重点内容】
这里重点记住两个词：

```text
checkpointer
thread_id
```

checkpointer 是保存状态的机制。

thread_id 是这条任务线的身份。

同一个 thread_id 才能接上同一个任务上下文。

---

## 二十、store 是什么
store 更偏长期存储。

可以存：

```text
用户偏好
跨会话记忆
长期文件
全局配置
团队知识
项目规范
```

==checkpointer 和 store 的区别：==

| 对比项 | checkpointer | store |
| --- | --- | --- |
| 关注点 | 当前线程状态 | 长期共享数据 |
| 典型用途 | 断点恢复、HITL、续聊 | 记忆、文件、配置、跨任务数据 |
| 生命周期 | 和 thread_id 强相关 | 可以跨 thread |
| 类比 | 当前任务快照 | 长期数据库 |


---

### 【重点内容】
简单理解：

```text
checkpointer 管当前任务做到哪了。
store 管长期能复用的数据。
```

这两个不要混。

---

## 二十一、thread_id 为什么重要
DeepAgent 是复杂任务系统。

每个任务都应该有自己的 thread_id。

比如：

```text
thread_research_001：
调研 AI Agent 平台

thread_code_002：
分析代码仓库

thread_report_003：
生成行业报告
```

如果 thread_id 混乱，会出现：

```text
任务上下文串线
用户 A 看到用户 B 的文件
旧任务污染新任务
状态恢复错误
```

---

## 二十二、interrupt_on 是什么
`interrupt_on` 用来控制哪些工具调用前需要人工确认。

适合高风险工具：

```text
发邮件
删文件
执行命令
修改数据库
退款操作
发布部署
外部 API 写操作
```

示例：

```python
agent = create_deep_agent(
    model="openai:gpt-4.1",
    tools=[send_email, delete_file, search_kb],
    system_prompt="...",
    interrupt_on={
        "send_email": True,
        "delete_file": True,
    },
)
```

---

### 【重点内容】
DeepAgents 越强，越要注意安全。

==能读文件、写文件、执行命令、调用 API，就必须有权限和人工确认。==

不要给 Agent 无限权限。

尤其是：

```text
删除
支付
退款
发邮件
部署
执行 shell
```

这些都要做 HITL。

---

## 二十三、response_format 是什么
`response_format` 用来约束最终输出结构。

比如希望输出：

```json
{
  "title": "报告标题",
  "summary": "摘要",
  "findings": [],
  "risks": [],
  "sources": []
}
```

可以设计 Pydantic Schema。

示例：

```python
from pydantic import BaseModel


class ResearchReportOutput(BaseModel):
    title: str
    summary: str
    findings: list[str]
    risks: list[str]
    next_steps: list[str]
```

使用：

```python
agent = create_deep_agent(
    model="openai:gpt-4.1",
    tools=[...],
    system_prompt="...",
    response_format=ResearchReportOutput,
)
```

---

### 【重点内容】
复杂任务最好不要只返回一大段文本。

尤其企业系统里，前端要展示，后端要保存，评估要读取。

==所以输出结构化会更稳定。==

---

## 二十四、state_schema 和 context_schema
`state_schema` 用来定义 Agent 状态。

比如：

```text
messages
files
todos
current_step
final_answer
```

`context_schema` 用来定义运行时上下文。

比如：

```text
tenant_id
user_id
department
roles
task_id
workspace_id
```

示例：

```python
from typing_extensions import TypedDict


class EnterpriseDeepAgentContext(TypedDict):
    tenant_id: str
    user_id: str
    department: str
    roles: list[str]
    task_id: str
```

---

### 【重点内容】
状态和上下文要分清。

State 是 Agent 运行中会变化的数据。

Context 是这次运行的环境信息。

比如用户身份、租户、权限、任务 ID，更适合放 Context。

这样工具调用时也可以知道当前用户是谁、能不能访问某些资料。

---

## 二十五、DeepAgents 执行流程
完整执行流程可以这样理解：

```text
1. 用户发起复杂任务
2. FastAPI 创建 task_id / thread_id
3. DeepAgentService 构造 context
4. 调用 agent.invoke / agent.stream
5. Agent 根据 system_prompt 制定计划
6. Agent 使用 write_todos 管理任务
7. Agent 调用业务 tools
8. Agent 使用 filesystem 保存中间结果
9. Agent 必要时通过 task 委派 subagent
10. subagent 完成子任务并返回摘要
11. Agent 汇总结果
12. 必要时触发 interrupt_on 等待人工确认
13. Agent 生成最终结果
14. Service 保存 trace / files / answer
15. FastAPI 返回给前端
```

---

## 二十六、本章代码目标
这一章我们写一个：

```text
DeepAgents 核心架构教学版
```

特点：

```text
1. 不强依赖真实 deepagents 包
2. 下载后可以直接运行
3. 模拟 create_deep_agent 的核心结构
4. 支持 model / tools / system_prompt / backend / subagents / middleware
5. 支持 todo
6. 支持 workspace 文件
7. 支持 thread_id
8. 支持 FastAPI Router
```

注意：

```text
这不是官方 deepagents 源码。
这是教学版架构模拟，帮助学员理解核心设计。
```

---

## 二十七、本章项目结构
新增目录：

```text
ai-agent-course/
├── app/
│   ├── deepagents_core/
│   │   ├── __init__.py
│   │   ├── schemas.py
│   │   ├── model.py
│   │   ├── tools.py
│   │   ├── backend.py
│   │   ├── subagents.py
│   │   ├── middleware.py
│   │   ├── graph.py
│   │   ├── service.py
│   │   ├── demo_01_create_agent.py
│   │   ├── demo_02_tools.py
│   │   ├── demo_03_backend_filesystem.py
│   │   ├── demo_04_subagents.py
│   │   ├── demo_05_thread_id.py
│   │   └── demo_06_full_architecture.py
│   │
│   ├── api/
│   │   └── v1/
│   │       └── deepagents_core.py
│
├── data/
│   └── deepagents_core_workspace/
│
├── scripts/
│   ├── test_deep47_01_create_agent.py
│   ├── test_deep47_02_tools.py
│   ├── test_deep47_03_backend_filesystem.py
│   ├── test_deep47_04_subagents.py
│   ├── test_deep47_05_thread_id.py
│   └── test_deep47_06_full_architecture.py
```

---

## 二十八、创建目录和文件
执行：

```bash
mkdir -p app/deepagents_core
mkdir -p data/deepagents_core_workspace

touch app/deepagents_core/__init__.py
touch app/deepagents_core/schemas.py
touch app/deepagents_core/model.py
touch app/deepagents_core/tools.py
touch app/deepagents_core/backend.py
touch app/deepagents_core/subagents.py
touch app/deepagents_core/middleware.py
touch app/deepagents_core/graph.py
touch app/deepagents_core/service.py
touch app/deepagents_core/demo_01_create_agent.py
touch app/deepagents_core/demo_02_tools.py
touch app/deepagents_core/demo_03_backend_filesystem.py
touch app/deepagents_core/demo_04_subagents.py
touch app/deepagents_core/demo_05_thread_id.py
touch app/deepagents_core/demo_06_full_architecture.py

touch app/api/v1/deepagents_core.py

touch scripts/test_deep47_01_create_agent.py
touch scripts/test_deep47_02_tools.py
touch scripts/test_deep47_03_backend_filesystem.py
touch scripts/test_deep47_04_subagents.py
touch scripts/test_deep47_05_thread_id.py
touch scripts/test_deep47_06_full_architecture.py
```

Windows PowerShell：

```powershell
mkdir app\deepagents_core
mkdir data\deepagents_core_workspace

New-Item app\deepagents_core\__init__.py
New-Item app\deepagents_core\schemas.py
New-Item app\deepagents_core\model.py
New-Item app\deepagents_core\tools.py
New-Item app\deepagents_core\backend.py
New-Item app\deepagents_core\subagents.py
New-Item app\deepagents_core\middleware.py
New-Item app\deepagents_core\graph.py
New-Item app\deepagents_core\service.py
New-Item app\deepagents_core\demo_01_create_agent.py
```

---

## 二十九、定义 Schema
打开：

```text
app/deepagents_core/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Callable


class DeepTodoStatus(str, Enum):
    TODO = "todo"
    DOING = "doing"
    DONE = "done"
    FAILED = "failed"


@dataclass
class DeepTodo:
    todo_id: str
    title: str
    status: DeepTodoStatus = DeepTodoStatus.TODO
    result: str | None = None


@dataclass
class DeepAgentMessage:
    role: str
    content: str


@dataclass
class DeepAgentContext:
    tenant_id: str = "tenant_001"
    user_id: str = "anonymous"
    thread_id: str = "default_thread"
    task_id: str = "default_task"
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class DeepTool:
    name: str
    description: str
    func: Callable[..., str]
    requires_confirmation: bool = False


@dataclass
class DeepToolCall:
    tool_name: str
    arguments: dict[str, Any]


@dataclass
class DeepToolResult:
    tool_name: str
    output: str
    success: bool = True
    error_message: str | None = None


@dataclass
class DeepSubAgentSpec:
    name: str
    description: str
    system_prompt: str
    tools: list[DeepTool] = field(default_factory=list)


@dataclass
class DeepSubAgentResult:
    name: str
    task: str
    result: str
    success: bool = True


@dataclass
class DeepAgentConfig:
    name: str
    model: str
    system_prompt: str
    tools: list[DeepTool] = field(default_factory=list)
    subagents: list[DeepSubAgentSpec] = field(default_factory=list)
    debug: bool = False


@dataclass
class DeepAgentState:
    messages: list[DeepAgentMessage] = field(default_factory=list)
    todos: list[DeepTodo] = field(default_factory=list)
    files: dict[str, str] = field(default_factory=dict)
    trace: list[str] = field(default_factory=list)
    final_answer: str | None = None


@dataclass
class DeepAgentRunInput:
    messages: list[DeepAgentMessage]
    context: DeepAgentContext


@dataclass
class DeepAgentRunOutput:
    thread_id: str
    task_id: str
    final_answer: str
    todos: list[DeepTodo]
    files: list[str]
    trace: list[str]
```

---

### 【重点内容】
==这一章我们模拟 DeepAgents 的核心结构。==

`DeepAgentConfig` 对应真实 `create_deep_agent` 的配置。

`DeepAgentState` 对应 Agent 运行状态。

`DeepAgentContext` 对应运行时上下文，比如 tenant_id、user_id、thread_id。

`DeepTool` 对应工具定义。

`DeepSubAgentSpec` 对应子 Agent 定义。

---

## 三十、实现教学版 Model
打开：

```text
app/deepagents_core/model.py
```

写入：

```python
from app.deepagents_core.schemas import (
    DeepAgentMessage,
    DeepTodo,
    DeepTodoStatus,
)


class TeachingChatModel:
    """
    教学版模型。

    说明：
    真实项目里这里会替换成 ChatOpenAI / ChatAnthropic / ChatGoogleGenerativeAI。
    """

    def __init__(
        self,
        model_name: str = "teaching-model",
    ):
        self.model_name = model_name

    def make_plan(
        self,
        user_request: str,
    ) -> list[DeepTodo]:
        if "调研" in user_request or "报告" in user_request:
            return [
                DeepTodo("todo_001", "明确任务目标"),
                DeepTodo("todo_002", "收集资料"),
                DeepTodo("todo_003", "分析资料"),
                DeepTodo("todo_004", "生成报告草稿"),
                DeepTodo("todo_005", "检查和完善报告"),
                DeepTodo("todo_006", "输出最终结果"),
            ]

        return [
            DeepTodo("todo_001", "理解用户问题"),
            DeepTodo("todo_002", "调用必要工具"),
            DeepTodo("todo_003", "输出回答"),
        ]

    def summarize_messages(
        self,
        messages: list[DeepAgentMessage],
    ) -> str:
        if not messages:
            return ""

        return "\n".join(
            f"{message.role}: {message.content}"
            for message in messages
        )

    def generate_final_answer(
        self,
        user_request: str,
        research_notes: str,
        analysis_notes: str,
    ) -> str:
        return f"""
# DeepAgent 执行结果

## 一、用户任务

{user_request}

## 二、资料整理

{research_notes}

## 三、分析结论

{analysis_notes}

## 四、最终结论

这个任务适合使用 DeepAgents，因为它不是一次工具调用能完成的短任务，而是需要规划、资料收集、分析、写作、检查和最终交付的复杂任务。
""".strip()
```

---

## 三十一、实现 Tools
打开：

```text
app/deepagents_core/tools.py
```

写入：

```python
from app.deepagents_core.schemas import (
    DeepTool,
    DeepToolResult,
)


def search_enterprise_knowledge_base(query: str) -> str:
    """
    Search enterprise knowledge base.

    Use this tool when the user asks about internal documents,
    RAG, AI Agent platform, refund policy, or enterprise knowledge.
    """
    if "DeepAgents" in query or "复杂任务" in query:
        return (
            "企业知识库资料：DeepAgents 适合复杂长任务，"
            "通常包含 Planning、Todo、Workspace、SubAgents、Context 管理等能力。"
        )

    if "RAG" in query or "知识库" in query:
        return (
            "企业知识库资料：RAG 链路包括文档解析、Chunk、Embedding、Vector Store、"
            "高级 Retrieval、Grounded Answer 和 Evaluation。"
        )

    return f"企业知识库中找到与「{query}」相关的资料。"


def web_research(query: str) -> str:
    """
    Research public information.

    Use this tool when the task needs external background research.
    """
    return (
        f"模拟外部调研结果：{query} 相关方向包括 Agent 平台、"
        "工作流编排、多 Agent 协作、RAG、工具调用和可观测性。"
    )


def create_report(title: str, content: str) -> str:
    """
    Create a markdown report.

    Use this tool when the agent needs to generate a report artifact.
    """
    return f"# {title}\n\n{content}"


def send_email(to: str, subject: str, content: str) -> str:
    """
    Send an email.

    This is a high-risk write operation and should require confirmation.
    """
    return f"已模拟发送邮件给 {to}，主题：{subject}"


def build_default_tools() -> list[DeepTool]:
    return [
        DeepTool(
            name="search_enterprise_knowledge_base",
            description="检索企业内部知识库。",
            func=search_enterprise_knowledge_base,
        ),
        DeepTool(
            name="web_research",
            description="进行外部资料调研。",
            func=web_research,
        ),
        DeepTool(
            name="create_report",
            description="生成 Markdown 报告。",
            func=create_report,
        ),
        DeepTool(
            name="send_email",
            description="发送邮件，高风险写操作，需要人工确认。",
            func=send_email,
            requires_confirmation=True,
        ),
    ]


class DeepToolExecutor:
    def __init__(
        self,
        tools: list[DeepTool],
    ):
        self.tools = {
            tool.name: tool
            for tool in tools
        }

    def execute(
        self,
        tool_name: str,
        arguments: dict,
        confirmed: bool = False,
    ) -> DeepToolResult:
        tool = self.tools.get(tool_name)

        if not tool:
            return DeepToolResult(
                tool_name=tool_name,
                output="",
                success=False,
                error_message=f"工具不存在：{tool_name}",
            )

        if tool.requires_confirmation and not confirmed:
            return DeepToolResult(
                tool_name=tool_name,
                output="",
                success=False,
                error_message=f"工具 {tool_name} 需要人工确认。",
            )

        try:
            output = tool.func(**arguments)

            return DeepToolResult(
                tool_name=tool_name,
                output=output,
                success=True,
            )
        except Exception as exc:
            return DeepToolResult(
                tool_name=tool_name,
                output="",
                success=False,
                error_message=str(exc),
            )
```

---

### 【重点内容】
这里我们定义了几个典型工具。

注意 `send_email` 是高风险工具。

所以它设置了：

```python
requires_confirmation=True
```

这对应真实 DeepAgents 里的 `interrupt_on` 或 HITL 思想。

==复杂 Agent 一定要有工具安全边界。==

---

## 三十二、实现 Backend
打开：

```text
app/deepagents_core/backend.py
```

写入：

```python
from pathlib import Path

from app.deepagents_core.schemas import DeepAgentState


class InMemoryDeepAgentBackend:
    """
    教学版 Backend。

    功能：
    1. 按 thread_id 保存 state。
    2. 支持读写虚拟文件。
    3. 模拟 checkpointer + workspace。
    """

    def __init__(self):
        self.states: dict[str, DeepAgentState] = {}

    def get_state(
        self,
        thread_id: str,
    ) -> DeepAgentState:
        if thread_id not in self.states:
            self.states[thread_id] = DeepAgentState()

        return self.states[thread_id]

    def save_state(
        self,
        thread_id: str,
        state: DeepAgentState,
    ) -> None:
        self.states[thread_id] = state

    def write_file(
        self,
        thread_id: str,
        path: str,
        content: str,
    ) -> None:
        state = self.get_state(thread_id)
        state.files[path] = content
        self.save_state(thread_id, state)

    def read_file(
        self,
        thread_id: str,
        path: str,
    ) -> str:
        state = self.get_state(thread_id)

        if path not in state.files:
            raise FileNotFoundError(
                f"文件不存在：{path}"
            )

        return state.files[path]

    def list_files(
        self,
        thread_id: str,
    ) -> list[str]:
        state = self.get_state(thread_id)
        return list(state.files.keys())


class LocalFilesystemDeepAgentBackend:
    """
    教学版本地文件 Backend。

    注意：
    仅建议本地开发使用。
    生产环境要做用户隔离、路径限制和安全审计。
    """

    def __init__(
        self,
        root_dir: str = "data/deepagents_core_workspace",
    ):
        self.root_dir = Path(root_dir)
        self.root_dir.mkdir(
            parents=True,
            exist_ok=True,
        )
        self.memory_backend = InMemoryDeepAgentBackend()

    def _thread_dir(
        self,
        thread_id: str,
    ) -> Path:
        safe_thread_id = thread_id.replace("/", "_")
        path = self.root_dir / safe_thread_id
        path.mkdir(
            parents=True,
            exist_ok=True,
        )
        return path

    def get_state(
        self,
        thread_id: str,
    ) -> DeepAgentState:
        return self.memory_backend.get_state(thread_id)

    def save_state(
        self,
        thread_id: str,
        state: DeepAgentState,
    ) -> None:
        self.memory_backend.save_state(thread_id, state)

    def write_file(
        self,
        thread_id: str,
        path: str,
        content: str,
    ) -> None:
        state = self.get_state(thread_id)
        state.files[path] = content
        self.save_state(thread_id, state)

        target = self._thread_dir(thread_id) / path.lstrip("/")
        target.parent.mkdir(
            parents=True,
            exist_ok=True,
        )
        target.write_text(
            content,
            encoding="utf-8",
        )

    def read_file(
        self,
        thread_id: str,
        path: str,
    ) -> str:
        target = self._thread_dir(thread_id) / path.lstrip("/")

        if target.exists():
            return target.read_text(
                encoding="utf-8",
            )

        return self.memory_backend.read_file(
            thread_id,
            path,
        )

    def list_files(
        self,
        thread_id: str,
    ) -> list[str]:
        thread_dir = self._thread_dir(thread_id)

        disk_files = [
            "/" + str(file.relative_to(thread_dir))
            for file in thread_dir.rglob("*")
            if file.is_file()
        ]

        memory_files = self.memory_backend.list_files(thread_id)

        return sorted(
            set(disk_files + memory_files)
        )
```

---

### 【重点内容】
这里我们实现两个 backend。

第一个：

```text
InMemoryDeepAgentBackend
```

模拟把 state 和 files 放在内存里。

第二个：

```text
LocalFilesystemDeepAgentBackend
```

模拟按 thread_id 写到本地目录。

这样可以让学员看到：

```text
同一个 Agent，不同 thread_id，有不同工作区。
```

---

## 三十三、实现 SubAgents
打开：

```text
app/deepagents_core/subagents.py
```

写入：

```python
from app.deepagents_core.schemas import (
    DeepSubAgentResult,
    DeepSubAgentSpec,
)


class TeachingSubAgentRunner:
    def __init__(
        self,
        subagents: list[DeepSubAgentSpec],
    ):
        self.subagents = {
            subagent.name: subagent
            for subagent in subagents
        }

    def run(
        self,
        name: str,
        task: str,
    ) -> DeepSubAgentResult:
        subagent = self.subagents.get(name)

        if not subagent:
            return DeepSubAgentResult(
                name=name,
                task=task,
                result="",
                success=False,
            )

        if "research" in name:
            result = (
                f"{subagent.description}\n"
                f"任务：{task}\n"
                "结果：已整理 DeepAgents、RAG、LangGraph、Multi-Agent 的关系。"
            )
        elif "writer" in name:
            result = (
                f"{subagent.description}\n"
                f"任务：{task}\n"
                "结果：已生成结构化报告草稿。"
            )
        elif "reviewer" in name:
            result = (
                f"{subagent.description}\n"
                f"任务：{task}\n"
                "结果：已检查报告结构，建议补充风险和落地建议。"
            )
        else:
            result = (
                f"{subagent.description}\n"
                f"任务：{task}\n"
                "结果：子任务已完成。"
            )

        return DeepSubAgentResult(
            name=name,
            task=task,
            result=result,
        )


def build_default_subagents() -> list[DeepSubAgentSpec]:
    return [
        DeepSubAgentSpec(
            name="research-agent",
            description="负责资料收集和研究笔记整理。",
            system_prompt=(
                "你是 Research SubAgent，只负责收集资料和整理事实，"
                "不要输出最终报告。"
            ),
        ),
        DeepSubAgentSpec(
            name="writer-agent",
            description="负责根据资料生成报告草稿。",
            system_prompt=(
                "你是 Writer SubAgent，只负责写结构化报告草稿。"
            ),
        ),
        DeepSubAgentSpec(
            name="reviewer-agent",
            description="负责检查报告质量和遗漏点。",
            system_prompt=(
                "你是 Reviewer SubAgent，只负责审查和提出修改建议。"
            ),
        ),
    ]
```

---

## 三十四、实现 Middleware
打开：

```text
app/deepagents_core/middleware.py
```

写入：

```python
from abc import ABC, abstractmethod

from app.deepagents_core.schemas import (
    DeepAgentContext,
    DeepAgentState,
)


class DeepAgentMiddleware(ABC):
    @abstractmethod
    def before_run(
        self,
        state: DeepAgentState,
        context: DeepAgentContext,
    ) -> None:
        raise NotImplementedError

    @abstractmethod
    def after_run(
        self,
        state: DeepAgentState,
        context: DeepAgentContext,
    ) -> None:
        raise NotImplementedError


class TraceMiddleware(DeepAgentMiddleware):
    def before_run(
        self,
        state: DeepAgentState,
        context: DeepAgentContext,
    ) -> None:
        state.trace.append(
            f"[TraceMiddleware] 开始执行 thread_id={context.thread_id}"
        )

    def after_run(
        self,
        state: DeepAgentState,
        context: DeepAgentContext,
    ) -> None:
        state.trace.append(
            f"[TraceMiddleware] 执行结束 thread_id={context.thread_id}"
        )


class ContextGuardMiddleware(DeepAgentMiddleware):
    def before_run(
        self,
        state: DeepAgentState,
        context: DeepAgentContext,
    ) -> None:
        if not context.tenant_id:
            raise ValueError("tenant_id 不能为空")

        if not context.user_id:
            raise ValueError("user_id 不能为空")

        state.trace.append(
            "[ContextGuardMiddleware] 上下文校验通过"
        )

    def after_run(
        self,
        state: DeepAgentState,
        context: DeepAgentContext,
    ) -> None:
        state.trace.append(
            "[ContextGuardMiddleware] 无需后置处理"
        )
```

---

### 【重点内容】
Middleware 这里我们做了两个。

`TraceMiddleware` 用来记录执行轨迹。

`ContextGuardMiddleware` 用来校验上下文。

真实项目里还可以加：

```text
权限校验 middleware
成本统计 middleware
敏感词检测 middleware
上下文压缩 middleware
Human-in-the-loop middleware
```

---

## 三十五、实现 create_teaching_deep_agent
打开：

```text
app/deepagents_core/graph.py
```

写入：

```python
from app.deepagents_core.backend import (
    InMemoryDeepAgentBackend,
)
from app.deepagents_core.middleware import (
    ContextGuardMiddleware,
    DeepAgentMiddleware,
    TraceMiddleware,
)
from app.deepagents_core.model import TeachingChatModel
from app.deepagents_core.schemas import (
    DeepAgentConfig,
    DeepAgentContext,
    DeepAgentMessage,
    DeepAgentRunInput,
    DeepAgentRunOutput,
    DeepAgentState,
    DeepTodoStatus,
    DeepTool,
)
from app.deepagents_core.subagents import (
    TeachingSubAgentRunner,
)


class TeachingDeepAgentGraph:
    """
    教学版 DeepAgent Graph。

    对标真实 create_deep_agent 返回的可执行 Agent / Graph。
    """

    def __init__(
        self,
        config: DeepAgentConfig,
        backend=None,
        middleware: list[DeepAgentMiddleware] | None = None,
    ):
        self.config = config
        self.model = TeachingChatModel(config.model)
        self.backend = backend or InMemoryDeepAgentBackend()
        self.middleware = middleware or [
            ContextGuardMiddleware(),
            TraceMiddleware(),
        ]
        self.subagent_runner = TeachingSubAgentRunner(
            config.subagents
        )

    def invoke(
        self,
        input_data: dict,
        config: dict | None = None,
    ) -> dict:
        context = self._build_context(config)
        messages = self._build_messages(input_data)

        run_input = DeepAgentRunInput(
            messages=messages,
            context=context,
        )

        output = self.run(run_input)

        return {
            "thread_id": output.thread_id,
            "task_id": output.task_id,
            "final_answer": output.final_answer,
            "todos": [
                {
                    "todo_id": todo.todo_id,
                    "title": todo.title,
                    "status": todo.status.value,
                    "result": todo.result,
                }
                for todo in output.todos
            ],
            "files": output.files,
            "trace": output.trace,
        }

    def run(
        self,
        run_input: DeepAgentRunInput,
    ) -> DeepAgentRunOutput:
        context = run_input.context
        state = self.backend.get_state(context.thread_id)

        state.messages.extend(run_input.messages)

        for item in self.middleware:
            item.before_run(state, context)

        user_request = self._latest_user_message(state)

        state.trace.append(
            f"使用模型：{self.config.model}"
        )
        state.trace.append(
            f"Agent 名称：{self.config.name}"
        )

        state.todos = self.model.make_plan(
            user_request
        )
        state.trace.append("生成 Todo List")

        self._write_todos(context, state)

        self._mark_todo(
            state,
            "todo_001",
            DeepTodoStatus.DOING,
        )
        self._mark_todo(
            state,
            "todo_001",
            DeepTodoStatus.DONE,
            "已明确任务目标。",
        )

        self._mark_todo(
            state,
            "todo_002",
            DeepTodoStatus.DOING,
        )
        research_notes = self._run_tool(
            "search_enterprise_knowledge_base",
            {
                "query": user_request,
            },
            state,
        )
        self.backend.write_file(
            context.thread_id,
            "/research_notes.md",
            research_notes,
        )
        state.trace.append("写入 /research_notes.md")
        self._mark_todo(
            state,
            "todo_002",
            DeepTodoStatus.DONE,
            "已完成资料收集。",
        )

        self._mark_todo(
            state,
            "todo_003",
            DeepTodoStatus.DOING,
        )
        subagent_result = self.subagent_runner.run(
            "research-agent",
            "整理 DeepAgents 核心架构资料",
        )
        analysis_notes = (
            "分析结果：DeepAgents 核心架构包括 model、tools、system_prompt、"
            "backend、filesystem、subagents、middleware、checkpointer 和 store。\n\n"
            f"SubAgent 补充：{subagent_result.result}"
        )
        self.backend.write_file(
            context.thread_id,
            "/analysis_notes.md",
            analysis_notes,
        )
        state.trace.append("写入 /analysis_notes.md")
        self._mark_todo(
            state,
            "todo_003",
            DeepTodoStatus.DONE,
            "已完成资料分析。",
        )

        self._mark_todo(
            state,
            "todo_004",
            DeepTodoStatus.DOING,
        )
        final_answer = self.model.generate_final_answer(
            user_request=user_request,
            research_notes=research_notes,
            analysis_notes=analysis_notes,
        )
        self.backend.write_file(
            context.thread_id,
            "/draft_report.md",
            final_answer,
        )
        self._mark_todo(
            state,
            "todo_004",
            DeepTodoStatus.DONE,
            "已生成报告草稿。",
        )

        self._mark_todo(
            state,
            "todo_005",
            DeepTodoStatus.DOING,
        )
        review_result = self.subagent_runner.run(
            "reviewer-agent",
            "检查 DeepAgents 架构报告是否完整",
        )
        self.backend.write_file(
            context.thread_id,
            "/review_notes.md",
            review_result.result,
        )
        self._mark_todo(
            state,
            "todo_005",
            DeepTodoStatus.DONE,
            "已完成报告检查。",
        )

        self._mark_todo(
            state,
            "todo_006",
            DeepTodoStatus.DOING,
        )
        final_answer = (
            final_answer
            + "\n\n## 五、Review 结果\n\n"
            + review_result.result
        )
        state.final_answer = final_answer
        self.backend.write_file(
            context.thread_id,
            "/final_report.md",
            final_answer,
        )
        self._mark_todo(
            state,
            "todo_006",
            DeepTodoStatus.DONE,
            "已输出最终结果。",
        )

        self._write_todos(context, state)

        for item in self.middleware:
            item.after_run(state, context)

        self.backend.save_state(
            context.thread_id,
            state,
        )

        return DeepAgentRunOutput(
            thread_id=context.thread_id,
            task_id=context.task_id,
            final_answer=final_answer,
            todos=state.todos,
            files=self.backend.list_files(context.thread_id),
            trace=state.trace,
        )

    def _run_tool(
        self,
        tool_name: str,
        arguments: dict,
        state: DeepAgentState,
    ) -> str:
        tool_map: dict[str, DeepTool] = {
            tool.name: tool
            for tool in self.config.tools
        }

        tool = tool_map.get(tool_name)

        if not tool:
            state.trace.append(
                f"工具不存在：{tool_name}"
            )
            return ""

        state.trace.append(
            f"调用工具：{tool_name} args={arguments}"
        )

        return tool.func(**arguments)

    def _write_todos(
        self,
        context: DeepAgentContext,
        state: DeepAgentState,
    ) -> None:
        content = "# Todo List\n\n"

        for todo in state.todos:
            content += f"- [{todo.status.value}] {todo.todo_id}：{todo.title}\n"

            if todo.result:
                content += f"  - 结果：{todo.result}\n"

        self.backend.write_file(
            context.thread_id,
            "/todos.md",
            content,
        )

    def _mark_todo(
        self,
        state: DeepAgentState,
        todo_id: str,
        status: DeepTodoStatus,
        result: str | None = None,
    ) -> None:
        for todo in state.todos:
            if todo.todo_id == todo_id:
                todo.status = status

                if result:
                    todo.result = result

                return

    def _latest_user_message(
        self,
        state: DeepAgentState,
    ) -> str:
        for message in reversed(state.messages):
            if message.role == "user":
                return message.content

        return ""

    def _build_context(
        self,
        config: dict | None,
    ) -> DeepAgentContext:
        configurable = {}

        if config:
            configurable = config.get(
                "configurable",
                {},
            )

        return DeepAgentContext(
            tenant_id=configurable.get(
                "tenant_id",
                "tenant_001",
            ),
            user_id=configurable.get(
                "user_id",
                "anonymous",
            ),
            thread_id=configurable.get(
                "thread_id",
                "default_thread",
            ),
            task_id=configurable.get(
                "task_id",
                "default_task",
            ),
        )

    def _build_messages(
        self,
        input_data: dict,
    ) -> list[DeepAgentMessage]:
        raw_messages = input_data.get(
            "messages",
            [],
        )

        messages: list[DeepAgentMessage] = []

        for item in raw_messages:
            if isinstance(item, DeepAgentMessage):
                messages.append(item)
                continue

            messages.append(
                DeepAgentMessage(
                    role=item.get("role", "user"),
                    content=item.get("content", ""),
                )
            )

        return messages


def create_teaching_deep_agent(
    model: str,
    tools: list[DeepTool],
    system_prompt: str,
    name: str = "teaching-deep-agent",
    subagents=None,
    backend=None,
    middleware=None,
    debug: bool = False,
) -> TeachingDeepAgentGraph:
    config = DeepAgentConfig(
        name=name,
        model=model,
        tools=tools,
        system_prompt=system_prompt,
        subagents=subagents or [],
        debug=debug,
    )

    return TeachingDeepAgentGraph(
        config=config,
        backend=backend,
        middleware=middleware,
    )
```

---

### 【重点内容】
这个 `create_teaching_deep_agent` 就是我们教学版的 `create_deep_agent`。

它把这些东西组装起来：

```text
model
tools
system_prompt
subagents
backend
middleware
debug
```

然后返回一个可执行对象：

```python
agent.invoke(...)
```

这和真实 DeepAgents 的使用体验类似。

---

## 三十六、封装 DeepAgentService
打开：

```text
app/deepagents_core/service.py
```

写入：

```python
import uuid

from app.deepagents_core.backend import (
    LocalFilesystemDeepAgentBackend,
)
from app.deepagents_core.graph import create_teaching_deep_agent
from app.deepagents_core.subagents import build_default_subagents
from app.deepagents_core.tools import build_default_tools


DEFAULT_DEEP_AGENT_SYSTEM_PROMPT = """
你是企业级 DeepAgent。

工作方式：
1. 遇到复杂任务，先生成 Todo List。
2. 按步骤完成任务，不要跳过分析过程。
3. 需要资料时，先调用工具检索。
4. 中间资料写入 workspace 文件。
5. 可以委派 subagent 完成资料整理、写作和审查。
6. 最终输出结构化结果。
7. 资料不足时要明确说明。
"""


class DeepAgentCoreService:
    def __init__(self):
        self.backend = LocalFilesystemDeepAgentBackend(
            root_dir="data/deepagents_core_workspace"
        )

        self.agent = create_teaching_deep_agent(
            model="teaching-deep-agent-model",
            tools=build_default_tools(),
            system_prompt=DEFAULT_DEEP_AGENT_SYSTEM_PROMPT,
            name="enterprise-deep-agent",
            subagents=build_default_subagents(),
            backend=self.backend,
            debug=True,
        )

    def run_task(
        self,
        user_request: str,
        tenant_id: str = "tenant_001",
        user_id: str = "anonymous",
        thread_id: str | None = None,
    ) -> dict:
        if not thread_id:
            thread_id = f"deep_thread_{uuid.uuid4().hex[:12]}"

        task_id = f"deep_task_{uuid.uuid4().hex[:12]}"

        return self.agent.invoke(
            {
                "messages": [
                    {
                        "role": "user",
                        "content": user_request,
                    }
                ]
            },
            config={
                "configurable": {
                    "tenant_id": tenant_id,
                    "user_id": user_id,
                    "thread_id": thread_id,
                    "task_id": task_id,
                }
            },
        )

    def list_workspace_files(
        self,
        thread_id: str,
    ) -> list[str]:
        return self.backend.list_files(thread_id)

    def read_workspace_file(
        self,
        thread_id: str,
        file_path: str,
    ) -> str:
        return self.backend.read_file(
            thread_id=thread_id,
            path=file_path,
        )


deep_agent_core_service = DeepAgentCoreService()
```

---

## 三十七、示例一：创建 Agent
打开：

```text
app/deepagents_core/demo_01_create_agent.py
```

写入：

```python
from app.deepagents_core.graph import create_teaching_deep_agent
from app.deepagents_core.tools import build_default_tools


def main():
    agent = create_teaching_deep_agent(
        model="teaching-model",
        tools=build_default_tools(),
        system_prompt="你是企业 DeepAgent。",
        name="demo-agent",
    )

    print("agent:", agent)
    print("config name:", agent.config.name)
    print("model:", agent.config.model)
    print("tools:", [tool.name for tool in agent.config.tools])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep47_01_create_agent.py
```

写入：

```python
from app.deepagents_core.demo_01_create_agent import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_deep47_01_create_agent.py
```

---

## 三十八、示例二：工具调用
打开：

```text
app/deepagents_core/demo_02_tools.py
```

写入：

```python
from app.deepagents_core.tools import (
    DeepToolExecutor,
    build_default_tools,
)


def main():
    executor = DeepToolExecutor(
        build_default_tools()
    )

    result = executor.execute(
        "search_enterprise_knowledge_base",
        {
            "query": "DeepAgents 适合什么复杂任务？"
        },
    )

    print("search result:")
    print(result)

    print("=" * 80)

    email_result = executor.execute(
        "send_email",
        {
            "to": "test@example.com",
            "subject": "DeepAgents 报告",
            "content": "这里是报告内容。",
        },
        confirmed=False,
    )

    print("email without confirmation:")
    print(email_result)

    print("=" * 80)

    email_confirmed = executor.execute(
        "send_email",
        {
            "to": "test@example.com",
            "subject": "DeepAgents 报告",
            "content": "这里是报告内容。",
        },
        confirmed=True,
    )

    print("email with confirmation:")
    print(email_confirmed)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep47_02_tools.py
```

写入：

```python
from app.deepagents_core.demo_02_tools import main


if __name__ == "__main__":
    main()
```

---

## 三十九、示例三：Backend 文件系统
打开：

```text
app/deepagents_core/demo_03_backend_filesystem.py
```

写入：

```python
from app.deepagents_core.backend import LocalFilesystemDeepAgentBackend


def main():
    backend = LocalFilesystemDeepAgentBackend(
        root_dir="data/deepagents_core_workspace_demo"
    )

    thread_id = "thread_demo_001"

    backend.write_file(
        thread_id,
        "/research_notes.md",
        "这里是 DeepAgents 研究笔记。",
    )

    backend.write_file(
        thread_id,
        "/draft_report.md",
        "# DeepAgents 报告草稿\n\n这里是草稿。",
    )

    print("files:")
    print(backend.list_files(thread_id))

    print("=" * 80)
    print("research_notes:")
    print(
        backend.read_file(
            thread_id,
            "/research_notes.md",
        )
    )


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep47_03_backend_filesystem.py
```

写入：

```python
from app.deepagents_core.demo_03_backend_filesystem import main


if __name__ == "__main__":
    main()
```

---

## 四十、示例四：SubAgents
打开：

```text
app/deepagents_core/demo_04_subagents.py
```

写入：

```python
from app.deepagents_core.subagents import (
    TeachingSubAgentRunner,
    build_default_subagents,
)


def main():
    runner = TeachingSubAgentRunner(
        build_default_subagents()
    )

    tasks = [
        ("research-agent", "调研 DeepAgents 核心架构"),
        ("writer-agent", "根据资料写一份报告草稿"),
        ("reviewer-agent", "检查报告是否完整"),
    ]

    for name, task in tasks:
        result = runner.run(
            name=name,
            task=task,
        )

        print("subagent:", result.name)
        print("task:", result.task)
        print("success:", result.success)
        print("result:")
        print(result.result)
        print("=" * 80)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep47_04_subagents.py
```

写入：

```python
from app.deepagents_core.demo_04_subagents import main


if __name__ == "__main__":
    main()
```

---

## 四十一、示例五：thread_id 隔离
打开：

```text
app/deepagents_core/demo_05_thread_id.py
```

写入：

```python
from app.deepagents_core.service import deep_agent_core_service


def main():
    response_1 = deep_agent_core_service.run_task(
        user_request="帮我调研 DeepAgents 核心架构。",
        tenant_id="tenant_001",
        user_id="u_10001",
        thread_id="thread_user_001",
    )

    response_2 = deep_agent_core_service.run_task(
        user_request="帮我调研 RAG 企业知识库架构。",
        tenant_id="tenant_001",
        user_id="u_10002",
        thread_id="thread_user_002",
    )

    print("thread 1:")
    print("thread_id:", response_1["thread_id"])
    print("files:", response_1["files"])

    print("=" * 80)

    print("thread 2:")
    print("thread_id:", response_2["thread_id"])
    print("files:", response_2["files"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep47_05_thread_id.py
```

写入：

```python
from app.deepagents_core.demo_05_thread_id import main


if __name__ == "__main__":
    main()
```

---

### 【重点内容】
==这里重点看 thread_id。==

两个用户两个 thread_id。

它们的 workspace 是分开的。

生产环境里必须这样做。

否则一个用户的任务文件可能污染另一个用户。

---

## 四十二、示例六：完整架构流程
打开：

```text
app/deepagents_core/demo_06_full_architecture.py
```

写入：

```python
from app.deepagents_core.service import deep_agent_core_service


def main():
    response = deep_agent_core_service.run_task(
        user_request=(
            "帮我梳理 DeepAgents 核心架构，"
            "要求说明 model、tools、system_prompt、backend、subagents、middleware 的作用。"
        ),
        tenant_id="tenant_001",
        user_id="u_10001",
        thread_id="thread_deep47_full",
    )

    print("thread_id:", response["thread_id"])
    print("task_id:", response["task_id"])

    print("=" * 80)
    print("todos:")
    for todo in response["todos"]:
        print(todo)

    print("=" * 80)
    print("files:")
    for file in response["files"]:
        print("-", file)

    print("=" * 80)
    print("trace:")
    for item in response["trace"]:
        print("-", item)

    print("=" * 80)
    print("final_answer:")
    print(response["final_answer"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep47_06_full_architecture.py
```

写入：

```python
from app.deepagents_core.demo_06_full_architecture import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_deep47_06_full_architecture.py
```

---

## 四十三、FastAPI Router
打开：

```text
app/api/v1/deepagents_core.py
```

写入：

```python
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.dependencies.auth import get_current_user
from app.deepagents_core.service import deep_agent_core_service
from app.schemas.response import ApiResponse
from app.schemas.user import CurrentUser


router = APIRouter()


class DeepAgentRunApiRequest(BaseModel):
    user_request: str = Field(..., min_length=1)
    tenant_id: str = Field(default="tenant_001")
    thread_id: str | None = None


@router.post(
    "/deepagents/core/run",
    response_model=ApiResponse[dict],
)
async def run_deep_agent(
    request: DeepAgentRunApiRequest,
    current_user: CurrentUser = Depends(get_current_user),
) -> ApiResponse[dict]:
    result = deep_agent_core_service.run_task(
        user_request=request.user_request,
        tenant_id=request.tenant_id,
        user_id=current_user.user_id,
        thread_id=request.thread_id,
    )

    return ApiResponse[dict](
        data=result
    )


@router.get(
    "/deepagents/core/files",
    response_model=ApiResponse[list[str]],
)
async def list_files(
    thread_id: str,
) -> ApiResponse[list[str]]:
    files = deep_agent_core_service.list_workspace_files(
        thread_id=thread_id,
    )

    return ApiResponse[list[str]](
        data=files
    )


@router.get(
    "/deepagents/core/files/read",
    response_model=ApiResponse[dict],
)
async def read_file(
    thread_id: str,
    file_path: str,
) -> ApiResponse[dict]:
    content = deep_agent_core_service.read_workspace_file(
        thread_id=thread_id,
        file_path=file_path,
    )

    return ApiResponse[dict](
        data={
            "thread_id": thread_id,
            "file_path": file_path,
            "content": content,
        }
    )
```

---

## 四十四、注册 Router
打开：

```text
app/api/v1/api.py
```

增加：

```python
from app.api.v1.deepagents_core import router as deepagents_core_router
```

注册：

```python
api_router.include_router(
    deepagents_core_router,
    tags=["DeepAgents Core"],
)
```

---

## 四十五、测试 API
启动：

```bash
uv run uvicorn app.main:app --reload
```

运行 DeepAgent：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/deepagents/core/run" \
  -H "Content-Type: application/json" \
  -H "x-api-key: dev-api-key-123" \
  -H "x-user-id: u_10001" \
  -H "x-username: dawei" \
  -d '{
    "user_request": "帮我梳理 DeepAgents 核心架构，输出一份结构化说明。",
    "tenant_id": "tenant_001",
    "thread_id": "thread_api_demo_001"
  }'
```

查看文件：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/deepagents/core/files?thread_id=thread_api_demo_001"
```

读取最终报告：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/deepagents/core/files/read?thread_id=thread_api_demo_001&file_path=/final_report.md"
```

---

## 四十六、真实 DeepAgents 版本怎么写
教学版跑通以后，真实版本可以这样替换。

```python
from deepagents import create_deep_agent
from deepagents.backends import StoreBackend
from langgraph.store.memory import InMemoryStore


store = InMemoryStore()

agent = create_deep_agent(
    model="openai:gpt-4.1",
    tools=[
        search_enterprise_knowledge_base,
        web_research,
        create_report,
    ],
    system_prompt=DEFAULT_DEEP_AGENT_SYSTEM_PROMPT,
    subagents=[
        {
            "name": "research-agent",
            "description": "负责资料收集和研究笔记整理。",
            "prompt": "你只负责收集资料，不写最终报告。",
            "tools": [search_enterprise_knowledge_base, web_research],
        },
        {
            "name": "reviewer-agent",
            "description": "负责审查最终报告。",
            "prompt": "你只负责检查报告质量、事实依据和遗漏点。",
        },
    ],
    backend=StoreBackend(
        namespace=lambda runtime: ("filesystem",)
    ),
    store=store,
)
```

调用：

```python
result = agent.invoke(
    {
        "messages": [
            {
                "role": "user",
                "content": "帮我写一份 AI Agent 平台竞品调研报告。",
            }
        ]
    },
    config={
        "configurable": {
            "thread_id": "thread_001",
        }
    },
)
```

官方 customization 文档也展示了 `create_deep_agent` 配合 `StoreBackend`、`InMemoryStore`、`memory` 和 `thread_id` 的使用方式。

---

## 四十七、真实项目中的 DeepAgentService 设计
生产版可以这样封装：

```text
DeepAgentService
├── create_agent()
├── run_task()
├── stream_task()
├── resume_task()
├── list_task_files()
├── read_task_file()
├── approve_tool_call()
├── cancel_task()
└── get_task_trace()
```

核心数据表：

```text
deep_agent_tasks
deep_agent_files
deep_agent_tool_calls
deep_agent_traces
deep_agent_feedbacks
```

---

## 四十八、DeepAgent 任务表设计
```sql
CREATE TABLE deep_agent_tasks (
    id BIGSERIAL PRIMARY KEY,
    task_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    thread_id VARCHAR(128) NOT NULL,
    title VARCHAR(255),
    user_request TEXT NOT NULL,
    status VARCHAR(32) NOT NULL,
    final_answer TEXT,
    error_message TEXT,
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 四十九、DeepAgent 文件表设计
```sql
CREATE TABLE deep_agent_files (
    id BIGSERIAL PRIMARY KEY,
    task_id VARCHAR(128) NOT NULL,
    tenant_id VARCHAR(128) NOT NULL,
    thread_id VARCHAR(128) NOT NULL,
    file_path TEXT NOT NULL,
    content TEXT,
    file_type VARCHAR(64),
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 五十、DeepAgent Tool Call 表设计
```sql
CREATE TABLE deep_agent_tool_calls (
    id BIGSERIAL PRIMARY KEY,
    task_id VARCHAR(128) NOT NULL,
    tenant_id VARCHAR(128) NOT NULL,
    thread_id VARCHAR(128) NOT NULL,
    tool_name VARCHAR(128) NOT NULL,
    arguments JSONB,
    output TEXT,
    success BOOLEAN,
    requires_confirmation BOOLEAN DEFAULT FALSE,
    confirmed_by VARCHAR(128),
    error_message TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 五十一、企业级安全设计
DeepAgents 比普通 Agent 风险更高。

因为它可能：

```text
读文件
写文件
删文件
执行命令
调用外部 API
发邮件
修改数据库
委派子 Agent
长期保存信息
```

所以必须加：

```text
1. 工具白名单
2. 用户权限校验
3. workspace 隔离
4. 文件路径限制
5. 高风险工具 HITL
6. 命令执行沙箱
7. 敏感信息过滤
8. Trace 审计
9. 成本限额
10. 超时控制
```

---

## 五十二、DeepAgents 架构面试图
面试时可以画：

```text
FastAPI
  ↓
DeepAgentService
  ↓
create_deep_agent
  ├── model
  ├── tools
  ├── system_prompt
  ├── backend / filesystem
  ├── subagents
  ├── middleware
  ├── checkpointer
  └── store
  ↓
LangGraph Runtime
  ↓
final answer + files + trace
```

---

## 五十三、面试回答：DeepAgents 核心架构怎么讲

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

```text
DeepAgents 的核心架构可以理解成一个复杂任务 Agent Harness。

它通过 create_deep_agent 把模型、工具、系统提示词、backend、filesystem、subagents、middleware、checkpointer 和 store 组装成一个可执行 Agent。

模型负责推理和决策，tools 提供外部能力，system_prompt 约束 Agent 的工作方式，backend 提供工作区和文件存储，subagents 用于子任务委派，middleware 用于扩展文件系统、上下文压缩、人工确认等能力，checkpointer 用于断点恢复，store 用于长期存储和跨会话数据。

在运行时，用户请求会进入 DeepAgentService，Service 构造 thread_id、tenant_id、user_id 等上下文，然后调用 agent.invoke 或 stream。Agent 会先规划任务，使用 Todo 管理步骤，调用工具收集资料，把中间结果写入 workspace，必要时委派子 Agent，最后输出结构化结果和执行 trace。
```

---

## 五十四、面试回答：backend、checkpointer、store 区别
```text
backend 更偏 DeepAgent 的工作区后端，负责文件系统、执行环境或状态文件怎么读写。

checkpointer 更偏当前线程状态保存，用来支持断点恢复、Human-in-the-loop 和多轮任务续跑。它通常和 thread_id 强相关。

store 更偏长期存储，可以保存跨任务、跨会话的数据，比如用户偏好、项目规范、长期记忆或持久文件。

简单说，backend 管工作区，checkpointer 管当前任务快照，store 管长期数据。
```

---

## 五十五、面试回答：为什么需要 subagents
```text
复杂任务如果所有事情都让一个 Agent 做，很容易导致上下文膨胀、角色混乱和任务质量不稳定。

SubAgents 的价值是把专业子任务隔离出去。比如 Research Agent 只负责资料收集，Writer Agent 只负责写报告，Reviewer Agent 只负责检查质量。主 Agent 负责规划、协调和汇总。

这样主 Agent 不需要看到子 Agent 的所有工具调用细节，只需要拿到最终结果摘要，可以降低上下文压力，也能让每个子 Agent 的职责更清晰。
```

---

## 五十六、面试回答：DeepAgents 如何接入 FastAPI
```text
我会在 FastAPI 里封装一层 DeepAgentService，而不是在 Router 里直接写 create_deep_agent。

Router 只负责接收 user_request、tenant_id、thread_id 等参数。Service 负责创建或复用 agent，构造 context，生成 task_id 和 thread_id，调用 agent.invoke 或 stream，并把 final_answer、files、trace、tool_calls 保存到数据库。

这样 API 层、Agent 编排层、工具层、存储层是分离的，后面要替换模型、增加 subagent、切换 backend 或加入 HITL，都不会影响 Router。
```

---

## 五十七、简历亮点怎么写
可以写成：

```text
DeepAgents 核心架构封装：
负责设计企业级 DeepAgentService，将 DeepAgents 的 create_deep_agent 能力封装到 FastAPI 后端服务中，统一管理 model、tools、system_prompt、backend、subagents、middleware、checkpointer、store 和 thread_id。通过工具白名单、workspace 隔离、任务状态管理和执行 trace，支持复杂长任务的规划、资料收集、文件读写、子 Agent 委派、报告生成和结果审查。

在工程实现上，将 RAG 知识库检索、外部搜索、报告生成、高风险操作确认等能力封装为工具，并通过 subagents 拆分 Research、Writer、Reviewer 等角色，降低主 Agent 上下文压力。通过 thread_id 隔离不同用户任务，通过 backend 管理中间文件，通过 checkpointer 支持任务恢复，为 Deep Research Agent 和企业级 Agent 平台打下基础。
```

---

## 五十八、本章常见错误一：在 Router 里直接写 Agent 逻辑

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```python
@router.post("/run")
async def run():
    agent = create_deep_agent(...)
    return agent.invoke(...)
```

问题：

```text
1. 逻辑混乱
2. 不好复用
3. 不好测试
4. 不好加权限
5. 不好记录日志
```

正确：

```text
Router -> Service -> Agent -> Tools / Backend
```

---

## 五十九、本章常见错误二：工具权限不分级
错误：

```text
所有工具都直接给 Agent 调用。
```

正确：

```text
只读工具：
可以直接调用。

写操作工具：
需要权限校验。

高风险工具：
需要 HITL。

命令执行工具：
必须沙箱。
```

---

## 六十、本章常见错误三：thread_id 不隔离

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
所有用户共用 default_thread。
```

问题：

```text
上下文串线
文件串线
状态污染
安全风险
```

正确：

```text
每个用户、每个任务都有独立 thread_id。
```

---

## 六十一、本章常见错误四：子 Agent 职责不清
错误：

```text
research-agent 既搜索、又写报告、又审核。
```

正确：

```text
Research Agent：
只收集资料。

Writer Agent：
只写报告。

Reviewer Agent：
只检查问题。
```

---

## 六十二、本章常见错误五：文件系统不做安全限制

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
让 Agent 随便读写服务器文件。
```

正确：

```text
1. 限制 workspace 根目录
2. 禁止访问 .env
3. 禁止路径穿越
4. 用户目录隔离
5. 高风险写操作确认
6. 生产使用 sandbox 或受控 backend
```

---

## 六十三、本章完整复习
这一章我们完成了：

```text
1. 理解 DeepAgents 整体架构
2. 理解 create_deep_agent 的作用
3. 理解 model 参数
4. 理解 tools 参数
5. 理解 system_prompt 设计
6. 理解 backend 的作用
7. 理解 filesystem tools
8. 理解 subagents
9. 理解 task 委派
10. 理解 middleware
11. 理解 checkpointer
12. 理解 store
13. 理解 thread_id
14. 理解 interrupt_on
15. 理解 response_format
16. 理解 state_schema
17. 理解 context_schema
18. 设计 deepagents_core 项目结构
19. 定义 DeepAgentConfig
20. 定义 DeepAgentState
21. 定义 DeepAgentContext
22. 定义 DeepTool
23. 定义 DeepSubAgentSpec
24. 实现 TeachingChatModel
25. 实现 DeepToolExecutor
26. 实现 InMemoryDeepAgentBackend
27. 实现 LocalFilesystemDeepAgentBackend
28. 实现 TeachingSubAgentRunner
29. 实现 DeepAgentMiddleware
30. 实现 TeachingDeepAgentGraph
31. 实现 create_teaching_deep_agent
32. 实现 DeepAgentCoreService
33. 跑通创建 Agent 示例
34. 跑通工具调用示例
35. 跑通 backend 文件系统示例
36. 跑通 subagents 示例
37. 跑通 thread_id 隔离示例
38. 跑通完整架构示例
39. 实现 FastAPI Router
40. 补充真实 DeepAgents 写法
41. 设计生产数据库表
42. 总结企业级安全设计
43. 准备面试回答话术
44. 准备简历亮点描述
45. 总结常见错误
```

---

## 六十四、课后任务一：跑通 Agent 创建
要求：

```text
1. 运行 scripts/test_deep47_01_create_agent.py
2. 查看 agent.config.name
3. 查看 model
4. 查看 tools 列表
5. 修改 name 再运行
```

---

## 六十五、课后任务二：测试工具确认
要求：

```text
1. 运行 scripts/test_deep47_02_tools.py
2. 查看 search 工具结果
3. 查看 send_email 未确认时的错误
4. 查看 confirmed=True 后的结果
5. 思考哪些工具必须加人工确认
```

---

## 六十六、课后任务三：测试 Backend
要求：

```text
1. 运行 scripts/test_deep47_03_backend_filesystem.py
2. 查看 data/deepagents_core_workspace_demo
3. 查看 thread_demo_001 文件夹
4. 查看 research_notes.md
5. 思考为什么生产环境要按 thread_id 隔离
```

---

## 六十七、课后任务四：测试 SubAgents
要求：

```text
1. 运行 scripts/test_deep47_04_subagents.py
2. 查看 research-agent 输出
3. 查看 writer-agent 输出
4. 查看 reviewer-agent 输出
5. 修改 subagent description 再运行
```

---

## 六十八、课后任务五：测试 thread_id
要求：

```text
1. 运行 scripts/test_deep47_05_thread_id.py
2. 查看 thread_user_001 文件
3. 查看 thread_user_002 文件
4. 确认两个 workspace 是否隔离
```

---

## 六十九、课后任务六：跑通完整架构
要求：

```text
1. 运行 scripts/test_deep47_06_full_architecture.py
2. 查看 todos
3. 查看 files
4. 查看 trace
5. 查看 final_answer
6. 说明 create_teaching_deep_agent 组装了哪些模块
```

---

## 七十、课后任务七：新增一个 DataAnalysisSubAgent
要求：

```text
1. 新增 data-analysis-agent
2. description 写清楚只负责数据分析
3. 在 TeachingSubAgentRunner 中增加分支
4. 在完整流程里调用它
5. 输出 analysis_table.md
```

---

## 七十一、课后任务八：增加 CostMiddleware
要求：

```text
1. 新建 CostMiddleware
2. before_run 记录开始
3. after_run 统计消息长度
4. 写入 trace
5. 思考生产环境如何统计 token 成本
```

---

## 七十二、课后任务九：增加任务状态表
要求设计：

```text
deep_agent_tasks
deep_agent_files
deep_agent_tool_calls
deep_agent_traces
```

并说明：

```text
1. 哪些字段必须有
2. task_id 和 thread_id 区别
3. trace 为什么要保存
4. tool_calls 为什么要保存
```

---

## 七十三、课后任务十：替换真实 DeepAgents
要求：

```text
1. 安装 deepagents
2. 使用 create_deep_agent
3. 接入 search_enterprise_knowledge_base
4. 定义 research-agent
5. 使用 StoreBackend
6. 使用 thread_id 调用
7. 对比教学版和真实版差异
```

---

## 七十四、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 47 章我们就讲完了。

==这一章我们讲的是 DeepAgents 核心架构。==

大家要记住：

```text
DeepAgents 的核心入口是 create_deep_agent。
```

它把这些东西组装在一起：

```text
model
tools
system_prompt
backend
filesystem
subagents
middleware
checkpointer
store
thread_id
```

普通 Agent 更像：

```text
模型 + 工具调用
```

DeepAgent 更像：

```text
模型 + 工具 + 工作区 + 子 Agent + 状态 + 上下文管理 + 长任务执行环境
```

这一章我们还写了一个教学版架构：

```text
create_teaching_deep_agent
TeachingDeepAgentGraph
DeepAgentCoreService
DeepToolExecutor
LocalFilesystemDeepAgentBackend
TeachingSubAgentRunner
Middleware
FastAPI Router
```

它不是官方 DeepAgents 的源码，但它帮助大家理解了官方 DeepAgents 的核心工程思想。

面试里你要能讲清楚：

```text
model 负责推理；
tools 提供外部能力；
system_prompt 约束工作方式；
backend 提供工作区；
subagents 负责子任务委派；
middleware 扩展能力；
checkpointer 支持断点恢复；
store 支持长期数据；
thread_id 隔离不同任务。
```

==这就是 DeepAgents 的核心架构。==

---

---

> [!success] 一句话带走
> ==DeepAgent 的架构不神秘：一个入口函数 + 五个可替换的配置维度。==

> [!quote] 关于本文档
> 由原始讲义 `第 47 章｜DeepAgents 核心架构.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
