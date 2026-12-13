---
title: "别再死磕原生 API 了！LangChain + LangGraph 核心全解析（详细整理版）"
type: obsidian-note
chapter: "第 20～38 章｜LangChain / LangGraph · 补充视频"
source: "别再死磕原生API了！LangChain+LangGraph 核心全解析，20分钟手搓智能Agent.md"
created: 2026-12-11
status: 已完成
tags:
  - course/llm-agent
  - langchain
  - langgraph
  - LCEL
  - agent
  - state
  - checkpoint
  - 视频笔记
视频来源: "https://www.bilibili.com/video/BV16LTw6xEHQ/"
来源作者: onedayhigh
原视频日期: 2026-06-30
---

# 🧩 别再死磕原生 API 了！LangChain + LangGraph 核心全解析（详细整理版）

> [!abstract] 本篇重点
> - ==LangChain 解决「组件标准化」==：Models / Prompts / Chains / Memory / Agents 五大件 + LCEL 管道编排。
> - ==LCEL 用管道符把 Prompt、Model、Parser 串成 Runnable 链==：声明式、天然支持异步 / 批处理 / 流式。
> - ==Chain 是线性的，处理不了循环、条件分支、持久化状态== —— 这正是 LangGraph 的入场理由。
> - ==LangGraph 三要素：State（全局状态）+ Node（处理函数）+ Edge（流向）==，图可以有环，才能实现 ReAct 循环。
> - ==Reducer 决定状态怎么合并==：普通字段覆盖，`add_messages` 追加；**设计错了就丢数据**。
> - ==Checkpointer + 条件边 + interrupt 撑起「可恢复、可重试、可人工介入」==，这才是生产级 Agent。
> - ==三个坑：循环失控、State 过大、调试困难== → `recursion_limit` / 精简 State / LangSmith 追踪。

> [!note] 大白话
> **LangChain 给你一盒标准化的乐高积木（模型、提示词、工具、记忆），还给你一根管道把它们串起来；LangGraph 给你一张可以画岔路、可以绕回来、还能随时存档的流程图。简单活儿用管道，复杂活儿用图。**

> [!info] 导航与来源
> - 原始字幕稿：[[别再死磕原生API了！LangChain+LangGraph 核心全解析，20分钟手搓智能Agent]]（语音转写，错译较多，见 [[#附录 A：语音转写（ASR）勘误对照|附录 A]]）
> - LangChain 线：[[第 20 章｜为什么需要 LangChain]]、[[第 21 章｜LangChain 核心架构]]、[[第 22 章｜LangChain Model 与 Message-obisidian]]、[[第 23 章｜LangChain Prompt-obisidian]]、[[第 24 章｜LangChain Structured Output-obisidian]]、[[第 25 章｜LangChain Tool-obisidian]]、[[第 26 章｜LangChain Agent-obisidian]]、[[第 27 章｜LangChain RAG-obisidian]]、[[第 28 章｜LangChain Agent + RAG-obisidian]]
> - LangGraph 线：[[第 31 章｜LangGraph State-obisidian]]、[[第 32 章｜LangGraph Node 与 Edge-obisidian]]、[[第 33 章｜LangGraph Conditional Routing-obisidian]]、[[第 34 章｜LangGraph Persistence]]、[[第 35 章｜LangGraph Human-in-the-loop-obisidian]]、[[第 36 章｜LangGraph Agent Memory-obisidian]]、[[第 38 章｜项目二：LangGraph 电商客服 Agent-obisidian]]
> - 相关知识：[[AI胡说八道？RAG全链路深度拆解（详细整理版）]]
> - **定位**：本篇负责「**两套框架的分工与全貌串联**」，代码级细节以各章讲义为准。

## 本篇导航

- [[#一、起点：代码为什么乱成一团麻]]
- [[#二、LangChain 五大件]]
- [[#三、PromptTemplate：提示词不再是手写长串]]
- [[#四、⭐ LCEL：一行代码串起完整链路]]
- [[#五、Output Parser：把自由文本变成结构化数据]]
- [[#六、Memory：让对话不再失忆]]
- [[#七、Agent：从写死流程到自主决策]]
- [[#八、RAG：让 AI 基于自己的文档回答]]
- [[#九、Chain 的天花板：为什么要 LangGraph]]
- [[#十、⭐ LangGraph 三要素：State / Node / Edge]]
- [[#十一、Reducer：状态怎么合并]]
- [[#十二、条件边：分支与重试]]
- [[#十三、Checkpointing：随时存档与恢复]]
- [[#十四、Human in the loop：关键动作要人确认]]
- [[#十五、实战：智能客服 Agent]] 
- [[#十六、三个坑]]
- [[#十七、版本口径与概念统一]]
- [[#十八、选型与总结]]
- [[#附录 A：语音转写（ASR）勘误对照]]

---

## 〇、一图看全景

```mermaid
flowchart TB
    subgraph LC["🧱 LangChain 层：组件与线性编排"]
        direction TB
        M["Models<br/>对接各家大模型"] 
        P["Prompts<br/>模板与变量"]
        C["Chains / LCEL<br/>管道串起多步"]
        ME["Memory<br/>对话上下文"]
        AG["Agents<br/>自主选工具"]
        OP["Output Parser<br/>结构化输出"]
        P --> C --> OP
        M --> C
        ME --> P
        AG --> C
    end
    subgraph LG["🔄 LangGraph 层：有状态的图编排"]
        direction TB
        ST["<b>State</b><br/>全局状态 + Reducer"]
        ND["<b>Node</b><br/>处理函数"]
        ED["<b>Edge</b><br/>普通边 / 条件边 / 循环边"]
        CK["<b>Checkpointer</b><br/>存档、恢复、HITL"]
        ST --> ND
        ND --> ST
        ND --> ED --> ND
        CK -.->|"持久化"| ST
    end
    subgraph OPS["🛡️ 工程护栏"]
        T1["recursion_limit 防死循环"]
        T2["精简 State 降序列化开销"]
        T3["LangSmith 全链路追踪"]
    end
    LC -->|"线性链不够用了"| LG
    LG -.->|"节点内部仍可用 LCEL 链"| LC
    OPS -.-> LG
    classDef lc fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef lg fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef ops fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class M,P,C,ME,AG,OP lc
    class ST,ND,ED,CK lg
    class T1,T2,T3 ops
```

> [!tip] 💡 大白话
> **下层是「做零件和直线流水线」，上层是「画能拐弯、能绕回、能存档的流程图」；上层节点里照样可以塞下层的流水线，两者不是二选一。**

---

## 一、起点：代码为什么乱成一团麻

> 视频开场："又是一个调试到深夜的晚上，我只是想让这个 AI 助手能**查天气、记笔记、还能对话**，结果代码已经乱成一团麻了……你需要的是 **LangChain**，一个专为构建 **LLM 应用**设计的框架，它把**模型调用、提示词、记忆、工具**这些零散的东西串成了**标准化的组件**。"

```mermaid
flowchart LR
    subgraph RAW["❌ 手写原生 API"]
        direction TB
        R1["调模型"] --> R2["拼提示词"]
        R2 --> R3["管历史"]
        R3 --> R4["解析输出"]
        R4 --> R5["判断要不要调工具"]
        R5 --> R1
        R6["⚠️ 全塞在一个文件里<br/>改一处崩一片"]
    end
    subgraph FW["✅ LangChain 标准化组件"]
        direction TB
        F1["Model"] --> F2["Prompt"]
        F2 --> F3["Parser"]
        F4["Memory"] -.-> F2
        F5["Tools"] -.-> F6["Agent / Graph"]
        F3 --> F6
        F7["⭐ 每个部件可独立替换 / 测试 / 复用"]
    end
    RAW -->|"抽象成组件"| FW
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class R1,R2,R3,R4,R5,R6 bad
    class F1,F2,F3,F4,F5,F6,F7 ok
```

> [!tip] 💡 大白话
> **框架的价值不是「少写几行代码」，而是把一堆互相缠绕的活儿拆成能单独换、单独测的标准件。**

---

## 二、LangChain 五大件

> 视频："五大件：**Models** 对接各种大模型，**Prompts** 管理提示词模板，**Chains** 把多个步骤串起来，**Memory** 让对话有记忆，**Agents** 让 AI 自己决定用什么工具。"

| 组件 | 职责 | 对应课程章节 |
|---|---|---|
| **Models** | 统一对接各家大模型（ChatModel / LLM），屏蔽 API 差异 | [[第 22 章｜LangChain Model 与 Message-obisidian]] |
| **Prompts** | 提示词模板化、变量填充、版本管理 | [[第 23 章｜LangChain Prompt-obisidian]] |
| **Chains** | 把多个步骤串成一条可复用链路（LCEL） | [[第 21 章｜LangChain 核心架构]] |
| **Memory** | 保存对话历史，请求时把相关上下文塞进 Prompt | [[第 36 章｜LangGraph Agent Memory-obisidian]] |
| **Agents** | 给一组 Tools，让模型自主决定调用哪个、怎么组合 | [[第 26 章｜LangChain Agent-obisidian]] |
| *(补充)* **Output Parser** | 把自由文本转成结构化数据 | [[第 24 章｜LangChain Structured Output-obisidian]] |

```mermaid
flowchart TB
    IN["用户输入"] --> PR["<b>Prompts</b><br/>模板 + 变量 + 上下文"]
    MEM["<b>Memory</b><br/>历史消息"] -.->|"注入"| PR
    PR --> CH["<b>Chains / LCEL</b><br/>编排调用顺序"]
    CH --> MO["<b>Models</b><br/>调用大模型"]
    MO --> OUT["回答 / 结构化结果"]
    MO -.->|"需要外部能力时"| AGT["<b>Agents</b><br/>自主选择 Tools"]
    AGT -.->|"工具结果回填"| CH
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    class IN q
    class PR,MEM,CH,MO,AGT mid
    class OUT key
```

> [!important] 别把「五大件」当成官方 API 清单
> 这是**视频用的教学心智模型**（经典 LangChain 的分类），便于理解「框架到底帮你管了什么」。
> 真正写代码时以课程章节 / 官方文档的版本为准——尤其 **Memory 这一件，新版推荐用 LangGraph 的 State + Checkpointer 承载**，见 [[#十七、版本口径与概念统一|§十七]]。

> [!tip] 💡 大白话
> **模型是发动机、提示词是操作说明、链是流水线、记忆是笔记本、Agent 是那个会自己挑工具的工头。**

---

## 三、PromptTemplate：提示词不再是手写长串

> 视频："提示词每次都要手写好长一串，改起来太麻烦……**把提示词做成模板，变量动态填充**，比如『写一篇关于 {language} 的 {topic} 教程』，换个参数就能复用，还能**版本管理**。"

```mermaid
flowchart LR
    T["模板<br/>写一段关于 {language}<br/>的 {topic} 教程"] --> V["变量填充<br/>language=Python<br/>topic=装饰器"]
    V --> P1["写一段关于 Python<br/>的 装饰器 教程"]
    T --> V2["变量填充<br/>language=Java<br/>topic=虚拟线程"]
    V2 --> P2["写一段关于 Java<br/>的 虚拟线程 教程"]
    P1 --> R["⭐ 同一份模板复用<br/>可版本管理 / 可 A/B 对比"]
    P2 --> R
    classDef t fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef v fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class T t
    class V,V2,P1,P2 v
    class R t
```

| 收益 | 说明 |
|---|---|
| **复用** | 结构固定，只换变量；避免到处复制粘贴长提示词 |
| **可维护** | 改一处模板，全链路生效；能纳管版本 |
| **可测试** | 模板单独测，与模型、解析器解耦 |
| **配合 LCEL** | `PromptTemplate` 本身是 Runnable，可直接进管道 |

> [!tip] 💡 大白话
> **把提示词做成填空题，只改空格里的内容，题目本身写一次、管一份。**

> 详见 [[第 23 章｜LangChain Prompt-obisidian]] 与 [[第 15 章｜Prompt Engineering 工程化实战-obisidian]]。

---

## 四、⭐ LCEL：一行代码串起完整链路

> 视频："LangChain 还有个 **LCEL 表达式语言**，看，用**管道符**把 prompt、模型、解析器串起来，一行代码搞定完整链路，**像 UNIX 管道一样，数据从左往右流**；声明式写法可读性强，还支持**异步、批处理、流式输出**，调试也方便。"

```mermaid
flowchart LR
    I["输入 dict<br/>language / topic"] -->|"管道符"| P["<b>PromptTemplate</b>"]
    P -->|"管道符"| M["<b>ChatModel</b>"]
    M -->|"管道符"| O["<b>OutputParser</b>"]
    O --> R["结构化结果"]
    P -.->|"都实现 Runnable 协议"| RN["invoke / ainvoke<br/>batch / abatch<br/>stream / astream"]
    M -.-> RN
    O -.-> RN
    classDef step fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class I,R step
    class P,M,O key
    class RN step
```

```python
# LCEL 的声明式写法：管道符把 Runnable 串起来
chain = prompt | model | parser
result = chain.invoke({"language": "Python", "topic": "装饰器"})

# 同一条链天然支持这些调用方式
chain.batch(inputs)        # 批处理
chain.stream(inputs)       # 流式输出
await chain.ainvoke(x)     # 异步
```

> [!important] ⭐ 管道符背后的关键：**Runnable 协议**
> `|` 不是简单的函数拼接，而是把一串都实现了 **`Runnable` 接口**的组件组合成新的 Runnable：
> - **`invoke` / `ainvoke`**：单次同步 / 异步调用
> - **`batch` / `abatch`**：批处理（默认可并行）
> - **`stream` / `astream`**：流式逐块输出 → 这正是 [[第 16 章｜Streaming 流式输出-obisidian]] 的底层
>
> **所以「支持异步、批处理、流式」不是额外加的功能，而是协议自带的。**

> [!tip] 💡 大白话
> **像 Unix 管道 `cat | grep | sort` 一样，数据从左往右流过一个个标准接口；因为每个零件都遵守同一套接口，整条链自动就会异步、批量、流式。**

---

## 五、Output Parser：把自由文本变成结构化数据

> 视频："可是大模型返回的都是乱糟糟的文字，我没法直接拿来用啊……**Output Parser** 帮你把**自由文本转成结构化数据**：定义好 schema，它会自动提取、校验，输出干净的 **JSON 或 Pydantic 对象**。"

```mermaid
flowchart LR
    A["模型输出<br/>自由文本 / 带 markdown 围栏的 JSON"] --> B["<b>Output Parser</b><br/>按 schema 提取 + 校验"]
    S["Schema<br/>Pydantic Model / JSON Schema"] -.->|"约束"| B
    B --> C["干净的 JSON"]
    B --> D["Pydantic 对象<br/>字段类型已校验"]
    B -->|"解析失败"| E["重试 / 修复解析 / 抛错"]
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef warn fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class A,S mid
    class B key
    class C,D key
    class E warn
```

> [!note] 版本口径补充（视频没提）
> 现代工程里更稳的做法是 **`model.with_structured_output(Schema)`**——用工具调用 / JSON Schema 模式让模型**按结构输出**，而不是「先出自由文本再事后解析」。
> `Output Parser` 是概念基础，`with_structured_output` 是当前首选写法。两者都靠 **Pydantic 做校验**。
> 详见 [[第 17 章｜Structured Output 结构化输出-obisidian]]、[[第 24 章｜LangChain Structured Output-obisidian]]。

> [!tip] 💡 大白话
> **模型爱写小作文，程序只认字段；解析器就是那个「把作文誊写成表格并检查格子填没填对」的人。**

---

## 六、Memory：让对话不再失忆

> 视频："每次聊天 AI 都像失忆了一样，上下文全丢了……**Memory 组件自动保存对话历史，每次请求时把相关上下文塞进 Prompt**……历史太长会不会超 token 限制？好问题，可以用 **Summary Memory 定期压缩**，或者 **Window Memory 只保留最近 N 轮**。"

```mermaid
flowchart TB
    Q["新一轮提问"] --> M{"历史怎么带？"}
    M -->|"全量带上"| A["Buffer Memory<br/>✅ 完整 ❌ 越聊越贵、易超窗口"]
    M -->|"只留最近 N 轮"| B["Window Memory<br/>✅ 成本可控 ❌ 早期信息会忘"]
    M -->|"定期压缩成摘要"| C["Summary Memory<br/>✅ 长对话友好 ❌ 摘要本身有损、要额外调用"]
    M -->|"按相关性检索"| D["检索式记忆<br/>✅ 只取相关片段 ❌ 需要向量库"]
    A --> P["拼进 Prompt 的 messages"]
    B --> P
    C --> P
    D --> P
    P --> L["⭐ 无论哪种策略<br/>都要受上下文窗口预算约束"]
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef key fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class Q,M q
    class A,B,C,D,P mid
    class L key
```

> [!important] ⭐ 这一节要和 §十三 连起来看
> 视频把「Memory 组件」和「LangGraph 的 Checkpointing」分开讲，但**本质是同一件事**：
> **对话历史就是 State 里的 `messages` 字段，而「会话中断后还能恢复」靠 Checkpointer + `thread_id`。**
> 换句话说：在 LangGraph 体系里，**有状态、可恢复的记忆 = State + Reducer + Checkpointer**，不需要另挂一套 Memory 组件。详见 [[#十七、版本口径与概念统一|§十七]] 与 [[第 36 章｜LangGraph Agent Memory-obisidian]]。

> [!tip] 💡 大白话
> **AI 本身不记事，每次都是重新考一场；所谓记忆，就是每次开考前把之前的聊天记录抄进题面里——抄太多太贵，所以要么只抄最近几页，要么先压缩成摘要。**

---

## 七、Agent：从写死流程到自主决策

> 视频："Agent 是让 AI 自主决策的高级玩法：**给他一组 Tools，他自己判断什么时候该用什么工具、怎么组合**，所以不是写死的流程，是 AI 自己想下一步做什么……**ReAct 模式下他会思考 → 行动 → 观察循环**，直到给出答案。但要注意**循环失控和 token 爆炸**是常见坑。"

```mermaid
flowchart TB
    Q["用户问题"] --> T["<b>Thought 思考</b><br/>模型判断下一步"]
    T --> D{"需要调工具吗？"}
    D -->|"是"| A["<b>Action 行动</b><br/>选一个 Tool 并给出参数"]
    A --> O["<b>Observation 观察</b><br/>把工具结果回填"]
    O --> T
    D -->|"否：信息够了"| R["生成最终答案"]
    T -.->|"⚠️ 没有护栏会一直绕"| G["recursion_limit<br/>最大迭代次数"]
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef warn fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class Q,D q
    class T,A,O,R key
    class G warn
```

| 对比 | **Chain（写死的流水线）** | **Agent（自主决策）** |
|---|---|---|
| 步骤 | 事先定好 | **模型运行时决定** |
| 工具 | 无 / 固定调用 | 从 Tools 里自己挑、可组合多次 |
| 可预测性 | 高 | 低 → 需要护栏与追踪 |
| 成本 | 稳定 | ⚠️ **可能循环、token 爆炸** |

> [!important] ⭐ ReAct 循环为什么必须靠「图」
> 「思考 → 行动 → 观察 → 再思考」是一条**带环的路**。线性 Chain 走不了环，
> 这正是 [[#九、Chain 的天花板：为什么要 LangGraph|§九]] 要引入 LangGraph 的根本原因：
> **Agent 的循环 = LangGraph 的节点 + 条件边 + 循环边 + State。**

> [!tip] 💡 大白话
> **流水线是「不管发生什么都按工序走完」，Agent 是「边干边看，觉得不够就再查一次」——灵活，但得给它规定最多能查几次。**

> 详见 [[第 26 章｜LangChain Agent-obisidian]]、[[第 25 章｜LangChain Tool-obisidian]]。

---

## 八、RAG：让 AI 基于自己的文档回答

> 视频："要是我想让 AI 基于我们自己的文档回答问题呢？这就需要 **RAG 检索增强生成**：先把文档**切块、向量化、存进数据库**，提问时**检索最相关的片段塞给模型回答**。但要注意**切块大小和重叠度**——切太大检索不精准，切太小丢失上下文；**Embedding 模型选择也很关键**。"

```mermaid
flowchart LR
    subgraph OFF["离线"]
        A1["文档"] --> A2["切 Chunk<br/>size + overlap"] --> A3["Embedding"] --> A4["向量库"]
    end
    subgraph ON["在线"]
        B1["提问"] --> B2["检索 Top-K 片段"] --> B3["拼进 Prompt"] --> B4["模型作答"]
    end
    A4 -.->|"供检索"| B2
    A2 -.->|"太大：检索不精准<br/>太小：丢上下文"| W["⭐ 切块是检索质量的地基"]
    A3 -.->|"模型选择<br/>与领域适配"| W
    classDef off fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef on fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef warn fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class A1,A2,A3,A4 off
    class B1,B2,B3,B4 on
    class W warn
```

> [!info] 这里只是压缩版
> 视频用 20 秒带过 RAG，完整链路（清洗 / 分块策略 / 混合召回 / RRF / Rerank / faithfulness / 评估体系）见
> **[[AI胡说八道？RAG全链路深度拆解（详细整理版）]]**，以及 [[第 27 章｜LangChain RAG-obisidian]]、[[第 28 章｜LangChain Agent + RAG-obisidian]]。

> [!tip] 💡 大白话
> **开卷考试：先把书剪成卡片编号存档，提问时抽最相关的几张一起递给模型。**

---

## 九、Chain 的天花板：为什么要 LangGraph

> 视频："如果我想让 AI **根据情况走不同分支、出错能重试、还能记住中间状态**，LangChain 的链好像搞不定啊……你发现了关键问题：**线性链 Chain 处理不了循环、条件分支和持久化状态**。这时候你需要 **LangGraph**，把应用建模成**有状态的图**。"

```mermaid
flowchart TB
    CH["<b>Chain / LCEL</b><br/>有向无环的线性流"] --> L1["✅ 顺序执行"]
    CH --> L2["✅ 异步 / 批处理 / 流式"]
    CH --> X1["❌ 循环（回到上一步）"]
    CH --> X2["❌ 条件分支（按结果走不同路）"]
    CH --> X3["❌ 持久化状态（中断后恢复）"]
    X1 --> G["<b>LangGraph</b><br/>有状态的图"]
    X2 --> G
    X3 --> G
    G --> Y1["✅ 循环边"]
    G --> Y2["✅ 条件边"]
    G --> Y3["✅ Checkpointer 存档"]
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef key fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class CH,L1,L2 ok
    class X1,X2,X3 bad
    class G,Y1,Y2,Y3 key
```

> [!tip] 💡 大白话
> **管道只会一路向前，不能拐弯、不能回头、不能中途存档；只要业务需要这三样里的任何一样，就得换成流程图。**

---

## 十、⭐ LangGraph 三要素：State / Node / Edge

> 视频："LangGraph 把应用建模成**有状态的图**：**节点是处理函数，边决定流向，还有个全局 State 在节点间传递更新**，所以每个节点都能看到最新状态，也能修改它……而且**图可以有循环**，这正是 Agent 需要的思考-行动-观察循环能实现的原因。**StateGraph 是核心类**，用 `add_node` 添加处理函数、`add_edge` 定义流向，定义好起点和终点图就跑起来了。"
>
> "节点函数怎么写？**接收当前 state，返回更新后的 state**；state 是个 **TypedDict 或 Pydantic 模型**，类型安全。"

```mermaid
flowchart TB
    S["<b>① State</b><br/>全局状态对象<br/>TypedDict / Pydantic"] --> N["<b>② Node</b><br/>函数：state → 更新的 state"]
    N --> E["<b>③ Edge</b><br/>普通边 / 条件边 / 循环边"]
    E --> N
    S -.->|"每个节点都能读最新状态"| N
    N -.->|"返回值按 Reducer 合并"| S
    E -.->|"环 = ReAct 循环"| LOOP["⭐ 图可以有环"]
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    class S,N,E key
    class LOOP mid
```

```mermaid
flowchart LR
    B["StateGraph(State)"] --> N1["add_node 添加节点函数"]
    N1 --> E1["add_edge 定义流向"]
    E1 --> CE["add_conditional_edges<br/>条件路由（可选）"]
    CE --> SE["指定 START / END"]
    SE --> CO["compile(checkpointer=...)"]
    CO --> RUN["invoke / stream 运行"]
    classDef step fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class B,N1,E1,CE,SE,RUN step
    class CO key
```

```python
from typing import Annotated, TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages

class State(TypedDict):
    messages: Annotated[list, add_messages]   # 累积字段
    intent: str                                # 覆盖字段

def classify(state: State) -> dict:
    return {"intent": "weather"}              # 只返回要更新的部分

builder = StateGraph(State)
builder.add_node("classify", classify)
builder.add_edge(START, "classify")
builder.add_conditional_edges("classify", route_fn)
graph = builder.compile(checkpointer=saver)
```

| 要素 | 具体形态 | 关键约定 |
|---|---|---|
| **State** | `TypedDict` / Pydantic / dataclass | ⭐ **类型安全**；只放必要字段 |
| **Node** | 普通函数 `(state, config) -> dict` | **接收当前 State，返回「增量更新」**（不是整个 State） |
| **Edge** | `add_edge` / `add_conditional_edges` | 决定下一个节点，可成环 |
| **入口/出口** | `START` / `END` | 图编译后从 START 进入 |
| **编译** | `compile(checkpointer=...)` | 挂上持久化、护栏后才可运行 |

> [!tip] 💡 大白话
> **State 是一块所有人都能看、都能改的白板；Node 是围着白板干活的工位；Edge 决定干完这块去哪个工位——还能指回上一个工位再来一遍。**

> 详见 [[第 31 章｜LangGraph State-obisidian]]、[[第 32 章｜LangGraph Node 与 Edge-obisidian]]。

---

## 十一、Reducer：状态怎么合并

> 视频："如果多个节点都往 State 写，数据不会互相覆盖吗？这就是 **Reducer** 的作用：**普通字段默认覆盖**，但列表类字段可以用 **`Annotated[list, add_messages]` 自动追加**，而不是覆盖。设计 State 时要明确**哪些字段是累积的、哪些是覆盖的**，否则数据会丢失。"

```mermaid
flowchart TB
    N1["节点 A 返回<br/>messages = [m1]"] --> R{"字段的 Reducer"}
    N2["节点 B 返回<br/>messages = [m2]"] --> R
    R -->|"默认（无 reducer）：覆盖"| O1["messages = [m2]<br/>⚠️ m1 丢了"]
    R -->|"add_messages：追加"| O2["messages = [m1, m2]<br/>✅ 对话累积"]
    R -->|"intent 等标量：覆盖"| O3["intent = 最新值<br/>✅ 符合预期"]
    O1 --> W["⭐ 设计 State 时先问一句：<br/>这个字段要累积还是覆盖？"]
    O2 --> W
    O3 --> W
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class N1,N2,R q
    class O1 bad
    class O2,O3 ok
    class W q
```

> [!important] 补充：`add_messages` 不只是「追加」
> 它是 LangGraph 内置的消息 reducer，会**按 message id 合并**：
> - 新 id → 追加；
> - **相同 id → 更新覆盖**（所以重写某条消息不会重复）；
> - 配合 `RemoveMessage` 可删除。
>
> 这也是为什么视频实战里说「**State 里的 messages 列表累积了全部对话，每个节点都能看到**」——靠的就是它。

> [!tip] 💡 大白话
> **白板上「当前意图」这一栏谁写谁覆盖，但「聊天记录」那一栏要一直接着往下写；忘了设成追加模式，前一个工位写的记录就被擦掉了。**

---

## 十二、条件边：分支与重试

> 视频："那如果我想**根据执行结果走不同分支**呢？比如成功继续、失败重试……用 **`add_conditional_edges` 传一个路由函数**，函数根据当前 State 返回**下一个节点名**，图就知道往哪走了。这是实现重试、分支逻辑的关键，比写死流程灵活多了。"

```mermaid
flowchart TB
    N["节点：调用工具 / 校验结果"] --> CE["<b>add_conditional_edges</b><br/>路由函数读取 State"]
    CE -->|"返回 tool_ok"| A["继续生成回复"]
    CE -->|"返回 retry"| N
    CE -->|"返回 fallback"| B["转人工 / 降级回复"]
    CE -->|"返回 END"| E["结束"]
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef key fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class N,CE q
    class A,B,E ok
```

```python
def route_fn(state: State) -> str:
    if state["attempts"] >= 3:
        return "fallback"
    return "tool_ok" if state["last_result_ok"] else "retry"

builder.add_conditional_edges("call_tool", route_fn)
```

> [!important] 路由函数只做一件事
> **读 State → 返回下一个节点的名字（或 `END`）**。它不执行业务、不改状态；
> 判断依据必须都在 State 里，所以**该记录的字段（重试次数、上次结果、错误类型）别忘了写进 State**。

> [!tip] 💡 大白话
> **每个工位干完活，交给一个「调度员」看一眼白板：成了去下一站、没成就回原工位再来一次、试太多次就转人工。**

> 详见 [[第 33 章｜LangGraph Conditional Routing-obisidian]]。

---

## 十三、Checkpointing：随时存档与恢复

> 视频："要是执行到一半挂了，或者我想回到之前某个状态重来怎么办？**LangGraph 内置 Checkpointing**，配合 **SqliteSaver 或 PostgresSaver**，每个节点执行后自动保存状态，**快照随时可以从任意 checkpoint 恢复**。这对**长任务、Human in the loop 和调试**都至关重要。"

```mermaid
sequenceDiagram
    participant U as 调用方
    participant G as 图（compile 时挂 checkpointer）
    participant N as 节点执行
    participant S as Saver（Sqlite / Postgres / Memory）
    U->>G: invoke(input, config 带 thread_id = t1)
    G->>N: 执行 super-step 1
    N-->>G: 返回 state 更新
    G->>S: 保存 checkpoint #1
    G->>N: 执行 super-step 2
    N-->>G: 返回 state 更新
    G->>S: 保存 checkpoint #2
    Note over G,S: ⚠️ 此刻进程中断 / 需要人工介入
    U->>G: 用同一 thread_id 恢复
    G->>S: 读取 checkpoint #2
    S-->>G: 还原 State
    G->>N: 从断点继续执行
    Note over U,N: ✅ 长任务可从任意快照继续
```

| 要点 | 说明 |
|---|---|
| **保存时机** | ⭐ 每个 **super-step**（一批节点执行完）自动存一次；视频说「每个节点执行后」是便于理解的近似说法 |
| **Saver 选择** | 开发用 `InMemorySaver`；轻量持久化 `SqliteSaver`；生产 `PostgresSaver` |
| **隔离键** | `thread_id` —— 一个会话一条时间线，不同会话互不干扰 |
| **价值** | 长任务断点续跑、**HITL 暂停等待**、时间旅行调试 / 回放 |
| **与 Memory 的关系** | ⭐ **Checkpointer 就是新版「记忆」的载体**，见 §十七 |

> [!tip] 💡 大白话
> **游戏每过一关自动存档，按同一个存档位（thread_id）读回来就能从那一关继续；还能故意退回上一关改个选择重来。**

> 详见 [[第 34 章｜LangGraph Persistence]]。

---

## 十四、Human in the loop：关键动作要人确认

> 视频："有些操作不能全自动，比如**发邮件、扣款**。**Human in the loop 让你在某些节点前暂停，等人工确认后再继续**……编译图时指定 **`interrupt_before` 或 `interrupt_after` 节点列表**，配合 checkpoint，审批完调用 **`update_state`** 继续跑。"

```mermaid
sequenceDiagram
    participant G as 图执行
    participant CK as Checkpointer
    participant H as 人工审批
    participant C as 调用方
    G->>CK: 到达敏感节点前，保存 checkpoint 并暂停
    CK-->>H: 展示待执行的动作与当前 State
    H->>C: 批准 / 拒绝 / 修改参数
    C->>CK: update_state 写入修改（可选）
    C->>G: 从该 checkpoint 恢复执行
    G->>G: 执行发邮件 / 扣款节点
    Note over G,H: ⭐ 没有 Checkpointer 就做不到「暂停后还能继续」
```

> [!note] 两种写法（版本提示）
> | 写法 | 说明 |
> |---|---|
> | **`interrupt_before` / `interrupt_after`** | 视频讲法，编译图时指定节点列表，配合 `update_state` 继续；经典 API |
> | ⭐ **`interrupt()` + `Command(resume=...)`** | 新版推荐做法：在**节点函数内部**调用 `interrupt(value)` 暂停，恢复时把人工结果传回去，更灵活、可传值 |
>
> 两者都依赖 **Checkpointer**——没有存档就无从「暂停后可恢复」。详见 [[第 35 章｜LangGraph Human-in-the-loop-obisidian]]。

> [!tip] 💡 大白话
> **转账前把流程按住，先把「要给谁转多少」给人看一眼，点了确认再往下走；这个「按住」靠的就是上一节的存档能力。**

---

## 十五、实战：智能客服 Agent

> 视频："一个智能客服 Agent：**意图识别节点**判断用户问题，**条件边路由到对应工具**，执行后**生成回复**……如果用户追问，他能记住上下文吗？当然，**State 里的 messages 列表累积了全部对话**，每个节点都能看到，配合 checkpoint 会话中断也能恢复。"

```mermaid
flowchart TB
    STARTN["START"] --> INTENT["<b>意图识别节点</b><br/>读 messages，判断 intent"]
    INTENT --> ROUTE{"条件边路由<br/>按 State.intent"}
    ROUTE -->|"查订单"| T1["工具：订单查询"]
    ROUTE -->|"查天气"| T2["工具：天气 API"]
    ROUTE -->|"闲聊 / 兜底"| T3["直接生成"]
    T1 --> REPLY["<b>生成回复节点</b><br/>结果写回 messages"]
    T2 --> REPLY
    T3 --> REPLY
    REPLY --> ENDN["END"]
    STATE["State<br/>messages: add_messages<br/>intent: 覆盖"] -.->|"每个节点可读"| INTENT
    REPLY -.->|"追加消息"| STATE
    CK["Checkpointer<br/>thread_id = 会话 ID"] -.->|"存档 / 恢复"| STATE
    ENDN -.->|"用户追问 → 新一轮<br/>带着历史继续"| INTENT
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    class STARTN,ENDN,ROUTE q
    class INTENT,REPLY key
    class T1,T2,T3,STATE,CK mid
```

| 视频里的能力 | 由哪个机制承载 |
|---|---|
| 判断用户问题 | **Node**：意图识别函数读 State |
| 走不同工具 | **条件边** `add_conditional_edges` |
| 追问还能记住上下文 | **Reducer**：`messages: Annotated[list, add_messages]` |
| 会话中断也能恢复 | **Checkpointer** + `thread_id` |
| 不让循环失控 | **recursion_limit**（见 §十六） |

> [!tip] 💡 大白话
> **一个「看白板判断要干啥」的工位、一个按结果指路的调度员、几个工具工位，最后统一写给回复；因为聊天记录一直留在白板上，用户追问时上下文天然还在。**

> 类似项目：[[第 38 章｜项目二：LangGraph 电商客服 Agent-obisidian]]。

---

## 十六、三个坑

> 视频："最后给你划几个重点坑……"

```mermaid
flowchart TB
    P1["① <b>Agent 循环失控</b><br/>思考-行动-观察停不下来"] --> S1["✅ 设 <b>recursion_limit</b><br/>限制图的最大迭代步数"]
    P2["② <b>State 设计过大</b><br/>把无关数据全塞进去"] --> S2["✅ 只放必要字段<br/>⚠️ 每个 super-step 都要序列化 / 存档"]
    P3["③ <b>调试困难</b><br/>节点多、分支多，看不到中间态"] --> S3["✅ 接 <b>LangSmith</b> 全链路追踪<br/>每个节点输入输出一目了然"]
    S1 --> G["⭐ 共同目标：<br/><b>让 AI 可控</b>"]
    S2 --> G
    S3 --> G
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef key fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class P1,P2,P3 bad
    class S1,S2,S3 ok
    class G key
```

| 坑 | 后果 | 对策 |
|---|---|---|
| **循环失控** | 死循环、**烧光 token** | `recursion_limit`，并在 State 里记重试次数做二次兜底 |
| **State 过大** | ⚠️ **序列化开销巨大**（每个 checkpoint 都要存一份） | 只放必要字段；大对象放外部存储，State 里存引用 |
| **调试困难** | 出问题不知道是哪个节点、哪次路由 | LangSmith 追踪 + checkpoint 回放 |

> [!tip] 💡 大白话
> **给循环设个上限、白板只记必要信息、全流程装个行车记录仪——不然出了事连回放都看不了。**

---

## 十七、版本口径与概念统一

> [!info] 本节是把视频里分散讲的概念对齐到当前工程口径，属**补充，非视频内容**

```mermaid
flowchart TB
    A["视频：Memory 组件<br/>保存对话历史"] --> M["⭐ 统一到一处"]
    B["视频：State 的 messages 字段"] --> M
    C["视频：Checkpointing 存档恢复"] --> M
    D["视频：Reducer 追加而不是覆盖"] --> M
    M --> U["<b>有状态、可恢复的记忆</b><br/>= State + Reducer + Checkpointer + thread_id"]
    U --> V["LangGraph 里不需要再挂<br/>一套独立的旧式 Memory 组件"]
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class A,B,C,D mid
    class M,U,V key
```

| 视频说法 | 当前工程口径 |
|---|---|
| 「五大件」含独立 **Memory 组件** | 教学心智模型；新版 LangChain 已把重心转向 Agent / 中间件，**记忆由 LangGraph State + Checkpointer 承载** |
| Output Parser 挂链尾解析 | 概念基础；**首选 `with_structured_output`**（工具调用 / JSON Schema 模式） |
| Chains 是核心编排 | 线性场景仍用 LCEL；**Agent 类场景主流是 LangGraph / `create_agent`** |
| `interrupt_before/after` | 经典可用；新版推荐节点内 **`interrupt()` + `Command(resume=...)`** |
| 「每个节点执行后存档」 | 精确说法是**每个 super-step 存一次 checkpoint** |

> [!warning] 别把版本差异当成「视频讲错了」
> 视频讲的是**概念与设计动机**，这些完全成立；只是**具体 API 名称与推荐写法会随版本演进**。
> 学习时先理解「为什么要这个机制」，写代码时再查课程对应章节 / 官方文档确认当前 API。

> [!tip] 💡 大白话
> **视频教的是「为什么要有记忆、为什么要有存档」这套道理；至于调哪个函数、传哪个参数，跟着你手上那个版本的官方文档走。**

---

## 十八、选型与总结

> 视频："**LangChain 做组件编排，LangGraph 做复杂有状态流程**，对吧？总结到位。**简单场景用 LCEL 就够了，需要循环、分支、持久化就上 LangGraph，两者还能配合使用**。"

```mermaid
flowchart TB
    Q{"任务形态？"} 
    Q -->|"线性、无状态、一步到位"| L["✅ <b>LCEL 链</b><br/>prompt 管道 model 管道 parser"]
    Q -->|"要自主选工具 / 循环"| G1["✅ <b>LangGraph</b><br/>节点 + 条件边 + 循环边"]
    Q -->|"要重试 / 分支 / 人工审批 / 断点恢复"| G1
    G1 --> B["图节点内部仍可调用 LCEL 链<br/>⭐ 两者配合使用"]
    L -.->|"复杂度上升后平滑迁移"| G1
    B --> R["收尾三件事<br/>多看官方示例 · 做完整项目 · 用 LangSmith 查问题"]
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef key fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class Q q
    class L,G1,B ok
    class R key
```

| 维度 | **LangChain / LCEL** | **LangGraph** |
|---|---|---|
| 抽象 | **Runnable 链** | **有状态的图** |
| 状态 | 无持久状态 | ⭐ 全局 State + Checkpointer |
| 控制流 | 线性 | 循环、条件分支、重试、暂停恢复 |
| 适合 | 分类、抽取、格式化、简单问答 | Agent、多步任务、HITL、长任务 |
| 关系 | ⭐ **节点内部可跑 LCEL 链**，不是二选一 | |

> [!success] 视频收尾那句话
> **「好的架构让 AI 可控，清晰的流程让复杂变简单。」**
>
> 展开成三步：**能不加状态就不加 → 需要状态就显式建模 → 需要可控就加护栏、存档、追踪。**

> [!tip] 💡 大白话
> **一招能解决的别搭图；一旦要「看情况走、走错能重来、中途能暂停」，就老老实实画图，并把每一步都记在能存档的白板上。**

---

## 十九、面试 / 复盘速查

| 追问 | 答题要点 |
|---|---|
| **LangChain 解决什么问题** | 把模型调用、Prompt、记忆、工具抽象成**标准化组件**，避免手写原生 API 缠成一团 |
| **五大件** | Models / Prompts / Chains / Memory / Agents（+ Output Parser）；属教学心智模型，非严格 API 清单 |
| **LCEL 为什么能流式/异步** | 底层是 **Runnable 协议**（invoke/batch/stream + 对应异步版），`|` 组合后得到新 Runnable |
| **PromptTemplate 价值** | 变量填充、复用、版本管理、可单独测试 |
| **Output Parser 与 structured output** | Parser 事后解析；**`with_structured_output` 让模型按 schema 输出**，Pydantic 校验，更稳 |
| **记忆太长超 token 怎么办** | Window（最近 N 轮）/ Summary（压缩）/ 检索式；本质是**上下文窗口预算**问题 |
| **Chain 为什么不够用** | 线性，**处理不了循环、条件分支、持久化状态** |
| **LangGraph 三要素** | State（TypedDict/Pydantic）+ Node（state → 更新）+ Edge（普通/条件/循环）；**StateGraph** 是核心类 |
| **节点函数签名** | 接收当前 State，**返回增量更新 dict**，不是整个 State |
| **Reducer 解决什么** | 多个节点写同一字段时**如何合并**；默认覆盖，`add_messages` 追加（且按 id 合并） |
| **怎么实现重试/分支** | `add_conditional_edges` + 路由函数（读 State 返回下一节点名） |
| **中断后怎么恢复** | Checkpointer（InMemory / Sqlite / Postgres）+ `thread_id`；按 **super-step** 存 checkpoint |
| **HITL 怎么配置** | `interrupt_before/after`（经典）或 `interrupt()` + `Command(resume=...)`；**必须配 Checkpointer** |
| **Agent 循环为什么靠图实现** | ReAct 的「思考→行动→观察」是**带环控制流** = 节点 + 条件边 + 循环边 |
| **三个坑** | 循环失控 → `recursion_limit`；State 过大 → 精简字段（序列化开销）；调试难 → LangSmith 追踪 |
| **两者关系** | 不是替代：**LangChain 管组件，LangGraph 管流程**，图节点里可以跑 LCEL 链 |

---

## 附录 A：语音转写（ASR）勘误对照

> 阅读 [[别再死磕原生API了！LangChain+LangGraph 核心全解析，20分钟手搓智能Agent]] 原始字幕时对照此表。
> **最典型错译：`LUNCHAIN / land chain → LangChain`、`line graph → LangGraph`、`eddy 下划线 X → add_x`、`length smith → LangSmith`。**

| 原稿（错） | 正确 | 出现位置 |
|---|---|---|
| **land chain / LUNCHAIN / lunchal cl** | **LangChain** | 全文多处（最高频） |
| **LOLM 应用** | **LLM 应用** | 开场 |
| **LCL 表达式语言** | **LCEL**（LangChain Expression Language） | "还有个 LCL 表达式语言" |
| **line graph / Line graph / lg graph** | ⭐ **LangGraph** | 全文后半 |
| **LUNCHAIN 的练好像搞不定** | LangChain 的**链（Chain）** | 02:47 |
| **output passer** | **Output Parser** | 01:17 |
| **pedantic 对象 / pedantic 模型** | **Pydantic** 对象 / 模型 | 01:23、03:37 |
| **type date** | **`TypedDict`** | "state 是个 type date" |
| **让 AAI 能记住** | 让 **AI** 能记住 | Memory 段落 |
| **eddy 下划线 node** | **`add_node`** | 03:22 |
| **ADDY 下划线 H / ADDY 下划线** | **`add_edge` / `add_`** | 03:24、04:07 |
| **eddy 下划线 conditional 下划线 edges** | **`add_conditional_edges`** | 04:10 |
| **state graph 是核心类** | **`StateGraph`** | 03:20 |
| **annotated list edit 下划线 messages** | ⭐ **`Annotated[list, add_messages]`**（reducer；"edit" 为 ASR 失真） | 03:50 |
| **CHECKPOINTING / lide saver / post grace saver** | **Checkpointing**；**`SqliteSaver`**（推测，"lide" 疑为 SQLite 的 lite）/ **`PostgresSaver`** | 04:27～04:32 |
| **interrupt 下划线 before / after** | **`interrupt_before` / `interrupt_after`** | 04:57～05:01 |
| **update 下划线 state** | **`update_state`** | 05:05 |
| **recursion 下划线 limit** | **`recursion_limit`** | 05:32 |
| **length smith** | ⭐ **LangSmith** | 05:48、06:13 |
| **react 模式** | **ReAct**（Reason + Act） | 02:09 |
| **language 的 topic 教程** | 模板示例「关于 {language} 的 {topic} 教程」 | 00:43 |
| **对声明式写法可读性强** | **声明式**写法可读性强（"对"为语气词） | 01:04 |
| **定义好起点和终点** | 指定 **`START` / `END`** | 03:26 |
| **lide saver** 的另一种可能 | 也可能指 **`MemorySaver` / `InMemorySaver`**，ASR 无法唯一确定 | 04:32 |

---

## 附录 B：API 速查表

| API / 概念 | 作用 | 所属 |
|---|---|---|
| `PromptTemplate` | 模板 + 变量填充 | LangChain |
| `|`（管道符） | 组合 Runnable 成链 | LCEL |
| `invoke / ainvoke` `batch / abatch` `stream / astream` | Runnable 协议的标准调用方式 | LCEL |
| `OutputParser` / `with_structured_output` | 结构化输出、Pydantic 校验 | LangChain |
| `StateGraph(State)` | 构建有状态图 | LangGraph |
| `add_node(name, fn)` | 添加处理函数 | LangGraph |
| `add_edge(a, b)` / `START` / `END` | 定义普通流向与出入口 | LangGraph |
| `add_conditional_edges(src, route_fn)` | 按 State 路由到不同节点 | LangGraph |
| `Annotated[list, add_messages]` | 声明「累积」字段的 Reducer | LangGraph |
| `compile(checkpointer=...)` | 编译图并挂上持久化 | LangGraph |
| `InMemorySaver` / `SqliteSaver` / `PostgresSaver` | checkpoint 存储后端 | LangGraph |
| `config={"configurable": {"thread_id": ...}}` | 会话隔离 / 恢复的键 | LangGraph |
| `interrupt_before` / `interrupt_after` | 编译期在指定节点暂停 | HITL（经典） |
| `interrupt()` / `Command(resume=...)` | 节点内暂停与恢复 | HITL（新版） |
| `update_state` | 人工审批后修改状态并继续 | HITL |
| `recursion_limit` | 限制图最大迭代步数 | 护栏 |
| LangSmith | 全链路追踪、节点输入输出可视化 | 可观测 |

---

## 附录 C：30 秒速查

> [!abstract] 记住这 12 句
> 1. **LangChain 管组件标准化**：Models / Prompts / Chains / Memory / Agents（+ Output Parser）。
> 2. **PromptTemplate** = 提示词做成填空题，可复用、可版本管理。
> 3. ⭐ **LCEL 的 `|` 背后是 Runnable 协议**——所以天然支持异步、批处理、流式。
> 4. **Output Parser 转结构化**；现代首选 `with_structured_output` + Pydantic。
> 5. **Memory 的本质是「把历史塞进 Prompt」**；太长就 Window / Summary / 检索式裁剪。
> 6. **Agent 自己选工具**，ReAct = 思考 → 行动 → 观察循环；循环失控与 token 爆炸是常见坑。
> 7. ⭐ **Chain 是线性的**，搞不定循环、条件分支、持久化状态 → 上 **LangGraph**。
> 8. **LangGraph 三要素**：State（类型安全）+ Node（state → 增量更新）+ Edge（可成环）；`StateGraph` 是核心类。
> 9. ⭐ **Reducer 决定合并方式**：默认覆盖，`add_messages` 追加；**设计错就丢数据**。
> 10. **条件边**做分支与重试；**Checkpointer + thread_id** 做存档恢复；**interrupt** 做人工审批。
> 11. 三个坑 → **`recursion_limit` / 精简 State / LangSmith 追踪**。
> 12. ⭐ **简单场景 LCEL，复杂有状态场景 LangGraph，节点里还能跑 LCEL —— 两者配合，不是替代。**

> [!tip] 三个最容易被追问到底的点
> ① **为什么 Chain 实现不了 Agent 循环**（带环控制流 → 条件边 + 循环边 + State）
> ② **Reducer 为什么必须设计**（覆盖 vs 追加，默认行为会静默丢数据）
> ③ **Checkpointer 和 Memory 到底是什么关系**（新版统一的「有状态记忆」载体）

---

> 相关：[[第 21 章｜LangChain 核心架构]] · [[第 26 章｜LangChain Agent-obisidian]] · [[第 31 章｜LangGraph State-obisidian]] · [[第 33 章｜LangGraph Conditional Routing-obisidian]] · [[第 34 章｜LangGraph Persistence]] · [[第 35 章｜LangGraph Human-in-the-loop-obisidian]] · [[第 38 章｜项目二：LangGraph 电商客服 Agent-obisidian]] · [[AI胡说八道？RAG全链路深度拆解（详细整理版）]]
> 原始字幕稿：[[别再死磕原生API了！LangChain+LangGraph 核心全解析，20分钟手搓智能Agent]]
