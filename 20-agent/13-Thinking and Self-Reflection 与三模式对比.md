---
title: Thinking and Self-Reflection 与三模式对比
tags:
  - ai-agent
  - agent-loop
  - self-reflection
created: 2026-12-27
source: "Agent 核心认知框架 —— 从 ReAct 到自我反思的进化之路.pptx P20–P23、P27、P29"
code: "lc_t_and_self_reflection.py"
---

# Thinking and Self-Reflection 与三模式对比

> [!tldr] 一句话（PPT P21、P22）
> ==Self-Reflection 让 Agent 显式先思考再回答/行动，然后审查自己的输出、反思错误并修正重写；三种模式不是替代关系，而是可以叠加的组合关系。==

> [!tip] 通俗解释
> ReAct 管「怎么走」，Plan-and-Execute 管「先走哪」，Self-Reflection 管「走得对不对」——像写作文时多了个自己当审稿人，不合格就打回去改。

返回 [[00-AI Agent 知识点总览]] · 上一篇 [[12-Plan-and-Execute 与混合策略]] · 下一篇 [[14-命理机器人项目实战]]

---

## 一、核心定义与三阶段（PPT P21）

> Thinking and Self-Reflection 是一种让 Agent 显式地==先思考再回答 / 行动，然后对自己的输出进行审查、反思、修正==的认知模式。

```mermaid
flowchart TD
    S1["① 思考生成 · Thinking<br/>模型生成推理过程 / 初步答案 / 计划<br/>把『怎么想』写出来"]
    S2["② 审查评估 · Reflect<br/>评审模型检查输出<br/>找错误、遗漏、逻辑问题、幻觉<br/>生成具体反思文本"]
    S3["③ 修正重写 · Revise<br/>依据反思文本重新生成答案<br/>可迭代多轮"]
    Q{"审查是否通过？"}
    S1 --> S2 --> Q
    Q -->|通过| OUT["输出最终答案"]
    Q -->|不通过| BACK["带着反思文本回到思考<br/>进入下一轮"]
    BACK --> S3 --> S2
```

| 阶段 | 课件原话 | 大白话 |
|---|---|---|
| 01 Thinking（思考） | 模型生成推理过程 / 初步答案 / 计划 | 先打草稿并写出思路 |
| 02 Self-Reflection（反思） | 评审模型检查输出，找出错误、遗漏、逻辑问题、幻觉等 | 自己先审稿，列问题清单 |
| 03 Revise（修正） | 根据反思重新生成答案，可迭代多轮 | 照着修改意见重写，直到过审 |

> 收敛判据：**审查通过即输出；未通过则带着反思文本回到思考重新生成**，直到通过。

> [!tip] 通俗解释
> 关键在「把怎么想写出来」——思路不可见，审稿就无从下手；所以 Thinking 是 Self-Reflection 的前提。

---

## 二、实战案例：`lc_t_and_self_reflection.py`（PPT P23）

| 阶段 | 代码对应动作 |
|---|---|
| ① Thinking 阶段 | 先思考：模型显式生成推理过程 / 初步答案，为后续审查留下可见依据 |
| ② Self-Reflection 阶段 | 再审查：拿着初步答案回头检查错误、遗漏、逻辑问题、幻觉，生成具体反思文本 |
| ③ 修正阶段 | 后修正：依据反思文本重新生成答案；不满意可继续迭代，形成**生成 → 审查 → 修正**闭环 |

> 代码结构：`Thinking → Self-Reflection → 修正`，三个阶段对应上面的自我评估循环。

---

## 三、与 ReAct、Plan-and-Execute 的关系（PPT P22）

> 三种模式解决的是**不同层面的问题**——模式之间不是替代关系，而是可以叠加的组合关系。

| 模式 | 核心关注 | 解决的问题 | 决策频率 | 反馈来源 |
|---|---|---|---|---|
| ReAct | 推理 + 行动 | 信息不足，需要边做边查 | 每步都重新思考 | 工具返回的观察 |
| Plan-and-Execute | 先规划再执行 | 步骤混乱，需要全局统筹 | 开始时规划一次 | 计划本身 |
| Self-Reflection | 自我审查 + 修正 | 输出不准确、有幻觉、逻辑错误 | 生成后审查 | 自我评审或外部验证 |

> [!quote] 课件金句（PPT P22）
> 一句话理解：**ReAct 管怎么走，Plan-and-Execute 管先走哪，Self-Reflection 管走得对不对。**

```mermaid
flowchart TB
    PE["Plan-and-Execute<br/>先定路线 · 全局统筹"] --> R["ReAct<br/>边走边查 · 每步决策"]
    R --> SR["Self-Reflection<br/>生成后审查 · 修正偏差"]
    SR -->|审查通过| OUT["最终输出"]
    SR -->|发现方向或步骤问题| PE
```

> [!tip] 通俗解释
> 三者可以叠在同一条流水线上：先规划整体步骤，执行时用 ReAct 查资料，产出的关键答案再过一遍 Self-Reflection 把关。

---

## 四、认知框架总结（PPT P27）

| 模式 | 核心思想 | 优势场景 | 典型落地 |
|---|---|---|---|
| ReAct | 边想边做，单步迭代 | 简单查询、路径不确定任务 | 搜索 Agent、简单工具调用 |
| Plan-and-Execute | 先规划后执行，全局可控 | 长周期、多步骤复杂任务 | 报表生成、完整排盘 |
| Reflection | 生成-评审-修正，质量优先 | 高可靠性、强规则场景 | SQL 纠错、排盘校验 |

> [!question] 课后作业（PPT P29）
> 1. 理解 Agent Loop 三种模式的作用和应用场景
> 2. 实现命理机器人的运行，重点掌握实战项目中的 Agent 应用
> 3. 为命理机器人增加一个简单的反思机制
