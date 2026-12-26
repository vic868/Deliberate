---
title: AI Agent 范式演进 L1–L5
tags:
  - ai-agent
  - 范式演进
  - prompt-engineering
  - context-engineering
  - graph-engineering
created: 2026-12-26
source: "AI Agent从理论认知到实践.pptx P27–P34"
---

# AI Agent 范式演进 L1–L5

> [!tldr] 一句话（PPT P34）
> ==五层工程范式不是替代关系，而是控制范围层层外扩——每一层把上一层的产物当作输入来管理。==

> [!tip] 通俗解释
> 从「怎么写好一句话」一路升级到「怎么管好一群 Agent 协作」，管的事越来越大，但底层那层始终还在，没有被推翻。

返回 [[00-AI Agent 知识点总览]] · 上一篇 [[04-LangChain 构建 Agent 实战]] · 下一篇 [[06-Function Calling 深度解析]]

---

## 一、整体演进脉络（PPT P28）

| 层级 | 名称 | 时间 | 控制层次 | 课件定位 | 大白话 |
|---|---|---|---|---|---|
| L1 | Prompt Engineering | 2022–2024 | 指令层 | 控制模型**输出什么** | 把话说清楚 |
| L2 | Context Engineering | 2024–2025 | 信息层 | 控制模型**看见什么** | 把资料备齐 |
| L3 | Harness Engineering | 2025 末–2026 初 | 运行时层 | 控制模型**能做什么**、约束行为边界 | 给行动装护栏 |
| L4 | Loop Engineering | 2026 至今 | 自主闭环层 | 让 Agent 自我迭代、自主完成长周期任务 | 自己跑到办完 |
| L5 | Graph Engineering | 2026 年主流 | 图工程 | 多 Agent 终极范式 | 一群 Agent 分工协作 |

```mermaid
flowchart TB
    L1["L1 Prompt Engineering<br/>指令层 · 2022–2024<br/>管输出什么"] --> L2["L2 Context Engineering<br/>信息层 · 2024–2025<br/>管看见什么"]
    L2 --> L3["L3 Harness Engineering<br/>运行时层 · 2025末–2026初<br/>管能做什么"]
    L3 --> L4["L4 Loop Engineering<br/>自主闭环层 · 2026至今<br/>管怎么自主跑完"]
    L4 --> L5["L5 Graph Engineering<br/>图工程 · 2026主流<br/>管多 Agent 协作"]
```

---

## 二、逐层重点

### 2.1 L1 Prompt Engineering（PPT P29）

> 本质不是控制模型，而是通过上下文设计，==约束并引导模型在当前语境下的概率分布，使目标输出成为「更高概率事件」==。

| 分层 | 组成 |
|---|---|
| 输入层 | 用户输入 |
| 约束层 | System Prompt、用户指令、角色设定、约束条款 |
| 推理层 | CoT 思维链、Few-shot 示例、输出格式强制 |
| 输出层 | 输出结束 |

**核心手段**：角色设定、CoT 思维链、Few-shot 示例、输出格式强制、约束条款、防注入话术优化。

**局限**：无工具、无记忆、无自动迭代、可迁移性差。

> [!tip] 通俗解释
> 提示词不是「命令」模型，而是把概率往你想要的方向推一把；再会说话，没手没记性也只能答一问算一问。

### 2.2 L2 Context Engineering（PPT P30）

> 上下文工程是 Prompt 的延伸，==核心目标是控制模型能读取哪些信息==。

**核心组件（上下文装配器）**：RAG 检索、短期对话记忆、长期向量记忆、上下文压缩/过滤、工具描述注入 → 送入 LLM。

**局限**：只解决信息供给，缺少执行、权限、校验、流程调度能力；仍需人工分段驱动，依旧无法自主完成多步骤实操任务。

> [!tip] 通俗解释
> 给模型递对资料、把无关内容剪掉，它答得更准；但资料给得再全，它还是不会自己动手办事。

### 2.3 L3 Harness Engineering（PPT P31）

> 控制模型==能做什么、不能做什么、做错了会怎样==；目的是确保 Agent 的每一次行动都是受控和可观测的。

**核心公式**：==AI Agent = LLM + Harness==，即除 LLM 外的部分都可以归属到 Harness。

| Harness 管控层 | 支撑要素 |
|---|---|
| Context Control（上下文控制） | 工作台 |
| Orchestration（编排） | 工具箱 |
| Tooling（工具） | 权限规则 |
| State & Observability（状态与可观测） | — |
| Guardrails & Recovery（护栏与恢复） | — |

> [!tip] 通俗解释
> LLM 是推理大脑，Harness 是方向盘、刹车、仪表盘和保险带；少了它，Agent 的每一步都裸奔。对应 [[03-企业级 AI 架构方法论]] 的 02 底座。

### 2.4 L4 Loop Engineering（PPT P32）

> 本质不是简单的 `while` 循环，而是一个==有明确目标、有验证标准、知道何时该停的收敛控制系统==。

- **结论**：先写怎么停，再写怎么跑。
- **安全闸门**：最大迭代次数、最大预算、连续无进展检测。
- **要解决的问题**：复杂任务中的无限循环或无效空转。

```mermaid
flowchart TB
    subgraph NEST["层层包含关系（PPT P32）"]
        direction TB
        G["Graph 多 Agent 协作<br/>（L5）"] --> L["Loop 自主闭环<br/>（L4）"] --> H["Harness 运行时管控<br/>（L3）"] --> C["Context 上下文信息<br/>（L2）"] --> P["Prompt 提示词<br/>（L1）"]
    end
```

箭头由外到内表示「外层包含内层」：Loop 包含 Harness、Harness 包含 Context、Context 包含 Prompt（PPT P32）；L5 图工程则进一步编排多智能体整体与节点间关系（PPT P34）。

```mermaid
flowchart LR
    subgraph GATE["Loop 的三道安全闸门"]
        S1["最大迭代次数"]
        S2["最大预算"]
        S3["连续无进展检测"]
    end
```

> [!tip] 通俗解释
> 会循环不难，难在知道「什么时候该停」——设好次数、钱数和「连着几轮没进展就收手」，免得 Agent 原地打转烧钱。

### 2.5 L5 Graph Engineering（PPT P33）

> 面向多智能体协作的工程范式：用==「节点、边、状态」==将智能体、工具、人工决策组织成一张显式执行图，实现复杂任务的**可观测、可恢复、可扩展**编排。

| 要素 | 内容 | 大白话 |
|---|---|---|
| 节点 Node | Agent 智能体、工具 Tool、人工决策、知识库 | 图上的一个个工位 |
| 边 Edge | 消息传递、状态同步、知识更新 | 工位之间传的纸条和物料 |
| 状态 State | 可观测、可恢复、可扩展 | 随时知道进度、坏了能接着跑 |

- **核心主张**：AI 工程重心从「让单个智能体循环工作」转向「让一群智能体组织协作」。
- **课件注释**：提出者 Peter Steinberger 于 2026 年 7 月引爆这一概念。

> [!tip] 通俗解释
> 单 Agent 再强也是一个人硬扛；图工程画清了一张「谁干、谁给谁、干到哪」的组织协作图，挂了还能从断点续跑。

---

## 三、五层管理对象对照（PPT P34 小结）

| 层级 | 管理对象 |
|---|---|
| P · Prompt Engineering | 提示词 |
| C · Context Engineering | 上下文信息 |
| H · Harness Engineering | 运行环境 |
| L · Loop Engineering | 单个执行过程 |
| G · Graph Engineering | 多智能体图整体与节点间关系 |

> [!tip] 通俗解释
> 一层管一层：提示词被上下文包着，上下文被运行时管着，运行时被循环驱动着，循环又被多 Agent 图编排着。
