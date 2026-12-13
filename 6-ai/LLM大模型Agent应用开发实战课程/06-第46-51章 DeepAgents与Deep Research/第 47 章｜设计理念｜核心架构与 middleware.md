---
title: "第 47 章｜设计理念｜核心架构与 middleware"
chapter: "47"
type: concept-note
created: 2026-12-01
status: 已整理
tags: [course/llm-agent, deepagents, 设计理念, middleware]
related: [[DeepAgents 设计理念｜总览]]
source: 第 47 章｜DeepAgents 核心架构-obisidian.md
---

> [!info] 本系列定位
> 讲义用 74 节把 `create_deep_agent` 的参数逐个列了一遍。本篇只讲**这些参数为什么要这样分层**，以及最容易混淆的四类存储。

# 第 47 章｜设计理念｜核心架构与 middleware

> [!abstract] 一句话
> ==create_deep_agent 不是「一个 Agent 类」，而是一张装配好的图 + 一串按固定顺序排列的中间件==。能力不在节点里，在 middleware 里。

## D1｜为什么返回的是「已编译的 graph」，不是一个 Agent 对象

> [!question] 为什么官方不直接给个 `DeepAgent` 类？
> **约束**：长任务天然需要可暂停、可恢复、可观测、可插人工；这些是**图运行时**的能力，不是对象方法能优雅提供的。
> **候选**：① 封装一个类，内部自己维护 while 循环 ② 编译成 LangGraph graph。
> **选择**：②。`create_deep_agent(...)` 返回 `CompiledStateGraph`，于是 checkpoint、流式、`interrupt()`、自定义节点、把整张图当别人的 subagent 都能直接用。
> **代价**：调试时要理解图状态与节点名，而不是单步跟一个类。
> **失效边界**：只想做一次性短调用时，这套图的装配成本不划算。
>
> [!tip] 一句话
> 因为要能「停机、存档、续跑」，所以必须是图，不能是个 while 循环。

## D2｜为什么能力放在 middleware，而不是硬编码进循环

> [!question] 规划、文件、子代理、摘要为什么都是 middleware？
> **约束**：这些逻辑都要**在每次模型调用前/后、或每次工具调用时自动生效**，而且必须能单独关掉、替换、叠加顺序调整。
> **候选**：① 写死在主循环里 ② 做成可插拔的中间件栈。
> **选择**：②。标准栈按固定顺序执行：

| 顺序 | 中间件 | 加进来的东西 |
|---|---|---|
| 1 | `TodoListMiddleware` | `write_todos` / `read_todos` + 何时使用的提示 |
| 2 | `FilesystemMiddleware` | `ls` / `read_file` / `write_file` / `edit_file` / `glob` / `grep`，以及大工具结果自动卸载 |
| 3 | `SubAgentMiddleware` | `task` 工具与子代理调度 |
| 4 | `SummarizationMiddleware` | 超过模型相关阈值时压缩旧消息 |
| 5 | `AnthropicPromptCachingMiddleware` | 仅 Anthropic 模型自动启用 |
| 6 | `PatchToolCallsMiddleware` | 修复历史里悬空/取消的工具调用 |

按参数条件追加：`memory` → `MemoryMiddleware`；`skills` → `SkillsMiddleware`；`interrupt_on` → `HumanInTheLoopMiddleware`；`permissions` → 文件系统 ACL（放最后，好让它看见所有工具调用）。自定义 `middleware=[...]` 插在标准栈之后、尾部之前。

> [!warning] 顺序是有语义的
> 中间件是「谁包着谁」：如果 HITL 跑在限流之前，用户批准完还要干等限流；如果缓存跑在 HITL 之前，缓存的是审批前的提示。加自定义中间件时先问一句：**它应该包住谁，又该被谁包住**。
>
> **代价**：顺序敏感、并发下 hooks 里不能改 `self`（子代理与并行工具调用会共享实例，产生竞态）——要改状态就返回 dict，交给 LangGraph reducer。

> [!tip] 一句话
> 中间件是「不管模型怎么决定都一定会发生」的那部分逻辑。

**判据（这条最值钱）**：

| 该写成什么 | 判断依据 |
|---|---|
| **Tool** | 模型需要知道「有这个东西」，由模型决定何时调用 |
| **Middleware** | 每轮/每次调用都要发生，模型甚至不该意识到（日志、脱敏、限流、审计、输出校验） |

## D3｜backend / checkpointer / store / thread_id 到底谁管什么

> [!question] 四个都像「存东西」，为什么会同时存在？
> **约束**：长任务里至少有四类不同的持久化需求，生命周期和作用域完全不同。
> **选择**：按作用域分开，不要互相替代。

| 概念 | 存什么 | 作用域 | 典型用途 |
|---|---|---|---|
| `backend`（Filesystem / Store 等） | Agent 的**工作区文件**：草稿、中间产物、大工具结果 | 一次任务 / 可配置 | 卸载上下文、跨步复用中间结果 |
| `checkpointer` | **图状态快照**：messages、todo、执行到哪个节点 | 一个 thread 内 | 崩溃恢复、中断续跑 |
| `store` | **长期记忆 / 跨线程数据** | 跨 thread、跨会话 | `AGENTS.md`、用户偏好、长期知识 |
| `thread_id` | 不是存储，是**会话隔离键** | 标识一次会话 | 多用户/多任务不串数据 |

> **代价**：`FilesystemBackend` 落本地就要处理路径越权与多租户隔离；`StoreBackend` 要配好 namespace，否则不同用户互相读到文件。
> **失效边界**：默认文件在图状态里（短期），别误以为它天然跨会话——想跨会话必须显式接 `store` 并开启长期记忆。
>
> [!tip] 一句话
> 工作区是桌面，checkpoint 是书签，store 是档案柜，thread_id 是门牌号。

## D4｜为什么 subagents 与 tools 分开声明

> [!question] 子代理不也是「调一下拿结果」吗？
> **约束**：工具是**一次函数返回**，调用完上下文仍留在主 Agent；子代理是**一段独立的多轮推理**，有自己的窗口、提示和工具集。
> **选择**：分开声明，让委派成为一个显式的架构决策，而不是悄悄多一个函数。
> **代价**：委派有启动与协调成本；子代理一多，模型在「该派哪个」上会失准。
> **失效边界**：需要共享大量中间状态、或必须强一致叙事的任务，不适合拆。
>
> [!tip] 一句话
> 工具是「帮我查个数」，子代理是「这块你全权负责，别把过程告诉我」。详见 [[第 49 章｜设计理念｜Sub-Agent 与上下文隔离]]。

## D5｜为什么默认系统提示必须「啰嗦」

> [!question] 提示词不是越精炼越好吗？
> **约束**：harness 的能力靠**协议**生效——什么时候写 todo、什么时候落盘、什么时候委派、引用怎么编号，模型不遵守协议，中间件就白装。
> **选择**：DeepAgents 沿用 Claude Code 风格的长系统提示，把这些行为约定写清楚；`TodoListMiddleware` 等还会追加自己的使用说明。
> **代价**：常驻占用上下文预算；这也是 Skills 要用「渐进披露」把低频 know-how 移出去的原因。
> **失效边界**：小模型对长协议遵守度差，此时要么换模型，要么砍能力。
>
> [!tip] 一句话
> 中间件是机关，系统提示是说明书；没说明书，模型会绕着机关走。

## 与讲义教学版代码的差异

| 讲义里 | 官方机制 |
|---|---|
| 自己写 `create_teaching_deep_agent` 装配类 | `create_deep_agent` 直接返回编译好的 graph |
| 自己写 `TodoStatus` / `DeepTodoStatus` 枚举 | `TodoListMiddleware` 注入 `write_todos` |
| 自己写 `Backend` 类模拟文件读写 | `FilesystemMiddleware` / `StoreBackend` |
| 手写 `def estimate_tokens` 按字符估算 | 中间件按模型相关阈值触发卸载与摘要 |

> [!success] 带走什么
> 别把第 47 章记成「参数清单」。它是**一个装配决策**：用图解决可恢复性，用中间件解决「能力可插拔与顺序」，用四类存储解决「不同作用域的持久化」。

返回 [[DeepAgents 设计理念｜总览]] ｜ 上一章 [[第 46 章｜设计理念｜为什么需要 DeepAgents]] ｜ 下一章 [[第 48 章｜设计理念｜Planning 与 Todo]]
