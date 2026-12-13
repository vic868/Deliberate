---
title: "第 56 章补充｜从单 Agent 到多智能体协作"
chapter: "56"
source: "第 56 章｜Multi-Agent 为什么出现：从单 Agent 到多智能体协作.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - multi-agent
  - langgraph
  - 代码实战
---

# 第 56 章补充｜从单 Agent 到多智能体协作

> [!abstract] 本章重点
>
> - ==LangChain 与 DeepAgents 各建一个专业 Agent== — 业务分析、技术分析分别有自己的提示与工具。
> - ==LangGraph 共享 State 串起固定流程== — 业务分析 → 技术分析 → 汇总，节点各写各的字段。
> - ==先跑固定顺序，再谈动态路由== — 流程稳定后再引入条件分支，排错成本低。

> [!note] 大白话
>
> - **共享 State**：几个 Agent 共用的一张草稿纸，谁写什么字段提前约定好。

> [!info] 导航与来源
> - 原始讲义：[[第 56 章｜Multi-Agent 为什么出现：从单 Agent 到多智能体协作|打开原始讲义]]
> - [[第 55 章｜项目五：企业 MCP Agent|上一章｜第 55 章]]
> - [[第 57 章｜Supervisor Agent|下一章｜第 57 章]]
> - 本章所有内容均保留，未删改原文。

本章定位：理解 Multi-Agent 的设计动机，并使用 LangChain、LangGraph、DeepAgents 官方 Python API，搭建一个可以运行的多智能体协作案例。

实战项目：企业新产品可行性分析 Agent。

==核心目标：让不同职责的智能体分别分析业务价值和技术可行性，再由 LangGraph 组织协作并生成最终报告。==

---

### 一、本章学习目标
学完这一章，需要掌握以下内容：

1. 理解单 Agent 的能力边界，以及 Multi-Agent 解决的实际问题。
2. 理解 Agent、Workflow、Multi-Agent 之间的区别。
3. 使用 LangChain 官方 `create_agent()` 创建专业 Agent。
4. 使用 DeepAgents 官方 `create_deep_agent()` 创建具备更强任务处理能力的专业 Agent。
5. 使用 LangGraph 官方 `StateGraph`、`START`、`END` 和 `compile()` 编排多个 Agent。
6. 理解 Agent 之间如何传递任务、共享结果和完成协作。
7. 为第 57 章的 Supervisor Agent、第 58 章的协作模式和第 59 章的企业数据分析 Multi-Agent 做准备。

本章不手写 Agent 的模型调用循环，不自行实现 Tool Calling 机制，也不自己模拟 LangGraph 的图执行器。

我们会调用框架提供的 API，把精力放在**智能体职责划分、协作流程和企业业务设计**上。

### 二、为什么会出现 Multi-Agent？
#### 2.1 先看一个真实的业务需求
假设公司准备推出一个 AI 客服产品，管理层希望先判断项目是否值得投入。

系统需要回答：

+ 目标客户是谁？
+ 市场需求是否足够明确？
+ 产品能够解决什么业务问题？
+ 技术实现需要哪些模块？
+ 是否需要 RAG、MCP 或多个业务系统集成？
+ 项目有哪些技术风险？
+ 最终是否建议立项？

如果把所有任务交给一个 Agent，会发生什么？

单 Agent 可能需要同时承担产品经理、业务分析师、技术架构师和风险评估人员的工作。

当任务简单时，一个 Agent 完全可以完成。

但是，当任务变得复杂，单 Agent 就可能遇到一些问题：

**问题一：职责太多。**

一个 Agent 既需要分析商业价值，又需要设计技术架构，还需要判断实施成本。系统提示词会越来越长，任务边界也越来越模糊。

**问题二：上下文越来越复杂。**

分析过程中会产生大量信息。市场分析、技术方案、成本估算和风险评估都混在同一个上下文中，容易造成信息干扰。

**问题三：专业任务之间存在明显差异。**

业务分析关注用户需求、商业价值和投入产出比。

技术分析关注系统架构、依赖关系、技术选型、开发成本和稳定性。

这两类任务的分析方法并不相同。

**问题四：复杂任务不容易拆解和追踪。**

当最终报告出现问题时，我们需要知道是业务分析出了问题，还是技术评估出了问题。

把不同职责拆分开，更容易独立测试、评估和优化。

==因此，我们可以将一个复杂任务拆分成多个具有明确职责的 Agent，让它们协作完成。==

#### 2.2 Multi-Agent 的核心思想
Multi-Agent，中文通常称为多智能体系统。

它不是简单地创建多个大模型，也不是让多个模型随便聊天。

一个合理的 Multi-Agent 系统至少需要考虑以下几个方面：

| 设计维度 | 需要解决的问题 |
| --- | --- |
| 职责划分 | 每个 Agent 负责什么？ |
| 任务分配 | 谁决定调用哪个 Agent？ |
| 信息传递 | Agent 之间传递哪些结果？ |
| 执行顺序 | 哪些任务可以并行，哪些必须串行？ |
| 结果整合 | 谁负责整合多个 Agent 的结果？ |
| 异常处理 | 某个 Agent 失败后怎么办？ |
| 权限控制 | 每个 Agent 可以访问哪些工具和数据？ |


如果只是创建三个 Agent，但没有明确的协作方式，那只是多个独立 Agent，并没有形成完整的多智能体系统。

### 三、Agent、Workflow 和 Multi-Agent 有什么区别？
这三个概念容易混淆，需要先区分清楚。

#### 3.1 单 Agent
一个 Agent 接收用户任务，根据模型判断决定如何处理任务，并在需要时调用工具。

例如：

用户提出问题 → Agent 分析 → 调用工具 → 获取结果 → 生成回答。

适合任务边界明确、工具数量有限的场景。

#### 3.2 Workflow
Workflow 是预先定义好的执行流程。

例如：

开始 → 查询订单 → 查询物流 → 整理结果 → 返回用户。

流程通常由开发人员提前确定，系统不需要让模型决定所有步骤。

#### 3.3 Multi-Agent
Multi-Agent 由多个具备不同职责的 Agent 协作完成任务。

例如：

用户提出项目评估需求 → 业务分析 Agent 评估市场价值 → 技术分析 Agent 评估技术可行性 → 汇总 Agent 生成最终报告。

需要注意：**Multi-Agent 也可以通过固定 Workflow 编排。**

有多个 Agent 不意味着一定要让模型动态决定每一步。

在企业应用中，固定流程往往更容易测试、审计和控制；当任务路由确实需要动态决策时，再引入 Supervisor 等机制。

本章先实现固定协作流程，第 57 章再深入讲解 Supervisor。

### 四、本章项目架构
我们开发一个企业新产品可行性分析系统。

```markdown
            用户输入项目需求
                  |
                  v
               LangGraph
                  |
        +-----------------------------+
        |                             |
        v                             v
业务分析 Agent                  技术分析 Agent
LangChain create_agent          DeepAgents create_deep_agent
        |                             |
        v                             v
商业价值分析                    技术可行性分析
        |                             |
        +-------------+---------------+
                      |
                      v
               LangGraph 汇总节点
                      |
                      v
                 最终分析报告
```

这里使用三类官方 API：

+ LangChain：通过 `create_agent()` 创建业务分析 Agent。
+ DeepAgents：通过 `create_deep_agent()` 创建技术分析 Agent。
+ LangGraph：通过 `StateGraph` 组织整个执行过程，并在节点之间传递共享状态。

需要说明的是，DeepAgents 构建在 LangChain Agent 能力之上，提供更适合复杂任务的高级能力。它不是另一种完全独立的大模型。

本章为了突出不同框架的职责，使用 LangChain 创建业务分析 Agent，使用 DeepAgents 创建技术分析 Agent，再用 LangGraph 编排两者。

==这是一种教学用的组合方式，不代表每个企业项目都必须同时引入三个框架。==

### 五、初始化项目
#### 5.1 创建目录
```bash
mkdir chapter56-multi-agent
cd chapter56-multi-agent

uv init --python 3.13
uv python pin 3.13
```

项目结构如下：

```markdown
chapter56-multi-agent/
├── .env
├── .env.example
├── .gitignore
├── .python-version
├── pyproject.toml
├── uv.lock
└── main.py
```

`uv init` 用于初始化 Python 项目，`uv python pin 3.12` 用于将项目 Python 版本记录到 `.python-version`。

#### 5.2 安装依赖
执行：

```bash
uv add "langchain>=1.0,<2.0" \
       "langchain-openai>=1.0,<2.0" \
       "langgraph>=1.0,<2.0" \
       "deepagents>=0.3,<1.0" \
       "python-dotenv>=1.0"
```

这些是兼容主版本范围，不是永久锁定的精确版本。实际安装的具体版本由 `uv.lock` 记录。

由于 LangChain、LangGraph 和 DeepAgents 的版本持续更新，安装后如果出现 API 不兼容，应优先检查本项目实际锁定的版本与对应官方文档，而不是直接混用不同版本的示例。

#### 5.3 配置环境变量
创建 `.env.example`：

```http
OPENAI_API_KEY=your_api_key
OPENAI_BASE_URL=https://api.deepseek.com
OPENAI_MODEL=deepseek-chat
```

复制为本地配置文件：

```text
cp .env.example .env
```

然后将 `OPENAI_API_KEY` 替换成自己实际使用的 API Key。

这里的 `OPENAI_BASE_URL` 是兼容 OpenAI API 格式的服务地址。使用 DeepSeek 时可以配置为 `https://api.deepseek.com`；使用其他兼容服务时，应替换成对应服务商提供的地址。

==注意：环境变量名称虽然带有 `OPENAI`，但并不代表必须调用 OpenAI 的模型。==

创建 `.gitignore`：

```bash
.venv/
.env
__pycache__/
*.py[cod]
```

不要将真实 API Key 提交到 Git 仓库。

### 六、编写完整实战代码
本章只需要一个 `main.py`，先把核心协作流程讲清楚。

#### 6.1 完整代码：main.py
```python
import os
from typing import TypedDict

from dotenv import load_dotenv
from deepagents import create_deep_agent
from langchain.agents import create_agent
from langchain_openai import ChatOpenAI
from langgraph.graph import END, START, StateGraph


# 1. 加载环境变量
load_dotenv()

api_key = os.getenv("OPENAI_API_KEY")
base_url = os.getenv("OPENAI_BASE_URL")
model_name = os.getenv("OPENAI_MODEL", "deepseek-chat")

if not api_key:
    raise RuntimeError(
        "没有配置 OPENAI_API_KEY，请检查项目根目录下的 .env 文件。"
    )


# 2. 创建模型实例
# LangChain 与 DeepAgents 都使用这个模型配置。
model = ChatOpenAI(
    model=model_name,
    api_key=api_key,
    base_url=base_url,
    temperature=0.2,
)


# 3. 创建业务分析 Agent：使用 LangChain 官方 API
business_agent = create_agent(
    model=model,
    tools=[],
    system_prompt="""
你是一名企业产品与商业分析专家。

你的职责：
1. 分析目标客户和核心业务问题。
2. 分析产品价值和潜在应用场景。
3. 判断需求是否明确，指出关键假设。
4. 分析商业风险、推广难点和收益衡量方式。

输出要求：
- 使用中文。
- 结论必须有清晰的推理依据。
- 不要编造市场规模、客户数据或财务数字。
- 缺少数据时明确标注“需要进一步验证”。
- 只负责业务与商业分析，不负责设计具体技术架构。
""",
)


# 4. 创建技术分析 Agent：使用 DeepAgents 官方 API
technical_agent = create_deep_agent(
    model=model,
    tools=[],
    system_prompt="""
你是一名企业 AI 应用架构师。

你的职责：
1. 分析系统实现所需的主要模块。
2. 评估大模型、RAG、工具调用、MCP、数据库等技术
   是否有必要使用。
3. 分析系统集成、权限、安全、可观测性和部署方面的风险。
4. 给出分阶段实施建议。
5. 指出技术方案依赖哪些尚未确认的业务条件。

输出要求：
- 使用中文。
- 只提出与需求相关的技术方案，不要为了使用新技术而堆砌技术。
- 不要虚构已经完成的系统或测试结果。
- 对没有充分信息的结论明确说明假设。
- 只负责技术分析，不负责最终商业立项决策。
""",
)


# 5. 定义 LangGraph 的共享状态
class ProjectState(TypedDict, total=False):
    project_requirement: str
    business_analysis: str
    technical_analysis: str
    final_report: str


# 6. 定义业务分析节点
def analyze_business(state: ProjectState) -> dict:
    """调用业务分析 Agent。"""

    result = business_agent.invoke(
        {
            "messages": [
                {
                    "role": "user",
                    "content": (
                        "请对下面的产品需求进行业务分析。\n\n"
                        f"{state['project_requirement']}"
                    ),
                }
            ]
        }
    )

    answer = result["messages"][-1].content

    return {
        "business_analysis": answer,
    }


# 7. 定义技术分析节点
def analyze_technology(state: ProjectState) -> dict:
    """调用技术分析 Agent。"""

    result = technical_agent.invoke(
        {
            "messages": [
                {
                    "role": "user",
                    "content": (
                        "请对下面的产品需求进行技术可行性分析。\n\n"
                        f"{state['project_requirement']}"
                    ),
                }
            ]
        }
    )

    answer = result["messages"][-1].content

    return {
        "technical_analysis": answer,
    }


# 8. 定义汇总节点
def generate_report(state: ProjectState) -> dict:
    """整合两个专业 Agent 的分析结果。"""

    report_prompt = f"""
你是一名企业项目评审负责人。

请基于下面两份分析结果，输出一份新产品可行性评估报告。

【原始需求】
{state["project_requirement"]}

【业务分析结果】
{state["business_analysis"]}

【技术分析结果】
{state["technical_analysis"]}

请按以下结构输出：

一、项目背景与目标
二、业务价值分析
三、技术实现建议
四、主要风险与待验证假设
五、建议的实施阶段
六、是否建议进入下一阶段评审

要求：
    1. 区分已知信息、分析判断和待验证假设。
2. 不得编造业务数据或测试结果。
3. 不要将技术可行性直接等同于商业可行性。
4. 对信息不足的地方，给出需要补充的数据。
5. 最终结论应谨慎，并说明判断依据。
"""

    result = model.invoke(report_prompt)

    return {
        "final_report": str(result.content),
    }


# 9. 使用 LangGraph 官方 StateGraph 编排
builder = StateGraph(ProjectState)

builder.add_node("business_analysis", analyze_business)
builder.add_node("technical_analysis", analyze_technology)
builder.add_node("generate_report", generate_report)

# 本章采用固定流程：
# 先做业务分析，再做技术分析，最后汇总。
builder.add_edge(START, "business_analysis")
builder.add_edge("business_analysis", "technical_analysis")
builder.add_edge("technical_analysis", "generate_report")
builder.add_edge("generate_report", END)

# 编译成可以执行的图
project_graph = builder.compile()


# 10. 运行项目
def main() -> None:
    requirement = """
我们计划为中小型电商企业开发一款 AI 客服产品。

产品希望帮助商家处理常见商品咨询、订单状态查询、
退换货政策查询和售后问题。

初期先服务少量试点商家，希望控制开发成本，
并且需要考虑后续接入商家的订单系统、商品系统和知识库。

目前还没有准确的客户数量、预算和业务效果数据。
请评估这个产品是否值得进入下一阶段的立项评审。
"""

    result = project_graph.invoke(
        {
            "project_requirement": requirement,
        }
    )

    print("\n" + "=" * 60)
    print("企业新产品可行性分析报告")
    print("=" * 60)
    print(result["final_report"])


if __name__ == "__main__":
    main()
```

#### 6.2 运行项目
在项目根目录执行：

```bash
uv run python main.py
```

首次运行需要能够访问所配置的模型服务，并且 API Key 有效。

==模型输出会随模型版本、提示词和采样设置变化，因此不应把某次运行结果当成固定输出。==

### 七、逐段理解代码
#### 7.1 为什么使用 ChatOpenAI？
```text
model = ChatOpenAI(
    model=model_name,
    api_key=api_key,
    base_url=base_url,
    temperature=0.2,
)
```

`ChatOpenAI` 是 LangChain 提供的模型集成类。

它负责处理与兼容 OpenAI Chat Completions 接口的服务进行交互。

本章将模型配置集中起来，业务 Agent、技术 Agent 和汇总节点共用同一个模型实例。

需要注意：**使用 OpenAI 兼容接口，不代表所有模型服务的功能都完全一致。** 如果以后启用工具调用、结构化输出或多模态能力，需要确认所选模型服务是否支持相应功能。

#### 7.2 为什么业务 Agent 使用 create_agent？
```text
business_agent = create_agent(
    model=model,
    tools=[],
    system_prompt="...",
)
```

`create_agent()` 是 LangChain 当前推荐的 Agent 创建入口。

它负责将模型、工具、系统提示词等配置组织成可执行的 Agent 图。

本章没有为业务 Agent 配置工具，因此它主要根据用户提供的需求进行分析。

如果后续接入真实业务数据，可以将经过权限校验的查询工具交给 Agent 使用，例如查询商品目录、客户反馈或业务指标。

#### 7.3 为什么技术 Agent 使用 create_deep_agent？
```python
technical_agent = create_deep_agent(
    model=model,
    tools=[],
    system_prompt="...",
)
```

DeepAgents 适合进一步构建复杂任务处理能力，提供高级的 Agent 组织与任务执行能力。

不过，本章没有配置文件系统、搜索工具或其他外部工具，所以并没有充分发挥 DeepAgents 的全部优势。

这里主要用于演示官方 API 的创建方式，以及如何把不同实现方式的专业 Agent 放入统一编排流程。

**如果只是进行一次简单的技术分析，使用 LangChain **`**create_agent()**`** 就足够了。** 生产项目是否需要 DeepAgents，应由任务复杂度、上下文管理、工具需求和维护成本决定。

#### 7.4 为什么要定义 ProjectState？
```python
class ProjectState(TypedDict, total=False):
    project_requirement: str
    business_analysis: str
    technical_analysis: str
    final_report: str
```

这是 LangGraph 的共享状态定义。

它描述图执行过程中需要保存的数据：

+ `project_requirement`：用户输入的原始需求。
+ `business_analysis`：业务 Agent 的分析结果。
+ `technical_analysis`：技术 Agent 的分析结果。
+ `final_report`：最后生成的报告。

`total=False` 表示这些字段不是每次都必须全部出现在状态中。

例如，刚开始执行时只传入 `project_requirement`，后续节点逐步补充其他字段。

#### 7.5 为什么节点只返回字典？
```python
return {
    "business_analysis": answer,
}
```

LangGraph 节点接收当前状态，返回本次需要更新的状态字段。

业务分析节点不需要自己负责后续调用哪个 Agent，它只需要完成当前职责并返回结果。

下一步执行哪个节点，由图的边关系决定。

==这正是框架编排与手写执行循环的区别之一。==

#### 7.6 为什么要调用 compile()？
```python
project_graph = builder.compile()
```

`StateGraph` 用于定义图结构。

`add_node()` 注册节点，`add_edge()` 定义执行关系，而 `compile()` 将图定义编译成可以执行的图对象。

之后就可以使用：

```python
result = project_graph.invoke(
    {
        "project_requirement": requirement,
    }
)
```

启动整个流程。

调用者只需要提交输入状态，不需要自行维护节点调用顺序。

### 八、运行时到底发生了什么？
假设用户提出：

“我们准备开发一款 AI 客服产品，是否值得立项？”

执行顺序如下：

**第一步：业务分析 Agent 执行。**

它分析用户需求、目标客户、业务价值、潜在收益和需要验证的商业假设。

**第二步：技术分析 Agent 执行。**

它分析可能涉及的大模型、知识库、订单系统集成、权限控制、部署方式和技术风险。

**第三步：汇总节点执行。**

汇总节点读取原始需求和两个专业 Agent 的分析结果，再调用模型生成综合报告。

**第四步：返回结果。**

LangGraph 将最终状态返回给调用者，程序打印 `final_report`。

这里有一个需要特别注意的设计点：

本章的两个 Agent 是按照固定顺序执行的。技术 Agent 不会动态决定自己是否需要调用其他 Agent，也没有由 Supervisor 负责路由。

这种方式的优点是结构简单、执行过程明确，适合先建立对多智能体协作的认识。

### 九、为什么这里使用 LangGraph，而不是直接调用两个 Agent？
当然可以在普通 Python 代码中先调用业务 Agent，再调用技术 Agent，最后生成报告。

但当流程继续扩展时，代码很容易逐渐变成一个复杂的函数集合。

例如后续可能增加：

+ 法务风险分析 Agent。
+ 财务成本分析 Agent。
+ 安全合规 Agent。
+ 人工审核节点。
+ 失败重试与条件分支。
+ 执行状态持久化。
+ 中断后恢复执行。

LangGraph 的价值在于把这些步骤组织成显式的图结构。

未来可以通过添加节点、条件边和持久化能力扩展流程，而不是将所有业务逻辑塞进一个越来越庞大的函数。

这并不意味着所有任务都必须使用 LangGraph。简单的单 Agent 请求完全可以直接调用 Agent API；当任务出现多步骤状态管理、分支或多个 Agent 协作需求时，LangGraph 才更有价值。

### 十、本章的一个重要限制：这是固定协作流程
本章虽然实现了多个 Agent 协作，但它不是完整的动态 Supervisor 系统。

它目前有以下限制：

1. 执行顺序固定，无法根据任务自动选择 Agent。
2. 业务分析和技术分析串行执行，没有并行处理。
3. 两个 Agent 没有自己的业务查询工具。
4. 没有保存跨请求的持久化状态。
5. 没有加入超时、重试、成本统计、人工审核等生产能力。
6. 汇总模型会基于前序结果生成结论，但尚未通过独立评审 Agent 验证结论质量。

这些是本章的教学边界，不应被包装成已经具备的企业生产能力。

如果业务分析和技术分析完全独立，后续可以研究 LangGraph 的并行分支编排。

如果希望模型根据用户问题动态选择专业 Agent，则可以在下一章引入 Supervisor 模式。

如果需要多个 Agent 根据任务动态相互移交控制权，还可以研究其他多智能体协作模式。

### 十一、企业项目什么时候需要 Multi-Agent？
并不是 Agent 越多，系统就越智能。

可以从以下几个维度判断是否值得拆分：

| 判断维度 | 更适合单 Agent | 可以考虑 Multi-Agent |
| --- | --- | --- |
| 任务复杂度 | 单一、边界清楚 | 涉及多个专业领域 |
| 工具数量 | 少量工具，职责接近 | 工具很多，职责差异明显 |
| 上下文 | 输入较短、信息简单 | 多种信息需要独立处理 |
| 执行流程 | 简单的一次调用 | 多步骤、多分支、需要协作 |
| 质量要求 | 单次回答即可 | 需要独立分析、复核或交叉验证 |
| 运维成本 | 希望结构简单 | 能够承担多 Agent 的调用和调试成本 |


拆分之前还要考虑成本。

==多个 Agent 往往意味着更多模型调用、更高的延迟、更复杂的日志追踪和更多故障点。==

因此，企业设计时要比较单 Agent 方案与 Multi-Agent 方案的实际效果，而不是只看架构是否复杂。

### 十二、本章总结
这一章重点不是让大家记住三个框架的名字，而是理解它们在系统中的职责。

+ **LangChain**：创建和配置通用 Agent，管理模型、工具和提示词。
+ **DeepAgents**：在 LangChain Agent 能力基础上，提供适合复杂任务的高级能力。
+ **LangGraph**：将多个节点和 Agent 组织成可执行的状态图。

本章的实战完成了一个固定流程的多智能体系统：业务 Agent 负责商业分析，技术 Agent 负责技术评估，LangGraph 负责流程编排，最终模型负责汇总报告。

后续章节会逐步增加动态任务分配、Agent 之间的协作机制，以及面向企业数据分析的实际业务能力。

### 十三、课后练习
#### 练习一：增加一个风险分析 Agent
使用 LangChain `create_agent()` 新建一个风险分析 Agent，让它分析：

+ 数据安全风险。
+ 用户隐私风险。
+ 系统稳定性风险。
+ 业务落地风险。

然后将其添加到 LangGraph 图中，并将分析结果传递给汇总节点。

#### 练习二：比较不同的 Agent 设计
分别用 LangChain `create_agent()` 和 DeepAgents `create_deep_agent()` 创建一个不带工具的分析 Agent。

比较：

+ 配置方式。
+ 输出质量。
+ 复杂任务处理需求。
+ 运行成本与延迟。
+ 引入高级能力的必要性。

注意：不能只凭框架名称判断哪种方案更好，应使用相同任务和评价标准进行对比。

#### 练习三：增加一个人工审核节点
在生成最终报告后，增加一个人工审核步骤。

思考：

+ 哪些结论需要人工确认？
+ 审核未通过时是否允许重新分析？
+ 如何记录审核人、审核时间和修改原因？

#### 练习四：画出你的 Agent 协作图
以“企业售后 Agent”为例，设计以下节点：

+ 用户问题分类。
+ 订单信息分析。
+ 售后政策检索。
+ 退款风险分析。
+ 最终回复生成。

明确每个节点的输入、输出和执行顺序，再使用 LangGraph API 实现。

---

### 官方文档参考
以下文档用于核对当前官方 API 与版本变化：

1. LangChain Agent API：[https://reference.langchain.com/python/langchain/agents/factory/create_agent](https://reference.langchain.com/python/langchain/agents/factory/create_agent)
2. LangGraph API：[https://reference.langchain.com/python/langgraph/overview](https://reference.langchain.com/python/langgraph/overview)
3. LangGraph Quickstart：[https://docs.langchain.com/oss/python/langgraph/quickstart](https://docs.langchain.com/oss/python/langgraph/quickstart)
4. LangChain 官方文档：[https://docs.langchain.com/oss/python/langchain/overview](https://docs.langchain.com/oss/python/langchain/overview)
5. DeepAgents 官方项目：[https://github.com/langchain-ai/deepagents](https://github.com/langchain-ai/deepagents)

**讲师提醒：** 讲解时建议先展示单 Agent 如何承担所有工作，再展示拆分职责后的协作图，最后运行代码。这样学员更容易理解为什么需要 Multi-Agent，而不是一上来就学习复杂的图结构。

---

> [!success] 一句话带走
> ==多智能体的最小可运行形态，就是「多个专业节点 + 一份共享状态」。==

> [!quote] 关于本文档
> 由原始讲义 `第 56 章｜Multi-Agent 为什么出现：从单 Agent 到多智能体协作.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
