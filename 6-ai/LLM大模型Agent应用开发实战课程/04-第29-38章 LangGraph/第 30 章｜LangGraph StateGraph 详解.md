---
title: "专题｜LangGraph StateGraph 详解"
type: obsidian-note
created: 2026-11-25
updated: 2026-11-28
status: 整理完成
tags:
  - course/llm-agent
  - langgraph
  - stategraph
  - agent
  - 详解
---

# 专题｜LangGraph StateGraph 详解

> [!abstract] 这篇解决四个问题
> 1. `StateGraph` **是什么**、为什么 LangGraph 需要它？
> 2. 三件套 **State / Node / Edge** 各自干什么、怎么写？
> 3. 从最小图到**带工具循环的 Agent**，完整可复制的示例代码。
> 4. 它和课程 26 章的 `create_agent` 是什么关系、什么时候该下沉到它？

> [!note] 大白话（先记住这一句）
> ==`StateGraph` 就是一张「带共享记事本的工作流图」==：**节点干活、边决定下一步、State 是所有节点都能读写的那本记事本**。记事本会被一轮一轮地传下去，直到走向 `END`。
>
> 有 Java 经验的话：`StateGraph` ≈ 用代码画的 Flowable / Activiti 流程定义图，`compile()` ≈ 部署流程定义，`invoke()` ≈ 启动一个流程实例并跑到结束。

> [!info] 版本口径与来源
> - **LangGraph v1.2.24**（官方 Reference 当前 latest，2026-11-25）/ LangChain 1.3.x / Python 3.12+ / Pydantic v2。课程 26 章写的是 `LangGraph：1.2.x`，版本一致。
> - **课程原文**：第 21 章只在「架构原则四」处点名 `StateGraph`，第 26 章用的是高层 `create_agent`，并明确说「第 29 到 38 章属于 LangGraph 阶段」——==课程正文并没有展开 StateGraph 的 API==。
> - **本文主体**基于官方一手文档：Graph API overview、StateGraph Reference、compile Reference、Quickstart、Persistence、Interrupts、Agents。凡属官方补充而非讲义内容，均在对应处标注出处。
> - 本机 Python 环境未安装 `langgraph`，示例代码按官方文档原文摘录或最小改写，**未实跑验证**；`> [!warning]` 里单独列出环境相关提醒。

## 本篇导航

- [[#一、为什么需要 StateGraph｜先看边界]]
- [[#二、三件套｜State · Node · Edge]]
- [[#三、最小可运行示例｜逐行拆解]]
- [[#四、完整示例｜带工具循环的 Agent]]
- [[#五、compile｜从图纸到可执行]]
- [[#六、和 create_agent 的关系｜课程 26 章的接口]]
- [[#七、进阶三件套｜checkpointer · interrupt · stream]]
- [[#八、API 速查表]]
- [[#九、常见坑速查]]
- [[#十、速记卡与来源]]

---

# 一、为什么需要 StateGraph｜先看边界

## 1.1 课程原文的边界判断

[[第 21 章｜LangChain 核心架构-obisidian|第 21 章]]「架构原则四」给出了最简洁的分工：

```plain
普通 Chain 适合线性流程：
Prompt → Model → Parser

但是 Agent 经常不是线性的：
先判断意图 / 如果需要工具，调用工具 / 如果工具失败，重试
如果高风险，等待人工确认 / 如果信息不足，追问用户 / 如果完成，生成回答

这种流程更适合 LangGraph。
LangGraph 提供 StateGraph、节点、边、条件路由、checkpoint 等能力。
```

> 同一章还给了这句 ==边界口诀==：`线性 LLM 编排：LangChain Chain ｜ 复杂状态流转：LangGraph`（原文是两行，`｜` 为本文排版合并）。

> [!tip] 大白话
> Chain 是一条**直线传送带**，每一步只接上一步的输出；StateGraph 是一张**带回路和岔路的地铁图**，能回头、能分叉、能停站等人。

## 1.2 Chain 做不到的四件事

| 需求                               | LCEL 链（`prompt \| model \| parser`） | StateGraph                                  |
| -------------------------------- | ----------------------------------- | ------------------------------------------- |
| **循环**（调完工具再问模型，直到不需要工具）         | 做不到，链是单向的                           | 用 `add_edge("tool_node", "llm_call")` 连回去即可 |
| **条件分支**（有 tool_calls 走工具，没有就结束） | 只能靠分支 Runnable 硬凑                   | `add_conditional_edges` 原生支持                |
| **暂停 / 恢复**（高风险操作等人工确认）          | 没有状态可存                              | `interrupt()` + checkpointer                |
| **跨轮记忆 / 断点续跑**                  | 无状态，每次从零开始                          | 每个 super-step 存 checkpoint，按 `thread_id` 恢复 |

> [!important] 本节重点
> ==判断标准不是「这个 Agent 复不复杂」，而是「流程里有没有回路、分支、暂停、跨轮状态」==。只要出现其中一个，就该用 StateGraph（或基于它的 `create_agent`）。

## 1.3 Java 类比总表（多年 Java 经验可以直接套）

| LangGraph               | Java / 工作流里的对应物                                    | 一句话              |
| ----------------------- | -------------------------------------------------- | ---------------- |
| `State`（TypedDict）      | Flowable 的**流程变量表** / `Map<String,Object> context` | 全局共享的数据          |
| `Node`                  | **ServiceTask** / 一个 `@Service` 方法                 | 干活的一步            |
| `Edge`                  | **SequenceFlow**（顺序流）                              | 固定走向             |
| `add_conditional_edges` | **排他网关（XOR Gateway）**                              | 按条件选下一节点         |
| `START` / `END`         | 开始事件 / 结束事件                                        | 虚拟入口与出口          |
| `reducer`               | 变量写入时的**合并策略**（类似 upsert / `merge`）                | 决定重复写同一个 key 怎么办 |
| `compile()`             | **部署流程定义**（deploy）得到可执行定义                          | 图纸 → 可跑的对象       |
| `thread_id`             | `processInstanceId`                                | 一个会话 / 一个流程实例    |
| `checkpointer`          | 流程实例持久化表（`ACT_RU_*` / 历史表）                         | 存快照、可恢复          |
| `interrupt()`           | **UserTask 人工任务**                                  | 停下来等人审批          |
| `super-step`            | BPMN 的一轮 token 推进                                  | 一批节点同时跑完         |

> [!tip] 大白话
> 你写过工作流引擎的话，`StateGraph` 一点都不新；新的只有一点：==「下一节点去哪」可以由大模型说了算==（条件边里读 `AIMessage.tool_calls` 来路由）。

---

# 二、三件套｜State · Node · Edge

官方定义原文（Graph API overview）：

> Graphs are built from three parts: **State**（a shared snapshot）、**Nodes**（functions that read state, do work, and return updates）、**Edges**（fixed or conditional transitions）。
> In short: ==nodes do the work; edges decide what runs next.==

官方对 `StateGraph` 类的一句话定义（Reference v1.2.24）：

> A graph whose nodes communicate by reading and writing to a shared state. The signature of each node is ==`State -> Partial<State>`==.

```mermaid
flowchart LR
    S["State 共享记事本"] --> N1["Node A 干活"]
    S --> N2["Node B 干活"]
    N1 -->|"返回部分更新"| S
    N2 -->|"返回部分更新"| S
    E["Edge 决定下一步"] -.-> N1
    E -.-> N2
```

## 2.1 State：共享状态（==最核心==）

State 是一个 **schema**（声明有哪些字段），数据在节点之间流动。官方说法：状态存在 **channel（通道）** 里，==schema 的每个 key 就是一个 channel==，每个 channel 自带一个「怎么合并更新」的规则。

```python
from typing import Annotated
from typing_extensions import TypedDict
from langchain.messages import AnyMessage
from langgraph.graph.message import add_messages

class State(TypedDict):
    messages: Annotated[list[AnyMessage], add_messages]  # 追加消息，按 ID 更新
    llm_calls: int                                       # 覆盖式更新
```

| 定义方式 | 适用 | 官方态度 |
| --- | --- | --- |
| `TypedDict` | 绝大多数场景 | ==推荐==，性能最好；`create_agent` 的 state schema 必须是 TypedDict |
| `dataclass` | 需要字段默认值 | 支持 |
| Pydantic `BaseModel` | 需要运行时校验 | 支持，但更慢；`create_agent` **不支持** |

> [!tip] 大白话
> State 不是「返回值」，是**挂在墙上的白板**：每个节点只往上写自己那一块，谁都能看全貌；图跑完时白板的最终内容就是 `invoke()` 的返回值。

## 2.2 Reducer：状态怎么合并（==最容易踩坑==）

 reducer 是二元函数：`new_value = reducer(left=当前值, right=节点返回的更新值)`。

| 写法                                          | 合并行为                     | 典型用途            |
| ------------------------------------------- | ------------------------ | --------------- |
| **不写 reducer**（默认）                          | ==last-write-wins，直接覆盖== | 计数器、标志位、最终答案    |
| `Annotated[list[str], operator.add]`        | 列表追加                     | 简单累加（教学示例常用）    |
| `Annotated[list[AnyMessage], add_messages]` | 追加 + **按消息 ID 更新已有消息**   | ==聊天消息列表的正式做法== |

```python
import operator
from typing import Annotated
from typing_extensions import TypedDict

class State(TypedDict):
    foo: int                                        # 覆盖
    bar: Annotated[list[str], operator.add]          # 追加
    # 官方示例：{"foo":1,"bar":["hi"]} 收到 {"bar":["bye"]}
    #        → {"foo":1,"bar":["hi","bye"]}
```

> [!important] 本节重点（两条）
> 1. ==节点返回的是「部分更新（Partial\<State\>）」，不是完整 State==。Java 习惯会想「返回整个 DTO」，在这里只需 `return {"messages": [ai_msg]}`。
> 2. ==消息列表务必用 `add_messages`==。官方明说：普通 `operator.add` 只会追加，**不能按 ID 更新已有消息**，做 human-in-the-loop 编辑历史消息时会失效。

官方还提供了预置 `MessagesState`（自带 `messages` + `add_messages`）：

```python
from langgraph.graph import MessagesState

class State(MessagesState):
    documents: list[str]      # 在预置基础上加自己的字段
```

> [!warning] 一个官方示例内部的差异，别被绕进去
> Graph API 文档推荐 `add_messages`；Quickstart 的教学代码里手写了同名 `MessagesState` 并用 `operator.add`。==两者都是官方代码，但生产请用 `add_messages`==（原因见本节重点 2）。本文第四章的完整示例采用 `add_messages` 版本。

### 2.2 附｜语法补白：operator、Annotated 与 reducer 签名

> [!note] 为什么补这一节
> 上面两段代码里出现了 `Annotated[...]` 和 `operator.add`，课程只给用法、没讲语法。==看不懂这两个词，reducer 就只能靠背==。这一节把「它们是什么、框架怎么读走」讲透，全程用 Java 类比。

**① `operator`：把运算符包成函数的标准库**

一句话：`+`、`[]`、`>` 是语法、不是值，没法当参数传给别人；`operator` 把它们预先包成**函数对象**，`import operator` 即可，无需安装。

> [!tip] 大白话
> Java 里要把一个操作传给别人，得先包成 `BinaryOperator<Integer> sum = Integer::sum;` 或 `Comparator.comparing(User::getName)`。Python 函数本来就是一等对象，所以 `operator.add` 本身就是一个函数。

| 写法 | 等价 | 在哪见到 |
| --- | --- | --- |
| `operator.add(a, b)` | `a + b` | StateGraph 的 reducer |
| `operator.itemgetter("k")(d)` | `d["k"]` | LCEL `RunnableParallel` 从 dict 取值 |
| `operator.attrgetter("x")(o)` | `o.x` | `sorted(key=...)` |
| `operator.eq / lt / gt` | `==` · `<` · `>` | 比较函数 |
| `operator.and_ / or_ / not_` | `and` / `or` / `not` | 关键字不能当函数名，故带下划线 |

==同一个 `add`，行为由操作数类型决定==：`operator.add(1, 2)` → `3`，`operator.add(["hi"], ["bye"])` → `["hi", "bye"]`，`operator.add("a", "b")` → `"ab"`。这是运算符重载，==它完全不认识「消息」==，只是列表 `+` 恰好等于拼接，所以能当最简 reducer，也因此**做不了按 ID 更新**（见本节重点 2）。

**② `Annotated`：类型 + 一张便签**

> [!important] 一句话定性
> ==`Annotated` 不是类型、不是校验规则，而是「类型 + 贴在类型上的一张便签」==。前半段给类型检查器看，后半段给框架在运行时读；Python 自己完全不管它。

`messages: Annotated[list[AnyMessage], add_messages]` 三层拆解：

| 位置 | 内容 | 是什么 | 谁读它 |
| --- | --- | --- | --- |
| 冒号左边 | `messages` | 字段名，State 白板的一栏 | 节点 `return {"messages": ...}` |
| 第 1 个参数 | `list[AnyMessage]` | ==真正的类型==：消息列表（`AnyMessage` 是各类消息的联合类型） | mypy / IDE / Pydantic |
| 第 2 个参数 | `add_messages` | ==元数据==，一个活的函数对象 | 只有 LangGraph 读 |

> [!tip] Java 类比（最容易卡住的一点）
> 它 ≈ **字段上的注解 + 反射读取**（类似 `@JsonProperty` / `@Column`）：字段还是那个字段，注解供框架启动时扫描、改变处理策略。但 Java 注解参数只能是常量、枚举或 `Class`，得写 `@Reducer("addMessages")` 再去容器里查 Bean；==Python 直接把函数本身塞进方括号==，因为函数是一等对象，不需要注册表。所以 `Annotated[...]` 里那一段不是「泛型参数」，是「类型表达式 + 任意附加数据」。

标准库实跑证据（本机 Python 3.13.12；课程口径 3.12+ 行为一致）：

```python
t = State.__annotations__["messages"]
get_args(t)                                  # (list[str], <function add_messages ...>)
t.__metadata__                               # (<function add_messages ...>,)
get_type_hints(State)                        # {'messages': list[str], ...}  ← 便签被剥掉
get_type_hints(State, include_extras=True)   # 保留完整 Annotated[...]      ← 框架必须用这个
```

另外三条：==运行时零校验==（`{"messages": "我不是 list"}` 照样能构造，`TypedDict` 只是注解字典，要校验得用 Pydantic `BaseModel`）；元数据可以放字符串、dict、函数等任意对象；嵌套 `Annotated` 的元数据会**展平**成一层。

**③ 框架怎么读走便签（v1.2.24 源码链路）**

| 步骤 | 源码位置 | 做什么 |
| --- | --- | --- |
| 1 | `state.py` → `_get_channels()` 第 1829 行 | `get_type_hints(schema, include_extras=True)`，==保留便签== |
| 2 | `_get_channel()` 第 1863–1877 行 | 逐字段判定，都不匹配就回落 `LastValue(annotation)` |
| 3 | `_is_field_binop()` 第 1908–1926 行 | 检查 `callable(meta[-1])` 且 `signature()` 恰好 **2 个位置参数** → `BinaryOperatorAggregate(typ, meta[-1])` |
| 4 | 运行期 | 节点每次写入该字段，交给 reducer 做 `(旧值, 新值) -> 合并结果` |

> [!warning] 两个容易写错的源码细节
> 1. 取的是 ==`meta[-1]`（最后一个元数据），不是第一个==。若写 `Annotated[int, "备注", keep_max]`，reducer 必须放最后。
> 2. 签名不是两个位置参数时，**编译期**直接抛 `Invalid reducer signature. Expected (a, b) -> c. Got ...`，不会等到运行时。
>
> 源码还允许把 `BaseChannel` 实例或类直接放进元数据（`_is_field_channel()` 第 1880–1905 行），属进阶用法，2.2 的常规写法用不到。

> [!tip] 大白话
> ==`messages` 和 `llm_calls` 唯一的不同，就是前者多贴了一张便签==。同一份 State，框架读出两种通道：有便签 → `BinaryOperatorAggregate` 归并写；没便签 → `LastValue` 覆盖写（last-write-wins）。

**④ reducer 就是普通两参函数，可以自己写**

```python
import operator
from typing import Annotated, TypedDict
from langchain.messages import AnyMessage
from langgraph.graph.message import add_messages

def keep_max(old: int, new: int) -> int:          # 满足 (a, b) -> c 即可
    return max(old, new)

class State(TypedDict):
    messages:  Annotated[list[AnyMessage], add_messages]  # 追加 + 按 ID 更新
    logs:      Annotated[list[str], operator.add]          # 纯拼接
    score:     Annotated[int, keep_max]                    # 取最大值
    llm_calls: int                                        # 覆盖写
```

> [!info] 版本小注
> 上面用 `from typing import TypedDict`，Python 3.12+ 正确；2.1 / 2.2 正文里的 `from typing_extensions import TypedDict` 是为兼容旧版本，两者在 `Annotated` 上行为一致。

**⑤ 五个坑（对着查）**

| 坑 | 真相 |
| --- | --- |
| 以为 `Annotated` 会校验类型 | 不会。`TypedDict` 纯注解；要校验用 Pydantic `BaseModel` |
| 以为写 `list[...]` 就会自动追加 | 不会，没 reducer 就是覆盖，==每轮只剩最后一条消息==（见 [[#九、常见坑速查]]） |
| reducer 放错位置 | 框架只看 `meta[-1]`，必须放最后 |
| reducer 签名不对 | 编译期 `Invalid reducer signature`，要求恰好 2 个位置参数 |
| 自己写反射读不到便签 | `get_type_hints()` 默认剥掉 `Annotated`，必须 `include_extras=True` |

> [!important] 三句速记
> 1. ==`Annotated[T, x]` = T 是真类型，x 是便签==；Python 不看便签，框架看。
> 2. ==便签里放两参函数就是 reducer==，签名 `(旧值, 新值) -> 合并结果`，且放最后一位。
> 3. ==没便签覆盖写，有便签归并写==；`operator.add` 是最简 reducer，`add_messages` 是懂消息 ID 的正式 reducer。

> [!info] 口径与来源（2026-11-28 补充）
> - 本节 `operator` / `Annotated` 部分为**标准库实跑验证**（不依赖 `langgraph`）；LangGraph 读取链路为 **tag `1.2.24` 源码静态核对**：`https://github.com/langchain-ai/langgraph/blob/1.2.24/libs/langgraph/langgraph/graph/state.py`。
> - 本机仍未安装 `langgraph`，==运行时 Channel 行为未实跑==，文档开头的环境提醒依然适用。
> - 课程讲义未展开这两个语法；Python 标准库文档：`https://docs.python.org/3/library/typing.html#typing.Annotated` · `https://docs.python.org/3/library/operator.html`。

## 2.3 Node：干活的函数

```python
builder.add_node("llm_call", llm_call)   # 名字 + 函数
builder.add_node(my_node)                # 省略名字 → 用函数名做节点名
```

| 项 | 说明 |
| --- | --- |
| 签名 | `state -> Partial<State>`；也支持额外接收 `config: RunnableConfig`、`runtime: Runtime[Context]` |
| 同步 / 异步 | 都支持（`def` / `async def`） |
| 底层 | 官方说节点函数会被包装成 ==`RunnableLambda`==，因此自带 batching、async、tracing（见 [[#5.3 为什么 compile 之后才有 invoke]]） |
| 返回值 | 字典形式的**部分更新**，由各 channel 的 reducer 合并进 State |

> [!important] 幂等性（用了 checkpointer 就必须记住）
> 官方原文：checkpoint 只在 **super-step 边界**保存，不在节点函数中途保存。中断或重试后，==该节点会从函数第一行重新跑一遍==，`interrupt()` 之前的副作用会重复执行。设计节点时要幂等（幂等键 / upsert / 先读后写）。

> [!tip] 大白话
> 节点就是「拿白板看一眼 → 干点事 → 在白板上改几个字」，==不负责决定下一步去哪==（那是边的事）。

## 2.4 Edge：决定下一步

| 类型 | 写法 | 作用 |
| --- | --- | --- |
| 普通边 | `builder.add_edge(START, "node_a")` | 固定走；多起点时等**全部**起点完成 |
| 结束边 | `builder.add_edge("node_a", END)` | 到 `END` 就停 |
| 条件边 | `builder.add_conditional_edges("node_a", router, {"yes": "b", "no": END})` | 调用路由函数决定去向 |
| 条件入口 | `builder.add_conditional_edges(START, router)` | 一开始就跟据输入分流 |

`START` 是把用户输入送进图的**虚拟节点**，`END` 是终止标记，二者都不是真实函数（官方 Graph API overview）。

```python
from typing import Literal
from langgraph.graph import END

def should_continue(state) -> Literal["tool_node", END]:
    last = state["messages"][-1]
    return "tool_node" if last.tool_calls else END
```

> [!important] 本节重点
> - 路由函数可返回：**节点名 / `END` / 名字列表（并行扇出） / `Send` 对象（map-reduce）**。传了第三个参数（path_map）时，返回值先经过映射再变成节点名。
> - ==同一个节点不要同时挂静态边和条件边==（官方原话：Mixing them can run both paths），两条路会都跑。
> - 一个节点有多条出边时，这些目标节点在**下一个 super-step 并行执行**。

> [!tip] 大白话
> 边就是流程图上的箭头；条件边是「箭头末端装了个 if」，而这个 if 的判断依据常常就是大模型刚才有没有说「我要调工具」。

## 2.5 Super-step：图是怎么跑起来的

官方原文（Graph API overview， Pregel 风格消息传递）：

> - Nodes that run in parallel share one super-step.
> - Nodes that run in sequence use separate super-steps.
> - A node becomes active when it receives input on an incoming edge.
> - ==The run ends when every node is inactive and no messages remain in transit.==

```plain
super-step 1 : [llm_call]                     → 写出 AIMessage(tool_calls)
super-step 2 : [tool_node]                    → 写出 ToolMessage
super-step 3 : [llm_call]                     → 写出 AIMessage(最终答案)
super-step 4 : 条件边返回 END，无活跃节点     → 结束，返回完整 State
```

> [!tip] 大白话
> 一轮「super-step」像工作流引擎推一次 token：==同一轮里能并行的节点一起跑完、一起把更新合并进白板，然后才进入下一轮==。所以 State 在轮与轮之间是一致的，不会读到半更新状态。

> [!warning] 循环要有出口
> 条件边如果不返回 `END`，图会一直转。用 `config={"recursion_limit": N}` 限步数；课程 26 章提到过自定义 `AGENT_LIMITS`，官方 `create_agent` 默认给到 9999 步，生产环境应显式调低。

---

# 三、最小可运行示例｜逐行拆解

## 3.1 官方最小图（Graph API overview 原样摘录）

```python
from typing_extensions import TypedDict
from langgraph.graph import END, START, StateGraph

class State(TypedDict):
    text: str

def node_a(state: State):
    return {"text": state["text"] + "a"}       # 只返回要改的字段

graph = (
    StateGraph(State)                           # ① 声明状态图纸
    .add_node("node_a", node_a)                 # ② 加节点
    .add_edge(START, "node_a")                  # ③ 入口
    .add_edge("node_a", END)                    # ④ 出口
    .compile()                                  # ⑤ 编译成可执行
)

graph.invoke({"text": ""})
# {'text': 'a'}
```

| 行 | 在干什么 | 重点 |
| --- | --- | --- |
| `State(TypedDict)` | 声明白板只有 `text` 一个字段 | ==默认 reducer 是覆盖== |
| `return {"text": ...}` | **部分更新** | 不需要 `return state`，更不能返回整个对象 |
| `StateGraph(State)` | 拿到**构建器**（builder） | ==此时还不能 invoke== |
| `add_edge(START, ...)` | 指定第一个节点 | `START` 是虚拟节点 |
| `.compile()` | 得到 `CompiledStateGraph` | ==它实现了 Runnable 接口==，所以才有 `invoke` / `stream` |
| `graph.invoke({"text": ""})` | 传的**类型是 State 的初始值** | 与 [[第 20-28 章｜LangChain API 名词速查手册\|速查手册]] 的 invoke 专题一致：==链首/图入口决定传什么== |

> [!tip] 大白话
> 这 12 行就是全部骨架：**先画白板 → 摆上节点 → 连箭头 → 编译 → 喂一个初始值**。后面所有复杂 Agent 都只是在这张图上加节点和箭头。

## 3.2 五步套路模板（写任何图都照这个顺序）

| 步 | 动作 | 检查点 |
| --- | --- | --- |
| 1 | 定义 `State`（哪些字段、哪些要 reducer） | 消息字段必须 `add_messages` |
| 2 | 写节点函数（`state -> dict` 部分更新） | 幂等、无隐藏副作用 |
| 3 | `add_node` 注册节点 | 名字要和边里写的一致 |
| 4 | 连边：`START` → … → `END`，循环用条件边 | 别混用静态边 + 条件边 |
| 5 | `compile()` → `invoke()` / `stream()` | 需要记忆就传 `checkpointer` + `thread_id` |

---

# 四、完整示例｜带工具循环的 Agent

> [!abstract] 这一节是全文最该动手敲的部分
> 它把 [[第 25 章｜LangChain Tool-obisidian|第 25 章]] 手工写的「模型 → tool_calls → 执行工具 → 追加 ToolMessage → 再调模型」循环，==变成图里的三个节点 + 一条回边==。课程 26 章开头那段「第 25 章还是我们自己手动写循环」，说的正是被替代的东西。

## 4.1 完整代码（基于官方 Quickstart，改用 `add_messages`）

```python
# pip install -U langgraph langchain langchain-openai
from typing import Annotated, Literal
from typing_extensions import TypedDict

from langchain.messages import AnyMessage, HumanMessage, SystemMessage, ToolMessage
from langchain.tools import tool
from langchain.chat_models import init_chat_model
from langgraph.graph import END, START, StateGraph
from langgraph.graph.message import add_messages

# ① 工具 + 绑定工具后的模型
@tool
def add(a: int, b: int) -> int:
    """Add two integers."""
    return a + b

@tool
def multiply(a: int, b: int) -> int:
    """Multiply two integers."""
    return a * b

tools = [add, multiply]
tools_by_name = {t.name: t for t in tools}
model_with_tools = init_chat_model("gpt-4o-mini", temperature=0).bind_tools(tools)
# 换成你项目里的 DashScope / ChatOpenAI 兼容实例即可，bind_tools 用法不变

# ② State：消息追加 + 调用次数
class State(TypedDict):
    messages: Annotated[list[AnyMessage], add_messages]
    llm_calls: int

# ③ 节点一：问模型
def llm_call(state: State):
    reply = model_with_tools.invoke(
        [SystemMessage(content="你是一个算术助手，请按需调用工具。")]
        + state["messages"]
    )
    return {
        "messages": [reply],                       # 部分更新，交给 add_messages
        "llm_calls": state.get("llm_calls", 0) + 1,  # 覆盖式更新
    }

# ④ 节点二：执行工具
def tool_node(state: State):
    results = []
    for call in state["messages"][-1].tool_calls:
        observation = tools_by_name[call["name"]].invoke(call["args"])
        results.append(
            ToolMessage(content=str(observation), tool_call_id=call["id"])
        )
    return {"messages": results}                   # ToolMessage 也进消息列表

# ⑤ 条件边：还要不要继续
def should_continue(state: State) -> Literal["tool_node", END]:
    last = state["messages"][-1]
    return "tool_node" if last.tool_calls else END

# ⑥ 组装 + 编译
builder = StateGraph(State)
builder.add_node("llm_call", llm_call)
builder.add_node("tool_node", tool_node)

builder.add_edge(START, "llm_call")
builder.add_conditional_edges("llm_call", should_continue, ["tool_node", END])
builder.add_edge("tool_node", "llm_call")          # ★ 回边 = 循环就靠这一行

agent = builder.compile()

# ⑦ 运行
result = agent.invoke({"messages": [HumanMessage(content="3 加 4 等于几？")]})
for m in result["messages"]:
    m.pretty_print()
```

## 4.2 循环是怎么转起来的

```mermaid
flowchart LR
    START([START]) --> LLM["llm_call 问模型"]
    LLM --> ROUTE{"should_continue<br/>有 tool_calls ?"}
    ROUTE -->|"有"| TOOL["tool_node 执行工具"]
    TOOL -->|"回边"| LLM
    ROUTE -->|"没有"| END([END])
```

| 轮次 | 谁在跑 | State 里新增了什么 |
| --- | --- | --- |
| 1 | `llm_call` | `HumanMessage` + `AIMessage(tool_calls=[add])` |
| 2 | `tool_node` | `ToolMessage("7")` |
| 3 | `llm_call` | `AIMessage("3 加 4 等于 7")` |
| — | 条件边返回 `END` | 图结束，返回完整 `messages` |

> [!tip] 大白话
> ==循环不是 `while` 写出来的，是「工具节点连回模型节点」那一条箭头画出来的==；停不停由条件边看 `AIMessage.tool_calls` 有没有内容决定。

## 4.3 三个必须注意的点

> [!important] 重点
> 1. `tool_node` 之后**必须** `add_edge("tool_node", "llm_call")`，否则工具结果没人消费，图会直接结束。
> 2. `ToolMessage` 必须带 `tool_call_id`，和 `AIMessage.tool_calls[i]["id"]` 对得上，模型才知道这是哪个调用的结果（与 [[第 25 章｜LangChain Tool-obisidian|25 章]] 手工循环同一套规矩）。
> 3. 返回值 `result["messages"]` 是**完整历史**而不是只有最终答案——因为 State 是白板，取答案要看最后一条 `AIMessage`。

> [!warning] 官方还提供了预置组件
> 生产里可以用 `from langgraph.prebuilt import ToolNode, tools_condition` 替掉手写的 `tool_node` / `should_continue`；本文保留手写版是为了**把循环讲透**（官方 Quickstart 也是手写的）。这两行 import 未在本文实跑验证。

---

# 五、compile｜从图纸到可执行

## 5.1 构造与编译签名（官方 Reference v1.2.24 原文）

```python
StateGraph(
    state_schema: type[StateT],
    context_schema: type[ContextT] | None = None,
    *,
    input_schema: type[InputT] | None = None,
    output_schema: type[OutputT] | None = None,
)

compile(
    checkpointer: Checkpointer = None,
    *,
    cache: BaseCache | None = None,
    store: BaseStore | None = None,
    interrupt_before: All | list[str] | None = None,
    interrupt_after: All | list[str] | None = None,
    debug: bool = False,
    name: str | None = None,
    transformers: Sequence[Callable[[tuple[str, ...]], Any]] | None = None,
) -> CompiledStateGraph[...]
```

| 构造参数 | 作用 | 大白话 |
| --- | --- | --- |
| `state_schema` | ==必填==，定义状态字段与 reducer | 白板有几栏 |
| `context_schema` | 运行时**只读**上下文（`user_id`、DB 连接等），v0.6 起取代已废弃的 `config_schema` | 本次运行的固定参数 |
| `input_schema` | 单独限定**入口**结构（默认等于完整 State） | 有些字段只在内部用，不让外部传 |
| `output_schema` | 单独限定**出口**结构 | 对外只暴露该暴露的 |

## 5.2 compile 常用参数

| 参数 | 作用 | 备注 |
| --- | --- | --- |
| `checkpointer` | 启用短期记忆、暂停恢复、时间旅行 | 启用后 ==invoke 必须带 `thread_id`== |
| `store` | 跨 thread 的长期记忆（用户偏好、事实） | 与 checkpointer 互补 |
| `interrupt_before` / `interrupt_after` | 在指定节点前/后静态断点 | 动态暂停请用 `interrupt()` |
| `debug` | 打印详细执行日志 | 调试期开 |
| `name` | 编译图名字 | 作为子图时有用 |

> [!important] 本节重点
> 官方原话：==`StateGraph` is a builder class and cannot be used directly for execution. You must first call `.compile()`==。编译时会做结构校验（例如检查孤立节点），并挂载 checkpointer / 断点等运行时配置。

## 5.3 为什么 compile 之后才有 invoke

> The compiled graph implements the **`Runnable` interface** and can be invoked, streamed, batched, and run asynchronously.

这正好接上 [[第 20-28 章｜LangChain API 名词速查手册|速查手册]] 的 invoke 专题：==编译后的图也是一个 Runnable==，所以 `agent.invoke({"messages": [...]})` 和 `chain.invoke({"question": ...})` 是同一个协议方法；区别只在于「这个 Runnable 内部是一张会循环的图」——也就是速查手册里说的 ==调用粒度==。

> [!tip] 大白话
> `StateGraph` 是**图纸**，`compile()` 是**把图纸装成机器**，装好之后才有开关（invoke / stream）。忘写 `.compile()` 是最常见的新手报错。

---

# 六、和 create_agent 的关系｜课程 26 章的接口

## 6.1 课程 26 章的口径（原文）

```plain
LangChain Agent
  ↓
基于 LangGraph 构建

LangGraph
  ↓
负责状态图、节点、边、持久化、流式、人类介入
```

> 「LangChain v1 里的 Agent 已经和 LangGraph 关系非常紧。官方文档说明，==LangChain Agent 构建在 LangGraph 之上==，用来获得持久化、流式、人类介入等能力。」
> 「`create_agent` 返回的 Agent 也遵循 LangGraph Graph API，支持 `invoke`、`stream` 等调用方式。」
> 「后面 LangGraph 阶段，再深入讲：State / Node / Edge / Conditional Routing / Checkpoint / Human-in-the-loop」（26 章原文，对应 29–38 章）

官方 overview 的定位也一致：==LangGraph 是「low-level orchestration framework and runtime」，不规定 prompt、不强制 agent 架构==；`create_agent` 是「highly configurable harness」，把模型 + 工具 + 提示词 + 中间件组装成**预置好的那张图**。

## 6.2 什么时候用哪个

| 场景 | 用 | 理由 |
| --- | --- | --- |
| 标准「模型调工具直到完成」 | ==`create_agent`== | 一行搞定，官方预置循环、中间件、限步 |
| 需要自定义节点顺序 / 多个模型 / 并行分支 | ==`StateGraph`== | 图结构完全自己画 |
| 需要人工审批、追问用户、失败重试分支 | ==`StateGraph`== | 需要 `interrupt()` 和自定义边 |
| 需要自定义 State 字段（`user_id`、审计计数） | 两者都行 | `create_agent` 用 `state_schema=` 扩展；复杂流转仍用 StateGraph |
| 只是线性 Prompt → Model → Parser | 都别用 | 用 LCEL 链（21 章边界口诀） |

> [!tip] 大白话
> ==`create_agent` 是「精装交付的样板间」，`StateGraph` 是「毛坯 + 自己改水电」==。样板间本身也是按同一张图纸盖的；你拆开它，里面就是 `llm_call` / `tool_node` / 条件边这套东西。

---

# 七、进阶三件套｜checkpointer · interrupt · stream

## 7.1 checkpointer：让图记住上一次跑到哪

```python
from langgraph.checkpoint.memory import InMemorySaver

agent = builder.compile(checkpointer=InMemorySaver())
config = {"configurable": {"thread_id": "user-1001"}}

agent.invoke({"messages": [{"role": "user", "content": "我叫小明"}]}, config)
agent.invoke({"messages": [{"role": "user", "content": "我叫什么？"}]}, config)
# 同一个 thread_id → 自动接着上一轮的 messages 继续
```

| 实现 | 持久化 | 用途 |
| --- | --- | --- |
| `InMemorySaver` | 内存，==进程重启即丢== | 本地开发 / 测试 |
| `SqliteSaver` | 本地文件 | 单机开发 |
| `PostgresSaver` | PostgreSQL | 生产 |

> 官方：checkpointer 存的是 **thread 级短期记忆**；`store` 存的是**跨 thread 长期记忆**（用户偏好、事实）。两者可同时传。
> `thread_id` 就是持久化游标：==复用同一个 ID 恢复同一份状态，换新 ID 就是全新会话==。

> [!tip] 大白话
> 每跑完一轮 super-step，系统给白板拍张快照存档；下次带同一个 `thread_id` 进来，就把上次那张白板重新摆出来接着写。

## 7.2 interrupt：跑一半停下来等人

```python
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.types import Command, interrupt

def approval_node(state: State):
    approved = interrupt("这笔订单要退款，是否批准？")   # 暂停，把问题抛给调用方
    return {"approved": approved}

builder = StateGraph(State)
builder.add_node("approval", approval_node)
builder.add_edge(START, "approval")
builder.add_edge("approval", END)
graph = builder.compile(checkpointer=InMemorySaver())   # ★ 必须有 checkpointer

config = {"configurable": {"thread_id": "order-9001"}}
r1 = graph.invoke({"approved": None}, config)
print(r1["__interrupt__"])        # 待审批的问题在这里

r2 = graph.invoke(Command(resume=True), config)          # ★ 同一个 thread_id
print(r2["approved"])                                   # True
```

> [!important] 三个硬条件（官方 Interrupts 文档）
> 1. 必须装 ==checkpointer==；2. 必须带 ==`thread_id`== 且恢复时用**同一个**；3. `interrupt()` 的 payload 和 `Command(resume=...)` 的值都要能 JSON 序列化。
> 恢复时 ==`Command(resume=值)` 会成为 `interrupt()` 那行代码的返回值==，并且**该节点从函数开头重新执行**——所以 `interrupt()` 之前的副作用要幂等。

> [!tip] 大白话
> 相当于工作流里插了个 UserTask：图跑到这儿把状态存档、挂起，等人点「同意」，再从同一张白板继续；==人等一天也没关系，因为状态在库里不在内存里==。

## 7.3 stream：把过程吐给前端

课程 26 章「Agent Streaming」用的是 `stream_mode="updates"`：

```python
for chunk in agent.stream(
    {"messages": [{"role": "user", "content": "帮我查订单"}]},
    stream_mode="updates",
    config={"configurable": {"thread_id": "user-1001"}},
):
    print(chunk)     # 每个节点跑完吐一次「这一轮改了哪些 State 字段」
```

| 常见模式 | 吐什么 | 适合 |
| --- | --- | --- |
| `updates`（课程 26 章） | 每个节点 / 每个 super-step 的**增量更新** | 看执行进度、做步骤条 |
| `values` | 每一步之后的**完整 State 快照** | 调试、回放 |
| `messages` | 模型输出的 token 流 | ==你 `ruoyi-chat` 里 `SseEmitter` 对应的就是这一类== |

> [!warning] 模式名以你装的 LangGraph 版本为准
> `updates` 有课程 26 章原文依据；`values` / `messages` 是官方 streaming 文档的常用模式名，本文未在实机上逐一验证，使用前请对着当前版本的 `stream()` 文档确认。

---

# 八、API 速查表

| API | 签名 / 形式 | 作用 | 大白话 |
| --- | --- | --- | --- |
| `StateGraph(State)` | 构造 | 建图纸 | 先定白板 |
| `add_node(name, fn)` | 名称 + 函数 | 注册节点 | 摆一个工位 |
| `add_edge(a, b)` | 节点名 / `START` / `END` | 固定箭头 | 下一步固定 |
| `add_conditional_edges(src, router, path_map)` | 源 + 路由函数 + 可选映射 | 条件箭头 | 箭头末端装 if |
| `add_sequence([...])` | 节点列表 | 批量串成顺序链 | 一次连好几步 |
| `set_entry_point(key)` | 节点名 | 等价于 `add_edge(START, key)` | 老式入口写法 |
| `set_finish_point(key)` | 节点名 | 到该节点就结束 | 老式出口写法 |
| `compile(...)` | 见第五章 | 图纸 → `CompiledStateGraph` | 装成机器 |
| `START` / `END` | 虚拟节点常量 | 入口 / 终止 | 图的两端 |
| `Annotated[T, reducer]` | 类型注解 | 给某个字段挂合并规则 | 这栏白板怎么改 |
| `add_messages` | 预置 reducer | 追加 + 按 ID 更新消息 | 聊天历史专用 |
| `MessagesState` | 预置 State 类 | 自带 `messages` | 白板模板 |
| `Command(resume=...)` / `Command(goto=...)` | 输入 / 节点返回值 | 恢复中断 / 节点内同时改状态+跳转 | 把控制权接回来 |
| `interrupt(payload)` | 节点内调用 | 暂停等人 | 插一个人工任务 |
| `ToolNode` / `tools_condition` | 预置组件 | 替掉手写工具节点和路由 | 官方给的现成零件 |

> [!note] 与 [[第 20-28 章｜LangChain API 名词速查手册|速查手册]] 的分工
> 那份是**按章查名词**（Message / Prompt / Tool / RAG / invoke 传参）；这份是**把一个类讲透**。两者通过 `Runnable` / `invoke` / `bind_tools` / `checkpointer` 相互引用。

---

# 九、常见坑速查

| 现象 | 原因 | 修法 |
| --- | --- | --- |
| `StateGraph` 没有 `invoke` | ==忘了 `.compile()`== | `graph = builder.compile()` |
| 每轮只剩最后一条消息 | `messages` 没挂 reducer，被覆盖 | `Annotated[list[AnyMessage], add_messages]` |
| 人工编辑历史消息后不生效 | 用了 `operator.add` 而不是 `add_messages` | 换 reducer（按 ID 更新） |
| 节点返回整个 State 对象反而出错 | 契约是 ==`State -> Partial<State>`== | 只返回要改的字段 |
| 两条路径都跑了 | 同一节点混用静态边和条件边 | 二选一，或用 `Command` |
| 并行节点写同一字段报更新冲突 | 该字段没有 reducer | 挂 reducer 或让节点写不同字段 |
| 多轮对话记不住 | 没传 `checkpointer` 或没带 `thread_id` | 两者都要，且每轮用同一 ID |
| 重启后会话全丢 | 用了 `InMemorySaver` | 生产换 `PostgresSaver` / 开发用 `SqliteSaver` |
| `interrupt()` 后副作用执行两次 | 恢复时节点从开头重跑 | 节点写成幂等（upsert / 幂等键） |
| 图一直转不停 | 条件边永远不返回 `END` | 加计数上限 + `recursion_limit` |
| 路由说「节点不存在」 | 路由返回值没在 `add_node` 注册 / 没进 path_map | 对齐节点名字符串 |
| `create_agent` 传 Pydantic state 报错 | 官方明确只支持 `TypedDict` | 换成 `TypedDict` 子类 |

---

# 十、速记卡与来源

> [!important] 五句话带走
> 1. ==`StateGraph` = 共享状态（State）+ 干活的节点（Node）+ 决定去向的边（Edge）==。
> 2. 节点签名 ==`State -> Partial<State>`==，只返回要改的字段；消息字段挂 `add_messages`。
> 3. 循环靠 ==`add_edge("tool_node", "llm_call")` 这条回边==，退出靠条件边返回 `END`。
> 4. ==必须先 `compile()`==，编译后的图是 Runnable，所以照样 `invoke` / `stream`；传什么由 State 决定。
> 5. `create_agent` 是预置好的图；==要自定义分支、人工审批、多轮可恢复，才下沉到 StateGraph==。

> [!info] 一手来源（2026-11-25 核对）
> - LangGraph Graph API overview — https://docs.langchain.com/oss/python/langgraph/graph-api （三件套、super-step、reducer、`MessagesState`、边规则）
> - StateGraph Reference v1.2.24 — https://reference.langchain.com/python/langgraph/graph/state/StateGraph （构造签名、`State -> Partial<State>`、builder 警告）
> - compile Reference — https://reference.langchain.com/python/langgraph/graph/state/StateGraph/compile （参数表、Runnable 说明、`thread_id`）
> - Quickstart — https://docs.langchain.com/oss/python/langgraph/quickstart （工具循环完整代码）
> - Persistence — https://docs.langchain.com/oss/python/langgraph/persistence （checkpointer / store / `InMemorySaver`）
> - Interrupts — https://docs.langchain.com/oss/python/langgraph/interrupts （`interrupt()` / `Command(resume=)` / 重跑规则）
> - LangGraph overview / Agents — https://docs.langchain.com/oss/python/langgraph/overview · https://docs.langchain.com/oss/python/langchain/agents （定位、`create_agent`、`AgentState`）
> - 课程原文：[[第 21 章｜LangChain 核心架构-obisidian|21 章]] 架构原则四、[[第 26 章｜LangChain Agent-obisidian|26 章]] 第 05 / 17 节、[[第 25 章｜LangChain Tool-obisidian|25 章]] 手工工具循环

> [!warning] 环境提醒
> 本机（macOS / 工作区 Python）当前未安装 `langgraph` 与 `langchain_core`，本文所有代码**按官方文档摘录或最小改写、未实跑**。请在你自己的 LangChain 学习项目 / `ruoyi-chat` 旁的 Python 环境里验证；模型初始化那行按你现有的 DashScope 兼容配置替换即可。

---

> [!tip] 相关笔记
> - [[第 20-28 章｜LangChain API 名词速查手册]] — 名词、参数与 invoke 传参专题
> - [[第 26 章｜LangChain Agent-obisidian|第 26 章｜Agent]] — `create_agent` 与 Agent Streaming
> - [[05-Agent 工具调用与中间件]] — V1.0 的 `create_agent`、Checkpointer、中间件实战
> - [[2026-11 AI 框架与大模型生态全景]] — LangChain / LangGraph 的版本与生态位
> - [[第 01-12 章｜Python 手写能力诊断与 3 周提速计划]] — 写类/写方法卡壳时回看
