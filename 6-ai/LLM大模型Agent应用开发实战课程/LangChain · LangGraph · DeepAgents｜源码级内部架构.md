---
title: "LangChain · LangGraph · DeepAgents｜源码级内部架构"
type: source-map
created: 2026-12-01
status: 已整理
tags: [course/llm-agent, langchain, langgraph, deepagents, 源码, 架构]
---

> [!info] 版本口径
> 基于 2026-12-01 GitHub `main` 分支核对：`langchain`（1.4.x，`libs/langchain_v1`）、`langgraph`（1.x）、`deepagents`（0.7+）。
> ==行号会随版本漂移，按**函数名 / 类名 / 文件路径**定位更稳==。本页所有结论都可回到源码复核。

# LangChain · LangGraph · DeepAgents｜源码级内部架构

> [!abstract] 一句话
> ==三个包不是三个并列的 API，是同一条装配链的四个层==：`create_deep_agent` 只是**自动装配**，`create_agent` 只是**编译出一张图**，真正跑起来的是 LangGraph，真正发请求的是 `BaseChatModel` 的实现类。
> 只知道 API，等于只见过 Spring Boot 的注解，没读过自动配置类。

## 一、用 Java 类比先建立坐标

| 层 | 包 / 入口 | 干什么 | Java 类比 |
|---|---|---|---|
| 应用 | 你的代码 | `agent.invoke({"messages": ...})` | Controller 调 service |
| L1 | `deepagents` / `create_deep_agent` | 装配默认 middleware 栈、backend、profile，然后**委托** `create_agent` | Spring Boot starter：一堆 `@Bean` 自动配好 |
| L2 | `langchain` / `create_agent` | 按入参建 `StateGraph`、加节点与条件边、`compile()` | `FactoryBean` / `XxxTemplate`：产出可执行对象 |
| L3 | `langgraph` / `StateGraph`、`CompiledStateGraph` | channels、reducer、checkpoint、`Send`、`interrupt`、流式 | Servlet 容器 / JVM：真正执行与调度的引擎 |
| L4 | `langchain-core` + `partners/*` | `Runnable`、`BaseChatModel`、`BaseTool`、`messages` | JDK 标准接口 + JDBC 驱动（厂商实现） |

> [!warning] 读 LangChain 仓库最容易踩的坑
> **目录名和包名是反的**：`libs/langchain` 里装的是 `langchain-classic`（0.x 兼容壳），新版编排层在 ==`libs/langchain_v1`==，包名才叫 `langchain`。按目录名找源码会一头扎进旧世界。
> 另外 `libs/partners/*` 的 16 个 provider 包**只依赖 core**，各自独立发版——编排层升级不用等驱动，反之亦然。

## 二、四层装配图

```mermaid
flowchart TD
    U["你的代码 agent.invoke"] --> DA["L1 deepagents<br/>graph.py :: create_deep_agent<br/>组装 middleware + backend + profile"]
    DA -->|"委托 create_agent(...)"| LC["L2 langchain<br/>agents/factory.py :: create_agent<br/>建图并 compile"]
    LC -->|"返回 CompiledStateGraph"| LG["L3 langgraph<br/>StateGraph / CompiledStateGraph<br/>Pregel 调度 · channels · checkpoint"]
    LG --> CORE["L4 langchain-core + partners<br/>Runnable / BaseChatModel / BaseTool / messages"]
    CORE --> HTTP["ChatOpenAI / ChatAnthropic<br/>厂商 HTTP API"]
```

> [!tip] 一句话
> 上层都在**装配**，只有最底下那一层真正发了一次网络请求。

## 三、一次 `invoke` 的完整下钻栈

| # | 位置 | 发生的事 |
|---|---|---|
| 1 | `deepagents/graph.py` `create_deep_agent` | `resolve_model` 解析模型字符串；`backend = backend or StateBackend()`；拼 profile 提示与用户提示 |
| 2 | 同上 924~990 行 | 构造 `deepagent_middleware` 列表；`_apply_custom_middleware` 合并调用方 middleware（**按 `.name` 同名替换，新的插在 core 之后、tail 之前**） |
| 3 | 同上 1027 行 | `return create_agent(model, system_prompt=..., tools=..., middleware=deepagent_middleware, ...)` → ==DeepAgents 没有自己的运行时== |
| 4 | `langchain/agents/factory.py` `create_agent` | `init_chat_model` 把 `"openai:gpt-4o"` 变成实例；`ToolNode(tools)`；合并各 middleware 的 `state_schema` |
| 5 | 同上 1242 行 | `StateGraph(state_schema=..., input_schema=..., output_schema=..., context_schema=...)` |
| 6 | 同上 1614 / 1618 行 | `graph.add_node("model", RunnableCallable(...))`；有工具才 `graph.add_node("tools", tool_node)` |
| 7 | 同上 1718~1898 行 | 算出 `entry_node / loop_entry_node / loop_exit_node / exit_node` 四个位置，连 `before_*`（正序）与 `after_*`（倒序）洋葱边，再挂三条条件边 |
| 8 | 同上 1909 行 | `graph.compile(checkpointer, store, interrupt_before/after, cache, transformers).with_config({"recursion_limit": 9999})` |
| 9 | `langgraph` Pregel 运行时 | 按节点调度、用 reducer 合并 state、写 checkpoint、`Send` 并行分派工具、产出流式事件 |
| 10 | `BaseChatModel.invoke` | `model` 节点内真正调用 `ChatOpenAI` / `ChatAnthropic` → HTTP 请求 → `AIMessage` |

> [!note] 两个常被忽略的源码细节
> - `system_prompt` **不写进 state**：编译期转成 `SystemMessage`，仅在每次模型调用前临时前插到 messages；checkpoint 里翻不到它。
> - `recursion_limit=9999` 防的是图无限循环，**防不了烧钱**；长任务预算得靠自己的中间件管。

## 四、编译出来的那张图执行长什么样

```mermaid
flowchart LR
    S["START → before_agent"] --> BM["before_model → model"]
    BM --> AM["after_model<br/>条件边六步判断"]
    AM -->|"tool_calls 为空"| E["END → after_agent"]
    AM -->|"pending_tool_calls"| T["tools · ToolNode<br/>Send 并行分派"]
    T -->|"ToolMessage 回灌"| BM
```

`1.x` 源码里没有 `while`、没有 `AgentExecutor`，也没有可继承的 `BaseAgent` 类。`create_agent` 返回的是 `CompiledStateGraph`——==所谓「循环」是图上的一条回边==。

### 条件边 `model_to_tools`（factory.py:1997）的六步

| 顺序 | 判断 | 去向 |
|---|---|---|
| 1 | `state["jump_to"]` 有值（中间件写的临时改道） | 直接映射到 `model` / `tools` / `end` |
| 2 | 取不到 `AIMessage`（消息被清空） | END（防御分支） |
| 3 | `len(last_ai_message.tool_calls) == 0` | END（就是大家说的 "classic exit condition"） |
| 4 | 存在 `pending_tool_calls`（剔除已有 `ToolMessage` 回执、剔除结构化输出工具） | `Send("tools", [call])` 逐个并行分派 |
| 5 | 本轮已产出 `structured_response` | END |
| 6 | 有 tool_calls 但没有待执行调用 | **回到 model 再问一次**（"多跑一轮"的来源） |

> [!tip] 一句话
> 「模型不再调工具就停」只是六步里的第三步；最后那步「重问」才是很多线上诡异多一轮的答案。

## 五、状态对象：谁在管数据

| 状态 | 定义位置 | 关键点 |
|---|---|---|
| `AgentState` | `langchain/agents/middleware/types.py` | `messages`（`add_messages` reducer 追加）、`jump_to`（`EphemeralValue`，用完即清）、`structured_response` |
| `DeepAgentState` | `deepagents/graph.py` 文件头部 | **继承 `AgentState`**，把 messages 换成 `DeltaChannel(_messages_delta_reducer, snapshot_frequency=50)`，把 checkpoint 增长从 O(N²) 压到 O(N) |
| `files` / `todos` 等 | 各 middleware 的 `state_schema` | `factory.py::_resolve_schema` 把多个中间件的 schema 合并成一张 TypedDict |
| checkpoint | LangGraph `BaseCheckpointSaver` | 图状态快照，按 `thread_id` 隔离；编译期挂上去就自动生效 |
| `store` | `langgraph.store.base.BaseStore` | 跨 thread 长期记忆，与 checkpoint 作用域不同 |

> [!tip] 一句话
> `jump_to` 是一次性改道，`messages` 是常驻历史，两者用不同的 channel 类型分开——这处设计很值得读。

## 六、DeepAgents 到底"多做了什么"（源码实证）

`deepagents/graph.py` 924~1049 行的真实顺序：

1. `FilesystemMiddleware(backend=..., permissions=...)` —— 文件工具 + 大结果卸载 + ACL
2. 若有子代理 → `SubAgentMiddleware(...)` —— 提供 `task` 工具
3. `_ParentNotifierMiddleware()` → `create_summarization_middleware(...)` → `PatchToolCallsMiddleware()`
4. 可选：`AsyncSubAgentMiddleware` / profile 额外中间件 / `SkillsMiddleware` / prompt caching / `MemoryMiddleware` / `HumanInTheLoopMiddleware` / `UnsupportedContentMiddleware` / `ModelRefusalMiddleware`
5. `_apply_excluded_middleware` → `_apply_custom_middleware`（合并你的）→ 再校验一次
6. `return create_agent(..., state_schema=DeepAgentState).with_config({"recursion_limit": 9_999, "metadata": {...}})`

> [!important] 这就是全篇最关键的一行
> `deepagents` 里==没有任何自己的执行引擎==。它做的是「按约定拼好中间件列表 + 选好 backend + 拼好提示词」，然后把整包交给 `langchain.agents.create_agent`。
> `FilesystemMiddleware` 与 `SubAgentMiddleware` 被标为 `_REQUIRED_MIDDLEWARE`，不可排除，因为文件工具与 `task` 工具都靠它们注入。

## 七、源码索引（按这个顺序打开仓库）

| 想看懂什么 | 打开 |
|---|---|
| 四个稳定抽象 | `libs/core/langchain_core/runnables/base.py`、`language_models/chat_models.py`、`tools/base.py`、`messages/` |
| 图怎么执行 | `libs/langgraph/langgraph/graph/state.py`（`StateGraph`:132，`CompiledStateGraph`:1405）、`channels/`、`pregel/`、`types.py`（`Send` / `Command`） |
| 工具节点 | `libs/langgraph/langgraph/prebuilt/tool_node.py` (`ToolNode`) |
| 图怎么被编译出来 | `libs/langchain_v1/langchain/agents/factory.py`（`create_agent`、`_resolve_schema`、`model_to_tools`） |
| 中间件契约与内置件 | `libs/langchain_v1/langchain/agents/middleware/types.py`、`middleware/` 下 `summarization` / `human_in_the_loop` / `pii` 等 |
| 自动装配 | `libs/deepagents/deepagents/graph.py` |
| harness 能力实现 | `libs/deepagents/deepagents/middleware/`（filesystem / subagents / skills / memory / summarization / patch_tool_calls / `_blob_offload`） |
| 工作区落到哪 | `libs/deepagents/deepagents/backends/`（state / filesystem / store / sandbox / composite / local_shell / protocol） |
| 模型差异适配 | `libs/deepagents/deepagents/profiles/harness/harness_profiles.py` |

## 八、建议的读码顺序（自底向上，别从上往下）

1. **LangGraph `StateGraph`**：先搞懂 node / edge / channel / reducer / checkpoint，否则后面全是黑话。
2. **`factory.py` 的建图部分**（1242~1909）：看入参怎么变成节点和边，理解"入参决定拓扑"。
3. **`model_to_tools`（1997）**：把"Agent 循环"这个心智模型彻底换成"条件边路由"。
4. **middleware 类型与钩子**：`before_agent / before_model / wrap_model_call / after_model / wrap_tool_call / after_agent`，以及洋葱顺序。
5. **`deepagents/graph.py`**：此时再看，它只是一份装配清单，几十行就能读完。

> [!success] 调试验证（比读十篇博客管用）
> ```python
> from langchain.agents import create_agent
> from deepagents import create_deep_agent
> agent = create_deep_agent(model="openai:gpt-4o-mini", tools=[my_tool])
> print(type(agent).__name__)          # CompiledStateGraph
> print(agent.get_graph().draw_mermaid())   # 亲眼看节点与边
> for chunk in agent.stream({"messages": [...]}, stream_mode="updates"):
>     print(chunk)                     # 看每轮 state 怎么累加、jump_to 何时写入/清空
> ```
> 在 `wrap_model_call` 里打一行日志，洋葱顺序一次就记牢。

## 九、只看 API 最容易形成的五个误解

- **"DeepAgents 是另一套运行时"** → 它跑在 LangGraph 上，返回值是 `CompiledStateGraph`。
- **"`create_agent` 返回一个 Agent 对象"** → 返回编译好的图；1.x 没有 `BaseAgent` 可继承。
- **"Agent 循环是 while"** → 是条件边 + 回边；`recursion_limit` 是图的保护，不是 for 的次数。
- **"middleware 是拦截器列表，顺序无所谓"** → 是洋葱，`before_*` 正序、`after_*` 倒序，缓存放在审批前会缓存错内容。
- **"工具并行是框架开的线程池"** → 是 LangGraph 的 `Send("tools", [call])` 分派语义。

## 关联

- [[DeepAgents 架构分步拆解.drawio]]（8 页可编辑图：第 1 页简单流程，后续 7 页逐模块展开；同名 `.drawio.pdf` 为全页预览）
- [[DeepAgents 设计理念｜总览]]（理解层：为什么这样设计）
- [[第 47 章｜设计理念｜核心架构与 middleware]]（middleware 栈与四类存储）
- [[第 50 章｜设计理念｜Context 管理]]（卸载与摘要的设计约束）
- [[DeepAgents 设计理念｜对照实验]]（关掉某个机制，看它坏在哪）
