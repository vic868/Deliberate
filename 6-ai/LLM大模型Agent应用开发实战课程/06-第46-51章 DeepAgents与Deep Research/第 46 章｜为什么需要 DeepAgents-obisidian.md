---
title: "第 46 章｜为什么需要 DeepAgents"
chapter: "46"
source: "第 46 章｜为什么需要 DeepAgents.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - deepagents
  - agent
  - 架构演进
---

# 第 46 章｜为什么需要 DeepAgents

> [!tip] 设计理念版（新增）
> [[第 46 章｜设计理念｜为什么需要 DeepAgents]] — 只讲「为什么这样设计、不这样会怎样、什么时候不该用」；本页仍是讲义全文，未改动。

> [!abstract] 本章重点
>
> - ==普通 Agent 在长任务上会失控== — 上下文撑爆、目标漂移、没有计划、结果难复盘。
> - ==DeepAgents 主要解决 5 件事：规划、子代理、工作区、上下文管理、长任务== — 给 Agent 装上计划表、助手和笔记本。
> - ==LangChain 管组件，LangGraph 管流程，DeepAgents 管「长任务怎么撑住」== — 三者是叠加关系，不是替代关系。
> - ==Multi-Agent 解决分工，DeepAgents 解决深度== — 一个偏横向拆人，一个偏纵向把一件事做久做深。

> [!note] 大白话
>
> - **DeepAgents**：在 LangGraph 之上再封一层，专门处理步骤多、时间长、上下文大的任务。

> [!info] 导航与来源
> - 原始讲义：[[第 46 章｜为什么需要 DeepAgents|打开原始讲义]]
> - [[第 45 章｜项目三：企业 AI 知识库|上一章｜第 45 章]]
> - [[第 47 章｜DeepAgents 核心架构|下一章｜第 47 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#第七阶段：DeepAgents 深度智能体]]
- [[#二、本章一句话结论]]
- [[#三、本章学习目标]]
- [[#四、先回顾普通 Agent]]
- [[#五、普通 Agent 的 6 个问题]]
- [[#六、什么是 DeepAgents]]
- [[#七、DeepAgents 主要解决 5 件事]]
- [[#八、DeepAgents 和 LangChain 的关系]]
- [[#九、DeepAgents 和 LangGraph 的关系]]
- [[#十、DeepAgents 和 Multi-Agent 的关系]]
- [[#十一、DeepAgents 和 RAG 的关系]]
- [[#十二、为什么 Deep Research Agent 需要 DeepAgents]]
- [[#十三、普通 Agent 和 DeepAgents 的核心区别]]

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

前面我们已经完成了：

```text
第 39 章｜RAG 原理
第 40 章｜企业文档解析
第 41 章｜Chunk 文档切分
第 42 章｜Embedding 与 Vector Database
第 43 章｜高级 Retrieval
第 44 章｜RAG Evaluation
第 45 章｜项目三：企业 AI 知识库
```

也就是说：

```text
第六阶段：RAG 企业知识库
已经完成。
```

从这一章开始，我们进入新阶段：

## 第七阶段：DeepAgents 深度智能体
这一阶段会包含：

```text
第 46 章｜为什么需要 DeepAgents
第 47 章｜DeepAgents 核心架构
第 48 章｜DeepAgents Planning
第 49 章｜DeepAgents Sub-Agent
第 50 章｜DeepAgents Context 管理
第 51 章｜项目四：Deep Research Agent
```

第 46 章先不急着写复杂代码。

==这一章最重要的是讲清楚：==

```text
为什么普通 Agent 不够？
为什么需要 DeepAgents？
DeepAgents 到底解决什么问题？
它和 LangChain、LangGraph、Multi-Agent、RAG 是什么关系？
```

---

## 二、本章一句话结论
一句话：

```text
普通 Agent 适合短任务；
DeepAgents 更适合长任务、复杂任务、多步骤任务、需要规划和上下文管理的任务。
```

再说得口语一点：

```text
普通 Agent 像一个能调用工具的助理；
DeepAgents 更像一个能拆任务、写计划、调用工具、管理文件、委派子任务、持续推进复杂工作的高级助理。
```

LangChain 官方 Deep Agents 文档把 `deepagents` 描述为建立在 LangChain Agent 核心能力之上的独立库，用来处理更复杂的 Agent 任务；`create_deep_agent` 默认带有 todo 管理、文件系统工具、shell 执行工具和调用 subagent 的 task 工具。

---

## 三、本章学习目标

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

学完这一章以后，学员需要掌握：

```text
1. 普通 Agent 的能力边界
2. Tool Calling Agent 为什么不适合复杂长任务
3. LangGraph Agent 为什么还需要更上层封装
4. DeepAgents 解决什么问题
5. DeepAgents 的核心能力有哪些
6. Planning 为什么重要
7. Todo List 为什么重要
8. 文件系统为什么重要
9. Sub-Agent 为什么重要
10. Context 管理为什么重要
11. DeepAgents 和 LangChain 的关系
12. DeepAgents 和 LangGraph 的关系
13. DeepAgents 和 Multi-Agent 的关系
14. DeepAgents 和 RAG 的关系
15. Deep Research Agent 为什么适合用 DeepAgents
16. 什么场景应该用 DeepAgents
17. 什么场景不应该用 DeepAgents
18. 面试中怎么讲 DeepAgents
```

---

## 四、先回顾普通 Agent
前面我们已经做过 Agent。

比如第 26 章：

```text
AI 电商客服 Agent V1
```

它的流程大概是：

```text
用户问题
 ↓
LLM 判断意图
 ↓
选择工具
 ↓
调用工具
 ↓
拿到结果
 ↓
生成回答
```

比如：

```text
用户：帮我查一下订单 10001
Agent：调用 query_order 工具
工具：返回订单状态
Agent：生成回答
```

这个没问题。

普通 Agent 非常适合：

```text
订单查询
天气查询
物流查询
简单客服
简单知识库问答
一次性工具调用
短链路任务
```

---

### 【重点内容】
==大家先记住，普通 Agent 不是没用。==

它非常有用。

比如用户问：

```text
订单 10001 到哪了？
```

Agent 调一个工具就能解决。

但问题是，真实业务里很多任务不是一步完成的。

比如老板说：

```text
帮我调研一下 2026 年国内 AI Agent 平台的发展趋势，整理竞品，分析商业模式，再写一份报告。
```

这个任务不是调一次工具就完了。

它需要：

```text
拆任务
查资料
记录中间结果
对比多个来源
总结观点
可能写文件
可能反复修改
最后输出报告
```

这就是 DeepAgents 要解决的问题。

---

## 五、普通 Agent 的 6 个问题
普通 Agent 面对复杂任务，经常会遇到 6 个问题。

---

### 问题一：不会稳定规划
普通 Agent 往往是：

```text
想一步，做一步。
```

它没有稳定的任务计划。

复杂任务需要：

```text
第一步：明确目标
第二步：拆解子任务
第三步：收集资料
第四步：分析资料
第五步：写初稿
第六步：检查遗漏
第七步：输出最终结果
```

普通 Agent 如果没有 Planning，很容易：

```text
想到哪做到哪
漏步骤
重复步骤
提前下结论
任务做到一半跑偏
```

---

### 问题二：没有 Todo 管理
复杂任务不是一轮完成的。

如果没有 Todo List，Agent 很容易忘记：

```text
哪些做完了
哪些没做
下一步做什么
还有哪些风险
```

DeepAgents 默认带有 `write_todos` 这类 todo 管理工具，用来帮助 Agent 管理复杂任务的步骤。

---

### 问题三：中间结果没地方放
普通 Agent 大多只靠 messages 上下文。

但是复杂任务中间会产生很多内容：

```text
调研资料
网页摘要
竞品列表
数据表
报告草稿
引用来源
代码文件
分析结论
待办清单
```

如果全部塞进 messages，会导致：

```text
上下文越来越长
成本越来越高
模型注意力分散
重要信息被挤掉
```

==所以 DeepAgents 需要文件系统或类似 workspace 的能力。==

DeepAgents 官方参考里也列出了默认文件工具，例如 `ls`、`read_file`、`write_file`、`edit_file`、`glob`、`grep`，用于支持 Agent 读写和管理工作区文件。

---

### 问题四：所有事情都让一个 Agent 做
普通 Agent 经常是一个模型负责全部事情：

```text
既要规划
又要搜索
又要分析
又要写作
又要审核
```

这会导致：

```text
角色混乱
上下文过载
质量不稳定
任务边界不清
```

复杂任务更适合拆给不同子 Agent。

例如：

```text
Research Agent：负责调研
Analysis Agent：负责分析
Writer Agent：负责写报告
Reviewer Agent：负责检查问题
```

DeepAgents 支持通过 `task` 工具调用 subagents，也就是把部分任务委派给子 Agent。

---

### 问题五：上下文管理粗糙
普通 Agent 经常把所有历史消息都塞进去。

但复杂任务里，应该区分：

```text
当前问题
任务目标
长期计划
短期上下文
工具结果
文件内容
子任务结果
最终输出
```

否则很容易出现：

```text
上下文爆炸
模型忘记目标
历史噪音干扰当前任务
子任务信息污染主任务
```

==这就是为什么后面第 50 章要专门讲：==

```text
DeepAgents Context 管理
```

---

### 问题六：缺少复杂任务工作流习惯
复杂 Agent 不只是：

```text
LLM + Tools
```

而是：

```text
Plan
 ↓
Act
 ↓
Observe
 ↓
Write
 ↓
Review
 ↓
Revise
 ↓
Finalize
```

普通 Tool Calling Agent 可以完成 Act，但不一定能做好 Plan、Review、Revise。

这就是 DeepAgents 的价值。

---

## 六、什么是 DeepAgents
可以这样理解：

```text
DeepAgents 是一套面向复杂任务的 Agent Harness。
```

这里的 Harness 可以理解成：

```text
一套把规划、工具、文件系统、子 Agent、上下文管理、执行环境组织起来的 Agent 运行骨架。
```

DeepAgents 不是单纯一个 Prompt。

也不是单纯一个工具调用示例。

它更像一个复杂 Agent 的标准工作台。

---

### 【实操】
```text
普通 Agent：
LLM + Tools + Messages

DeepAgents：
LLM + Tools + Planning + Todo + Filesystem + SubAgents + Context Management + Runtime
```

---

### 【重点内容】
很多同学会把 DeepAgents 理解成“更大的 Agent”。

其实不准确。

DeepAgents 不是简单把模型变大。

而是把 Agent 做复杂任务需要的工程能力预置进去。

比如：

```text
任务列表
文件读写
子任务委派
上下文管理
长期任务推进
```

这些能力组合起来，才叫 DeepAgents。

---

## 七、DeepAgents 主要解决 5 件事
### 1. 解决长任务规划问题
复杂任务必须先拆。

比如：

```text
写一份 AI Agent 平台竞品分析报告
```

不能直接写。

应该先拆成：

```text
1. 明确分析维度
2. 收集竞品列表
3. 分析产品能力
4. 分析商业模式
5. 总结趋势
6. 输出报告
7. 自检遗漏
```

---

### 2. 解决任务状态管理问题
复杂任务需要知道：

```text
当前做到哪一步
哪些完成了
哪些失败了
哪些需要重试
哪些需要人工确认
```

这就需要 Todo / State / Checkpoint。

LangGraph 本身是用于构建长时间运行、有状态 Agent 的底层编排框架，官方强调了 durable execution、streaming、human-in-the-loop 等能力。

---

### 3. 解决中间文件管理问题
复杂任务会产生中间产物。

比如：

```text
research_notes.md
competitors.json
outline.md
draft.md
final_report.md
```

如果没有文件系统，所有内容都堆在上下文里，很快就失控。

==DeepAgents 默认提供文件操作工具，这就是为了支持复杂任务的 workspace。==

---

### 4. 解决子任务委派问题
一个主 Agent 不应该什么都干。

它应该像项目经理一样：

```text
主 Agent：
拆任务、协调、汇总、验收

子 Agent：
负责具体专业任务
```

比如：

```text
Research Sub-Agent：
查资料

Code Sub-Agent：
写代码

Review Sub-Agent：
审查质量

Writer Sub-Agent：
生成报告
```

DeepAgents 的 subagents 文档说明，deep agent 可以创建 subagents 来委派工作。

---

### 5. 解决复杂上下文管理问题
复杂任务里，不同信息应该放在不同地方。

比如：

```text
任务目标：放在 system prompt / task spec
当前步骤：放在 state
长期资料：放在 files / store
临时结果：放在 scratchpad
用户偏好：放在 memory
最终输出：放在 final answer / file
```

不是所有东西都应该放进 messages。

---

## 八、DeepAgents 和 LangChain 的关系
LangChain 主要提供：

```text
模型抽象
Tool 抽象
Message 抽象
Agent 抽象
Middleware
Structured Output
Retriever
VectorStore
```

DeepAgents 是建立在 LangChain Agent 核心能力之上的更高层 Agent Harness。官方文档也明确提到，`deepagents` 是独立库，建立在 LangChain 的 Agent 核心构建块之上。

可以这样理解：

```text
LangChain：
提供积木。

DeepAgents：
把积木组装成适合复杂任务的工作台。
```

---

## 九、DeepAgents 和 LangGraph 的关系
LangGraph 更底层。

它负责：

```text
状态图
节点
边
条件路由
持久化
中断恢复
Human-in-the-loop
多 Agent 编排
```

LangGraph 官方把它定位成用于构建、管理和部署长时间运行、有状态 Agent 的低层编排框架。

DeepAgents 更上层。

它更关注：

```text
复杂 Agent 应该默认具备哪些能力
```

比如：

```text
Planning
Todo
Filesystem
Sub-Agent
Context
Backend
```

可以这样理解：

```text
LangGraph：
你自己搭一套复杂 Agent 工作流。

DeepAgents：
直接给你一套复杂 Agent 的默认工作台。
```

---

### 【重点内容】
这里非常适合面试讲。

你可以说：

```text
LangGraph 更像底层编排引擎，适合我们自己精细控制 State、Node、Edge、Persistence 和 HITL。

DeepAgents 更像上层 Agent Harness，它在 LangChain / LangGraph 能力之上，预置了复杂任务需要的规划、文件系统、子 Agent、上下文管理等能力，更适合 Deep Research、代码生成、长任务执行这类场景。
```

这比只说“DeepAgents 是一个框架”专业很多。

---

## 十、DeepAgents 和 Multi-Agent 的关系
==Multi-Agent 重点是：==

```text
多个 Agent 如何协作。
```

DeepAgents 重点是：

```text
复杂任务型 Agent 需要哪些基础能力。
```

二者有重叠，但不是一回事。

---

### 对比表
| 对比项 | Multi-Agent | DeepAgents |
| --- | --- | --- |
| 核心关注 | 多 Agent 协作模式 | 复杂任务 Agent Harness |
| 常见结构 | Supervisor / Worker / Swarm | Planning / Filesystem / SubAgents / Context |
| 重点问题 | 谁调度谁、谁负责什么 | 长任务怎么做、状态怎么管、上下文怎么放 |
| 是否一定需要子 Agent | 是重点 | 支持，但不只这一个能力 |
| 典型场景 | 多角色协作 | Deep Research、Coding Agent、复杂报告生成 |


---

### 【重点内容】
DeepAgents 可以包含 Multi-Agent，但 DeepAgents 不等于 Multi-Agent。

比如 DeepAgents 里面可以有 subagents。

但它还包含：

```text
todo list
filesystem
context 管理
backend
执行工具
```

所以它比单纯 Multi-Agent 更像一个复杂任务执行框架。

---

## 十一、DeepAgents 和 RAG 的关系
RAG 解决的是：

```text
从知识库里找资料。
```

DeepAgents 解决的是：

```text
围绕复杂目标持续推进任务。
```

它们不是替代关系。

而是组合关系。

比如 Deep Research Agent 可能会这样做：

```text
用户给一个研究主题
 ↓
DeepAgent 拆解研究计划
 ↓
调用 RAG 检索企业内部资料
 ↓
调用搜索工具查外部资料
 ↓
写 research_notes.md
 ↓
调用子 Agent 分析竞品
 ↓
写 draft_report.md
 ↓
Review
 ↓
输出 final_report.md
```

也就是说：

```text
RAG 是 DeepAgents 的一个能力模块。
```

不是全部。

---

## 十二、为什么 Deep Research Agent 需要 DeepAgents
Deep Research 任务有几个特点：

```text
1. 任务时间长
2. 信息来源多
3. 中间结果多
4. 需要反复分析
5. 需要写报告
6. 需要引用来源
7. 需要自我检查
8. 需要多轮迭代
```

普通 Agent 很容易：

```text
查两条资料就开始写
忘记用户要求
上下文爆炸
来源混乱
输出不完整
```

DeepAgents 更适合，因为它可以：

```text
先计划
再执行
边查边写文件
必要时委派子任务
最后汇总和检查
```

---

## 十三、普通 Agent 和 DeepAgents 的核心区别

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

### 普通 Agent
```text
用户问题
 ↓
LLM
 ↓
Tool Calling
 ↓
回答
```

特点：

```text
短链路
工具调用简单
上下文主要靠 messages
适合一次性任务
```

---

### DeepAgents
```text
用户目标
 ↓
Planning
 ↓
Todo
 ↓
多轮执行
 ↓
工具调用
 ↓
文件读写
 ↓
子任务委派
 ↓
上下文整理
 ↓
Review
 ↓
最终交付
```

特点：

```text
长链路
有任务计划
有中间产物
有 workspace
有 subagents
有上下文管理
适合复杂任务
```

---

## 十四、哪些场景适合 DeepAgents
适合：

```text
1. Deep Research
2. 竞品调研
3. 行业报告生成
4. 代码仓库分析
5. 自动修复 Bug
6. 数据分析报告
7. 长文档总结
8. 多来源资料整理
9. 企业内部复杂流程助手
10. AI 咨询顾问
11. AI 投研助手
12. AI 简历优化顾问
13. AI 课程大纲生成
14. AI Agent 项目设计助手
```

---

## 十五、哪些场景不适合 DeepAgents
不适合：

```text
1. 简单闲聊
2. 单次问答
3. 单工具调用
4. 简单客服查订单
5. 简单 RAG 问答
6. 固定流程审批
7. 高并发低延迟接口
8. 不需要规划的短任务
```

比如：

```text
用户：帮我查订单 10001
```

这没必要上 DeepAgents。

普通 Tool Calling Agent 就够。

---

### 【重点内容】
不要为了炫技什么都用 DeepAgents。

工程里要记住：

```text
能用简单方案解决，就不要上复杂方案。
```

DeepAgents 适合复杂任务。

简单任务用普通 Agent 更稳、更快、成本更低。

---

## 十六、DeepAgents 的核心能力地图

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

可以把 DeepAgents 拆成 6 层：

```text
1. Model Layer
   LLM / Chat Model

2. Tool Layer
   搜索、RAG、数据库、API、代码执行

3. Planning Layer
   任务拆解、Todo、步骤管理

4. Workspace Layer
   文件系统、中间产物、草稿、报告

5. Sub-Agent Layer
   子任务委派、专业 Agent

6. Context Layer
   上下文裁剪、文件读取、状态管理、长期记忆
```

---

## 十七、DeepAgents 默认工具怎么理解
DeepAgents 官方 `create_deep_agent` 参考里列出了默认工具，包括：

```text
write_todos：
管理 todo list

ls / read_file / write_file / edit_file / glob / grep：
文件系统操作

execute：
执行 shell 命令

task：
调用 subagents
```

其中 `execute` 需要后端实现 sandbox 能力，否则会返回错误。

---

### 【重点内容】
这里很关键。

==DeepAgents 和普通 Agent 最大的区别之一，就是它默认更像一个“工作环境”。==

普通 Agent 通常只是：

```text
调用工具
```

DeepAgents 默认会提供：

```text
任务列表
文件系统
子 Agent
执行环境
```

它像是给 Agent 配了一张办公桌、一个文件夹、几个助理和一个待办清单。

---

## 十八、DeepAgents Backend 是什么
Backend 可以理解成：

```text
DeepAgent 的工作区和状态存储后端。
```

官方文档里提到了不同 backend 形式，例如本地文件系统 backend，以及基于 LangGraph store 的 durable store backend。

简单理解：

```text
FilesystemBackend：
把 Agent 的文件写到本地目录。

StoreBackend：
把 Agent 的数据写到 LangGraph Store。
```

---

### 【重点内容】
Backend 是生产环境必须关注的点。

因为复杂任务不是一问一答。

它会产生大量中间文件和状态。

你要考虑：

```text
这些文件存哪里？
不同用户之间怎么隔离？
任务失败后能不能恢复？
长期记忆放哪里？
文件权限怎么控制？
```

这些都是 DeepAgent 工程化的问题。

---

## 十九、DeepAgents 的最小使用示例
这一章先给大家看一个官方风格的最小示例。

注意：这是演示 DeepAgents 的使用形态，实际运行需要安装 deepagents 和对应模型 provider。

```bash
uv add deepagents langchain-openai
```

示例：

```python
from deepagents import create_deep_agent


def search_knowledge_base(query: str) -> str:
    """Search enterprise knowledge base."""
    return f"知识库中与 {query} 相关的资料：订单未发货可以申请退款。"


agent = create_deep_agent(
    model="openai:gpt-4.1",
    tools=[search_knowledge_base],
    system_prompt=(
        "你是企业研究助手。"
        "遇到复杂任务时，先制定计划，再调用工具收集资料，"
        "最后输出结构化结论。"
    ),
)

result = agent.invoke({
    "messages": [
        {
            "role": "user",
            "content": "帮我分析一下电商售后规则里退款相关的知识点。",
        }
    ]
})

print(result)
```

---

### 【重点内容】
这个例子先让学员知道 DeepAgents 怎么用。

核心入口是：

```python
create_deep_agent(...)
```

它接收：

```text
model
tools
system_prompt
backend
subagents
middleware
```

==后面第 47 章我们会正式展开 DeepAgents 的核心架构。==

这一章先重点理解为什么要用它。

---

## 二十、本章教学版代码目标
为了让这一章下载后也能跑，我们先不强依赖真实 `deepagents` 包。

我们写一个教学版：

```text
mini_deep_agent_intro
```

它模拟 DeepAgents 的关键思想：

```text
1. 普通 Agent 只能一步执行
2. Deep Agent 会先规划
3. Deep Agent 会维护 todo list
4. Deep Agent 会把中间结果写入 workspace
5. Deep Agent 会委派 subagent
6. Deep Agent 会最后汇总
```

这不是官方 DeepAgents 实现。

它是教学演示，用来帮助学员理解为什么需要 DeepAgents。

---

## 二十一、本章项目结构
新增目录：

```text
ai-agent-course/
├── app/
│   ├── deepagents_intro/
│   │   ├── __init__.py
│   │   ├── schemas.py
│   │   ├── workspace.py
│   │   ├── tools.py
│   │   ├── ordinary_agent.py
│   │   ├── deep_agent.py
│   │   ├── demo_01_ordinary_agent_problem.py
│   │   ├── demo_02_planning.py
│   │   ├── demo_03_workspace.py
│   │   ├── demo_04_subagents.py
│   │   └── demo_05_deep_agent_full.py
│   │
├── scripts/
│   ├── test_deep46_01_ordinary_agent_problem.py
│   ├── test_deep46_02_planning.py
│   ├── test_deep46_03_workspace.py
│   ├── test_deep46_04_subagents.py
│   └── test_deep46_05_full.py
```

---

## 二十二、创建目录和文件
执行：

```bash
mkdir -p app/deepagents_intro

touch app/deepagents_intro/__init__.py
touch app/deepagents_intro/schemas.py
touch app/deepagents_intro/workspace.py
touch app/deepagents_intro/tools.py
touch app/deepagents_intro/ordinary_agent.py
touch app/deepagents_intro/deep_agent.py
touch app/deepagents_intro/demo_01_ordinary_agent_problem.py
touch app/deepagents_intro/demo_02_planning.py
touch app/deepagents_intro/demo_03_workspace.py
touch app/deepagents_intro/demo_04_subagents.py
touch app/deepagents_intro/demo_05_deep_agent_full.py

touch scripts/test_deep46_01_ordinary_agent_problem.py
touch scripts/test_deep46_02_planning.py
touch scripts/test_deep46_03_workspace.py
touch scripts/test_deep46_04_subagents.py
touch scripts/test_deep46_05_full.py
```

Windows PowerShell：

```powershell
mkdir app\deepagents_intro

New-Item app\deepagents_intro\__init__.py
New-Item app\deepagents_intro\schemas.py
New-Item app\deepagents_intro\workspace.py
New-Item app\deepagents_intro\tools.py
New-Item app\deepagents_intro\ordinary_agent.py
New-Item app\deepagents_intro\deep_agent.py
New-Item app\deepagents_intro\demo_01_ordinary_agent_problem.py
New-Item app\deepagents_intro\demo_02_planning.py
New-Item app\deepagents_intro\demo_03_workspace.py
New-Item app\deepagents_intro\demo_04_subagents.py
New-Item app\deepagents_intro\demo_05_deep_agent_full.py
```

---

## 二十三、定义 Schema
打开：

```text
app/deepagents_intro/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class TodoStatus(str, Enum):
    TODO = "todo"
    DOING = "doing"
    DONE = "done"
    FAILED = "failed"


@dataclass
class TodoItem:
    todo_id: str
    title: str
    status: TodoStatus = TodoStatus.TODO
    result: str | None = None


@dataclass
class AgentTask:
    task_id: str
    goal: str
    user_request: str
    todos: list[TodoItem] = field(default_factory=list)
    workspace_dir: str = "data/deep_agent_workspace"
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class ToolResult:
    tool_name: str
    input: str
    output: str
    success: bool = True


@dataclass
class SubAgentResult:
    agent_name: str
    task: str
    result: str
    success: bool = True


@dataclass
class DeepAgentRunResult:
    task_id: str
    goal: str
    todos: list[TodoItem]
    workspace_files: list[str]
    final_answer: str
    trace: list[str] = field(default_factory=list)
```

---

### 【重点内容】
这里定义的东西很简单。

`TodoItem` 用来表示任务计划。

`AgentTask` 表示用户给 Deep Agent 的复杂任务。

`ToolResult` 表示工具调用结果。

`SubAgentResult` 表示子 Agent 返回结果。

`DeepAgentRunResult` 表示最终运行结果。

这几个对象不是官方 DeepAgents 的源码，只是教学版抽象。

---

## 二十四、实现 Workspace
打开：

```text
app/deepagents_intro/workspace.py
```

写入：

```python
from pathlib import Path


class SimpleWorkspace:
    def __init__(
        self,
        root_dir: str = "data/deep_agent_workspace",
    ):
        self.root_dir = Path(root_dir)
        self.root_dir.mkdir(
            parents=True,
            exist_ok=True,
        )

    def write_file(
        self,
        file_name: str,
        content: str,
    ) -> str:
        path = self.root_dir / file_name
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
        file_name: str,
    ) -> str:
        path = self.root_dir / file_name

        if not path.exists():
            raise FileNotFoundError(
                f"文件不存在：{path}"
            )

        return path.read_text(
            encoding="utf-8",
        )

    def list_files(self) -> list[str]:
        return [
            str(path.relative_to(self.root_dir))
            for path in self.root_dir.rglob("*")
            if path.is_file()
        ]

    def append_file(
        self,
        file_name: str,
        content: str,
    ) -> str:
        old_content = ""

        path = self.root_dir / file_name

        if path.exists():
            old_content = path.read_text(
                encoding="utf-8",
            )

        new_content = old_content + content

        return self.write_file(
            file_name=file_name,
            content=new_content,
        )
```

---

### 【重点内容】
Workspace 是 DeepAgents 很重要的概念。

复杂任务中间结果不能都放 messages。

比如做一份调研报告，至少会产生：

```text
research_notes.md
outline.md
draft.md
final_report.md
```

文件系统可以把中间结果沉淀下来，减少上下文压力。

---

## 二十五、实现教学工具
打开：

```text
app/deepagents_intro/tools.py
```

写入：

```python
from app.deepagents_intro.schemas import ToolResult


class MockResearchTool:
    def search(
        self,
        query: str,
    ) -> ToolResult:
        if "AI Agent 平台" in query or "竞品" in query:
            output = (
                "模拟搜索结果：\n"
                "1. Dify：偏应用编排和企业知识库。\n"
                "2. Coze：偏低门槛 Bot 和工作流搭建。\n"
                "3. LangGraph：偏开发者 Agent 编排框架。\n"
                "4. AutoGen：偏多 Agent 协作研究。\n"
                "5. CrewAI：偏角色化 Agent 团队协作。"
            )
        elif "RAG" in query:
            output = (
                "模拟搜索结果：RAG 企业知识库通常包含文档解析、"
                "Chunk、Embedding、Vector Store、Retrieval、Evaluation。"
            )
        else:
            output = (
                f"模拟搜索结果：找到与「{query}」相关的资料，"
                "但需要进一步整理。"
            )

        return ToolResult(
            tool_name="mock_search",
            input=query,
            output=output,
        )


class MockAnalysisTool:
    def analyze(
        self,
        content: str,
    ) -> ToolResult:
        output = (
            "分析结论：\n"
            "1. 低门槛平台更适合业务人员快速搭建。\n"
            "2. 开发者框架更适合复杂企业系统集成。\n"
            "3. 企业级 Agent 平台通常需要 RAG、工具调用、权限、日志、评估和部署能力。\n"
            "4. 趋势是从单点 Chatbot 走向可编排、可观测、可评估的 Agent 平台。"
        )

        return ToolResult(
            tool_name="mock_analyze",
            input=content,
            output=output,
        )
```

---

## 二十六、普通 Agent 示例
打开：

```text
app/deepagents_intro/ordinary_agent.py
```

写入：

```python
from app.deepagents_intro.tools import MockResearchTool


class OrdinaryAgent:
    """
    普通 Agent 教学版。

    特点：
    1. 不做任务拆解。
    2. 不维护 todo。
    3. 不写 workspace。
    4. 不委派 subagent。
    5. 只根据当前问题直接回答。
    """

    def __init__(self):
        self.search_tool = MockResearchTool()

    def run(
        self,
        user_request: str,
    ) -> str:
        if "调研" in user_request or "竞品" in user_request:
            search_result = self.search_tool.search(user_request)

            return (
                "我查到了一些资料：\n"
                f"{search_result.output}\n\n"
                "简单结论：AI Agent 平台正在从简单聊天机器人，"
                "升级到具备工作流、知识库、工具调用和多 Agent 协作能力的平台。"
            )

        return "这是一个普通 Agent 的简单回答。"
```

---

### 【重点内容】
这个 OrdinaryAgent 故意写得很简单。

它能回答，但有明显问题：

```text
没有计划
没有中间文件
没有任务拆解
没有检查
没有报告结构
```

这正好用来对比 DeepAgent。

---

## 二十七、实现教学版 DeepAgent
打开：

```text
app/deepagents_intro/deep_agent.py
```

写入：

```python
import uuid

from app.deepagents_intro.schemas import (
    AgentTask,
    DeepAgentRunResult,
    SubAgentResult,
    TodoItem,
    TodoStatus,
)
from app.deepagents_intro.tools import (
    MockAnalysisTool,
    MockResearchTool,
)
from app.deepagents_intro.workspace import SimpleWorkspace


class ResearchSubAgent:
    def __init__(self):
        self.search_tool = MockResearchTool()

    def run(
        self,
        task: str,
    ) -> SubAgentResult:
        result = self.search_tool.search(task)

        return SubAgentResult(
            agent_name="ResearchSubAgent",
            task=task,
            result=result.output,
        )


class AnalysisSubAgent:
    def __init__(self):
        self.analysis_tool = MockAnalysisTool()

    def run(
        self,
        task: str,
        content: str,
    ) -> SubAgentResult:
        result = self.analysis_tool.analyze(content)

        return SubAgentResult(
            agent_name="AnalysisSubAgent",
            task=task,
            result=result.output,
        )


class WriterSubAgent:
    def run(
        self,
        task: str,
        research_notes: str,
        analysis_notes: str,
    ) -> SubAgentResult:
        report = f"""
# AI Agent 平台调研报告

## 一、调研目标

{task}

## 二、资料整理

{research_notes}

## 三、分析结论

{analysis_notes}

## 四、总结

AI Agent 平台正在从简单问答工具，演进为集成 RAG、工具调用、工作流编排、多 Agent 协作、权限控制、日志观测和评估体系的企业级智能应用平台。
"""

        return SubAgentResult(
            agent_name="WriterSubAgent",
            task=task,
            result=report.strip(),
        )


class TeachingDeepAgent:
    """
    教学版 DeepAgent。

    模拟 DeepAgents 的几个核心思想：
    1. Planning
    2. Todo
    3. Workspace
    4. Sub-Agent
    5. Review
    6. Final Answer
    """

    def __init__(
        self,
        workspace_dir: str = "data/deep_agent_workspace",
    ):
        self.workspace = SimpleWorkspace(workspace_dir)
        self.research_agent = ResearchSubAgent()
        self.analysis_agent = AnalysisSubAgent()
        self.writer_agent = WriterSubAgent()

    def create_task(
        self,
        user_request: str,
    ) -> AgentTask:
        return AgentTask(
            task_id=f"deep_task_{uuid.uuid4().hex[:12]}",
            goal="完成复杂调研任务，并输出结构化报告。",
            user_request=user_request,
            workspace_dir=str(self.workspace.root_dir),
        )

    def plan(
        self,
        task: AgentTask,
    ) -> list[TodoItem]:
        return [
            TodoItem(
                todo_id="todo_001",
                title="明确用户调研目标",
            ),
            TodoItem(
                todo_id="todo_002",
                title="收集 AI Agent 平台竞品资料",
            ),
            TodoItem(
                todo_id="todo_003",
                title="分析竞品能力和趋势",
            ),
            TodoItem(
                todo_id="todo_004",
                title="生成调研报告初稿",
            ),
            TodoItem(
                todo_id="todo_005",
                title="检查报告结构和遗漏点",
            ),
            TodoItem(
                todo_id="todo_006",
                title="输出最终报告",
            ),
        ]

    def run(
        self,
        user_request: str,
    ) -> DeepAgentRunResult:
        trace: list[str] = []

        task = self.create_task(user_request)
        trace.append(f"创建任务：{task.task_id}")

        task.todos = self.plan(task)
        trace.append("生成 Todo List")

        self.workspace.write_file(
            "todos.md",
            self._format_todos(task.todos),
        )
        trace.append("写入 todos.md")

        self._mark_doing(task.todos, "todo_001")
        self.workspace.write_file(
            "task_goal.md",
            f"# 任务目标\n\n{task.user_request}",
        )
        self._mark_done(
            task.todos,
            "todo_001",
            "已明确用户目标。",
        )
        trace.append("完成目标确认")

        self._mark_doing(task.todos, "todo_002")
        research_result = self.research_agent.run(
            "AI Agent 平台 竞品 调研"
        )
        self.workspace.write_file(
            "research_notes.md",
            research_result.result,
        )
        self._mark_done(
            task.todos,
            "todo_002",
            "已完成竞品资料收集。",
        )
        trace.append("ResearchSubAgent 完成资料收集")

        self._mark_doing(task.todos, "todo_003")
        analysis_result = self.analysis_agent.run(
            task="分析 AI Agent 平台趋势",
            content=research_result.result,
        )
        self.workspace.write_file(
            "analysis_notes.md",
            analysis_result.result,
        )
        self._mark_done(
            task.todos,
            "todo_003",
            "已完成趋势分析。",
        )
        trace.append("AnalysisSubAgent 完成分析")

        self._mark_doing(task.todos, "todo_004")
        writer_result = self.writer_agent.run(
            task=task.user_request,
            research_notes=research_result.result,
            analysis_notes=analysis_result.result,
        )
        self.workspace.write_file(
            "draft_report.md",
            writer_result.result,
        )
        self._mark_done(
            task.todos,
            "todo_004",
            "已生成报告初稿。",
        )
        trace.append("WriterSubAgent 完成报告初稿")

        self._mark_doing(task.todos, "todo_005")
        review_notes = self._review_report(
            writer_result.result
        )
        self.workspace.write_file(
            "review_notes.md",
            review_notes,
        )
        self._mark_done(
            task.todos,
            "todo_005",
            "已完成报告检查。",
        )
        trace.append("完成报告检查")

        self._mark_doing(task.todos, "todo_006")
        final_report = writer_result.result + "\n\n## 五、自检结果\n\n" + review_notes
        self.workspace.write_file(
            "final_report.md",
            final_report,
        )
        self._mark_done(
            task.todos,
            "todo_006",
            "已输出最终报告。",
        )
        trace.append("输出 final_report.md")

        self.workspace.write_file(
            "todos.md",
            self._format_todos(task.todos),
        )

        return DeepAgentRunResult(
            task_id=task.task_id,
            goal=task.goal,
            todos=task.todos,
            workspace_files=self.workspace.list_files(),
            final_answer=final_report,
            trace=trace,
        )

    def _mark_doing(
        self,
        todos: list[TodoItem],
        todo_id: str,
    ) -> None:
        for todo in todos:
            if todo.todo_id == todo_id:
                todo.status = TodoStatus.DOING
                return

    def _mark_done(
        self,
        todos: list[TodoItem],
        todo_id: str,
        result: str,
    ) -> None:
        for todo in todos:
            if todo.todo_id == todo_id:
                todo.status = TodoStatus.DONE
                todo.result = result
                return

    def _format_todos(
        self,
        todos: list[TodoItem],
    ) -> str:
        lines = ["# Todo List", ""]

        for todo in todos:
            lines.append(
                f"- [{todo.status.value}] {todo.todo_id}：{todo.title}"
            )

            if todo.result:
                lines.append(
                    f"  - 结果：{todo.result}"
                )

        return "\n".join(lines)

    def _review_report(
        self,
        report: str,
    ) -> str:
        checks = []

        if "# AI Agent 平台调研报告" in report:
            checks.append("报告标题完整。")
        else:
            checks.append("缺少报告标题。")

        if "竞品" in report or "Dify" in report or "Coze" in report:
            checks.append("包含竞品分析内容。")
        else:
            checks.append("竞品分析内容不足。")

        if "趋势" in report or "总结" in report:
            checks.append("包含趋势总结。")
        else:
            checks.append("缺少趋势总结。")

        return "\n".join(
            f"- {item}"
            for item in checks
        )
```

---

### 【重点内容】
这个教学版 DeepAgent 做了完整流程：

```text
创建任务
生成 Todo
写入 workspace
调用 ResearchSubAgent
调用 AnalysisSubAgent
调用 WriterSubAgent
生成 draft_report
Review
输出 final_report
```

==这就是 DeepAgents 的核心思想。==

不是一步回答，而是持续推进复杂任务。

---

## 二十八、示例一：普通 Agent 的问题
打开：

```text
app/deepagents_intro/demo_01_ordinary_agent_problem.py
```

写入：

```python
from app.deepagents_intro.ordinary_agent import OrdinaryAgent


def main():
    agent = OrdinaryAgent()

    result = agent.run(
        "帮我调研一下 AI Agent 平台竞品，并输出一份结构化报告。"
    )

    print(result)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep46_01_ordinary_agent_problem.py
```

写入：

```python
from app.deepagents_intro.demo_01_ordinary_agent_problem import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_deep46_01_ordinary_agent_problem.py
```

---

### 【重点内容】
运行这个示例以后，可以问学生：

```text
这个结果能用吗？
```

它有资料，也有结论。

但是不够像完整报告。

问题是：

```text
没有计划
没有步骤
没有中间文件
没有分析过程
没有检查
```

这就引出 DeepAgents。

---

## 二十九、示例二：Planning
打开：

```text
app/deepagents_intro/demo_02_planning.py
```

写入：

```python
from app.deepagents_intro.deep_agent import TeachingDeepAgent


def main():
    agent = TeachingDeepAgent()
    task = agent.create_task(
        "帮我调研一下 AI Agent 平台竞品，并输出一份结构化报告。"
    )

    todos = agent.plan(task)

    print("task_id:", task.task_id)
    print("goal:", task.goal)
    print("=" * 80)

    for todo in todos:
        print(todo.todo_id, todo.status.value, todo.title)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep46_02_planning.py
```

写入：

```python
from app.deepagents_intro.demo_02_planning import main


if __name__ == "__main__":
    main()
```

---

## 三十、示例三：Workspace
打开：

```text
app/deepagents_intro/demo_03_workspace.py
```

写入：

```python
from app.deepagents_intro.workspace import SimpleWorkspace


def main():
    workspace = SimpleWorkspace(
        "data/deep_agent_workspace_demo"
    )

    workspace.write_file(
        "research_notes.md",
        "# 研究笔记\n\n这里保存调研过程中的资料。",
    )

    workspace.append_file(
        "research_notes.md",
        "\n\n## 新增资料\n\nAI Agent 平台通常包含 RAG、工具调用、工作流编排和评估能力。",
    )

    print("files:", workspace.list_files())
    print("=" * 80)
    print(workspace.read_file("research_notes.md"))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep46_03_workspace.py
```

写入：

```python
from app.deepagents_intro.demo_03_workspace import main


if __name__ == "__main__":
    main()
```

---

## 三十一、示例四：SubAgents
打开：

```text
app/deepagents_intro/demo_04_subagents.py
```

写入：

```python
from app.deepagents_intro.deep_agent import (
    AnalysisSubAgent,
    ResearchSubAgent,
    WriterSubAgent,
)


def main():
    research_agent = ResearchSubAgent()
    analysis_agent = AnalysisSubAgent()
    writer_agent = WriterSubAgent()

    research_result = research_agent.run(
        "AI Agent 平台 竞品 调研"
    )

    analysis_result = analysis_agent.run(
        task="分析 AI Agent 平台趋势",
        content=research_result.result,
    )

    writer_result = writer_agent.run(
        task="输出 AI Agent 平台竞品调研报告",
        research_notes=research_result.result,
        analysis_notes=analysis_result.result,
    )

    print("research:")
    print(research_result.result)

    print("=" * 80)
    print("analysis:")
    print(analysis_result.result)

    print("=" * 80)
    print("report:")
    print(writer_result.result)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep46_04_subagents.py
```

写入：

```python
from app.deepagents_intro.demo_04_subagents import main


if __name__ == "__main__":
    main()
```

---

## 三十二、示例五：完整 DeepAgent 流程
打开：

```text
app/deepagents_intro/demo_05_deep_agent_full.py
```

写入：

```python
from app.deepagents_intro.deep_agent import TeachingDeepAgent


def main():
    agent = TeachingDeepAgent(
        workspace_dir="data/deep_agent_workspace_full"
    )

    result = agent.run(
        "帮我调研一下 AI Agent 平台竞品，并输出一份结构化报告。"
    )

    print("task_id:", result.task_id)
    print("goal:", result.goal)

    print("=" * 80)
    print("trace:")
    for item in result.trace:
        print("-", item)

    print("=" * 80)
    print("todos:")
    for todo in result.todos:
        print(todo.todo_id, todo.status.value, todo.title, todo.result)

    print("=" * 80)
    print("workspace_files:")
    for file in result.workspace_files:
        print("-", file)

    print("=" * 80)
    print("final_answer:")
    print(result.final_answer)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep46_05_full.py
```

写入：

```python
from app.deepagents_intro.demo_05_deep_agent_full import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_deep46_05_full.py
```

---

## 三十三、DeepAgents 真正上手前要理解的 4 个概念
### 1. Agent 不再只是回答问题
Deep Agent 更像：

```text
执行复杂任务的系统。
```

它不只是输出一句话。

它可能要输出：

```text
报告
文件
代码
分析表
执行计划
多阶段结果
```

---

### 2. Context 不再只是 messages
复杂任务上下文包括：

```text
messages
state
todo
files
memory
tool results
subagent results
external documents
```

==所以 Context 管理会成为核心能力。==

---

### 3. Tools 不再只是外部 API
DeepAgents 里的工具不仅包括：

```text
查订单
查物流
查知识库
```

还包括：

```text
读文件
写文件
编辑文件
搜索文件
执行命令
调用子 Agent
```

这类工具让 Agent 能持续工作。

---

### 4. Agent 需要工作区
复杂 Agent 需要一个 workspace。

这个 workspace 可以是：

```text
本地文件夹
数据库
对象存储
LangGraph Store
沙箱文件系统
```

关键是：

```text
中间产物不要全塞进 Prompt。
```

---

## 三十四、DeepAgents 典型执行流程
```text
用户输入复杂目标
 ↓
DeepAgent 理解目标
 ↓
生成 Todo List
 ↓
写入任务文件
 ↓
按步骤执行
 ↓
调用工具收集资料
 ↓
把资料写入 workspace
 ↓
委派 subagent 完成专业任务
 ↓
读取中间文件
 ↓
汇总生成草稿
 ↓
Review
 ↓
修订
 ↓
输出最终结果
```

---

## 三十五、DeepAgents 和前面课程模块的关系
前面所有能力都可以成为 DeepAgent 的能力组件。

| 前面章节 | DeepAgent 中的作用 |
| --- | --- |
| LLM Provider | DeepAgent 的模型层 |
| Prompt Engineering | DeepAgent 的角色和行为约束 |
| Tool Calling | DeepAgent 调用外部能力 |
| LangChain Tool | DeepAgent 可复用工具 |
| LangGraph State | DeepAgent 底层状态管理 |
| LangGraph Persistence | DeepAgent 断点恢复 |
| HITL | 高风险步骤人工确认 |
| Memory | 用户偏好和长期记忆 |
| RAG 知识库 | DeepAgent 的资料检索能力 |
| Evaluation | DeepAgent 输出质量评估 |


---

## 三十六、DeepAgents 项目落地架构
企业级 DeepAgent 可以这样设计：

```text
FastAPI
 ↓
DeepAgentService
 ↓
create_deep_agent
 ↓
Tools:
  - search_enterprise_kb
  - web_search
  - query_database
  - write_report
  - create_chart
  - send_email
 ↓
Backend:
  - workspace files
  - store
  - checkpoints
 ↓
SubAgents:
  - Researcher
  - Analyst
  - Writer
  - Reviewer
 ↓
Output:
  - final answer
  - report file
  - sources
  - trace
  - evaluation
```

---

## 三十七、面试回答：为什么需要 DeepAgents
可以这样回答：

```text
普通 Agent 更适合短任务，比如查订单、查物流、简单知识库问答。这类任务通常一次工具调用或几轮工具调用就能完成。

但是复杂任务不一样，比如深度调研、代码仓库分析、竞品分析报告、数据分析报告，这些任务需要拆解目标、制定计划、管理 Todo、保存中间结果、调用多个工具、委派子任务、反复检查和修订。

如果只用普通 Tool Calling Agent，很容易出现步骤遗漏、上下文爆炸、中间结果丢失、任务跑偏等问题。

DeepAgents 的价值就在于，它把复杂任务需要的能力封装成一个 Agent Harness，比如 Planning、Todo、Filesystem、Sub-Agent、Context 管理和 Backend，让 Agent 不只是回答问题，而是能持续推进复杂任务。
```

---

## 三十八、面试回答：DeepAgents 和 LangGraph 有什么区别
可以这样回答：

```text
LangGraph 更偏底层编排框架，它提供 State、Node、Edge、Conditional Routing、Checkpoint、HITL 等能力，适合我们自己精细控制 Agent 工作流。

DeepAgents 更偏上层 Agent Harness，它基于 LangChain / LangGraph 的能力，预置复杂任务所需的规划、文件系统、Todo、Sub-Agent 和上下文管理能力。

如果我要做一个高度定制的业务流程，比如电商客服 Agent，我会用 LangGraph 精细设计状态图。如果我要做一个复杂研究任务、代码分析任务或长任务执行助手，我会更倾向使用 DeepAgents，因为它默认就包含复杂任务工作台。
```

---

## 三十九、面试回答：DeepAgents 和 Multi-Agent 有什么区别
可以这样回答：

```text
Multi-Agent 重点解决多个 Agent 如何协作，比如 Supervisor、Worker、Swarm、Handoff 等模式。

DeepAgents 不只是多 Agent。它更关注复杂任务执行所需的一整套能力，比如 Planning、Todo List、Filesystem、Sub-Agent、Context 管理、Backend 和长任务执行。

DeepAgents 可以包含 subagents，所以它能实现 Multi-Agent 协作，但它比单纯 Multi-Agent 更像一个复杂任务 Agent 工作台。
```

---

## 四十、面试回答：哪些场景适合 DeepAgents
可以这样回答：

```text
我会在长任务、复杂任务、多步骤任务里考虑 DeepAgents。

比如 Deep Research、竞品调研、行业分析报告、代码仓库分析、自动生成技术方案、复杂数据分析、多来源资料总结等。

这类任务通常不是一次工具调用能完成的，需要规划、搜索、写中间文件、反复分析、委派子任务、最终生成结构化交付物。

如果只是简单客服问答、订单查询或普通 RAG 问答，我不会上 DeepAgents，因为成本和复杂度没必要。
```

---

## 四十一、简历亮点怎么写
可以写成：

```text
DeepAgents 深度智能体能力建设：
在企业 AI Agent 平台中引入 DeepAgents 思路，用于支持复杂长任务场景，例如竞品调研、行业分析报告、代码仓库分析和 Deep Research。相比普通 Tool Calling Agent，DeepAgents 通过 Planning、Todo 管理、Workspace 文件系统、Sub-Agent 委派和 Context 管理，解决长任务执行中的步骤遗漏、上下文膨胀、中间结果丢失和任务跑偏问题。

在架构设计上，将前期封装的 RAG 知识库、工具调用、LangGraph 状态管理、Memory、HITL 和 Evaluation 能力作为 DeepAgent 的基础组件，使 Agent 能够先拆解任务，再调用工具收集资料，把中间结果写入 workspace，必要时委派 Research / Analysis / Writer / Reviewer 等子 Agent，最终输出结构化报告并保留执行 trace 和来源依据。
```

---

## 四十二、本章常见错误一：把 DeepAgents 理解成更大的 Prompt

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误理解：

```text
DeepAgents = 写一个更复杂的系统提示词
```

正确理解：

```text
DeepAgents = Prompt + Tools + Planning + Workspace + SubAgents + Context + Backend
```

Prompt 只是其中一部分。

---

## 四十三、本章常见错误二：所有任务都用 DeepAgents
错误：

```text
查订单也用 DeepAgents
简单 FAQ 也用 DeepAgents
普通聊天也用 DeepAgents
```

问题：

```text
成本高
延迟高
复杂度高
不稳定因素增加
```

正确：

```text
短任务用普通 Agent；
长任务、复杂任务用 DeepAgents。
```

---

## 四十四、本章常见错误三：没有 workspace

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

如果没有 workspace，中间结果只能放 messages。

结果就是：

```text
上下文越来越长
模型越来越容易忘
成本越来越高
输出越来越乱
```

==复杂任务一定要有 workspace 思维。==

---

## 四十五、本章常见错误四：子 Agent 没有边界
错误：

```text
所有 subagent 都能做所有事
```

正确：

```text
Research Agent 只负责调研
Analysis Agent 只负责分析
Writer Agent 只负责写作
Reviewer Agent 只负责审查
```

子 Agent 要有清晰职责。

---

## 四十六、本章常见错误五：不做 Review
复杂任务不能直接输出。

应该有：

```text
草稿
 ↓
Review
 ↓
修订
 ↓
最终结果
```

尤其报告、代码、方案设计类任务，Review 很重要。

---

## 四十七、本章常见错误六：不考虑安全

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

DeepAgents 可能有文件读写和命令执行能力。

这意味着生产环境一定要考虑：

```text
文件权限
目录隔离
命令沙箱
工具白名单
人工确认
日志审计
敏感信息过滤
```

官方参考也说明，`execute` 工具依赖支持 sandbox 的 backend；如果不是 sandbox backend，执行工具会返回错误。

---

## 四十八、生产环境注意事项
==企业中落地 DeepAgents，要重点考虑：==

```text
1. 每个用户独立 workspace
2. 每个任务独立 task_id
3. 工具调用权限控制
4. 高风险工具需要 HITL
5. 文件读写要做路径限制
6. Shell 执行必须沙箱化
7. 子 Agent 权限不能无限放大
8. 中间文件要可追溯
9. 任务失败要能恢复
10. 输出结果要评估
11. Trace 要记录完整
12. 成本要统计
```

---

## 四十九、本章完整复习
这一章我们完成了：

```text
1. 回顾普通 Agent 的能力
2. 说明普通 Agent 的边界
3. 总结普通 Agent 的 6 个问题
4. 解释 DeepAgents 是什么
5. 解释 DeepAgents 解决什么问题
6. 讲清楚 Planning 的价值
7. 讲清楚 Todo 的价值
8. 讲清楚 Workspace 的价值
9. 讲清楚 Sub-Agent 的价值
10. 讲清楚 Context 管理的价值
11. 对比 DeepAgents 和 LangChain
12. 对比 DeepAgents 和 LangGraph
13. 对比 DeepAgents 和 Multi-Agent
14. 对比 DeepAgents 和 RAG
15. 说明 Deep Research Agent 为什么需要 DeepAgents
16. 总结适合 DeepAgents 的场景
17. 总结不适合 DeepAgents 的场景
18. 展示 create_deep_agent 最小示例
19. 实现教学版 OrdinaryAgent
20. 实现教学版 Workspace
21. 实现教学版 SubAgents
22. 实现教学版 DeepAgent
23. 跑通普通 Agent 对比示例
24. 跑通 Planning 示例
25. 跑通 Workspace 示例
26. 跑通 SubAgents 示例
27. 跑通完整 DeepAgent 流程
28. 准备面试回答话术
29. 准备简历亮点描述
30. 总结生产环境注意事项
```

---

## 五十、课后任务一：对比普通 Agent 和 DeepAgent
要求：

```text
1. 运行 scripts/test_deep46_01_ordinary_agent_problem.py
2. 运行 scripts/test_deep46_05_full.py
3. 对比两者输出
4. 说明普通 Agent 缺少哪些能力
```

---

## 五十一、课后任务二：修改 Planning
要求：

```text
1. 打开 TeachingDeepAgent.plan
2. 新增一个 Todo：整理竞品对比表
3. 新增一个 Todo：输出风险点
4. 重新运行完整流程
5. 查看 todos.md 是否更新
```

---

## 五十二、课后任务三：扩展 Workspace
要求：

```text
1. 新增 delete_file 方法
2. 新增 file_exists 方法
3. 新增 read_all_markdown_files 方法
4. 测试 workspace 文件读写
```

---

## 五十三、课后任务四：新增 ReviewerSubAgent
要求：

```text
1. 创建 ReviewerSubAgent
2. 输入 draft_report
3. 输出 review_notes
4. 检查是否包含标题、竞品、趋势、总结
5. 替换 TeachingDeepAgent._review_report
```

---

## 五十四、课后任务五：设计 Deep Research Agent 流程图
要求画出：

```text
用户研究问题
 ↓
Planning
 ↓
Search
 ↓
Read Sources
 ↓
Write Notes
 ↓
Analyze
 ↓
Draft Report
 ↓
Review
 ↓
Revise
 ↓
Final Report
```

---

## 五十五、课后任务六：思考生产安全
回答：

```text
1. 为什么 shell execute 必须沙箱化？
2. 为什么 workspace 要按用户和任务隔离？
3. 为什么高风险工具需要 HITL？
4. 子 Agent 能不能拥有比主 Agent 更高的权限？
```

---

## 五十六、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 46 章我们就讲完了。

这一章我们正式进入 DeepAgents 阶段。

大家一定要记住：

```text
普通 Agent 适合短任务；
DeepAgents 适合长任务、复杂任务、多步骤任务。
```

==普通 Agent 的核心是：==

```text
LLM + Tools
```

DeepAgents 的核心是：

```text
LLM + Tools + Planning + Todo + Workspace + SubAgents + Context Management
```

它解决的问题不是“能不能调用工具”。

而是：

```text
复杂任务怎么拆？
中间结果放哪里？
任务做到哪一步？
什么时候委派子 Agent？
上下文怎么管理？
最终结果怎么检查？
```

所以 DeepAgents 很适合：

```text
Deep Research
竞品调研
代码仓库分析
行业报告
复杂数据分析
企业级 Agent 平台
```

但也不要滥用。

简单查订单、普通 FAQ、简单 RAG 问答，不需要 DeepAgents。

下一章我们会正式进入 DeepAgents 的核心架构。

---

---

> [!success] 一句话带走
> ==任务一长，问题就从「模型会不会答」变成「状态怎么管、计划怎么改、中间结果放哪」。==

> [!quote] 关于本文档
> 由原始讲义 `第 46 章｜为什么需要 DeepAgents.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
