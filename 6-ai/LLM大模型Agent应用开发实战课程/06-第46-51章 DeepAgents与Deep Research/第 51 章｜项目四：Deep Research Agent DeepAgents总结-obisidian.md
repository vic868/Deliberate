---
title: "DeepAgents 阶段｜代码包与运行方式索引"
chapter: "51"
source: "第 51 章｜项目四：Deep Research Agent DeepAgents总结.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - deepagents
  - 代码包
  - 运行说明
---

# DeepAgents 阶段｜代码包与运行方式索引

> [!tip] 设计理念版（新增）
> [[DeepAgents 设计理念｜总览]] — 先读总览建立主线，再逐章看设计决策；本页仍是讲义全文，未改动。

> [!abstract] 本章重点
>
> - ==两个包：第 51 章单章包 + 第 46～51 章阶段包== — 想快速看效果用前者，想系统跑用后者。
> - ==教学版默认不依赖真实 LLM API Key== — 搜索、知识库、Sub-Agent、Context 都是本地模拟，下载即可跑。
> - ==test_deep51_deep_research.py 与 test_stage7_all.py 已本地验证== — 先单项目，再整阶段回归。
> - ==接口同样用 uvicorn + /docs 查看== — 阶段包和单章包运行方式一致。

> [!note] 大白话
>
> - **教学版模拟实现**：把外部依赖换成本地假数据，方便无 Key 环境先跑通流程。

> [!info] 导航与来源
> - 原始讲义：[[第 51 章｜项目四：Deep Research Agent DeepAgents总结|打开原始讲义]]
> - [[第 50 章｜DeepAgents Context 管理|上一章｜第 50 章]]
> - [[第 52 章｜MCP 到底解决什么问题|下一章｜第 52 章]]
> - 本章所有内容均保留，未删改原文。

[chapter51_deep_research_agent.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605914796-b2ec33d0-9e47-4d7b-881e-6a8d879217bf.zip)

单独包含第 51 章项目四，下载后可以直接运行看完整研究报告生成效果。



[stage7_deepagents_code.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605914941-00b68039-c93d-4a30-9358-f435deba633a.zip)包含第 46～51 章代码：DeepAgents Intro、核心架构、Planning、Sub-Agent、Context 管理、Deep Research Agent 项目。





==已经本地跑过核心脚本和编译检查，两个包都能正常运行。==

运行方式：

```bash
cd stage7_deepagents_code
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python scripts/test_deep51_deep_research.py
```

第七阶段完整测试：

```bash
python scripts/test_stage7_all.py
```

启动接口：

```bash
uvicorn app.main:app --reload
```

然后打开：

```http
http://127.0.0.1:8000/docs
```

第 51 章单独包运行：

```bash
cd chapter51_deep_research_agent
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python scripts/test_deep51_deep_research.py
```

这个版本默认不依赖真实 LLM API Key，搜索、企业知识库、Sub-Agent、Context 管理都是本地教学版模拟实现，方便下载后直接跑效果。

---

> [!success] 一句话带走
> ==这份笔记是第七阶段代码包的下载与运行清单。==

> [!quote] 关于本文档
> 由原始讲义 `第 51 章｜项目四：Deep Research Agent DeepAgents总结.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
