---
title: "平台项目阶段｜代码包与运行方式索引"
chapter: "70"
source: "第 70 章｜企业实战项目开发：企业级AIAgent总结.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - 企业级
  - 代码包
  - 运行说明
---

# 平台项目阶段｜代码包与运行方式索引

> [!abstract] 本章重点
>
> - ==三个包分别对应第 68、69、70 章== — 需求分析、架构设计、实战项目各自可独立运行。
> - ==三个包运行方式一致：解压 → venv → pip → test_all.py → uvicorn== — 也支持 Docker compose 启动。
> - ==第 70 章包可跑 test_project_all.py 验收毕业项目== — 覆盖 Chat / RAG 来源 / Tool / MCP / Trace Tree / Cost 统计。

> [!note] 大白话
>
> - **Trace Tree**：一次请求里所有模型、工具、检索步骤组成的树状记录。

> [!info] 导航与来源
> - 原始讲义：[[第 70 章｜企业实战项目开发：企业级AIAgent总结|打开原始讲义]]
> - [[第 69 章｜企业级 AI Agent 平台架构设计|上一章｜第 69 章]]
> - 本章所有内容均保留，未删改原文。

[chapter68_platform_requirements.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605894986-10f288fe-15f9-4984-9ae1-76af7b6c56e2.zip)

[chapter69_platform_architecture_design.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605895080-16e236b9-3e21-45b2-8d49-8240fbd1a396.zip)

[chapter70_enterprise_ai_agent_platform.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605895187-4860b28e-02b3-4d35-98c6-2f4df1c6bfeb.zip)

运行方式都一样：

```bash
unzip chapter68_platform_requirements.zip
cd chapter68_platform_requirements
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python scripts/test_all.py
uvicorn app.main:app --reload
```

Docker 运行：

```bash
cp .env.example .env
docker compose up -d --build
```

打开：

```http
http://127.0.0.1:8000/docs
```

第 70 章包里可以直接测试毕业项目主流程：

```text
python scripts/test_project_all.py
```

里面会跑通：

```text
初始化 Demo 数据
查看客服 Agent
执行 Chat
RAG 来源
Tool 调用
MCP 调用
Trace Tree
Cost 统计
```

---

> [!success] 一句话带走
> ==这份笔记是第十一阶段代码包的下载与运行清单。==

> [!quote] 关于本文档
> 由原始讲义 `第 70 章｜企业实战项目开发：企业级AIAgent总结.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
