---
title: MCP 实战：通信方式与股票分析助手
tags:
  - ai-agent
  - mcp
  - langchain
  - 实战案例
created: 2026-12-29
source: "MCP详解：企业工具接入标准.pptx P21–P24"
course: L2 阶段 / 9-告别「手写胶水代码」：MCP 协议全解析与落地避坑指南
---

# MCP 实战：通信方式与股票分析助手

> [!tldr] 一句话（PPT P22–P24）
> ==MCP Client 与 Server 有两种通信方式：Stdio 适合本地快速集成测试，HTTP+SSE 适合远程部署与多客户端；股票分析智能助手则演示了 LangChain Agent + Qwen + MCP 从自然语言输入到最终投资建议输出的完整闭环。==

> [!tip] 通俗解释
> Stdio 像「一根线把两台机器直接拴在一起，只认一个主人」；HTTP+SSE 像「开了一个对外服务窗口，谁都能来连、随时连随时断」。

返回 [[00-AI Agent 知识点总览]] · 上一篇 [[17-MCP 生态与企业落地前置检查清单]] · 下一篇 [[19-A2A 协议与 MCP 协同架构]]

---

## 一、两种通信方式（PPT P22）

> 在 MCP 框架中，Client 与 Server 之间的通信是核心环节，主要通信方式：**Stdio、HTTP+SSE**。

| 维度 | Stdio 方式 | HTTP+SSE 方式 |
|---|---|---|
| **适用场景** | 本地快速集成测试场景 | 远程部署 / 多客户端场景 |
| **通信机制** | 通过标准输入（stdin）和标准输出（stdout）实现双向通信 | 基于 HTTP 请求 / 响应和 Server-Sent Events 实现通信 |
| **进程模型** | Client 启动 Server 子进程 | Server 作为独立进程运行，可部署在远程 |
| **连接关系** | Server 进程==只能与启动它的 MCP Client 通信== | 支持多个客户端随时连接和断开 |

```mermaid
flowchart LR
    subgraph A["Stdio · 本地集成测试"]
        AC["MCP Client"] <-->|stdin / stdout<br/>启动子进程| AS["MCP Server 子进程"]
    end
    subgraph B["HTTP + SSE · 远程 / 多客户端"]
        BC1["Client 1"] <-->|HTTP 请求 / 响应 + SSE| BS["独立远程 MCP Server"]
        BC2["Client 2"] <-->|HTTP 请求 / 响应 + SSE| BS
    end
```

> [!note] 课件措辞校勘
> P22 首句把 MCP 写作 "Model Control Protocol"，与 P5 的官方名称 **Model Context Protocol** 不一致；本系列统一以 P5 的官方定位为准，P22 处视为课件笔误。

---

## 二、构建 MCP 服务：Stdio 演示项目（PPT P23）

> 基于 Model Context Protocol（MCP）的演示项目，展示如何使用 MCP 构建简单的工具服务。项目使用 **Stdio 方式**，从中了解如何在代码中集成 MCP，以及使用 MCP 的各个方面：构建简单的工具服务、代码中集成 MCP、使用 MCP 的各个方面。

---

## 三、实战案例：股票分析智能助手（PPT P24）

> 基于 LangChain 构建 **Agent + MCP** 的股票分析智能助手：用户只需输入自然语言（如「帮我分析一下 NVDA」），系统即可自动完成**行情获取、技术分析、新闻聚合和投资建议输出**。

### 3.1 完整调用链路（课件时序图还原）

```mermaid
sequenceDiagram
    participant U as 用户
    participant A as LangChain Agent
    participant L as 大模型（Qwen）
    participant C as MCP Client
    participant S as MCP Server（模拟数据）

    U->>A: 分析 NVDA，查走势和市盈率
    A->>L: 发送提示词 + 工具 Schema
    L-->>A: 返回 Function Calling 指令（JSON）
    Note over A,S: LOOP · 执行每个工具（例如 technical_analysis）
    A->>C: sync_call_mcp("technical_analysis", {"symbol": "NVDA"})
    C->>S: 通过 Stdio 发送 JSON-RPC 请求
    S-->>C: 返回 JSON-RPC 结果（技术指标文本）
    C-->>A: 返回字符串 "NVDA 技术指标：..."
    A->>L: 将工具结果 + 历史对话再次发送给 LLM
    L-->>A: 生成最终自然语言回答
    A-->>U: 输出 "NVDA 当前价格...市盈率..."
```

### 3.2 链路拆解

| 步骤 | 发生的事 | 对应知识点 |
|---|---|---|
| 1 | 用户以自然语言提出分析请求 | 目标输入 |
| 2 | Agent 把提示词 + 工具 Schema 发给 Qwen | Tool Schema 注入 |
| 3 | 模型返回 Function Calling 指令（JSON） | [[06-Function Calling 深度解析]] |
| 4 | Agent 进入 LOOP，逐个执行工具，调用 `sync_call_mcp("technical_analysis", {"symbol": "NVDA"})` | [[09-Agent Loop 底层机制与实例化]] |
| 5 | MCP Client 通过 Stdio 向 MCP Server 发送 JSON-RPC 请求 | 本节 Stdio 通信 |
| 6 | Server 返回 JSON-RPC 结果，Client 转成字符串交回 Agent | 观察（Observe） |
| 7 | 工具结果 + 历史对话再次发给 LLM，生成最终自然语言回答 | 观察写回上下文再推理 |

> [!tip] 通俗解释
> 注意第 7 步「工具结果 + 历史对话再次发给 LLM」：这正好印证 [[09-Agent Loop 底层机制与实例化]] 里那句==观察必须写回上下文==。MCP 负责的是「第 4–6 步怎么把工具调起来、按什么协议回传」，决策循环仍由 Agent + Function Calling 驱动。

---

## 四、与前后笔记的关系

| 关联笔记 | 关系 |
|---|---|
| [[15-MCP 定位、架构与核心组件]] | 本案例里 MCP Client / Server 的具体形态与通信实现 |
| [[17-MCP 生态与企业落地前置检查清单]] | 案例中用的是模拟数据；生产接入真实行情/交易工具前必须过 3 + 3 + 3 清单 |
| [[11-ReAct 工程实战 LangChain]] | 同样基于 LangChain 的工具调用实战，可对照看「工具直连」与「走 MCP」的差异 |
| [[19-A2A 协议与 MCP 协同架构]] | 单 Agent 接工具之后，进一步看多 Agent 之间怎么协作 |
