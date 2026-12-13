---
title: "第 44 章补充｜Judge Model 裁判模型"
chapter: "44"
source: "第 44 章｜RAG Evaluation -Judge Model.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - rag
  - evaluation
  - llm-as-judge
---

# 第 44 章补充｜Judge Model 裁判模型

> [!abstract] 本章重点
>
> - ==Judge Model 不是业务回答模型== — 它专门判断答案准不准、是否符合上下文、有没有幻觉。
> - ==DeepSeek 可直接当裁判：JUDGE_MODEL=deepseek-chat== — 走 OpenAI 兼容接口，改 .env 就能切。
> - ==temperature=0 保证评分稳定== — 评估模型不该自由发挥。
> - ==评分项要具体：Faithfulness / Correctness / Relevance== — 让裁判按题目打分，而不是写一段评语。

> [!note] 大白话
>
> - **LLM-as-a-Judge**：让另一个大模型当阅卷老师，按给定标准给答案打分。

> [!info] 导航与来源
> - 原始讲义：[[第 44 章｜RAG Evaluation -Judge Model|打开原始讲义]]
> - [[第 43 章｜高级 Retrieval|上一章｜第 43 章]]
> - [[第 45 章｜项目三：企业 AI 知识库|下一章｜第 45 章]]
> - 本章所有内容均保留，未删改原文。

Judge Model
`JUDGE_MODEL` 是 RAG 评估中的裁判模型（LLM-as-a-Judge）。

它不是你的 RAG 业务回答模型，而是专门用于评估 RAG 回答质量的模型。

### 一、Judge Model 是干什么的？
在第44章 RAG Evaluation 中，通常会有两个模型：

| 模型角色 | 作用 |
| --- | --- |
| RAG Generation Model | 根据检索到的知识生成最终回答 |
| Judge Model | 判断生成的回答是否准确、是否符合上下文、是否存在幻觉 |


例如：

用户问题：公司请假需要什么流程？

RAG 生成模型回答：

员工通过 OA 提交申请，直属负责人审批通过后即可休假。

Judge Model 负责评估：

+ 回答是否符合知识库内容？
+ 是否存在事实错误？
+ 是否出现幻觉？
+ 回答是否完整？
+ 回答是否与问题相关？

### 二、你使用 DeepSeek，如何配置？
完全可以使用 DeepSeek 作为 Judge Model。

==建议 `.env` 修改为：==

```http
DEEPSEEK_API_KEY=your_deepseek_api_key
DEEPSEEK_BASE_URL=https://api.deepseek.com

LANGSMITH_TRACING=true
LANGSMITH_API_KEY=your_langsmith_api_key
LANGSMITH_PROJECT=chapter44-rag-evaluation

DATASET_NAME=enterprise-rag-evaluation

# 使用 DeepSeek 作为评估裁判模型
JUDGE_MODEL=deepseek-chat
```

这里的 `deepseek-chat` 就是 DeepSeek 的模型名称。

### 三、代码如何使用 Judge Model？
如果第44章采用 LangSmith + LLM-as-a-Judge 的评估方式，可以这样初始化：

```python

import os

from langchain_openai import ChatOpenAI


def get_judge_model():
    return ChatOpenAI(
        model=os.getenv("JUDGE_MODEL", "deepseek-chat"),
        api_key=os.getenv("DEEPSEEK_API_KEY"),
        base_url=os.getenv(
            "DEEPSEEK_BASE_URL",
            "https://api.deepseek.com"
        ),
        temperature=0,
    )

```

然后在 Evaluator 中使用：

```python
judge_llm = get_judge_model()

# 使用 judge_llm 判断回答是否符合上下文
# 例如：Faithfulness、Correctness、Relevance 等
```

注意：如果使用 LangSmith 的预置评估器，需要确认评估器是否支持传入自定义 Judge LLM；不能仅修改 `.env` 就自动切换模型。

### 四、DeepSeek 可以做哪些 RAG 评估？
| 评估维度 | DeepSeek Judge 是否可以使用 |
| --- | --- |
| Answer Correctness | 可以 |
| Faithfulness 忠实度 | 可以 |
| Answer Relevance | 可以 |
| Context Relevance | 可以 |
| 幻觉检测 | 可以 |
| 自定义评分标准 | 可以 |


这些评估通常通过自定义 Prompt + DeepSeek 模型实现。

### 五、重要安全提醒
你刚才贴出的 `LANGSMITH_API_KEY` 看起来是一个真实 API Key。

==建议立即到 LangSmith 控制台撤销该 Key，并重新生成一个新的 Key。 已经暴露在聊天内容中的 API Key 不建议继续使用。==

LangSmith 控制台：[https://smith.langchain.com/](https://smith.langchain.com/?utm_source=chatgpt.com)

总结：你的第44章完全可以使用 DeepSeek 作为 Judge Model，不需要使用 GPT-4.1-mini。 但需要将评估器初始化代码同步改成 DeepSeek，而不仅是修改环境变量。

---

> [!success] 一句话带走
> ==生成模型和裁判模型分开，评估结果才不会被「自己夸自己」污染。==

> [!quote] 关于本文档
> 由原始讲义 `第 44 章｜RAG Evaluation -Judge Model.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
