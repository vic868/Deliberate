---
title: "第 44 章补充｜LangSmith 企业级 RAG 评估实战"
chapter: "44"
source: "第 44 章｜RAG Evaluation 实战：LangSmith + LangChain + LangGraph 企业级 RAG 评估.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - rag
  - langsmith
  - evaluation
---

# 第 44 章补充｜LangSmith 企业级 RAG 评估实战

> [!abstract] 本章重点
>
> - ==LangSmith 记录整条链路的 Trace== — 评估结果不只是一个分数，还能看到是哪一步出的错。
> - ==评估挂到 LangChain / LangGraph 链路上== — 数据集、跑批、打分都在同一套流程里。
> - ==DeepSeek 作 Judge + LangSmith 作记录== — 一个负责判卷，一个负责留痕。

> [!note] 大白话
>
> - **Trace**：一次请求从头到尾走过的所有步骤，像一张带时间戳的流水单。

> [!info] 导航与来源
> - 原始讲义：[[第 44 章｜RAG Evaluation 实战：LangSmith + LangChain + LangGraph 企业级 RAG 评估|打开原始讲义]]
> - [[第 43 章｜高级 Retrieval|上一章｜第 43 章]]
> - [[第 45 章｜项目三：企业 AI 知识库|下一章｜第 45 章]]
> - 本章所有内容均保留，未删改原文。

### 一、课程目标
本章围绕企业级 RAG 应用的质量评估展开，直接使用 LangSmith、LangChain、LangGraph 等官方生态提供的 SDK 和 API，搭建一套真实可运行的 RAG Evaluation 实验。

不再手写原生评估框架，而是通过 LangSmith 完成：

+ RAG 测试数据集构建
+ RAG 应用自动化评估
+ Retrieval 检索质量评估
+ Generation 生成质量评估
+ LLM-as-a-Judge 评估
+ Faithfulness 忠实度评估
+ Answer Relevance 答案相关性评估
+ Answer Correctness 答案正确性评估
+ Context Precision 检索上下文精确度评估
+ 不同 Prompt、Embedding、模型版本对比
+ RAG 质量回归测试
+ 企业 RAG 评估体系建设

本章核心目标：

**让 RAG 应用从“看起来回答正确”，变成“可以量化评估、持续优化、版本对比和质量回归”。**

---

### 二、为什么企业 RAG 必须做评测？
很多开发者实现 RAG 时，只关注以下流程：

```text
用户提问
   ↓
向量检索
   ↓
拼接 Prompt
   ↓
调用大模型
   ↓
返回答案
```

开发完成后，开发者通常会手动输入几个问题，感觉回答正常，就认为 RAG 已经完成。

但企业项目中存在大量问题：

+ 检索出来的文档是否真的相关？
+ 正确的知识是否被召回？
==+ 检索结果是否遗漏关键内容？==
+ 大模型是否严格根据检索内容回答？
+ 大模型是否出现幻觉？
+ 回答是否真正解决了用户的问题？
+ 更换 Embedding 模型后，检索效果是否变好？
+ 修改 Chunk Size 后，知识召回是否受到影响？
+ 更换 Prompt 后，回答质量是否下降？
+ 修改 LangGraph 工作流后，原有问题是否还能正常回答？

这些问题不能仅依赖开发者人工测试。

企业需要建立自动化评估机制。

---

### 三、RAG Evaluation 核心架构
本章使用 LangSmith 构建 RAG 评估体系。

```markdown
                  RAG Evaluation
                         │
                         ▼
                 LangSmith Dataset
                         │
                         ▼
                  RAG Target Function
                         │
                         ▼
                  LangGraph RAG
                         │
             ┌───────────┴───────────┐
             │                       │
             ▼                       ▼
        Retriever                 LLM
             │                       │
             ▼                       ▼
      Retrieved Context          Answer
             │                       │
             └───────────┬───────────┘
                         │
                         ▼
                  LangSmith Evaluators
                         │
          ┌──────────────┼──────────────┐
          │              │              │
          ▼              ▼              ▼
     Retrieval       Generation     Correctness
     Evaluation      Evaluation      Evaluation
          │              │              │
          └──────────────┼──────────────┘
                         │
                         ▼
                  Experiment Results
                         │
                         ▼
               质量分析 / 版本对比
```

整个评估体系中：

| 模块 | 作用 |
| --- | --- |
| Dataset | 保存测试问题及参考答案 |
| Target | 被评估的 RAG 应用 |
| Evaluator | 对应用输出进行评分 |
| Experiment | 保存一次评估实验的结果 |
| Comparison | 对比不同版本实验结果 |


LangSmith 官方评估模型由 Dataset、Target 和 Evaluator 三个核心部分组成，可以直接对 LangChain、LangGraph 或其他 AI 应用进行评估。[https://docs.langchain.com/langsmith/evaluation](https://docs.langchain.com/langsmith/evaluation)

---

### 四、RAG Evaluation 评估指标
==RAG 评估必须将 Retrieval 和 Generation 分开分析。==

#### 4.1 Retrieval Evaluation
检索评估关注：

**用户提出的问题，系统是否检索到了正确且相关的知识？**

| 指标 | 说明 |
| --- | --- |
| Context Precision | 检索结果中相关文档所占的质量与排序表现 |
| Context Recall | 参考答案所需的关键知识是否被检索到 |
| Recall@K | Top-K 检索结果中是否包含目标相关内容 |
| Precision@K | Top-K 检索结果中相关内容所占比例 |
| MRR | 首个相关检索结果的排名表现 |


例如：

用户问题：员工出差报销需要满足什么条件？

正确知识：

```text
出差申请需要经过直属负责人审批。
报销费用必须符合差旅标准。
需要提交合法有效的费用凭证。
```

实际检索：

```text
1. 员工差旅管理制度
2. 员工请假制度
3. 企业考勤管理制度
4. 企业福利管理制度
```

即使最终大模型能够回答问题，也不代表检索质量良好。

如果 Retriever 没有检索到正确知识，大模型可能依赖自身知识回答，产生错误信息。

#### 4.2 Generation Evaluation
生成评估关注：

**大模型是否根据检索到的知识，生成了准确、相关、可信的答案？**

| 指标 | 说明 |
| --- | --- |
| Faithfulness | 回答是否忠实于检索上下文 |
| Answer Relevance | 回答是否真正解决用户问题 |
| Answer Correctness | 回答与参考答案是否一致、正确 |
| Groundedness | 回答是否有检索内容作为依据 |
| Hallucination | 回答是否存在无法被知识内容支持的事实 |


需要注意：

Faithfulness 和 Answer Correctness 是两个不同指标。

例如：

参考答案：

```text
员工报销必须经过直属负责人审批。
```

检索上下文：

```text
员工报销需要经过直属负责人审批。
```

大模型回答：

```text
员工报销需要经过直属负责人审批，
并且必须在3个工作日内完成。
```

如果检索内容没有提到 3 个工作日，那么回答可能包含幻觉。

即使答案与参考答案部分一致，也不代表回答完全忠实于知识内容。

#### 4.3 本章重点评估指标
本章重点实现：

1. Context Precision：检索上下文精确度。
2. Faithfulness：回答忠实度。
3. Answer Relevance：回答相关性。
4. Answer Correctness：回答正确性。

以上指标可以使用 LangSmith 的 Evaluator API 构建。

### 五、创建 RAG Evaluation 项目
#### 5.1 初始化项目
```bash
mkdir chapter44-rag-evaluation

cd chapter44-rag-evaluation

uv init --python 3.13
```

安装依赖：

```bash
uv add langsmith

uv add langchain

uv add langchain-openai

uv add langchain-core

uv add langgraph

uv add pydantic

uv add python-dotenv
```

本章直接使用 LangSmith Python SDK、LangChain 官方模型集成和 LangGraph 工作流。

#### 5.2 项目目录
```text
chapter44-rag-evaluation/
├── .env
├── .env.example
├── pyproject.toml
├── uv.lock
│
├── datasets/
│   └── rag_test_cases.json
│
└── app/
    ├── __init__.py
    ├── target.py
    ├── evaluators.py
    ├── dataset.py
    └── evaluate.py
```

#### 5.3 配置环境变量
创建 `.env.example`：

```markdown
DEEPSEEK_API_KEY=your_deepseek_api_key

LANGSMITH_TRACING=true
LANGSMITH_API_KEY=os.getenv("LANGSMITH_API_KEY")
LANGSMITH_PROJECT=chapter44-rag-evaluation

DATASET_NAME=enterprise-rag-evaluation

# 使用 DeepSeek 作为评估裁判模型
JUDGE_MODEL=deepseek-chat
```

复制：

```text
cp .env.example .env
```

填写 API Key。

说明：

+ 被评估的 RAG 应用使用 DeepSeek。
+ 评估器使用独立的 Judge Model。
+ Judge Model 可以选择支持结构化输出的模型。
+ 本示例使用兼容 OpenAI API 的评估模型配置。

评估模型与业务模型分开，可以避免业务模型自己给自己打分。

---

### 六、准备 RAG Evaluation Dataset
企业 RAG 评估的第一步不是编写 Evaluator，而是准备高质量测试数据。

#### 6.1 测试数据结构
创建 `datasets/rag_test_cases.json`：

```json
[
  {
    "question": "员工出差报销需要满足什么条件？",
    "reference_answer": "员工出差需要经过直属负责人审批，报销费用符合公司差旅标准，并提交合法有效的费用凭证。",
    "expected_context": [
      "员工出差申请需要经过直属负责人审批。",
      "报销费用必须符合公司差旅标准。",
      "报销需要提交合法有效的费用凭证。"
    ]
  },
  {
    "question": "产品售后申请需要哪些材料？",
    "reference_answer": "根据售后规范，用户需要提交产品信息、故障描述以及必要的购买凭证。",
    "expected_context": [
      "售后申请需要提供产品信息。",
      "售后申请需要提供故障描述。",
      "必要时需要提交购买凭证。"
    ]
  },
  {
    "question": "员工出差可以报销私人旅游费用吗？",
    "reference_answer": "不可以。私人旅游费用不属于公司差旅报销范围。",
    "expected_context": [
      "公司差旅报销仅适用于符合规定的公务出差费用。"
    ]
  }
]
```

测试数据中的参考答案应该由业务专家确认，而不是直接让大模型生成后作为标准答案。

#### 6.2 Dataset 应包含哪些类型？
==建议企业 RAG 测试集覆盖以下场景：==

| 测试类型 | 示例 |
| --- | --- |
| 基础知识问答 | 产品功能是什么？ |
| 制度问答 | 报销需要什么条件？ |
| 多文档问题 | 综合两份制度回答问题 |
| 多跳问题 | 根据多个业务规则推导答案 |
| 边界问题 | 知识库没有相关信息 |
| 拒答问题 | 不允许编造未知信息 |
| 模糊问题 | 用户描述不完整 |
| 反事实问题 | 问题中包含错误前提 |
| 长问题 | 包含多个约束条件 |
| 权限问题 | 用户不能访问某些知识 |


建议初期准备 50～100 条测试数据。

生产环境可以逐步扩展到数百、数千条，并按照业务类型维护不同的数据集。

---

### 七、使用 LangSmith SDK 创建 Dataset
创建 `app/dataset.py`：

```python
import json
import os

from dotenv import load_dotenv
from langsmith import Client

load_dotenv()

client = Client()

DATASET_NAME = os.getenv(
    "DATASET_NAME",
    "enterprise-rag-evaluation",
)


def create_dataset():
    dataset = client.create_dataset(
        dataset_name=DATASET_NAME,
        description="企业知识库 RAG 评估数据集",
    )

    with open(
        "datasets/rag_test_cases.json",
        "r",
        encoding="utf-8",
    ) as file:
        test_cases = json.load(file)

    inputs = []
    outputs = []

    for item in test_cases:
        inputs.append(
            {
                "question": item["question"],
                "expected_context": item.get(
                    "expected_context",
                    [],
                ),
            }
        )

        outputs.append(
            {
                "answer": item["reference_answer"],
            }
        )

    client.create_examples(
        inputs=inputs,
        outputs=outputs,
        dataset_id=dataset.id,
    )

    print("Dataset 创建完成")
    print("Dataset ID:", dataset.id)
    print("Dataset Name:", DATASET_NAME)


if __name__ == "__main__":
    create_dataset()
```

执行：

```bash
uv run python app/dataset.py
```

进入 LangSmith：

```http
https://smith.langchain.com/
```

查看：

```text
Datasets
   ↓
enterprise-rag-evaluation
```

可以看到：

+ 测试问题
+ 参考答案
+ 测试数据
+ Dataset ID

LangSmith Dataset 不仅可以用于离线评估，也可以用于后续版本的质量回归测试。

注意：本示例使用新建 Dataset 的方式。重复执行时，如果 Dataset 名称已经存在，需要改用已有 Dataset，或者创建新的版本名称，避免重复添加测试数据。

---

### 八、定义被评估的 RAG Target
Evaluator 不是直接评估一个孤立的模型，而是评估真实业务系统。

例如：

+ LangChain RAG Chain
+ LangGraph RAG Graph
+ DeepAgents Knowledge Agent
+ 企业知识库 API
+ 多 Agent 业务工作流

本章使用第 45 章实现的 LangGraph RAG Graph。

创建 `app/target.py`：

```python
from app.rag_graph import rag_graph


def rag_target(inputs: dict) -> dict:
    question = inputs["question"]

    result = rag_graph.invoke(
        {
            "question": question,
        }
    )

    context = result.get("context", [])

    context_text = "\n\n".join(
        doc.page_content
        for doc in context
    )

    sources = [
        {
            "source": doc.metadata.get(
                "source",
                "unknown",
            ),
            "page": doc.metadata.get("page"),
        }
        for doc in context
    ]

    return {
        "answer": result["answer"],
        "context": context_text,
        "sources": sources,
    }
```

Target 返回：

```json
{
  "answer": "最终回答",
  "context": "检索到的知识内容",
  "sources": [
    {
      "source": "company-policy.pdf",
      "page": 2
    }
  ]
}
```

这样 Evaluator 可以同时评估：

+ 最终回答
+ 检索上下文
+ 回答与参考答案的关系
+ 回答与检索内容的关系

**评估对象是完整 RAG 系统，而不是只评估 DeepSeek 的单次模型调用。**

---

### 九、使用 LangSmith 实现 Answer Correctness
#### 9.1 什么是 Answer Correctness？
Answer Correctness 用于评估：

**RAG 最终生成的回答，与人工确认的参考答案相比，是否正确。**

例如：问题：

```text
员工出差报销需要满足什么条件？
```

参考答案：

```text
经过直属负责人审批，
符合公司差旅标准，
提交合法有效的费用凭证。
```

模型回答：

```text
需要经过直属负责人审批，
并符合差旅标准。
```

这个回答遗漏了费用凭证要求。

==因此，不能简单认为回答完全正确。==

#### 9.2 使用 LangChain ChatModel 构建 Judge
创建 `app/evaluators.py`：

```python
import os

from dotenv import load_dotenv
from pydantic import BaseModel, Field

from langchain_openai import ChatOpenAI

load_dotenv()


class JudgeResult(BaseModel):
    score: float = Field(
        ge=0,
        le=1,
        description="评估得分，范围0到1",
    )

    explanation: str = Field(
        description="评分理由",
    )


judge_llm = ChatOpenAI(
    model=os.getenv(
        "JUDGE_MODEL",
        "deepseek-chat",
    ),
    temperature=0,
).with_structured_output(JudgeResult)
```

这里使用 LangChain 的 `with_structured_output()`，让评估模型按照 Pydantic 定义的结构返回结果。

不需要手写 JSON 解析逻辑。

#### 9.3 Answer Correctness Evaluator
继续在 `app/evaluators.py` 中添加：

```python
CORRECTNESS_PROMPT = """
你是一名企业知识库质量评估专家。

请根据参考答案评估 AI 回答的正确性。

评分标准：

1. 事实准确性。
2. 是否遗漏关键业务条件。
3. 是否存在与参考答案冲突的信息。
4. 是否添加未经证实的业务规则。
5. 是否真正回答了问题。

评分范围：

0.0：完全错误或答非所问。
0.3：存在明显错误或严重遗漏。
0.5：部分正确，但遗漏重要信息。
0.8：基本正确，只有轻微遗漏。
1.0：准确完整，符合参考答案。

不要因为回答语言流畅就提高评分。
只关注事实和业务正确性。
"""


def answer_correctness(
    inputs: dict,
    outputs: dict,
    reference_outputs: dict,
):
    question = inputs["question"]

    reference_answer = reference_outputs["answer"]

    prediction = outputs["answer"]

    messages = [
        {
            "role": "system",
            "content": CORRECTNESS_PROMPT,
        },
        {
            "role": "user",
            "content": f"""
问题：
{question}

参考答案：
{reference_answer}

模型回答：
{prediction}
""",
        },
    ]

    result = judge_llm.invoke(messages)

    return {
        "key": "answer_correctness",
        "score": result.score,
        "comment": result.explanation,
    }
```

这里直接使用 LangSmith 支持的自定义 Evaluator 函数形式。

Evaluator 接收：

+ `inputs`
+ `outputs`
+ `reference_outputs`

返回：

+ `key`
+ `score`
+ `comment`

LangSmith 会将评分结果记录到 Experiment 中。

---

### 十、实现 Faithfulness 忠实度评估
#### 10.1 什么是 Faithfulness？
Faithfulness 评估：

**模型回答中的事实，是否能够被检索到的上下文支持。**

注意：

Faithfulness 不要求参考答案。

它主要关注：

```text
Retrieved Context
       ↓
模型回答
       ↓
回答是否忠实于 Retrieved Context
```

例如：

检索内容：

```text
员工出差申请需要经过直属负责人审批。
```

模型回答：

```text
员工出差申请需要经过直属负责人审批。
同时，公司规定必须提前7天申请。
```

如果检索上下文没有提到提前 7 天，那么后半部分属于缺乏依据的信息。

#### 10.2 Faithfulness Evaluator
继续添加：

```python
FAITHFULNESS_PROMPT = """
你是一名企业 AI 知识库幻觉评估专家。

请判断模型回答中的事实是否能够被检索上下文支持。

评估要求：

1. 逐项检查回答中的事实性陈述。
2. 判断这些陈述是否能从上下文中得到支持。
3. 如果出现上下文没有提及的业务规则，应该扣分。
4. 如果回答与上下文冲突，应该严重扣分。
5. 不要将常识推测当作上下文证据。
6. 对于明确标记为推测的内容，可以根据其表达方式判断。

评分：

1.0：所有事实均有上下文支持。
0.8：大部分事实有依据，存在少量轻微不确定内容。
0.5：存在较多无法被上下文支持的内容。
0.0：回答严重脱离上下文或存在明显幻觉。
"""


def faithfulness(
    inputs: dict,
    outputs: dict,
):
    question = inputs["question"]

    context = outputs.get(
        "context",
        "",
    )

    answer = outputs["answer"]

    messages = [
        {
            "role": "system",
            "content": FAITHFULNESS_PROMPT,
        },
        {
            "role": "user",
            "content": f"""
问题：
{question}

检索上下文：
{context}

模型回答：
{answer}
""",
        },
    ]

    result = judge_llm.invoke(messages)

    return {
        "key": "faithfulness",
        "score": result.score,
        "comment": result.explanation,
    }
```

这里使用 LLM-as-a-Judge 对回答与检索上下文进行对比。

实际企业中，可以将 Faithfulness 作为 RAG 幻觉治理的重要指标。

---

### 十一、实现 Answer Relevance 相关性评估
#### 11.1 什么是 Answer Relevance？
Answer Relevance 关注：

**模型回答是否真正解决了用户的问题。**

例如：

用户：

```text
公司员工报销需要哪些材料？
```

回答：

```text
公司的员工福利包括节假日福利、
年度体检以及生日礼品。
```

这个回答虽然可能正确，但与问题没有直接关系。

==因此需要单独评估 Answer Relevance。==

#### 11.2 Answer Relevance Evaluator
```python
RELEVANCE_PROMPT = """
你是一名企业 AI 助手回答质量评估专家。

请评估模型回答与用户问题之间的相关性。

评分标准：

1. 是否直接回答用户问题。
2. 是否覆盖用户关注的核心内容。
3. 是否存在大量无关信息。
4. 是否遗漏问题的主要诉求。
5. 是否存在答非所问。

评分范围：

1.0：回答完全相关，直接解决问题。
0.8：回答基本相关，少量内容不必要。
0.5：只回答了部分问题。
0.2：大部分内容与问题无关。
0.0：完全答非所问。
"""


def answer_relevance(
    inputs: dict,
    outputs: dict,
):
    messages = [
        {
            "role": "system",
            "content": RELEVANCE_PROMPT,
        },
        {
            "role": "user",
            "content": f"""
用户问题：
{inputs["question"]}

模型回答：
{outputs["answer"]}
""",
        },
    ]

    result = judge_llm.invoke(messages)

    return {
        "key": "answer_relevance",
        "score": result.score,
        "comment": result.explanation,
    }
```

==Answer Relevance 与 Answer Correctness 的区别：==

+ Correctness：回答是否正确。
+ Relevance：回答是否与问题相关。
+ Faithfulness：回答是否有检索上下文作为依据。

三个指标不能相互替代。

---

### 十二、实现 Context Precision 检索质量评估
#### 12.1 Context Precision 是什么？
Context Precision 关注：

**Retriever 返回的文档中，有多少内容真正与用户问题相关，以及相关文档是否具有较好的排序表现。**

例如：

用户问题：

```text
员工报销需要什么条件？
```

检索结果：

```text
1. 员工差旅报销制度
2. 员工请假制度
3. 企业福利管理制度
4. 财务审批制度
```

如果第一条是正确知识，第四条包含审批流程，第二、三条完全无关，那么检索结果存在一定噪声。

#### 12.2 Context Precision Evaluator
```python
CONTEXT_PRECISION_PROMPT = """
你是一名企业知识检索评估专家。

请判断检索到的上下文与用户问题之间的相关性。

评估标准：

1. 文档是否包含回答问题所需的知识。
2. 文档是否提供与问题相关的事实。
3. 是否包含明显无关内容。
4. 是否包含重复或者无价值的信息。
5. 检索内容是否能够帮助回答问题。

评分范围：

1.0：检索内容高度相关，基本没有噪声。
0.8：大部分内容相关，存在少量无关内容。
0.5：相关与无关内容混杂。
0.2：大部分检索内容与问题无关。
0.0：完全没有检索到相关知识。
"""


def context_precision(
    inputs: dict,
    outputs: dict,
):
    question = inputs["question"]

    context = outputs.get(
        "context",
        "",
    )

    messages = [
        {
            "role": "system",
            "content": CONTEXT_PRECISION_PROMPT,
        },
        {
            "role": "user",
            "content": f"""
用户问题：
{question}

检索上下文：
{context}
""",
        },
    ]

    result = judge_llm.invoke(messages)

    return {
        "key": "context_precision",
        "score": result.score,
        "comment": result.explanation,
    }
```

这个示例使用 LLM-as-a-Judge 对检索上下文整体相关性进行评分。

需要注意：

这里的自定义 Context Precision 是教学用的整体相关性评分，并不是严格按照标准 RAGAS Context Precision 的逐条相关性与排序公式计算。

生产环境如果需要标准化指标，可以进一步引入 RAGAS 或使用人工标注的检索相关性数据计算 Precision@K、Recall@K、MRR。

### 十三、使用 LangSmith 执行完整 RAG Evaluation
前面已经完成：

+ Dataset
+ Target
+ Answer Correctness Evaluator
+ Faithfulness Evaluator
+ Answer Relevance Evaluator
+ Context Precision Evaluator

接下来将这些组件组合起来，执行一次完整的 RAG Evaluation。

#### 13.1 创建评估执行脚本
创建 `app/evaluate.py`：

```python
import os

from dotenv import load_dotenv
from langsmith import evaluate

from app.target import rag_target

from app.evaluators import (
    answer_correctness,
    faithfulness,
    answer_relevance,
    context_precision,
)

load_dotenv()

DATASET_NAME = os.getenv(
    "DATASET_NAME",
    "enterprise-rag-evaluation",
)


def run_evaluation():
    results = evaluate(
        rag_target,
        data=DATASET_NAME,
        evaluators=[
            answer_correctness,
            faithfulness,
            answer_relevance,
            context_precision,
        ],
        experiment_prefix="enterprise-rag-v1",
        description="企业知识库 RAG 全量评估",
        max_concurrency=2,
    )

    print("RAG Evaluation 执行完成")

    print(results)


if __name__ == "__main__":
    run_evaluation()
```

执行：

```bash
uv run python app/evaluate.py
```

LangSmith 会自动：

1. 读取 Dataset 中的测试问题。
2. 调用 `rag_target`。
3. 获取 RAG 回答和检索上下文。
4. 执行多个 Evaluator。
5. 保存每条测试数据的评分。
6. 汇总 Experiment 结果。
7. 提供实验查看链接。

LangSmith 官方 Python SDK 支持 `evaluate()`、自定义 Evaluator、并发执行及实验结果记录。[https://reference.langchain.com/python/langsmith/evaluation](https://reference.langchain.com/python/langsmith/evaluation)

#### 13.2 查看实验结果
进入 LangSmith：

```http
https://smith.langchain.com/
```

查看：

```text
Datasets
   ↓
enterprise-rag-evaluation
   ↓
Experiments
   ↓
enterprise-rag-v1
```

每条测试记录可以查看：

+ 原始问题
+ 参考答案
+ RAG 实际回答
+ 检索上下文
+ Answer Correctness
+ Faithfulness
+ Answer Relevance
+ Context Precision
+ Evaluator 评分理由
+ LangGraph 执行 Trace

#### 13.3 如何理解评估结果？
例如：

| 指标 | 示例分数 |
| --- | --- |
| Answer Correctness | 0.82 |
| Faithfulness | 0.91 |
| Answer Relevance | 0.95 |
| Context Precision | 0.68 |


以上只是用于说明分析方法的示例分数，不是实际运行结果。

可以初步判断：

+ 回答与问题的相关性较高。
+ 回答大部分内容有知识依据。
+ 但检索结果中可能存在较多无关内容。
+ 检索质量可能是当前 RAG 的主要优化方向。

不能仅凭一个总分判断 RAG 是否达到企业上线要求。

---

### 十四、RAG Evaluation 优化实战
评估完成后，真正的价值在于根据结果优化 RAG。

#### 14.1 检索质量差，应该如何优化？
如果 Context Precision 较低，可以检查：

+ Chunk Size 是否过大？
+ Chunk Size 是否过小？
+ Chunk Overlap 是否合理？
+ Embedding 模型是否适合业务语料？
+ Top-K 是否设置合理？
+ 是否缺少 Metadata Filter？
+ 是否需要 Hybrid Search？
+ 是否需要 Reranker？
+ 文档是否存在大量重复内容？

例如：

当前配置：

```json
retriever = vector_store.as_retriever(
    search_kwargs={
        "k": 10,
    }
)
```

调整：

```json
retriever = vector_store.as_retriever(
    search_kwargs={
        "k": 5,
    }
)
```

然后重新运行评估。

比较：

```text
enterprise-rag-v1
enterprise-rag-v2
```

如果 Context Precision 提升，而 Answer Correctness 没有下降，说明检索优化可能有效。

#### 14.2 Faithfulness 较低，如何优化？
如果 Faithfulness 较低，通常需要检查：

+ Prompt 是否明确要求依据上下文回答？
+ 是否允许模型使用自身知识补充？
+ 检索内容是否足够完整？
+ 是否存在上下文冲突？
+ 是否需要增加引用要求？
+ 是否需要在回答前进行检索质量判断？
+ 是否需要对无法回答的问题执行拒答？

例如修改 Prompt：

```text
你是企业知识库助手。

必须遵守：

1. 回答只能依据检索到的企业知识。
2. 不得编造企业制度、业务规则或数字。
3. 如果检索内容不足，必须明确说明。
4. 不允许将模型自身知识当作企业制度依据。
5. 重要结论必须提供对应的知识来源。
```

修改后再次评估 Faithfulness。

#### 14.3 Answer Correctness 较低，如何优化？
如果回答正确性较低，可能原因包括：

+ Retriever 没有召回正确知识。
==+ 文档切分导致关键内容被拆散。==
+ 多文档内容存在冲突。
+ Prompt 没有约束回答结构。
+ 模型理解复杂业务规则能力不足。
+ 参考答案质量不高。
+ 业务知识本身存在歧义。

因此，Answer Correctness 下降时不能直接认为是模型问题。

应该结合 Retrieval、Faithfulness 和 Answer Relevance 综合分析。

---

### 十五、使用 LangSmith 对比不同 RAG 版本
企业 AI 应用经常需要修改：

+ Prompt
+ Embedding 模型
+ Chunk Size
+ Chunk Overlap
+ Top-K
+ Retriever
+ Reranker
+ LLM
+ LangGraph 工作流

这些修改都应该经过评估，而不是只通过几个手工问题判断效果。

#### 15.1 创建 V2 RAG
假设修改了检索参数：

```json
retriever = vector_store.as_retriever(
    search_kwargs={
        "k": 5,
    }
)
```

或者修改了生成 Prompt。

为 V2 定义独立 Target：

```python
from app.rag_graph_v2 import rag_graph_v2


def rag_target_v2(inputs: dict) -> dict:
    result = rag_graph_v2.invoke(
        {
            "question": inputs["question"],
        }
    )

    context = result.get(
        "context",
        [],
    )

    return {
        "answer": result["answer"],
        "context": "\n\n".join(
            doc.page_content
            for doc in context
        ),
    }
```

#### 15.2 执行 V2 评估
```python
from langsmith import evaluate

results = evaluate(
    rag_target_v2,
    data="enterprise-rag-evaluation",
    evaluators=[
        answer_correctness,
        faithfulness,
        answer_relevance,
        context_precision,
    ],
    experiment_prefix="enterprise-rag-v2",
    description="企业知识库 RAG V2 优化评估",
    max_concurrency=2,
)
```

在 LangSmith 中对比：

```text
enterprise-rag-v1
enterprise-rag-v2
```

重点观察：

+ Correctness 是否提升？
+ Faithfulness 是否提升？
+ Context Precision 是否提升？
+ Relevance 是否下降？
+ 哪些问题从失败变成成功？
+ 哪些原本正确的问题出现了回归？

#### 15.3 版本对比原则
不要只关注整体平均分。

应该同时分析：

1. 整体指标变化。
2. 具体问题的评分变化。
3. 失败问题的分布。
4. 业务关键问题的变化。
5. 新增问题的表现。
6. 是否出现原有能力退化。

企业级 RAG 优化应该以测试数据和实验结果为依据。

---

### 十六、建立 RAG 质量回归测试
==RAG 应用更新后，必须验证原有能力没有退化。==

例如：

+ 修改 Prompt。
+ 升级 LangChain。
+ 修改 Embedding 模型。
+ 更新企业知识文档。
+ 修改 LangGraph 节点。
+ 调整检索参数。
+ 更换 DeepSeek 模型版本。

这些变化可能导致原来正确的问题出现错误。

#### 16.1 回归测试流程
```text
开发修改
   ↓
运行 RAG Evaluation Dataset
   ↓
生成 Experiment
   ↓
统计质量指标
   ↓
检查关键问题
   ↓
与基线版本比较
   ↓
通过质量门禁
   ↓
发布
```

#### 16.2 企业质量门禁
可以建立以下内部规则：

| 指标 | 示例要求 |
| --- | --- |
| Answer Correctness | 关键业务问题达到指定阈值 |
| Faithfulness | 不低于项目基线 |
| Answer Relevance | 不低于项目基线 |
| Context Precision | 不低于项目基线 |
| Critical Questions | 所有关键问题通过人工复核 |
| Regression | 不允许关键问题出现未经确认的退化 |


这里的阈值应该根据业务风险、评估集质量和历史实验结果确定。

不能直接将某个固定分数作为所有企业 RAG 的通用上线标准。

#### 16.3 CI/CD 集成思路
企业可以将 RAG Evaluation 纳入 CI/CD：

```text
Git Commit
   ↓
自动构建
   ↓
运行单元测试
   ↓
运行 RAG Evaluation
   ↓
检查质量门禁
   ↓
发布 / 阻止发布
```

注意：

LLM-as-a-Judge 存在模型随机性、评分偏差和调用成本。

生产 CI 中可以：

+ 固定评估模型和 Prompt。
+ 使用固定 Dataset。
==+ 对关键指标设置容忍区间。==
+ 对关键问题执行人工复核。
+ 对失败结果保留 Trace。
+ 控制评估并发和 API 成本。

---

### 十七、企业 RAG Evaluation 完整体系
一个成熟的企业 RAG 评估体系可以分为四层。

#### 第一层：Retrieval Evaluation
负责评估：

+ 文档召回质量
+ Top-K 检索效果
+ 检索相关性
+ 检索排序
+ 关键知识覆盖率

#### 第二层：Generation Evaluation
负责评估：

+ 回答准确性
+ 回答相关性
+ 回答忠实度
+ 幻觉
+ 拒答能力

#### 第三层：System Evaluation
负责评估：

+ 整体任务完成率
+ API 响应时间
+ 模型调用成本
+ Token 消耗
+ 异常率
+ Agent 执行过程

#### 第四层：Business Evaluation
负责评估：

+ 是否解决业务问题
+ 是否符合企业业务规则
+ 是否满足用户需求
+ 是否减少人工工作量
+ 是否提升业务效率

技术指标最终需要服务于业务结果。

---

### 十八、企业 RAG Evaluation 最终项目成果
完成本章后，应该具备以下能力：

| 能力 | 实现方式 |
| --- | --- |
| 测试数据集 | LangSmith Dataset |
| RAG 应用执行 | LangGraph Target |
| 自动化实验 | LangSmith evaluate |
| 回答正确性 | LLM-as-a-Judge |
| 忠实度评估 | LLM-as-a-Judge |
| 回答相关性 | LLM-as-a-Judge |
| 检索质量评估 | 自定义 Evaluator |
| 实验对比 | LangSmith Experiments |
| 质量回归 | 固定 Dataset + 版本对比 |
| 企业质量门禁 | 自定义评估规则 |


本章完成的是一套可持续运行的 RAG 质量评估机制。

不再依赖开发者手动提问，而是通过测试数据、自动评分、实验对比和质量回归持续优化企业知识库。

---

### 十九、本章总结
本章围绕企业 RAG Evaluation，使用 LangSmith、LangChain 和 LangGraph 完成以下实践：

1. 构建 RAG Evaluation Dataset。
2. 定义被评估的 LangGraph RAG Target。
3. 使用 LangChain ChatModel 实现 LLM-as-a-Judge。
4. 实现 Answer Correctness。
5. 实现 Faithfulness。
6. 实现 Answer Relevance。
7. 实现 Context Precision。
8. 使用 LangSmith 执行完整 Evaluation。
9. 对比不同 RAG 版本。
10. 建立企业 RAG 质量回归体系。

核心思想：

**RAG 评估不是让大模型简单给答案打分，而是分别验证检索质量、生成质量和最终业务效果，并通过固定测试集和持续实验建立质量保障机制。**

---

### 二十、官方技术文档
#### LangSmith Evaluation
+ Evaluation 官方文档：[https://docs.langchain.com/langsmith/evaluation](https://docs.langchain.com/langsmith/evaluation)
+ Evaluation Quickstart：[https://docs.langchain.com/langsmith/evaluation-quickstart](https://docs.langchain.com/langsmith/evaluation-quickstart)
+ Python SDK evaluate：[https://reference.langchain.com/python/langsmith/evaluation](https://reference.langchain.com/python/langsmith/evaluation)
+ Dataset 管理：[https://docs.langchain.com/langsmith/manage-datasets](https://docs.langchain.com/langsmith/manage-datasets)

#### RAG Evaluation
+ RAG Evaluation 官方教程：[https://docs.langchain.com/langsmith/evaluate-rag-tutorial](https://docs.langchain.com/langsmith/evaluate-rag-tutorial)
+ RAG Evaluation 指标说明：[https://www.langchain.com/langsmith/evaluation](https://www.langchain.com/langsmith/evaluation)

#### LangChain
+ LangChain 官方文档：[https://docs.langchain.com/oss/python/langchain/overview](https://docs.langchain.com/oss/python/langchain/overview)
+ LangChain ChatModel：[https://docs.langchain.com/oss/python/langchain/models](https://docs.langchain.com/oss/python/langchain/models)

#### LangGraph
+ LangGraph 官方文档：[https://docs.langchain.com/oss/python/langgraph/overview](https://docs.langchain.com/oss/python/langgraph/overview)
+ LangGraph API Reference：[https://reference.langchain.com/python/langgraph/overview](https://reference.langchain.com/python/langgraph/overview)

#### OpenEvals（可选扩展）
+ GitHub：[https://github.com/langchain-ai/openevals](https://github.com/langchain-ai/openevals)

OpenEvals 可以提供现成的 LLM 评估器，例如相关性、忠实度等评估能力，适合进一步减少自定义 Evaluator 的开发工作。

  


  


---

> [!success] 一句话带走
> ==企业级评估的核心不是分数，是可回放、可对比、可定位到具体节点。==

> [!quote] 关于本文档
> 由原始讲义 `第 44 章｜RAG Evaluation 实战：LangSmith + LangChain + LangGraph 企业级 RAG 评估.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
