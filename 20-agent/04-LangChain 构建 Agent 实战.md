---
title: LangChain 构建 Agent 实战
tags:
  - ai-agent
  - langchain
  - create-agent
created: 2026-12-26
source: "AI Agent从理论认知到实践.pptx P23–P26"
---

# LangChain 构建 Agent 实战

> [!tldr] 一句话（PPT P23、P24）
> ==从知道 Agent 是什么，到用 LangChain 真正把它建出来、跑起来：`create_agent` 是装配工厂，选好模型 + 工具传进去，就装配出一个功能完整的 Agent。==

> [!tip] 通俗解释
> LangChain 回答「怎么搭」，Agent 回答「搭出来干什么」；框架像家具工厂提供标准零件与装配线，你只管挑零件和下单。

返回 [[00-AI Agent 知识点总览]] · 上一篇 [[03-企业级 AI 架构方法论]] · 下一篇 [[05-Agent 范式演进 L1-L5]]

---

## 一、初识 LangChain（PPT P24）

| 要点 | 课件原文意思 | 大白话 |
|---|---|---|
| LangChain 是什么 | 一个用于构建 Agent 的框架，提供构建 Agent 所需的所有标准组件和运行环境 | 零件齐全 + 有装配车间的工厂 |
| `create_agent` | 标准入口，把构建过程高度抽象和简化；传入模型、工具、提示词等参数，装配出功能完整的 Agent | 一键组装的「装配工厂」 |
| Agent | 利用这些组件去执行复杂任务的智能程序 | 装好出厂、真正干活的机器 |

```mermaid
flowchart LR
    subgraph IN["你提供的原料"]
        M["模型"]
        T["工具"]
        P["提示词"]
    end
    IN --> F["create_agent<br/>装配工厂"]
    F --> A["功能完整的 Agent<br/>执行复杂任务"]
```

> [!tip] 通俗解释
> 框架管「标准件怎么接」，你管「选哪个发动机、装哪几只手」，不用自己从零焊底盘。

---

## 二、创建第一个 AI Agent：最小闭环四步（PPT P25）

```mermaid
flowchart LR
    S1["01 环境准备<br/>Python 3.11+<br/>pip install -u Langchain"] --> S2["02 设置 API 密钥<br/>支持的大模型如 DeepSeek、千问<br/>配置到环境变量"]
    S2 --> S3["03 定义工具 Tool<br/>Agent 执行具体任务的能力<br/>示例：天气查询函数"]
    S3 --> S4["04 创建并运行<br/>用 create_agent 组合模型与工具<br/>参考代码：Lc_agent.py"]
```

| 步骤 | 关键动作 | 大白话 |
|---|---|---|
| 01 环境准备 | Python 环境就绪（建议 3.11+），安装 LangChain | 先把工作台搭好 |
| 02 设置 API 密钥 | 准备支持的大模型 API Key（如 DeepSeek、千问等），配置到环境变量 | 给大脑办张入场卡 |
| 03 定义工具 Tool | 定义具体任务能力，课件示例为简单的天气查询函数 | 给 Agent 装第一件工具 |
| 04 创建并运行 | 最核心一步：用 `create_agent` 把模型和工具组合起来 | 按下组装按钮并试运行 |

> [!tip] 通俗解释
> 四步合起来就是「装环境 → 配钥匙 → 造工具 → 组装开机」，跑通一次最小闭环再往上加能力。

---

## 三、理解 Agent 如何工作：天气查询六步（PPT P26）

场景：用户问「查询北京今天天气」，Agent 包含 `get_weather(city)` 函数。

```mermaid
sequenceDiagram
    participant U as 用户
    participant A as 智能体 Agent
    participant L as LLM
    participant F as get_weather(city)

    U->>A: ① 查询北京今天天气
    A->>L: ② 带上提问与工具说明请求判断
    L-->>A: 判断需要调用天气工具
    A->>F: ③/④ 执行 weather(city=北京)
    F-->>A: ⑤ 获取天气结果：28°C，多云
    A->>L: 把函数运行结果告知模型
    L-->>A: 综合结果生成最终回答
    A-->>U: ⑥ 北京今天 28°C，多云
```

> [!tip] 通俗解释
> 模型自己没查到天气，但它会「先决定该用哪个工具 → 把城市名填对 → 拿回结果 → 再翻译成人话」，这正是 [[06-Function Calling 深度解析]] 的现场演示。

---

## 四、本节自测

- [ ] 能说清 `create_agent` 的输入与产出
- [ ] 能默写四步最小闭环
- [ ] 能按顺序复述天气查询的 6 步执行流程
