---
title: "第 58 章｜Multi-Agent 协作模式"
chapter: "58"
source: "第 58 章｜Multi-Agent 协作模式：串行、并行、交接与层级协作.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - multi-agent
  - 协作模式
  - langgraph
---

# 第 58 章｜Multi-Agent 协作模式

> [!abstract] 本章重点
>
> - ==四种模式：串行、并行、交接、层级== — 分别对应有依赖、可同时做、中途换人、上级派活。
> - ==并行用 fan-out / fan-in 汇合结果== — 分出去容易，怎么合、冲突听谁的才是难点。
> - ==条件路由只决定「执行哪个专业节点」== — 不要让它顺手改业务逻辑，职责越单一越好。
> - ==共享状态是四种模式共同的地基== — 模式怎么变，节点间的字段约定都得先定好。

> [!note] 大白话
>
> - **交接 Handoff**：一个 Agent 把控制权连同上下文转给另一个 Agent。

> [!info] 导航与来源
> - 原始讲义：[[第 58 章｜Multi-Agent 协作模式：串行、并行、交接与层级协作|打开原始讲义]]
> - [[第 57 章｜Supervisor Agent|上一章｜第 57 章]]
> - [[第 59 章｜项目六：AI 数据分析 Multi-Agent|下一章｜第 59 章]]
> - 本章所有内容均保留，未删改原文。

本章定位：掌握不同的多智能体协作模式，学会根据业务需求选择编排方式。

实战项目：企业项目评审与风险分析系统。

==核心技术：LangChain `create_agent()`、LangGraph `StateGraph`、条件边、并行分支，以及 DeepAgents `create_deep_agent()`。==

本章原则：使用官方框架 API 完成 Agent 创建和任务编排，不手写模型调用循环来模拟 Agent。

---

### 一、为什么需要不同的协作模式？
第 57 章我们实现了 Supervisor Agent。Supervisor 根据用户问题，决定调用业务分析 Agent 还是技术分析 Agent。

但企业任务并不只有一种执行方式。

例如，评估一个新产品时：

+ 业务分析和技术分析可以分别进行。
+ 两份分析都完成后，才能生成最终评审报告。
+ 如果用户只问技术选型，就不需要做完整商业分析。
+ 如果技术分析发现安全风险，还可以追加安全评估。
+ 如果风险较高，可以转交人工审批。

这些场景需要不同的编排方式。

### 二、四种常见的 Multi-Agent 协作模式
#### 2.1 串行协作
Agent A → Agent B → Agent C

前一个 Agent 的结果传给下一个 Agent。

适合：

+ 先识别问题，再制定方案。
+ 先做业务分析，再做技术设计。
+ 先生成报告，再由审查 Agent 检查。

优点是执行顺序明确、容易追踪。

缺点是总耗时可能较长，前序结果质量也会影响后续任务。

#### 2.2 并行协作
  <img src="https://cdn.nlark.com/yuque/0/2026/png/207857/1793064070715-cce3d80c-ec40-4e11-af53-d4e5de708e83.png" width="269" height="60" title="" crop="0,0,1,1" id="u0d28d092" class="ne-image">

多个 Agent 处理相互独立的任务，完成后再汇总。

适合：

+ 商业价值分析与技术风险分析。
+ 多个独立的数据指标分析。
+ 多个独立的文档审核任务。

优点是可以缩短总耗时。

但并行不一定总是更快。如果模型服务存在限流、共享资源争用或某个分支耗时很长，实际效果可能不明显。

#### 2.3 动态交接
用户 → Agent A → Agent B → Agent C

一个 Agent 判断当前任务不属于自己的职责，主动将任务交给另一个 Agent。

适合：

+ 客服识别出退款问题后交给售后 Agent。
+ 技术支持发现账号问题后交给账号服务 Agent。
+ 通用 Agent 根据用户需求切换到专业 Agent。

这种模式强调控制权的转移，而不仅仅是把多个结果放到一起。

#### 2.4 层级协作
<img src="https://cdn.nlark.com/yuque/0/2026/png/207857/1793064109042-41958e42-d214-4801-bee1-589c984c11d6.png" width="208" height="99" title="" crop="0,0,1,1" id="SlgrT" class="ne-image">

Supervisor 管理多个专业 Agent，必要时还可以管理下一级协调者。

适合复杂企业系统，例如数据分析平台、企业知识助手和研发效能平台。

缺点是层级过多会增加调用成本、调试难度和故障传播风险。

### 三、本章实战怎么设计？
我们使用同一个项目需求，分别演示三种不同的编排方式：

1. 串行：业务分析完成后，再进行技术分析。
2. 并行：业务分析和技术分析同时启动，最后汇总。
3. 条件路由：根据用户问题，选择业务分析或技术分析。

==三种方式使用相同的专业 Agent，便于理解区别。==

动态交接与层级协作则在本章后半部分介绍其适用边界，以及如何使用 LangChain 和 DeepAgents 官方 API 实现。

### 四、初始化项目
```bash
mkdir chapter58-agent-collaboration
cd chapter58-agent-collaboration

uv init --python 3.12
uv python pin 3.12

uv add "langchain>=1.0,<2.0" \
       "langchain-openai>=1.0,<2.0" \
       "langgraph>=1.0,<2.0" \
       "deepagents>=0.3,<1.0" \
       "python-dotenv>=1.0"
```

创建 `.env`：

```bash
OPENAI_API_KEY=your_api_key
OPENAI_BASE_URL=https://api.deepseek.com
OPENAI_MODEL=deepseek-chat
```

项目结构：

```text
chapter58-agent-collaboration/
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
from typing import Literal, TypedDict

from dotenv import load_dotenv
from langchain.agents import create_agent
from langchain_openai import ChatOpenAI
from langgraph.graph import END, START, StateGraph

load_dotenv()

api_key = os.getenv("OPENAI_API_KEY")
base_url = os.getenv("OPENAI_BASE_URL")
model_name = os.getenv("OPENAI_MODEL", "deepseek-chat")

if not api_key:
    raise RuntimeError("请先配置 OPENAI_API_KEY")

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
你是企业产品商业分析师。
分析目标客户、业务痛点、商业价值、关键假设和业务风险。
不要编造市场规模、客户数量或收入数据。
请使用中文结构化输出。
""",
)


# 2. 创建技术分析 Agent
technical_agent = create_agent(
    model=model,
    tools=[],
    system_prompt="""
你是企业 AI 应用架构师。
分析系统模块、技术选型、集成方案、权限、安全、部署和实施风险。
不要为了使用新技术而堆砌技术。
请使用中文结构化输出。
""",
)


# 3. 定义 LangGraph 共享状态
class CollaborationState(TypedDict, total=False):
    question: str
    mode: Literal["sequential", "parallel", "conditional"]
    route: Literal["business", "technical", "both"]
    business_result: str
    technical_result: str
    final_result: str


# 4. 专业 Agent 节点
def run_business(state: CollaborationState) -> dict:
    result = business_agent.invoke(
        {
            "messages": [
                {
                    "role": "user",
                    "content": state["question"],
                }
            ]
        }
    )
    return {"business_result": str(result["messages"][-1].content)}


def run_technical(state: CollaborationState) -> dict:
    result = technical_agent.invoke(
        {
            "messages": [
                {
                    "role": "user",
                    "content": state["question"],
                }
            ]
        }
    )
    return {"technical_result": str(result["messages"][-1].content)}


# 5. 汇总节点
def summarize(state: CollaborationState) -> dict:
    business_result = state.get(
        "business_result",
        "本次没有执行业务分析。",
    )
    technical_result = state.get(
        "technical_result",
        "本次没有执行技术分析。",
    )

    prompt = f"""
请根据下面的结果生成最终答复。

用户问题：
{state["question"]}

业务分析：
{business_result}

技术分析：
{technical_result}

要求：
1. 不要将缺失结果编造成已完成的分析。
2. 区分事实、判断和待验证假设。
3. 根据用户原始问题组织答案。
4. 使用中文。
"""

    response = model.invoke(prompt)
    return {"final_result": str(response.content)}


# 6. 构建串行 Workflow
sequential_builder = StateGraph(CollaborationState)
sequential_builder.add_node("business", run_business)
sequential_builder.add_node("technical", run_technical)
sequential_builder.add_node("summary", summarize)

sequential_builder.add_edge(START, "business")
sequential_builder.add_edge("business", "technical")
sequential_builder.add_edge("technical", "summary")
sequential_builder.add_edge("summary", END)

sequential_graph = sequential_builder.compile()


# 7. 构建并行 Workflow
parallel_builder = StateGraph(CollaborationState)
parallel_builder.add_node("business", run_business)
parallel_builder.add_node("technical", run_technical)
parallel_builder.add_node("summary", summarize)

parallel_builder.add_edge(START, "business")
parallel_builder.add_edge(START, "technical")

parallel_builder.add_edge("business", "summary")
parallel_builder.add_edge("technical", "summary")
parallel_builder.add_edge("summary", END)

parallel_graph = parallel_builder.compile()


# 8. 条件路由：只决定执行哪个专业节点
def choose_route(
    state: CollaborationState,
) -> Literal["business", "technical", "both"]:
    prompt = f"""
判断用户问题需要哪些分析能力。

只能返回以下一个标签：
business
technical
both

business：主要分析商业价值、客户、市场、业务需求。
technical：主要分析架构、技术选型、开发、部署、安全。
both：需要综合分析商业价值和技术可行性。

用户问题：
{state["question"]}
"""

    response = model.invoke(prompt)
    value = str(response.content).strip().lower()

    if value == "business":
        return "business"

    if value == "technical":
        return "technical"

    return "both"


def route_after_classification(
    state: CollaborationState,
) -> Literal["business", "technical", "both"]:
    return state["route"]


def classify_question(state: CollaborationState) -> dict:
    route = choose_route(state)
    return {"route": route}


def build_conditional_graph():
    builder = StateGraph(CollaborationState)

    builder.add_node("classify", classify_question)
    builder.add_node("business", run_business)
    builder.add_node("technical", run_technical)
    builder.add_node("summary", summarize)

    builder.add_edge(START, "classify")

    builder.add_conditional_edges(
        "classify",
        route_after_classification,
        {
            "business": "business",
            "technical": "technical",
            "both": "business",
        },
    )

    # 为保持示例简洁，both 路由先执行业务分析，
    # 再通过条件边进入技术分析。
    # 其他路由在各自分析后进入汇总。
    def next_after_business(
        state: CollaborationState,
    ) -> Literal["technical", "summary"]:
        if state["route"] == "both":
            return "technical"
        return "summary"

    builder.add_conditional_edges(
        "business",
        next_after_business,
        {
            "technical": "technical",
            "summary": "summary",
        },
    )

    builder.add_edge("technical", "summary")
    builder.add_edge("summary", END)

    return builder.compile()


conditional_graph = build_conditional_graph()


def main() -> None:
    question = """
我们计划开发一款面向中小商家的 AI 客服产品，
希望帮助商家处理商品咨询、订单查询和售后问题。
目前缺少准确的预算、客户数量和业务效果数据。
请评估项目的商业价值和技术可行性。
"""

    print("\n===== 串行协作 =====")
    sequential_result = sequential_graph.invoke(
        {
            "question": question,
            "mode": "sequential",
        }
    )
    print(sequential_result["final_result"])

    print("\n===== 并行协作 =====")
    parallel_result = parallel_graph.invoke(
        {
            "question": question,
            "mode": "parallel",
        }
    )
    print(parallel_result["final_result"])

    print("\n===== 条件路由 =====")
    conditional_result = conditional_graph.invoke(
        {
            "question": question,
            "mode": "conditional",
        }
    )
    print("路由结果：", conditional_result["route"])
    print(conditional_result["final_result"])


if __name__ == "__main__":
    main()
```

运行：

```bash
uv run python main.py
```

#### 代码说明
+ `create_agent()` 创建专业 Agent。
+ `StateGraph` 定义协作图。
+ `add_edge()` 定义固定执行关系。
+ `add_conditional_edges()` 根据状态返回值选择下一个节点。
+ `compile()` 编译可执行图。
+ `invoke()` 启动图执行。

==本示例中的分类函数使用模型判断路由，但这只是教学实现。生产系统建议使用结构化输出、合法标签校验、失败兜底和权限检查，避免模型返回无效路由。==

### 六、一个需要注意的并行问题
LangGraph 的并行分支会在同一轮执行中分别更新共享状态。

本章的两个节点分别更新 `business_result` 和 `technical_result`，字段互不冲突，因此可以直接合并。

如果两个节点同时写入同一个状态字段，则需要设计明确的 reducer 或使用不同字段保存结果，否则可能发生状态更新冲突。

这也是为什么在并行 Agent 设计中，应该先明确每个节点的输入、输出和共享状态边界。

### 七、动态交接如何实现？
动态交接适合一个 Agent 发现任务超出自身职责后，将控制权转给另一个 Agent。

在 LangChain 中，可以使用工具调用与专门的交接工具实现这种模式；在 LangGraph 中，可以通过条件边或命令式路由组织执行流程。

例如，客服 Agent 识别出退款请求后，转交售后 Agent。

设计时需要明确：

+ 哪些条件允许交接？
+ 交接后是否保留原始对话上下文？
+ 交接失败如何回退？
+ 高风险操作是否需要人工审批？

不要将“把另一个 Agent 的结果放进提示词”与真正的控制权交接混为一谈。

### 八、层级协作与 DeepAgents
当任务进一步复杂化时，可以使用 DeepAgents 的 `create_deep_agent()` 和子 Agent 能力。

例如：

```python
from deepagents import create_deep_agent

research_agent = create_deep_agent(
    model=model,
    tools=[],
    system_prompt="""
你是复杂企业项目研究 Agent。
请制定分析计划，完成多阶段分析，并输出有结构的结论。
""",
)
```

如果任务需要分工，可以为 DeepAgents 配置专业子 Agent；其主 Agent 可以通过框架提供的委派能力分配任务。

需要注意：`create_deep_agent()` 本身并不自动意味着所有任务都会并行执行。具体协作方式取决于任务设计、子 Agent 配置和运行机制。

### 九、如何选择协作模式？
| 业务特征 | 推荐模式 |
| --- | --- |
| 任务有严格先后关系 | 串行 |
| 多个任务彼此独立 | 并行 |
| 不同请求需要不同能力 | 条件路由 |
| 一个 Agent 需要移交控制权 | 动态交接 |
| 复杂任务需要协调多个专业 Agent | Supervisor / 层级协作 |
| 任务持续时间长，需要规划、文件和子任务管理 | 评估 DeepAgents |


企业实践中可以组合这些模式。例如，先用 Supervisor 选择任务类型，再由 LangGraph 并行执行两个专业分析 Agent，最后进行统一汇总。

### 十、本章总结
本章完成了三个可运行的 LangGraph 编排示例，并梳理了动态交接和层级协作的设计思路。

==关键不是掌握越多模式越好，而是根据业务依赖、延迟、可靠性和成本选择最合适的架构。==

下一章，我们将把这些设计真正应用到企业数据分析场景，加入数据查询工具、权限过滤、指标计算与图表展示。

### 官方文档
+ LangGraph Quickstart：[https://docs.langchain.com/oss/python/langgraph/quickstart](https://docs.langchain.com/oss/python/langgraph/quickstart)
+ LangGraph API Reference：[https://reference.langchain.com/python/langgraph/overview](https://reference.langchain.com/python/langgraph/overview)
+ LangChain Multi-Agent：[https://docs.langchain.com/oss/python/langchain/multi-agent](https://docs.langchain.com/oss/python/langchain/multi-agent)
+ DeepAgents：[https://github.com/langchain-ai/deepagents](https://github.com/langchain-ai/deepagents)

---

> [!success] 一句话带走
> ==协作模式没有优劣，只看任务依赖：能并行的别串，强依赖的别硬拆。==

> [!quote] 关于本文档
> 由原始讲义 `第 58 章｜Multi-Agent 协作模式：串行、并行、交接与层级协作.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
