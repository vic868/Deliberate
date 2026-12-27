---
title: Agent Loop 底层机制与实例化
tags:
  - ai-agent
  - agent-loop
  - create-agent
created: 2026-12-27
source: "Agent 核心认知框架 —— 从 ReAct 到自我反思的进化之路.pptx P3–P5"
course: L2 阶段 / 8-重塑智能体思维 · 2.AI Agent 系统核心 Agent Loop
---

# Agent Loop 底层机制与实例化

> [!tldr] 一句话（PPT P4）
> ==Agent Loop 是支撑 Agent 自主使用工具、动态调整策略的底层运行时核心：它把单次「输入 → 输出」变成「推理 → 行动 → 观察 → 再推理」的多轮闭环，直到任务完成或触发终止条件。==

> [!tip] 通俗解释
> 普通模型像「答一题交一卷」，Agent Loop 像「开着任务清单反复干活」：想一步、做一步、看结果、改下一步，直到办完或到点收工。

返回 [[00-AI Agent 知识点总览]] · 下一篇 [[10-ReAct 论文与核心原理]]

---

## 一、底层机制：Agent Loop 如何工作（PPT P4）

> 传统的 LLM 只能做单次输入 → 输出的静态推理。为了打破这种局限，Agent Loop 赋予了大模型调用工具的能力，使其进入一个**推理 → 行动 → 观察 → 再推理**的多轮闭环。这个闭环会不断循环，直到任务完成或触发终止条件。

```mermaid
flowchart TD
    G["Goal · 目标输入"] --> R["Reason / Plan<br/>推理 · 规划"]
    R --> A["Act · 工具执行"]
    A --> O["Observe · 获取结果"]
    O --> U["Update Context<br/>把观察写回上下文"]
    U --> C{"满足终止条件？"}
    C -->|未满足，回到推理开始下一轮| R
    C -->|满足| D["Task Done<br/>完成 · 输出最终答案"]
    A -.->|报错 Error| E["回退或澄清"]
```

**循环的本质**（PPT P4 配图原话）：不断推进状态——`Reason → Act → Observe` 交替，==观察写回上下文==。

| 环节 | 课件含义 | 大白话 |
|---|---|---|
| Goal | 目标输入 | 要办什么事 |
| Reason / Plan | 推理、规划、决定行动 | 想下一步 |
| Act | 调用并执行工具 | 动手 |
| Observe | 工具返回结果 | 看效果 |
| Update Context | 把观察写回上下文 | 记进记事本，供下一轮用 |
| 终止条件 | Task Done / Error 回退或澄清 | 办完了收工，出错了退回或问清楚 |

> [!tip] 通俗解释
> 关键不在「循环」，而在**观察必须写回上下文**——不写回去，下一轮就等于失忆，又从头瞎猜。

---

## 二、Agent Loop 实例化：`create_agent`（PPT P5）

> `create_agent` 是 Agent Loop 理念最具体的落地。开发者只需传入大模型和工具，它就会自动为你实例化一个会自主循环的 Agent。==大模型负责想，工具负责做，系统自动完成观察并判断是否继续。==

```mermaid
flowchart TD
    U["用户提问"] --> M["构造 messages"]
    M --> L["调用 LLM"]
    L --> Q{"message.tool_calls<br/>是否存在？"}
    Q -->|存在| T["逐个执行工具函数"]
    T --> B["把 tool 结果追加回 messages"]
    B --> M
    Q -->|不存在| F["返回 content<br/>作为最终答案"]
    NOTE["每转一圈，messages 被改写一次<br/>要不要再转，看 tool_calls"]
```

| 要素 | 对应职责 | 关联笔记 |
|---|---|---|
| 大模型 | 负责想（Reason / Plan） | [[01-Agent 定义与核心组成]] |
| 工具 | 负责做（Act） | [[06-Function Calling 深度解析]] |
| `messages` | 承载上下文，每转一圈改写一次 | [[03-企业级 AI 架构方法论]] 记忆治理 |
| `tool_calls` | 判断是否继续循环的唯一开关 | [[06-Function Calling 深度解析]] §六 |
| 系统运行时 | 自动完成观察并判断是否继续 | [[03-企业级 AI 架构方法论]] Harness 运行时 |

> [!tip] 通俗解释
> `create_agent` 把「循环骨架」封装好了：你只管给大脑和手，它自动盯着 `tool_calls`——有就继续干活，没有就交最终答案。这正是 [[04-LangChain 构建 Agent 实战]] 里那台「装配工厂」背后真正在跑的东西。

---

## 三、与前后知识的定位

| 笔记 | 关系 |
|---|---|
| [[02-Workflow 与 Agent 的关系]] | Agent 的「模型在循环里选工具、做判断」，具体就是这个 Loop |
| [[05-Agent 范式演进 L1-L5]] | 对应 L4 Loop Engineering（先写怎么停，再写怎么跑） |
| [[10-ReAct 论文与核心原理]] / [[12-Plan-and-Execute 与混合策略]] / [[13-Thinking and Self-Reflection 与三模式对比]] | Loop 的三种经典实例化认知模式 |
