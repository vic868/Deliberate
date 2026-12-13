---
title: "第 57 章补充｜让一个智能体协调多个专业 Agent"
chapter: "57"
source: "第 57 章｜Supervisor Agent：让一个智能体协调多个专业 Agent.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - multi-agent
  - supervisor
  - 代码实战
---

# 第 57 章补充｜让一个智能体协调多个专业 Agent

> [!abstract] 本章重点
>
> - ==把专业 Agent 封装成 Tool 供 Supervisor 调用== — 在 Supervisor 眼里，另一个 Agent 也是一个工具。
> - ==业务 Agent 与技术 Agent 各司其职== — 提示词不互相污染，输出结构各自固定。
> - ==封装时写清工具描述== — Supervisor 靠描述判断该派给谁。

> [!note] 大白话
>
> - **Agent as Tool**：把一个 Agent 包装成带描述的函数，让上层像调工具一样调它。

> [!info] 导航与来源
> - 原始讲义：[[第 57 章｜Supervisor Agent：让一个智能体协调多个专业 Agent|打开原始讲义]]
> - [[第 56 章｜Multi-Agent 为什么出现|上一章｜第 56 章]]
> - [[第 58 章｜Multi-Agent 协作模式：串行、并行、交接与层级协作|下一章｜第 58 章]]
> - 本章所有内容均保留，未删改原文。

本章定位：从固定的 Multi-Agent Workflow 进阶到动态任务路由。

实战项目：企业项目评审 Supervisor Agent。

==核心技术：LangChain `create_agent()`、LangGraph 执行机制、DeepAgents `create_deep_agent()`。==

本章目标：让协调 Agent 根据用户需求，决定是否调用业务分析 Agent、技术分析 Agent，并整合专业 Agent 的结果。

---

### 一、为什么需要 Supervisor Agent？
第 56 章我们实现了一个固定执行流程：

```text
用户需求
   ↓
业务分析 Agent
   ↓
技术分析 Agent
   ↓
汇总报告
```

这个流程存在一个问题：不管用户问什么，两个 Agent 都会执行。

假设用户提出三个问题：

1. “这个 AI 产品有没有商业价值？”
2. “这个系统应该使用什么技术架构？”
3. “请综合评估这个产品是否值得立项。”

第一个问题主要需要业务分析 Agent。

第二个问题主要需要技术分析 Agent。

第三个问题可能需要两个 Agent 协作。

如果始终执行完整流程，不仅增加模型调用成本，也会增加整体延迟。

因此，我们需要引入一个协调者。

### 二、什么是 Supervisor Agent？
Supervisor 可以理解为多智能体系统中的协调 Agent。

它根据用户任务，决定应该调用哪些专业 Agent，并负责整合结果。

```text
                  用户请求
                     ↓
              Supervisor Agent
                     ↓
           判断任务需要哪些能力
              ↙            ↘
      业务分析 Agent      技术分析 Agent
              ↘            ↙
              Supervisor
                     ↓
                  最终回答
```

Supervisor 的主要职责包括：

+ 理解用户意图。
+ 选择合适的专业 Agent。
+ 为专业 Agent 提供明确任务。
+ 接收并整理专业 Agent 的结果。
+ 在需要时继续调用其他 Agent。
+ 生成最终答复。

注意：Supervisor 不一定需要自己执行所有专业任务。它更重要的价值是**任务路由与协作协调**。

### 三、本章使用什么官方 API？
本章使用 LangChain 官方 `create_agent()` 创建 Supervisor 和两个专业 Agent。

LangChain Agent 本身运行在 LangGraph 执行机制之上。我们把专业 Agent 封装成 Supervisor 可调用的工具，由框架负责模型调用和工具调用循环。

同时，提供一个 DeepAgents 版本的专业 Agent，演示如何把 `create_deep_agent()` 创建的 Agent 接入相同的协作架构。

这里采用工具调用式 Supervisor，而不是手写一个循环，不断判断下一步执行什么。

官方文档：

+ LangChain Agent：[https://docs.langchain.com/oss/python/langchain/agents](https://docs.langchain.com/oss/python/langchain/agents)
+ LangChain Multi-Agent：[https://docs.langchain.com/oss/python/langchain/multi-agent](https://docs.langchain.com/oss/python/langchain/multi-agent)
+ DeepAgents：[https://github.com/langchain-ai/deepagents](https://github.com/langchain-ai/deepagents)

### 四、初始化项目
#### 4.1 创建项目
```bash
mkdir chapter57-supervisor-agent
cd chapter57-supervisor-agent

uv init --python 3.12
uv python pin 3.12
```

#### 4.2 安装依赖
```bash
uv add "langchain>=1.0,<2.0" \
       "langchain-openai>=1.0,<2.0" \
       "langgraph>=1.0,<2.0" \
       "deepagents>=0.3,<1.0" \
       "python-dotenv>=1.0"
```

这些是主版本兼容范围，不是经过本地测试的精确锁定版本。安装后以 `uv.lock` 中实际解析的版本为准。

#### 4.3 配置环境变量
创建 `.env`：

```http
OPENAI_API_KEY=your_api_key
OPENAI_BASE_URL=https://api.deepseek.com
OPENAI_MODEL=deepseek-chat
```

DeepSeek 可以使用兼容 OpenAI Chat Completions 的接口配置。实际使用其他服务时，应根据服务商的文档调整模型名称、接口地址和支持的功能。

项目结构：

```text
chapter57-supervisor-agent/
├── .env
├── .gitignore
├── .python-version
├── pyproject.toml
├── uv.lock
└── main.py
```

`.gitignore`：

```bash
.venv/
.env
__pycache__/
*.py[cod]
```

### 五、完整实战代码
创建 `main.py`：

```python
import os

from dotenv import load_dotenv
from langchain.agents import create_agent
from langchain.tools import tool
from langchain_openai import ChatOpenAI

load_dotenv()

api_key = os.getenv("OPENAI_API_KEY")
base_url = os.getenv("OPENAI_BASE_URL")
model_name = os.getenv("OPENAI_MODEL", "deepseek-chat")

if not api_key:
    raise RuntimeError("请先在 .env 中配置 OPENAI_API_KEY")

model = ChatOpenAI(
    model=model_name,
    api_key=api_key,
    base_url=base_url,
    temperature=0.2,
)


# 1. 创建业务分析 Agent
business_agent = create_agent(
    model=model,
    tools=[],
    system_prompt="""
你是企业产品商业分析专家。

重点分析：
- 目标客户和用户痛点
- 产品价值与业务场景
- 商业风险和关键假设
- 需要验证的数据

只负责业务分析，不负责技术架构设计。
没有可靠数据时，不要编造市场规模、营收或客户数量。
请用中文回答，输出清晰、结构化的结论。
""",
)


# 2. 创建技术分析 Agent
technical_agent = create_agent(
    model=model,
    tools=[],
    system_prompt="""
你是企业 AI 应用架构师。

重点分析：
- 系统模块和技术架构
- 大模型、RAG、工具调用、MCP 的使用必要性
- 数据库、权限、安全和部署
- 实施难点、技术风险和阶段计划

只负责技术分析，不负责商业价值判断。
不要为了使用新技术而堆砌技术。
请用中文回答。
""",
)


# 3. 将业务 Agent 封装成 Supervisor 可以调用的工具
@tool
def analyze_business(requirement: str) -> str:
    """分析产品的商业价值、目标客户、业务需求和商业风险。"""

    result = business_agent.invoke(
        {
            "messages": [
                {
                    "role": "user",
                    "content": requirement,
                }
            ]
        }
    )

    return str(result["messages"][-1].content)


# 4. 将技术 Agent 封装成工具
@tool
def analyze_technology(requirement: str) -> str:
    """分析产品的技术可行性、系统架构、技术风险和实施计划。"""

    result = technical_agent.invoke(
        {
            "messages": [
                {
                    "role": "user",
                    "content": requirement,
                }
            ]
        }
    )

    return str(result["messages"][-1].content)


# 5. 创建 Supervisor Agent
supervisor = create_agent(
    model=model,
    tools=[
        analyze_business,
        analyze_technology,
    ],
    system_prompt="""
你是企业项目评审 Supervisor，负责协调专业分析 Agent。

你可以使用以下工具：
1. analyze_business：业务价值、客户需求、商业风险分析。
2. analyze_technology：技术架构、技术可行性、实施风险分析。

工作原则：

- 商业价值问题优先使用业务分析工具。
- 技术选型、架构和实施问题优先使用技术分析工具。
- 需要综合评估立项时，应结合业务和技术两方面的分析。
- 不相关的专业 Agent 不要无故调用。
- 对缺少证据的数据，明确标注需要验证。
- 工具返回的结果是分析依据，不是绝对事实。
- 不要声称已经执行了实际测试或查询了不存在的业务系统。
- 最终用中文输出结论、依据、风险和后续建议。
""",
)


def main() -> None:
    print("企业项目评审 Supervisor Agent")
    print("输入 exit 退出。\n")

    while True:
        question = input("请输入项目问题：").strip()

        if question.lower() in {"exit", "quit"}:
            break

        if not question:
            continue

        result = supervisor.invoke(
            {
                "messages": [
                    {
                        "role": "user",
                        "content": question,
                    }
                ]
            }
        )

        print("\n===== Supervisor 最终答复 =====")
        print(result["messages"][-1].content)
        print()


if __name__ == "__main__":
    main()
```

运行：

```bash
uv run python main.py
```

### 六、测试三个场景
#### 场景一：只做商业分析
输入：

```text
我准备开发一款面向中小商家的 AI 客服产品。
请重点分析产品的商业价值、目标客户和主要风险。
```

预期行为：

Supervisor 应优先调用 `analyze_business`，而不是无条件调用两个 Agent。

#### 场景二：只做技术分析
输入：

```text
我准备开发一款企业 AI 客服系统。
请重点分析是否需要 RAG、MCP，以及如何接入订单系统。
```

预期行为：

Supervisor 应优先调用 `analyze_technology`。

#### 场景三：综合立项评估
输入：

```text
我们准备开发一款企业 AI 客服产品。
请综合分析商业价值、技术可行性、实施风险，并判断是否值得进入立项评审。
```

预期行为：

Supervisor 应根据任务需要调用两个专业 Agent，再整理成综合报告。

==这些是预期路由行为，不代表每次模型调用都一定选择相同工具。模型决策具有一定不确定性，需要通过测试和日志验证实际路由结果。==

### 七、为什么工具调用式 Supervisor 比手写循环更合适？
如果自己手写循环，通常需要处理：

+ 让模型判断下一步动作。
+ 解析模型输出。
+ 根据动作选择对应 Agent。
+ 把执行结果重新交给模型。
+ 判断任务是否完成。
+ 控制最大循环次数。
+ 处理工具异常和参数错误。

这些工作属于 Agent 执行框架的职责。

本章使用 `create_agent()`，由框架管理模型与工具之间的交互过程。

我们只需要定义工具接口和 Supervisor 的职责。

不过，企业项目仍然需要补充调用超时、失败重试、权限校验、成本统计、调用追踪和最大执行步数等保护措施。

### 八、如何把 DeepAgents 接入 Supervisor？
如果某个专业任务需要更复杂的规划、文件操作或子任务委派，可以使用 DeepAgents。

例如：

```python
from deepagents import create_deep_agent

technical_deep_agent = create_deep_agent(
    model=model,
    tools=[],
    system_prompt="""
你是一名企业技术架构分析专家。
请根据输入需求完成技术方案分析，指出假设、风险和实施阶段。
""",
)
```

然后将 `technical_deep_agent.invoke(...)` 封装在 `analyze_technology` 工具内部。

需要注意：

+ DeepAgents 的高级能力取决于工具、后端、子 Agent 和相关配置。
+ 如果只进行简单文本分析，普通 LangChain Agent 通常就足够。
+ 不要仅仅为了使用 DeepAgents 而额外增加一层架构。

当前实战使用 LangChain `create_agent()` 作为 Supervisor，是因为它足以完成工具路由任务。DeepAgents 是可选的复杂任务处理能力，不是必需的调度器。

### 九、企业落地需要补充什么？
本章是核心协作机制的教学实现，还没有达到生产系统的完整要求。

| 能力 | 生产实现建议 |
| --- | --- |
| 权限控制 | 在工具执行前校验用户、角色、租户和数据范围 |
| 调用限制 | 限制最大工具调用次数、总耗时和模型成本 |
| 错误处理 | 统一异常类型、超时、重试和降级 |
| 可观测性 | 记录 Agent、工具、耗时、Token 和错误 |
| 结果质量 | 对关键输出建立结构化校验和评估集 |
| 数据安全 | 脱敏、密钥管理和最小权限原则 |
| 审批 | 对退款、付款、删除等高风险动作加入人工审批 |


==特别注意：系统提示词中的“不要调用某个工具”只是模型行为约束，不是安全边界。真正的权限控制必须在服务端工具实现中执行。==

### 十、本章总结
本章从固定流程升级到了动态任务路由。

+ 第 56 章：多个专业 Agent 按固定顺序执行。
+ 第 57 章：Supervisor 根据任务决定调用哪些专业 Agent。
+ 第 58 章：进一步比较串行、并行、交接和层级协作等模式。
+ 第 59 章：把这些能力应用于真实的企业数据分析场景。

最重要的一点：**Supervisor 不只是一个负责总结结果的 Agent，它还负责协调专业能力。**

在真实项目中，应根据任务复杂度选择合适的协作模式，并通过实际测试评估路由准确性、执行成本和输出质量。

### 官方文档
+ LangChain Agents：[https://docs.langchain.com/oss/python/langchain/agents](https://docs.langchain.com/oss/python/langchain/agents)
+ LangChain Multi-Agent：[https://docs.langchain.com/oss/python/langchain/multi-agent](https://docs.langchain.com/oss/python/langchain/multi-agent)
+ DeepAgents：[https://github.com/langchain-ai/deepagents](https://github.com/langchain-ai/deepagents)

---

> [!success] 一句话带走
> ==Supervisor 落地常常只需要一步：把专业 Agent 变成可被调用的工具。==

> [!quote] 关于本文档
> 由原始讲义 `第 57 章｜Supervisor Agent：让一个智能体协调多个专业 Agent.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
