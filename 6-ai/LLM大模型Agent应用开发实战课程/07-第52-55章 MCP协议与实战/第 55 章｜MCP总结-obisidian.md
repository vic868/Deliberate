---
title: "MCP 阶段｜代码包与运行方式索引"
chapter: "55"
source: "第 55 章｜MCP总结.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - mcp
  - 代码包
  - 运行说明
---

# MCP 阶段｜代码包与运行方式索引

> [!abstract] 本章重点
>
> - ==一个包覆盖第 52～55 章完整可运行代码== — 从协议介绍到企业 MCP Agent 项目。
> - ==compileall + test_stage8_all.py 已本地跑通== — 先编译检查，再跑整阶段测试。
> - ==test_mcp55_07_full_flow.py 单独看项目五效果== — 定位项目问题时不必跑全量。
> - ==教学版不依赖真实 LLM Key 和真实 MCP Server== — 用本地 Gateway + Mock 企业系统即可演示。

> [!note] 大白话
>
> - **Mock 企业系统**：用假数据模拟订单、退款等业务接口，方便离线演示。

> [!info] 导航与来源
> - 原始讲义：[[第 55 章｜MCP总结|打开原始讲义]]
> - [[第 54 章｜Agent + MCP|上一章｜第 54 章]]
> - [[第 56 章｜Multi-Agent 为什么出现|下一章｜第 56 章]]
> - 本章所有内容均保留，未删改原文。

[stage8_mcp_enterprise_agent.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605911115-a338aa85-c044-4f0c-9a4f-37c48547f772.zip)

包含第 52～55 章完整可运行代码：

```text
第 52 章｜MCP 到底解决什么问题
第 53 章｜MCP Server 开发
第 54 章｜Agent + MCP
第 55 章｜项目五：企业 MCP Agent
```

我已经本地跑过：

```text
python -m compileall app scripts
python scripts/test_stage8_all.py
```

也测试过 FastAPI 接口可以正常启动和调用。

下载后运行：

```bash
cd stage8_mcp_enterprise_agent
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python scripts/test_stage8_all.py
```

单独看第 55 章项目效果：

```text
python scripts/test_mcp55_07_full_flow.py
```

启动接口：

```text
uvicorn app.main:app --reload
```

打开：

```http
http://127.0.0.1:8000/docs
```

这个包默认不依赖真实 LLM API Key，也不强依赖真实 MCP Server 进程，使用本地教学版 MCP Gateway 和 Mock 企业系统， 下载后直接跑效果。

---

> [!success] 一句话带走
> ==这份笔记是第八阶段代码包的下载与运行清单。==

> [!quote] 关于本文档
> 由原始讲义 `第 55 章｜MCP总结.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
