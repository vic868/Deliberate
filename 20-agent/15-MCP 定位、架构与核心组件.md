---
title: MCP 定位、架构与核心组件
tags:
  - ai-agent
  - mcp
  - 工具协议
created: 2026-12-29
source: "MCP详解：企业工具接入标准.pptx P3–P8"
course: L2 阶段 / 9-告别「手写胶水代码」：MCP 协议全解析与落地避坑指南
---

# MCP 定位、架构与核心组件

> [!tldr] 一句话（PPT P5）
> ==MCP（Model Context Protocol，模型上下文协议）是 Anthropic 于 2024 年底推出的开放协议，目标是为大模型与外部工具、数据源之间建立一个统一的「即插即用」标准。==

> [!tip] 通俗解释
> 以前每接一个工具都要给每个 Agent 单独写一段胶水代码，像每种电器配一种插头；MCP 相当于统一了插座规格——Agent 只要认这个口，工具按这个口做，双方就能即插即用。

返回 [[00-AI Agent 知识点总览]] · 下一篇 [[16-MCP、Function Calling 与 Agent 关系及生命周期]]

---

## 一、本讲课程目录（PPT P3，七大部分）

| 部分 | 主题 | 对应页码 |
|---|---|---|
| PART 01 | 大模型上下文协议（MCP）——定位、架构、核心组件 | P4–P8 |
| PART 02 | MCP、Function Calling、Agent 的关系 | P9–P12 |
| PART 03 | MCP Server 生命周期管理——从创建阶段到更新阶段 | P11–P12 |
| PART 04 | MCP 生态介绍——社区开源 MCP Server & 社区 SDK 与配套工具 | P13–P15 |
| PART 05 | 企业落地 MCP 前，应该先检查哪些问题 | P16–P20 |
| PART 06 | MCP 平台实操——实战案例：股票分析智能助手（MCP 完整落地流程） | P21–P24 |
| PART 07 | 智能体交互新范式——A2A & MCP 协同架构 | P25–P34 |

---

## 二、MCP 官方核心定位（PPT P5）

> MCP（Model Context Protocol）是 Anthropic 于 2024 年底推出的开放协议，目标是为**大模型与外部工具、数据源**之间建立一个==统一的即插即用标准==。

课件配图把连接对象分成四类角色：

| 角色 | 课件举例 | 说明 |
|---|---|---|
| MCP Hosts | Claude 等 AI 应用 | 用户直接使用的宿主应用 |
| MCP Clients | `client.py` 等 | 内置于 Host，负责按协议发起连接 |
| MCP Servers | 各类能力服务 | 对外提供工具与资源 |
| 两端资源 | Remote services（Slack / Gmail / Calendar）、Local data sources（本地文件 / 数据库） | 被接入的远程服务与本地数据 |

```mermaid
flowchart LR
    subgraph H["MCP Host · Claude 等 AI 应用"]
        C["MCP Client<br/>内置于 Host，发起连接"]
    end
    C <-->|统一 MCP 协议| S1["MCP Server"]
    C <-->|统一 MCP 协议| S2["MCP Server"]
    S1 <--> R["Remote services<br/>Slack / Gmail / Calendar"]
    S2 <--> L["Local data sources<br/>本地文件 / 数据库"]
```

> [!tip] 通俗解释
> Host 是「手机」，Client 是手机里负责插线的那个口，Server 是「充电头」，远程服务和本地文件是「电」；只要充电头符合同一规格，换手机、换充电宝都能用。

---

## 三、MCP 架构与核心组件（PPT P6–P7）

课件把通信拓扑拆成三层角色：

| 组件 | 课件定义 | 大白话 |
|---|---|---|
| **主机（Host）** | 运行 AI 应用的宿主环境 | 你打开的那个 AI 软件本身 |
| **客户端（MCP Client）** | 内置于主机，运行在主机内部，负责发起连接，按标准协议通信 | 主机里专门负责「去连外部服务」的接线员 |
| **服务器（MCP Server）** | 对外提供工具与资源的服务端 | 把某一类能力（数据库、API、文件）按标准包装好端出来的窗口 |

> 主机通过 MCP Client 与外部 MCP Server 按标准协议连接，==即插即用地获取工具与资源==。

```mermaid
flowchart TB
    U["用户"] --> H
    subgraph H["主机 Host · 运行 AI 应用的宿主环境"]
        LLM["大模型"]
        CL["MCP Client<br/>发起连接 · 协议通信"]
        LLM <--> CL
    end
    CL <-->|标准 MCP 协议| SV1["MCP Server A<br/>提供工具与资源"]
    CL <-->|标准 MCP 协议| SV2["MCP Server B<br/>提供工具与资源"]
    SV1 --> DB["数据库 / 文件系统"]
    SV2 --> API["远程服务 / 业务 API"]
```

> [!note] 与已有笔记的衔接
> MCP 正是 [[03-企业级 AI 架构方法论]]「02 底层工程底座」里提到的==MCP 治理==对象：接入标准解决「怎么连」，注册、授权、校验、审计解决「怎么安全地连」。

---

## 四、MCP 在 AI Agent 中的使用流程（PPT P8）

课件给出三层结构，并强调 MCP 协议层扮演 **「安全中介」**：

```mermaid
flowchart TB
    subgraph L1["AI 应用层"]
        LLM["大语言模型<br/>需要：上下文、工具、数据"]
    end
    subgraph L2["MCP 协议层（安全中介）"]
        P["模型上下文协议<br/>统一接口 + 权限控制"]
        O["工具编排"]
        P --> O
    end
    subgraph L3["数据与工具生态"]
        D1["数据库"]
        D2["文件系统"]
        D3["Web APIs"]
        D4["业务工具"]
    end
    LLM -->|标准化请求| P
    O -->|统一调用 · 安全访问 · 受控操作| D1 & D2 & D3 & D4
```

| 层级 | 职责 | 关键点 |
|---|---|---|
| AI 应用层 | 大语言模型提出需求 | 需要上下文、工具、数据 |
| MCP 协议层 | 安全中介 | 统一接口 + 权限控制、统一调用、工具编排、安全访问、受控操作 |
| 数据与工具生态 | 实际能力载体 | 数据库、文件系统、Web APIs、业务工具 |

> [!tip] 通俗解释
> 大模型不直接摸数据库和文件系统，中间隔一层「带门禁的前台」：要什么报标准单子，前台核过权限再代为取回，既省了逐家写对接代码，也避免模型越权乱动。

---

## 五、与前序知识的关系

| 前置概念 | 与 MCP 的关系 | 关联笔记 |
|---|---|---|
| Function Calling | 模型输出「要调哪个函数」的指令；MCP 把「函数怎么被统一发现、连接、调用」标准化 | [[06-Function Calling 深度解析]]、[[16-MCP、Function Calling 与 Agent 关系及生命周期]] |
| Agent Loop | Loop 里的 Act 环节通过 MCP 拿到跨系统工具，观察结果再写回上下文 | [[09-Agent Loop 底层机制与实例化]] |
| 企业级架构 | MCP 是工具接入标准，也是企业治理（授权、审计、限流）的抓手 | [[03-企业级 AI 架构方法论]]、[[17-MCP 生态与企业落地前置检查清单]] |
| A2A | MCP 管「Agent ↔ 工具」，A2A 管「Agent ↔ Agent」 | [[19-A2A 协议与 MCP 协同架构]] |
