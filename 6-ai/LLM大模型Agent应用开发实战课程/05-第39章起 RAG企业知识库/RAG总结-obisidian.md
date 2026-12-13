---
title: "RAG 阶段｜代码包与运行方式索引"
chapter: "39"
source: "RAG总结.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - rag
  - 代码包
  - 运行说明
---

# RAG 阶段｜代码包与运行方式索引

> [!abstract] 本章重点
>
> - ==两个代码包覆盖第 39～45 章== — 一个含全阶段代码，一个单独突出第 45 章项目三。
> - ==项目三包自带第 40～44 章依赖== — 下载后不用再回头补齐前几章的模块。
> - ==核心脚本 test_kb45_06_full_flow.py 已本地跑通== — 先跑脚本验证链路，再启动接口。
> - ==uvicorn app.main:app 启动后看 /docs== — 接口能不能用，打开 Swagger 页面最直接。

> [!note] 大白话
>
> - **代码包**：把整阶段可运行代码打包成的 zip，附下载链接。
> - **venv**：给项目单独建一个 Python 环境，避免装包污染全局。

> [!info] 导航与来源
> - 原始讲义：[[RAG总结|打开原始讲义]]
> - [[第 38 章｜项目二：LangGraph 电商客服 Agent|上一章｜第 38 章]]
> - [[第 40 章｜企业文档解析|下一章｜第 40 章]]
> - 本章所有内容均保留，未删改原文。

[chapter45_enterprise_ai_kb.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605920397-ace9d03b-6453-4379-8b25-7914c7d1409c.zip)包含第 39～45 章相关代码：文档解析、Chunk、Embedding、Vector Store、高级 Retrieval、RAG Evaluation、企业 AI 知识库项目。

[stage6_rag_knowledge_base.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605920606-e8d12474-8d10-40d4-9610-8574fc6d841a.zip)

这个包单独突出第 45 章项目三，但为了下载后能直接运行，里面也保留了第 40～44 章必要依赖模块。



==我已经本地跑通过核心脚本：==

```text
python scripts/test_kb45_06_full_flow.py
```

下载后运行方式：

```markdown
cd stage6_rag_knowledge_base
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python scripts/test_kb45_06_full_flow.py
```

启动接口：

```text
uvicorn app.main:app --reload
```

然后打开：

```http
http://127.0.0.1:8000/docs
```

---

> [!success] 一句话带走
> ==这份笔记是第六阶段的代码包索引与运行清单，不是知识总结。==

> [!quote] 关于本文档
> 由原始讲义 `RAG总结.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
