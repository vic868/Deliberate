---
title: Function Calling 深度解析与应用实战
tags:
  - ai-agent
  - function-calling
  - tools
  - json-schema
created: 2026-12-26
source: "AI Agent从理论认知到实践.pptx P35–P43"
---

# Function Calling 深度解析与应用实战

> [!tldr] 一句话（PPT P38）
> ==Function Calling 赋予大语言模型调用外部 API 的能力，成为 AI Agent 的核心技能：模型不自己干活，而是准确说出「调哪个函数、传什么参数」，由程序执行后再把结果交给模型总结。==

> [!tip] 通俗解释
> 以前模型只能「动嘴给建议」，Function Calling 给它配了一张「工具点单卡」：它负责点单（函数名 + 参数），系统负责上菜（执行函数），最后它再把菜端给用户的样子说清楚。

返回 [[00-AI Agent 知识点总览]] · 上一篇 [[05-Agent 范式演进 L1-L5]]

---

## 一、诞生背景：大模型的四大局限（PPT P36–P37）

> 模型再强，也不是全知全能。哪怕是 2026 年的旗舰模型（课件提及 GPT-5、Claude 4.5、Gemini 3），仍有四道硬伤：

| 局限 | 课件原意 | 大白话 |
|---|---|---|
| **止** · 知识有截止日期 | 训练数据止步于过去某个时间点，之后的世界一无所知 | 教科书有出版日 |
| **断** · 实时信息拿不到 | 天气、股价、新闻、赛果……凡是「此刻」的事都答不了 | 没有联网的实时眼睛 |
| **嘴** · 只会说，不会做 | 能写攻略不能订票，能分析数据不能碰系统，没有「手」 | 光说不练 |
| **编** · 不知道也会一本正经地编 | 超出知识范围时容易产生幻觉，把猜的说成事实 | 不懂装懂 |

于是 OpenAI 在 6 月份推出 **Function Calling**，让 GPT 模型拥有调用外部接口的能力（官方文档标语：*Enable models to fetch data and take actions*，示例 `get_weather`）。

> [!tip] 通俗解释
> 缺「止/断/嘴/编」这四块，光靠把 Prompt 写长补不上，必须让模型能接外部系统——这就是 Function Calling 诞生的理由。

---

## 二、如何理解 Function Calling（PPT P38）

- **核心**：赋予 LLM 调用外部 API 的能力，也成为 AI Agent 的核心技能。
- **本质**：让模型可以不再仅根据自身知识回答，而是**额外挂载一个函数库**。

### 四步流程（课件原话整理）

```mermaid
sequenceDiagram
    participant U as 用户
    participant APP as 大模型应用 / AI Agent
    participant LLM as 大模型
    participant API as 外部函数 / API

    U->>APP: 用户提问
    APP->>LLM: ① 用户提问 + 函数说明一起告知大模型
    LLM-->>APP: ② 判断并回复具体调用的函数和参数
    APP->>API: ③ 按实际需求调用外部函数
    API-->>APP: 获取函数运行结果
    APP->>LLM: 将运行结果告知大模型
    LLM-->>APP: ④ 基于函数运行结果生成回答
    APP-->>U: 最终回答
```

> [!tip] 通俗解释
> 模型负责「选工具、填参数、看懂结果」，真正的执行由你的程序完成——分工清楚，模型不会真的去连数据库。

---

## 三、实现过程三步（PPT P39）

| 步骤 | 关键动作 | 说明 |
|---|---|---|
| 1. 构建函数 | (1) 交互数据格式；(2) 编写函数规范（JSON Schema） | 先创建好要被调用的函数，并写清名称、用途、参数 |
| 2. 传递函数信息 | 使用 `tools` 参数把外部函数说明传给模型 | 可定义多个函数，由大模型决定调用谁，也可能都不调用 |
| 3. 加载 Function Calling 功能 | 设置 `tool_choice="auto"` 等并调用接口 | 完整实践流程参考课件代码 `fc_flow.py` |

课件示例（P39 代码截图整理）：

```python
response = client.chat.completions.create(
    model="gpt-3.5-turbo",
    messages=messages,
    tools=[{
        "type": "function",
        "function": {
            "name": "calculate_total_age_from_split_json",
            "description": "计算年龄总和的函数，从给定的 JSON 格式字符串（按 'split' 方向排列）中解析出 DataFrame，计算所有人的年龄总和，并以 JSON 格式返回结果。",
            "parameters": {
                "type": "object",
                "properties": {
                    "input_json": {"type": "string", "description": "执行计算年龄总和的数据集"}
                },
                "required": ["input_json"]
            }
        }
    }],
    tool_choice="auto"
)
```

> [!tip] 通俗解释
> `description` 和 `parameters` 就是给模型看的「说明书」，写得越清楚，模型越不容易填错参数。

---

## 四、支持 Function Calling 的国产大模型（PPT P40）

> 课件判断：Function Calling 会成为所有大模型的标配，不支持的大模型某种程度上是不大可用的；选型时要观察模型能力。

| 厂商 / 模型 | 课件要点 |
|---|---|
| 阿里千问 | 通义千问-Max / Plus / Turbo / Long、Qwen2.5 / Qwen2 / Qwen1.5 / Qwen；建议优先 **通义千问-Plus**（效果、速度、成本均衡）；重速度与成本用 Turbo 系列或 Qwen2.5 小参数；重准确率用 Max 系列或 qwen2.5-72b-instruct |
| 智谱清言 ChatGLM | GLM-4 系列；示例函数 `get_flight_number(departure, destination, date)`、`get_ticket_price(flight_number, date)` |
| DeepSeek | `deepseek-chat` 支持 `tools` 参数，官方文档给出 `get_weather` 完整 Python 示例 |

> [!tip] 通俗解释
> 选模型不能只看「聪不聪明」，还得看它会不会规范地「点工具单」——这是能不能做 Agent 的硬门槛。

---

## 五、应用实战：动态 SQL 生成与数据库查询（PPT P41–P42）

> [!note] 项目定位（课件原文要点）
> 实现一个基于自然语言查询的智能数据库交互系统：结合 **Function Calling + 数据库操作**，核心功能是将用户的**中文问题自动转换为 SQL 查询并返回结构化结果**。

```mermaid
flowchart LR
    Q["用户中文问题"] --> FC["Function Calling<br/>模型判断并生成 SQL 查询参数"]
    FC --> DB["执行数据库查询"]
    DB --> R["返回结构化结果"]
    R --> S["模型综合结果<br/>生成自然语言回答"]
    S --> SC["可扩展场景<br/>电商报表 / CRM 系统等"]
```

参考代码：课件标注为 `dynamic_sql.py`。

> [!tip] 通俗解释
> 用户不用学 SQL，说人话就能查库：模型负责把中文翻成查询请求，程序负责真正执行并拿回表格。

---

## 六、总结：Function Calling 的完整调用流程（PPT P43）

```mermaid
flowchart TD
    IN["用户消息 + 大模型 + 工具声明（JSON Schema）"] --> Q{"是否返回 tool_calls？"}
    Q -->|否| TXT["直接文本回复"]
    Q -->|是| PARSE["解析 name / arguments / id"]
    PARSE --> EXEC["本地执行 TOOL_REGISTRY"]
    EXEC --> MSG["构造消息<br/>role: tool + tool_call_id + content"]
    MSG --> AGAIN["再次请求大模型"]
    AGAIN --> SYN["综合工具结果"]
    SYN --> ANS["自然语言回答"]
```

> [!tip] 通俗解释
> 记住这个「两问模型」结构：第一问让模型决定要不要调工具，第二问把工具结果喂回去让它说人话；中间那段执行永远发生在你自己的程序里。

---

## 七、本节自测（PPT P45 课后作业）

- [ ] 能说出大模型「止 / 断 / 嘴 / 编」四大局限
- [ ] 能完整复述 Function Calling 的四步机制与三步实现
- [ ] 能画出「是否 tool_calls？」的分支调用流程
