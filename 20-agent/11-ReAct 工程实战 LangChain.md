---
title: ReAct 工程实战：基于 LangChain
tags:
  - ai-agent
  - react
  - langchain
  - 实战
created: 2026-12-27
source: "Agent 核心认知框架 —— 从 ReAct 到自我反思的进化之路.pptx P9–P13"
code: "lc_react.py"
---

# ReAct 工程实战：基于 LangChain

> [!tldr] 一句话（PPT P10）
> ==一次 ReAct 循环由 Thought → Action → Observation → Answer 四个环节构成；看完观察结果继续「思考」，循环往复，直到某一轮不再需要调用任何工具。==

> [!tip] 通俗解释
> 这套代码没写任何 while 死循环逻辑——循环是 `create_agent` 自己跑的，你只负责提供工具、把流式事件拆开看懂，并盯着「这一轮有没有 `tool_calls`」。

返回 [[00-AI Agent 知识点总览]] · 上一篇 [[10-ReAct 论文与核心原理]] · 下一篇 [[12-Plan-and-Execute 与混合策略]]

---

## 一、四环节与代码落点（PPT P10）

```mermaid
flowchart TD
    Q["用户问题"] --> T["01 思考 Thought<br/>event['model']<br/>模型分析、决定下一步"]
    T --> C{"是否带<br/>message.tool_calls？"}
    C -->|有| A["02 行动 Action<br/>决定调用哪个工具"]
    A --> O["03 观察 Observation<br/>event['tools']<br/>读取工具返回结果"]
    O -->|写回上下文，继续思考| T
    C -->|无| F["04 答案 Answer<br/>final_answer = thought<br/>即输出最终答案"]
```

| 环节 | 课件落点 | 说明 |
|---|---|---|
| 思考 Thought | `event["model"]` | 每轮进入 `model` 事件即为一轮思考；模型自己决定「下一步做什么」 |
| 行动 Action | `message.tool_calls` | 消息带 `tool_calls` 则打印调用工具 |
| 观察 Observation | `event["tools"]` | `tools` 事件里是工具返回的结果 |
| 答案 Answer | 无 `tool_calls` | 认定最终答案，`final_answer = thought` |

> [!tip] 通俗解释
> 四个环节里最该记住的是判据：**看 `tool_calls` 有没有**——有就还得接着转，没有就可以收工交答案了（与 [[09-Agent Loop 底层机制与实例化]] 完全一致）。

---

## 二、代码整体结构：三个区块（PPT P11）

> 三行导入，决定了这个 Agent 的全部能力边界。

```python
from langchain.agents import create_agent          # Agent 组装
from langchain_core.tools import tool              # 工具注册
from models import get_lc_ali_model_client         # 模型客户端
```

| 导入 | 来源 | 职责 | 大白话 |
|---|---|---|---|
| `create_agent` | `langchain.agents` | 把「模型 + 工具 + 系统提示词」拼成可运行智能体 | 装配厂 |
| `@tool` | `langchain_core.tools` | 加在普通函数上，函数即变成模型可调用的工具 | 给函数贴「工具标签」 |
| `get_lc_ali_model_client` | 本地 `models` 模块 | 返回大模型客户端实例，作为 Agent 的推理大脑 | 接上大脑 |

```mermaid
flowchart LR
    B1["区块一 · 工具定义<br/>3 个 @tool"] --> B2["区块二 · Agent 组装<br/>create_agent"]
    B2 --> B3["区块三 · 执行与消费<br/>agent.stream"]
    B3 --> E["逐轮读取事件<br/>model / tool_calls / tools"]
```

> 完整链路：**定义能力 → 组装大脑 → 驱动循环并读取每一步事件**，三个区块自上而下，缺一不可。

---

## 三、定义工具：给 Agent 装上三只手（PPT P12）

`@tool + docstring = 模型能看懂的能力清单`

| 工具 | 实现方式 | 课件示例 |
|---|---|---|
| `get_weather` | 硬编码字典查表 | `weather_db = {"北京": "晴 5-15°C", "上海": "阴 8-18°C"}`；`weather_db.get(city, "未知城市")` |
| `calculate` | `eval` 求值并格式化 | docstring「计算数学表达式，如 '2+3*4'」；`eval(expression, {"__builtins__": {}}, {}, {})`；返回 `f"{expression} = {result}"` |
| `search_wiki` | 硬编码字典查表 | `wiki_db = {"北京": "北京是中国的首都", ...}`；`wiki_db.get(query, "未找到相关信息")` |

**`@tool` 装饰器做了什么**：

| 普通函数元素 | 变成模型眼中的 | 大白话 |
|---|---|---|
| 函数名 `get_weather` | 工具名 | 点单时写的菜名 |
| docstring | 工具说明，模型据此判断何时调用 | 菜单上的介绍 |
| 类型注解 `city: str` | 参数名与类型 | 点单要填的字段 |

三个工具统一收集后传入装配工厂：

```python
tools = [get_weather, calculate, search_wiki]
agent = create_agent(model, tools, system_prompt)
```

> [!tip] 通俗解释
> 模型并不真的「认识」Python 函数，它读的是 `@tool` 暴露出来的名字、docstring 和参数类型——所以说明写清楚，工具才不会被叫错。

---

## 四、运行函数：读懂每一步事件（PPT P13）

**函数内部四件事（执行顺序）**：

1. **取模型客户端**：`model = get_lc_ali_model_client()`
2. **收集工具**：`tools = [get_weather, calculate, search_wiki]`
3. **组装 Agent**：`create_agent(model, tools, system_prompt)`
4. **流式消费事件**：`for event in agent.stream({"messages": [{"role": "user", "content": user_input}]}):`

```mermaid
flowchart TD
    S["for event in agent.stream(...)"] --> M{"event['model']?"}
    M -->|是| TH["step_count += 1<br/>思考 / 决定行动"]
    TH --> TC{"message.tool_calls?"}
    TC -->|有| ACT["打印工具调用"]
    TC -->|无| FIN["final_answer = thought<br/>最终答案落袋"]
    M -->|否| E{"event['tools']?"}
    E -->|是| OBS["观察：工具结果"]
    OBS --> S
    ACT --> S
```

**为什么用 `stream` 而不是 `invoke`**：`invoke` 只给最后结果；`stream` 把每一轮思考、每次工具调用都作为事件暴露出来，ReAct 的「过程可见、可解释」才落地。

> [!tip] 通俗解释
> `invoke` 像只拿到最终成绩单，`stream` 像全程看直播：每一轮「想了什么、调了什么、看到什么」都能逐条打印出来，也方便调试和加人工干预。

---

## 五、本节自测

- [ ] 能说出 Thought / Action / Observation / Answer 四环节各自对应的代码事件
- [ ] 能解释 `@tool` 把普通函数变成工具时依赖哪三样信息
- [ ] 能说明为什么实战选择 `agent.stream` 而非 `agent.invoke`
