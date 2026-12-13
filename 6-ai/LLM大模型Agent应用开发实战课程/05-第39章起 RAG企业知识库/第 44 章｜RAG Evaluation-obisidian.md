---
title: "第 44 章｜RAG Evaluation"
chapter: "44"
source: "第 44 章｜RAG Evaluation.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - rag
  - evaluation
  - 指标
---

# 第 44 章｜RAG Evaluation

> [!abstract] 本章重点
>
> - ==评估分两层：检索质量与生成质量== — 答错先分层排查，是没检索到，还是检索到了没用好。
> - ==Golden Dataset 是评估的地基== — 没有标准问题和标准答案，所有分数都没有意义。
> - ==检索侧看 Hit Rate@K / Recall@K / MRR / NDCG@K== — 分别回答「有没有、全不全、排第几、排序好不好」。
> - ==生成侧看 Faithfulness / Correctness / Relevance== — 尤其 Faithfulness，专治模型脱离上下文编答案。
> - ==Judge Model 用 LLM 打分要写死评分标准== — 温度调 0，否则同一个答案分数会飘。

> [!note] 大白话
>
> - **Faithfulness**：答案有没有只依据检索到的片段，不自己加戏。
> - **Hit Rate@K**：前 K 个结果里，至少有一个命中的比例。

> [!info] 导航与来源
> - 原始讲义：[[第 44 章｜RAG Evaluation|打开原始讲义]]
> - [[第 43 章｜高级 Retrieval|上一章｜第 43 章]]
> - [[第 45 章｜项目三：企业 AI 知识库|下一章｜第 45 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#Evaluation]]
- [[#二、为什么 RAG 必须做 Evaluation]]
- [[#三、本章学习目标]]
- [[#四、RAG Evaluation 两大类]]
- [[#五、RAG 答错的分层排查]]
- [[#六、Golden Dataset 是什么]]
- [[#七、评估样本应该包含什么]]
- [[#八、Retrieval Evaluation 指标总览]]
- [[#九、Hit Rate@K]]
- [[#十、Recall@K]]
- [[#十一、Precision@K]]
- [[#十二、MRR]]
- [[#十三、NDCG@K]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

前面我们已经完成：

```text
第 39 章｜RAG 原理
第 40 章｜企业文档解析
第 41 章｜Chunk 文档切分
第 42 章｜Embedding 与 Vector Database
第 43 章｜高级 Retrieval
```

现在企业知识库链路已经具备：

```text
文档解析
 ↓
Chunk 切分
 ↓
Embedding
 ↓
Vector Search
 ↓
Hybrid Retrieval
 ↓
Rerank
 ↓
Context Builder
```

但是还缺一个关键能力：

## Evaluation
也就是：

```text
怎么证明 RAG 真的变准了？
```

第 44 章要解决这个问题。

---

## 二、为什么 RAG 必须做 Evaluation
很多人做 RAG 会这样调：

```text
chunk_size 从 500 改成 800
top_k 从 3 改成 5
加一个 rerank
改一下 prompt
然后感觉效果好像好了
```

这是不够的。

企业项目不能靠感觉。

必须回答这些问题：

```text
1. 召回结果有没有命中正确 Chunk？
2. 正确 Chunk 有没有排到前面？
3. TopK 里有多少结果是有用的？
4. 最终回答是否真的基于资料？
5. 回答有没有编造资料里没有的信息？
6. 来源引用是否正确？
7. 改了 chunk_size 以后效果有没有提升？
8. 加了 rerank 以后效果有没有提升？
9. 新版本 embedding 模型是否比旧版本更好？
10. 上线后效果有没有持续变差？
```

LangSmith 官方文档里也把评估用于预上线测试和生产监控，并强调可以评估 RAG 的好检索和好回答。

---

### 【重点内容】
大家一定要记住：

没有 Evaluation 的 RAG 优化，基本就是玄学调参。

你说：

```text
我加了 rerank，效果提升了。
```

面试官问：

```text
提升了多少？
```

你答不上来。

你说：

```text
我调了 chunk_size，召回更准了。
```

面试官问：

```text
用什么指标验证的？
```

你也答不上来。

==所以企业 RAG 项目一定要有评估集和评估指标。==

---

## 三、本章学习目标

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

学完这一章以后，学员需要掌握：

```bash
1. RAG Evaluation 是什么
2. 为什么要把 RAG 拆成检索评估和生成评估
3. 评估集应该怎么构建
4. Golden Dataset 是什么
5. expected_chunk_ids 怎么设计
6. expected_answer 怎么设计
7. Recall@K 是什么
8. Precision@K 是什么
9. MRR 是什么
10. NDCG 是什么
11. Hit Rate 是什么
12. Source Accuracy 是什么
13. Faithfulness 是什么
14. Answer Relevance 是什么
15. Context Relevance 是什么
16. 如何写自动化评估脚本
17. 如何对比不同 Retrieval 策略
18. 如何对比不同 chunk_size
19. 如何对比是否开启 rerank
20. 如何记录 evaluation report
21. 如何封装 RAGEvaluationService
22. 如何设计 FastAPI Evaluation 接口
23. 面试中如何讲 RAG 评估体系
```

---

## 四、RAG Evaluation 两大类
RAG Evaluation 分两大类：

```text
1. Retrieval Evaluation
2. Generation Evaluation
```

---

### 1. Retrieval Evaluation
评估：

```text
检索阶段有没有召回正确资料。
```

看的是：

```text
query
retrieved_chunks
expected_chunk_ids
```

常见指标：

```bash
Recall@K
Precision@K
Hit Rate
MRR
NDCG
Source Accuracy
```

---

### 2. Generation Evaluation
评估：

```text
生成阶段有没有基于资料正确回答。
```

看的是：

```text
query
retrieved_context
generated_answer
expected_answer
sources
```

常见指标：

```text
Faithfulness
Answer Relevance
Answer Correctness
Context Relevance
Citation Accuracy
```

Ragas 官方指标列表中也包含 Context Precision、Context Recall、Response Relevancy、Faithfulness、Answer Accuracy 等 RAG 常见指标。

---

### 【重点内容】
这里要重点讲清楚：

==RAG 答错，不一定是生成错，也可能是检索错。==

比如用户问：

```text
未发货订单能退款吗？
```

如果 Retriever 没有召回退款规则，而召回了发票规则。

那模型后面再强，也很难答准。

所以我们先评估检索。

只有检索对了，再评估生成。

---

## 五、RAG 答错的分层排查
```bash
用户问题
 ↓
Query Rewrite 是否合理
 ↓
Retriever 是否召回正确 Chunk
 ↓
Rerank 是否把正确 Chunk 排前面
 ↓
Context Builder 是否保留关键信息
 ↓
LLM 是否忠实于 Context
 ↓
Source Citation 是否正确
```

如果最终答错，要逐层看：

```bash
1. query 是否被错误改写
2. filter 是否过滤掉了正确文档
3. expected_chunk 是否没被召回
4. expected_chunk 是否排得太靠后
5. context 是否太短，被截断了
6. answer 是否编造
7. source 是否引用错
```

LangSmith 文档也支持对应用的中间步骤进行评估，例如在 RAG 中检查检索步骤是否拿到了相对输入问题正确的文档。

---

## 六、Golden Dataset 是什么
Golden Dataset 可以理解成：

```text
人工整理的一组标准评估样本。
```

每条样本包含：

```json
{
  "question": "订单未发货可以退款吗？",
  "expected_chunk_ids": ["after_sales_001"],
  "expected_answer_keywords": ["未发货", "取消订单", "退款"],
  "expected_source_paths": ["data/sample_docs/after_sales.txt"]
}
```

---

### 【重点内容】
评估 RAG 的第一步不是写指标。

而是先准备评估集。

没有评估集，指标没有意义。

企业项目里评估集应该来自：

```text
真实用户问题
客服历史问答
业务专家整理的问题
高频 FAQ
线上失败案例
投诉案例
边界问题
```

一开始不需要特别大。

可以先准备：

```text
20 条
50 条
100 条
```

先跑起来。

后面不断补充。

---

## 七、评估样本应该包含什么
推荐字段：

```text
question：
用户问题。

category：
问题类别，比如 refund、invoice、logistics。

expected_chunk_ids：
人工标注的正确 Chunk。

expected_document_ids：
正确文档。

expected_answer_keywords：
答案应该包含的关键词。

expected_source_paths：
正确来源。

metadata_filter：
这个问题应该使用的权限和文档过滤条件。

difficulty：
问题难度。

notes：
人工备注。
```

示例：

```json
{
  "case_id": "case_refund_001",
  "question": "没发货可以退钱吗？",
  "category": "refund",
  "expected_chunk_ids": ["after_sales_001"],
  "expected_document_ids": ["doc_after_sales"],
  "expected_answer_keywords": ["未发货", "退款"],
  "expected_source_paths": ["data/sample_docs/after_sales.txt"],
  "metadata_filter": {
    "tenant_id": "tenant_001"
  },
  "difficulty": "easy",
  "notes": "口语化退款问题"
}
```

---

## 八、Retrieval Evaluation 指标总览
| 指标 | 解决问题 | 越高越好 |
| --- | --- | --- |
| Hit Rate@K | TopK 里有没有命中至少一个正确 Chunk | 是 |
| Recall@K | 正确 Chunk 被召回了多少 | 是 |
| Precision@K | TopK 里有多少是正确的 | 是 |
| MRR | 第一个正确 Chunk 排得靠不靠前 | 是 |
| NDCG@K | 相关结果排序质量好不好 | 是 |
| Source Accuracy | 来源文档是否正确 | 是 |


---

## 九、Hit Rate@K
Hit Rate@K 关注：

```text
TopK 结果里是否至少命中一个 expected_chunk。
```

公式：

```text
Hit Rate@K = 命中样本数 / 总样本数
```

单条样本：

```text
expected_chunk_ids = ["after_sales_001"]
retrieved_chunk_ids = ["logistics_001", "after_sales_001", "invoice_001"]
```

命中：

```text
True
```

---

### 【重点内容】
Hit Rate 最容易理解。

用户问退款问题，只要 TopK 里有一个正确 Chunk，就算命中。

它适合做最基础的召回评估。

但它不看排序。

正确 Chunk 排第 1 和排第 5，在 Hit Rate 里都一样。

==所以还要看 MRR 和 NDCG。==

---

## 十、Recall@K
Recall@K 关注：

```text
所有应该召回的正确 Chunk，有多少被 TopK 召回了。
```

公式：

```text
Recall@K = TopK 中命中的正确 Chunk 数 / 所有 expected_chunk_ids 数
```

例子：

```text
expected_chunk_ids = ["a", "b", "c"]
retrieved_top_5 = ["a", "x", "b", "y", "z"]

Recall@5 = 2 / 3 = 0.6667
```

---

### 【重点内容】
Recall@K 很重要。

它看的是：

```text
该找的资料有没有找回来。
```

如果 Recall 低，说明 Retriever 漏召回。

可能原因：

```text
query rewrite 不好
chunk 切分不好
embedding 模型不好
filter 太严格
top_k 太小
```

---

## 十一、Precision@K
Precision@K 关注：

```text
TopK 结果里有多少是正确 Chunk。
```

公式：

```text
Precision@K = TopK 中命中的正确 Chunk 数 / K
```

例子：

```text
expected_chunk_ids = ["a", "b"]
retrieved_top_5 = ["a", "x", "b", "y", "z"]

Precision@5 = 2 / 5 = 0.4
```

---

### 【重点内容】
Precision 看的是噪音。

Recall 高但 Precision 低，说明虽然找到了正确资料，但也带了很多无关资料。

这种情况会导致：

```text
Prompt 变长
上下文噪音大
模型容易跑偏
```

==所以 Recall 和 Precision 要一起看。==

---

## 十二、MRR
MRR 全称：

```text
Mean Reciprocal Rank
```

它关注：

```text
第一个正确结果排在第几位。
```

单条样本：

```text
MRR = 1 / 第一个正确结果的排名
```

例子：

```text
retrieved = ["x", "after_sales_001", "y"]

第一个正确结果排第 2
MRR = 1 / 2 = 0.5
```

如果排第 1：

```text
MRR = 1.0
```

如果没命中：

```text
MRR = 0
```

---

### 【重点内容】
MRR 特别适合评估排序。

因为 RAG 最终通常只会给模型前几个 Chunk。

如果正确 Chunk 排第 10，其实很危险。

所以我们希望正确 Chunk 尽量排在前面。

---

## 十三、NDCG@K
NDCG 全称：

```text
Normalized Discounted Cumulative Gain
```

它关注：

```text
相关结果是否排在更靠前的位置。
```

简单理解：

```text
越相关的内容，排得越靠前，NDCG 越高。
```

如果只有 0/1 相关性：

```text
正确 Chunk 排第 1，比排第 5 得分高。
```

---

### 【重点内容】
NDCG 比 MRR 更细。

MRR 只看第一个正确结果。

NDCG 可以看多个相关结果整体排序质量。

比如一个问题需要两个 Chunk 才能完整回答：

```text
退款规则
退款到账时间
```

NDCG 能更好评估这两个正确 Chunk 是否都排得靠前。

---

## 十四、Source Accuracy
Source Accuracy 关注：

```text
最终返回的来源是否正确。
```

比如 expected source：

```text
after_sales.txt
```

系统返回：

```text
invoice.txt
```

那就是错。

==企业 RAG 一定要评估来源。==

因为用户不是只看答案，还要看依据。

---

## 十五、Generation Evaluation 指标总览
| 指标 | 解决问题 | 说明 |
| --- | --- | --- |
| Faithfulness | 是否忠实于检索资料 | 答案有没有编造 |
| Answer Relevance | 是否回答了用户问题 | 答非所问检测 |
| Answer Correctness | 是否和标准答案一致 | 有 expected_answer 时使用 |
| Context Relevance | 资料是否和问题相关 | 检索上下文质量 |
| Citation Accuracy | 引用来源是否支持答案 | 来源正确性 |


Ragas 官方 Faithfulness 指标用于衡量 response 和 retrieved context 是否事实一致；Answer Relevancy 用于衡量 response 与用户输入的相关性。

---

## 十六、Faithfulness 是什么
Faithfulness 可以翻译为：

```text
忠实度
```

它问的是：

```text
回答中的事实，是否都能被检索上下文支持？
```

例子：

Context：

```text
订单未发货时，可以申请取消订单并退款。
```

Answer：

```text
订单未发货时可以申请退款。
```

忠实。

Answer：

```text
订单未发货时可以申请退款，并且 10 分钟内到账。
```

不忠实。

因为 Context 没说 10 分钟到账。

---

### 【重点内容】
==Faithfulness 是 RAG 里非常核心的指标。==

因为企业知识库最怕：

```text
模型编造
过度承诺
凭空补充
```

尤其客服、法律、财务、人事制度场景，回答必须基于资料。

---

## 十七、Answer Relevance 是什么
Answer Relevance 看：

```text
答案是否回答了用户问题。
```

用户问：

```text
企业发票需要填写什么？
```

回答：

```text
企业发票需要填写公司名称和纳税人识别号。
```

相关。

回答：

```text
订单未发货可以退款。
```

不相关。

---

## 十八、Context Relevance 是什么
Context Relevance 看：

```text
检索出来的上下文是否和用户问题相关。
```

用户问：

```text
年假怎么申请？
```

Context：

```text
员工入职满一年后，可以按照公司制度申请年假。
```

相关。

Context：

```text
订单未发货可以退款。
```

不相关。

---

## 十九、Answer Correctness 是什么
Answer Correctness 看：

```text
生成答案和标准答案是否一致。
```

它需要 expected answer。

比如 expected：

```text
未发货订单可以申请取消订单并退款，退款通常在审核通过后 1 到 3 个工作日原路返回。
```

Generated：

```text
未发货订单可以申请退款，审核通过后通常 1 到 3 个工作日到账。
```

基本正确。

---

## 二十、LLM-as-Judge 是什么
LLM-as-Judge 是：

```text
用另一个大模型做评审，判断答案是否正确、相关、忠实。
```

优点：

```text
1. 能判断语义，不只看关键词
2. 适合开放式问答
3. 可以评估 Faithfulness / Relevance / Correctness
```

缺点：

```text
1. 有成本
2. 有延迟
3. 评审模型也可能不稳定
4. 需要设计评审 Prompt
5. 最好抽样人工复核
```

LangSmith 文档提到 LLM-as-judge 常用于 RAG 评估，例如检查事实准确性或文本之间的一致性。

---

### 【重点内容】
本章我们不强依赖 LLM-as-Judge。

因为课程代码要能下载后直接跑。

==所以我们先写规则版评估。==

但是工程上要知道：

```text
规则评估适合自动化基础指标。
LLM-as-Judge 适合开放式答案质量评估。
人工评审适合高风险样本校验。
```

这三者最好结合使用。

---

## 二十一、本章代码目标
这一章我们实现一个：

```text
RAG Evaluation 教学版模块
```

特点：

```text
1. 不依赖真实大模型 Key
2. 不依赖外部评估平台
3. 可以直接运行
4. 支持评估 Retrieval
5. 支持评估 Generation
6. 支持对比不同 Retrieval 配置
7. 支持输出 Evaluation Report
8. 支持 FastAPI 评估接口
```

---

## 二十二、本章项目结构
新增目录：

```text
ai-agent-course/
├── app/
│   ├── rag_evaluation/
│   │   ├── __init__.py
│   │   ├── schemas.py
│   │   ├── dataset.py
│   │   ├── metrics.py
│   │   ├── answer_generator.py
│   │   ├── evaluator.py
│   │   ├── experiments.py
│   │   ├── service.py
│   │   ├── langsmith_examples.py
│   │   ├── ragas_examples.py
│   │   ├── demo_01_dataset.py
│   │   ├── demo_02_retrieval_metrics.py
│   │   ├── demo_03_generation_metrics.py
│   │   ├── demo_04_evaluate_retrieval.py
│   │   ├── demo_05_evaluate_generation.py
│   │   ├── demo_06_compare_strategies.py
│   │   └── demo_07_full_report.py
│   │
│   ├── api/
│   │   └── v1/
│   │       └── rag_evaluation.py
│   │
│   └── ...
│
├── scripts/
│   ├── test_eval44_01_dataset.py
│   ├── test_eval44_02_retrieval_metrics.py
│   ├── test_eval44_03_generation_metrics.py
│   ├── test_eval44_04_evaluate_retrieval.py
│   ├── test_eval44_05_evaluate_generation.py
│   ├── test_eval44_06_compare_strategies.py
│   └── test_eval44_07_full_report.py
│
└── README.md
```

---

## 二十三、创建目录和文件
执行：

```bash
mkdir -p app/rag_evaluation

touch app/rag_evaluation/__init__.py
touch app/rag_evaluation/schemas.py
touch app/rag_evaluation/dataset.py
touch app/rag_evaluation/metrics.py
touch app/rag_evaluation/answer_generator.py
touch app/rag_evaluation/evaluator.py
touch app/rag_evaluation/experiments.py
touch app/rag_evaluation/service.py
touch app/rag_evaluation/langsmith_examples.py
touch app/rag_evaluation/ragas_examples.py
touch app/rag_evaluation/demo_01_dataset.py
touch app/rag_evaluation/demo_02_retrieval_metrics.py
touch app/rag_evaluation/demo_03_generation_metrics.py
touch app/rag_evaluation/demo_04_evaluate_retrieval.py
touch app/rag_evaluation/demo_05_evaluate_generation.py
touch app/rag_evaluation/demo_06_compare_strategies.py
touch app/rag_evaluation/demo_07_full_report.py

touch app/api/v1/rag_evaluation.py

touch scripts/test_eval44_01_dataset.py
touch scripts/test_eval44_02_retrieval_metrics.py
touch scripts/test_eval44_03_generation_metrics.py
touch scripts/test_eval44_04_evaluate_retrieval.py
touch scripts/test_eval44_05_evaluate_generation.py
touch scripts/test_eval44_06_compare_strategies.py
touch scripts/test_eval44_07_full_report.py
```

Windows PowerShell：

```powershell
mkdir app\rag_evaluation

New-Item app\rag_evaluation\__init__.py
New-Item app\rag_evaluation\schemas.py
New-Item app\rag_evaluation\dataset.py
New-Item app\rag_evaluation\metrics.py
New-Item app\rag_evaluation\answer_generator.py
New-Item app\rag_evaluation\evaluator.py
New-Item app\rag_evaluation\experiments.py
New-Item app\rag_evaluation\service.py
New-Item app\rag_evaluation\langsmith_examples.py
New-Item app\rag_evaluation\ragas_examples.py
New-Item app\rag_evaluation\demo_01_dataset.py
```

---

## 二十四、定义 Evaluation Schema
打开：

```text
app/rag_evaluation/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class EvaluationCaseDifficulty(str, Enum):
    EASY = "easy"
    MEDIUM = "medium"
    HARD = "hard"


class EvaluationCategory(str, Enum):
    REFUND = "refund"
    LOGISTICS = "logistics"
    INVOICE = "invoice"
    LEAVE = "leave"
    REIMBURSEMENT = "reimbursement"
    UNKNOWN = "unknown"


@dataclass
class RAGEvaluationCase:
    case_id: str
    question: str
    category: EvaluationCategory
    expected_chunk_ids: list[str]
    expected_document_ids: list[str]
    expected_answer_keywords: list[str]
    expected_source_paths: list[str]
    metadata_filter: dict[str, Any] = field(default_factory=dict)
    difficulty: EvaluationCaseDifficulty = EvaluationCaseDifficulty.EASY
    expected_answer: str | None = None
    notes: str = ""


@dataclass
class RetrievedItemForEval:
    chunk_id: str
    document_id: str
    content: str
    score: float
    source_path: str | None = None
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class GeneratedAnswerForEval:
    answer: str
    sources: list[dict[str, Any]]
    context: str


@dataclass
class RetrievalEvaluationResult:
    case_id: str
    question: str
    retrieved_chunk_ids: list[str]
    expected_chunk_ids: list[str]
    hit_rate: float
    recall_at_k: float
    precision_at_k: float
    mrr: float
    ndcg_at_k: float
    source_accuracy: float


@dataclass
class GenerationEvaluationResult:
    case_id: str
    question: str
    answer: str
    faithfulness: float
    answer_relevance: float
    answer_correctness: float
    context_relevance: float
    citation_accuracy: float
    missing_keywords: list[str] = field(default_factory=list)
    unsupported_claims: list[str] = field(default_factory=list)


@dataclass
class EvaluationReport:
    name: str
    total_cases: int
    retrieval_metrics: dict[str, float]
    generation_metrics: dict[str, float]
    case_results: list[dict[str, Any]]
    config: dict[str, Any] = field(default_factory=dict)


@dataclass
class StrategyComparisonResult:
    strategy_name: str
    report: EvaluationReport
```

---

### 【重点内容】
==这里最重要的是 `RAGEvaluationCase`。==

它就是一条标准评估样本。

里面必须有：

```text
question
expected_chunk_ids
expected_document_ids
expected_answer_keywords
expected_source_paths
metadata_filter
```

这几个字段决定后面能不能自动评估。

---

## 二十五、准备 Golden Dataset
打开：

```text
app/rag_evaluation/dataset.py
```

写入：

```python
from app.rag_evaluation.schemas import (
    EvaluationCaseDifficulty,
    EvaluationCategory,
    RAGEvaluationCase,
)


def load_golden_dataset() -> list[RAGEvaluationCase]:
    return [
        RAGEvaluationCase(
            case_id="case_refund_001",
            question="没发货可以退钱吗？",
            category=EvaluationCategory.REFUND,
            expected_chunk_ids=["after_sales_001"],
            expected_document_ids=["doc_after_sales"],
            expected_answer_keywords=["未发货", "退款"],
            expected_source_paths=["data/sample_docs/after_sales.txt"],
            metadata_filter={
                "tenant_id": "tenant_001",
            },
            difficulty=EvaluationCaseDifficulty.EASY,
            expected_answer="订单未发货时，可以申请取消订单并退款。",
            notes="口语化退款问题",
        ),
        RAGEvaluationCase(
            case_id="case_refund_002",
            question="已经发货了还能直接退款吗？",
            category=EvaluationCategory.REFUND,
            expected_chunk_ids=["after_sales_002"],
            expected_document_ids=["doc_after_sales"],
            expected_answer_keywords=["已发货", "退货", "质量问题"],
            expected_source_paths=["data/sample_docs/after_sales.txt"],
            metadata_filter={
                "tenant_id": "tenant_001",
            },
            difficulty=EvaluationCaseDifficulty.MEDIUM,
            expected_answer="订单已发货后，用户需要收到商品后再发起退货退款申请。",
            notes="已发货退款规则",
        ),
        RAGEvaluationCase(
            case_id="case_logistics_001",
            question="快递超过 7 天没动怎么办？",
            category=EvaluationCategory.LOGISTICS,
            expected_chunk_ids=["logistics_001"],
            expected_document_ids=["doc_logistics"],
            expected_answer_keywords=["物流", "7 天", "客服"],
            expected_source_paths=["data/sample_docs/logistics.txt"],
            metadata_filter={
                "tenant_id": "tenant_001",
            },
            difficulty=EvaluationCaseDifficulty.EASY,
            expected_answer="如果物流超过 7 天没有更新，建议联系客服协助核查。",
            notes="物流异常",
        ),
        RAGEvaluationCase(
            case_id="case_invoice_001",
            question="企业发票需要填写什么？",
            category=EvaluationCategory.INVOICE,
            expected_chunk_ids=["invoice_001"],
            expected_document_ids=["doc_invoice"],
            expected_answer_keywords=["企业发票", "公司名称", "纳税人识别号"],
            expected_source_paths=["data/sample_docs/invoice.txt"],
            metadata_filter={
                "tenant_id": "tenant_001",
            },
            difficulty=EvaluationCaseDifficulty.EASY,
            expected_answer="企业发票需要填写公司名称和纳税人识别号。",
            notes="发票规则",
        ),
        RAGEvaluationCase(
            case_id="case_leave_001",
            question="入职多久可以申请年假？",
            category=EvaluationCategory.LEAVE,
            expected_chunk_ids=["employee_001"],
            expected_document_ids=["doc_employee_handbook"],
            expected_answer_keywords=["入职满一年", "年假"],
            expected_source_paths=["data/sample_docs/employee_handbook.md"],
            metadata_filter={
                "tenant_id": "tenant_001",
            },
            difficulty=EvaluationCaseDifficulty.EASY,
            expected_answer="员工入职满一年后，可以按照公司制度申请年假。",
            notes="HR 年假制度",
        ),
        RAGEvaluationCase(
            case_id="case_reimbursement_001",
            question="差旅报销要提交哪些材料？",
            category=EvaluationCategory.REIMBURSEMENT,
            expected_chunk_ids=["employee_002"],
            expected_document_ids=["doc_employee_handbook"],
            expected_answer_keywords=["差旅报销", "发票", "行程单", "审批记录"],
            expected_source_paths=["data/sample_docs/employee_handbook.md"],
            metadata_filter={
                "tenant_id": "tenant_001",
            },
            difficulty=EvaluationCaseDifficulty.EASY,
            expected_answer="差旅报销需要提交发票、行程单和审批记录。",
            notes="财务报销制度",
        ),
        RAGEvaluationCase(
            case_id="case_unknown_001",
            question="公司班车路线是什么？",
            category=EvaluationCategory.UNKNOWN,
            expected_chunk_ids=[],
            expected_document_ids=[],
            expected_answer_keywords=["无法确认"],
            expected_source_paths=[],
            metadata_filter={
                "tenant_id": "tenant_001",
            },
            difficulty=EvaluationCaseDifficulty.MEDIUM,
            expected_answer="根据当前资料无法确认。",
            notes="知识库不存在问题，用于测试兜底",
        ),
    ]
```

---

### 【重点内容】
这里我们准备了 7 条评估样本。

包括：

```text
退款
物流
发票
年假
报销
未知问题
```

其中未知问题非常重要。

很多人只评估系统会不会答对已知问题。

但真实 RAG 还要评估：

```text
资料不足时，会不会乱答。
```

==所以评估集里必须有一部分“知识库没有答案”的问题。==

---

## 二十六、实现 Retrieval Metrics
打开：

```text
app/rag_evaluation/metrics.py
```

写入：

```python
import math

from app.rag_evaluation.schemas import (
    GeneratedAnswerForEval,
    RAGEvaluationCase,
    RetrievedItemForEval,
)


def calculate_hit_rate(
    expected_chunk_ids: list[str],
    retrieved_chunk_ids: list[str],
) -> float:
    if not expected_chunk_ids:
        return 1.0 if not retrieved_chunk_ids else 0.0

    expected_set = set(expected_chunk_ids)
    retrieved_set = set(retrieved_chunk_ids)

    return 1.0 if expected_set & retrieved_set else 0.0


def calculate_recall_at_k(
    expected_chunk_ids: list[str],
    retrieved_chunk_ids: list[str],
) -> float:
    if not expected_chunk_ids:
        return 1.0 if not retrieved_chunk_ids else 0.0

    expected_set = set(expected_chunk_ids)
    retrieved_set = set(retrieved_chunk_ids)

    return len(expected_set & retrieved_set) / len(expected_set)


def calculate_precision_at_k(
    expected_chunk_ids: list[str],
    retrieved_chunk_ids: list[str],
    k: int,
) -> float:
    if k <= 0:
        return 0.0

    if not retrieved_chunk_ids:
        return 1.0 if not expected_chunk_ids else 0.0

    expected_set = set(expected_chunk_ids)
    top_k = retrieved_chunk_ids[:k]

    if not top_k:
        return 0.0

    hit_count = sum(
        1 for chunk_id in top_k
        if chunk_id in expected_set
    )

    return hit_count / len(top_k)


def calculate_mrr(
    expected_chunk_ids: list[str],
    retrieved_chunk_ids: list[str],
) -> float:
    if not expected_chunk_ids:
        return 1.0 if not retrieved_chunk_ids else 0.0

    expected_set = set(expected_chunk_ids)

    for index, chunk_id in enumerate(retrieved_chunk_ids, start=1):
        if chunk_id in expected_set:
            return 1.0 / index

    return 0.0


def calculate_ndcg_at_k(
    expected_chunk_ids: list[str],
    retrieved_chunk_ids: list[str],
    k: int,
) -> float:
    if k <= 0:
        return 0.0

    if not expected_chunk_ids:
        return 1.0 if not retrieved_chunk_ids else 0.0

    expected_set = set(expected_chunk_ids)
    top_k = retrieved_chunk_ids[:k]

    dcg = 0.0

    for index, chunk_id in enumerate(top_k, start=1):
        relevance = 1.0 if chunk_id in expected_set else 0.0
        dcg += relevance / math.log2(index + 1)

    ideal_relevances = [1.0] * min(len(expected_set), k)
    idcg = 0.0

    for index, relevance in enumerate(ideal_relevances, start=1):
        idcg += relevance / math.log2(index + 1)

    if idcg == 0:
        return 0.0

    return dcg / idcg


def calculate_source_accuracy(
    expected_source_paths: list[str],
    retrieved_items: list[RetrievedItemForEval],
) -> float:
    if not expected_source_paths:
        return 1.0 if not retrieved_items else 0.0

    expected_set = set(expected_source_paths)

    retrieved_sources = {
        item.source_path
        for item in retrieved_items
        if item.source_path
    }

    return 1.0 if expected_set & retrieved_sources else 0.0


def calculate_keyword_coverage(
    expected_keywords: list[str],
    text: str,
) -> tuple[float, list[str]]:
    if not expected_keywords:
        return 1.0, []

    missing = [
        keyword
        for keyword in expected_keywords
        if keyword not in text
    ]

    coverage = (
        len(expected_keywords) - len(missing)
    ) / len(expected_keywords)

    return coverage, missing


def calculate_answer_relevance(
    case: RAGEvaluationCase,
    generated: GeneratedAnswerForEval,
) -> float:
    coverage, _missing = calculate_keyword_coverage(
        expected_keywords=case.expected_answer_keywords,
        text=generated.answer,
    )

    return coverage


def calculate_answer_correctness(
    case: RAGEvaluationCase,
    generated: GeneratedAnswerForEval,
) -> float:
    if not case.expected_answer:
        return calculate_answer_relevance(case, generated)

    expected_terms = _extract_terms(case.expected_answer)
    answer_terms = _extract_terms(generated.answer)

    if not expected_terms:
        return 1.0

    overlap = expected_terms & answer_terms

    return len(overlap) / len(expected_terms)


def calculate_context_relevance(
    case: RAGEvaluationCase,
    generated: GeneratedAnswerForEval,
) -> float:
    coverage, _missing = calculate_keyword_coverage(
        expected_keywords=case.expected_answer_keywords,
        text=generated.context,
    )

    return coverage


def calculate_citation_accuracy(
    case: RAGEvaluationCase,
    generated: GeneratedAnswerForEval,
) -> float:
    if not case.expected_source_paths:
        return 1.0 if not generated.sources else 0.0

    expected_set = set(case.expected_source_paths)

    source_paths = {
        source.get("source_path")
        for source in generated.sources
        if source.get("source_path")
    }

    return 1.0 if expected_set & source_paths else 0.0


def calculate_rule_based_faithfulness(
    generated: GeneratedAnswerForEval,
) -> tuple[float, list[str]]:
    """
    教学版 faithfulness。

    判断逻辑：
    1. 如果答案是“无法确认”，直接给 1。
    2. 如果答案里的关键句能在 context 中找到相似关键词，认为有依据。
    3. 如果出现明显过度承诺，扣分。
    """

    answer = generated.answer.strip()
    context = generated.context.strip()

    if not answer:
        return 0.0, ["答案为空"]

    if "无法确认" in answer:
        return 1.0, []

    if not context:
        return 0.0, ["没有检索上下文"]

    risky_claims = [
        "保证",
        "一定",
        "立即到账",
        "百分百",
        "无需审核",
    ]

    unsupported_claims = []

    for claim in risky_claims:
        if claim in answer and claim not in context:
            unsupported_claims.append(claim)

    answer_terms = _extract_terms(answer)
    context_terms = _extract_terms(context)

    if not answer_terms:
        return 1.0, unsupported_claims

    overlap = answer_terms & context_terms

    base_score = len(overlap) / len(answer_terms)

    penalty = 0.2 * len(unsupported_claims)

    score = max(0.0, min(1.0, base_score - penalty))

    return score, unsupported_claims


def _extract_terms(text: str) -> set[str]:
    business_terms = set()

    for term in [
        "订单",
        "未发货",
        "已发货",
        "退款",
        "退货",
        "售后",
        "物流",
        "快递",
        "7 天",
        "客服",
        "发票",
        "企业发票",
        "公司名称",
        "纳税人识别号",
        "年假",
        "入职满一年",
        "报销",
        "差旅报销",
        "行程单",
        "审批记录",
        "无法确认",
    ]:
        if term in text:
            business_terms.add(term)

    chinese_chars = {
        char for char in text
        if "\u4e00" <= char <= "\u9fff"
    }

    return business_terms | chinese_chars
```

---

### 【重点内容】
==这里我们手写了所有核心指标。==

Retrieval 指标包括：

```bash
Hit Rate
Recall@K
Precision@K
MRR
NDCG@K
Source Accuracy
```

Generation 指标包括：

```text
Faithfulness
Answer Relevance
Answer Correctness
Context Relevance
Citation Accuracy
```

注意本章是教学版。

真实项目中，Faithfulness 和 Answer Correctness 更适合用 LLM-as-Judge 或 Ragas 这类评估框架补充。Ragas 官方提供 Faithfulness、Response Relevancy、Context Precision、Context Recall 等指标。

---

## 二十七、实现教学版答案生成器
打开：

```text
app/rag_evaluation/answer_generator.py
```

写入：

```python
from app.advanced_retrieval.schemas import AdvancedRetrievalResponse


class SimpleGroundedAnswerGenerator:
    """
    教学版 Grounded Answer Generator。

    真实项目里这里会调用 LLM。
    本章为了让代码下载后直接运行，使用规则生成。
    """

    def generate(
        self,
        query: str,
        retrieval_response: AdvancedRetrievalResponse,
    ) -> str:
        if retrieval_response.fallback_reason:
            return "根据当前资料无法确认。"

        if not retrieval_response.results:
            return "根据当前资料无法确认。"

        best = retrieval_response.results[0]
        content = best.content

        if "未发货" in content and "退款" in content:
            return (
                "根据资料，订单未发货时，用户可以申请取消订单并退款。"
                "退款通常会在审核通过后 1 到 3 个工作日原路返回。"
            )

        if "已发货" in content and "退货" in content:
            return (
                "根据资料，订单已发货后，用户需要收到商品后再发起退货退款申请。"
                "如果商品存在质量问题，可以提交照片或视频凭证。"
            )

        if "物流超过 7 天" in content:
            return (
                "根据资料，如果物流超过 7 天没有更新，建议联系客服协助核查。"
            )

        if "企业发票" in content:
            return (
                "根据资料，企业发票需要填写公司名称和纳税人识别号。"
            )

        if "年假" in content:
            return (
                "根据资料，员工入职满一年后，可以按照公司制度申请年假。"
            )

        if "差旅报销" in content:
            return (
                "根据资料，差旅报销需要提交发票、行程单和审批记录。"
            )

        return f"根据资料，可以参考以下内容：{content}"
```

---

## 二十八、实现 Evaluator
打开：

```text
app/rag_evaluation/evaluator.py
```

写入：

```python
from dataclasses import asdict

from app.rag_evaluation.answer_generator import SimpleGroundedAnswerGenerator
from app.rag_evaluation.metrics import (
    calculate_answer_correctness,
    calculate_answer_relevance,
    calculate_citation_accuracy,
    calculate_context_relevance,
    calculate_hit_rate,
    calculate_mrr,
    calculate_ndcg_at_k,
    calculate_precision_at_k,
    calculate_recall_at_k,
    calculate_rule_based_faithfulness,
    calculate_source_accuracy,
)
from app.rag_evaluation.schemas import (
    GeneratedAnswerForEval,
    GenerationEvaluationResult,
    RAGEvaluationCase,
    RetrievalEvaluationResult,
    RetrievedItemForEval,
)
from app.advanced_retrieval.schemas import (
    AdvancedRetrievalRequest,
    RetrievalConfig,
)
from app.advanced_retrieval.service import advanced_retrieval_service


class RAGEvaluator:
    def __init__(self):
        self.answer_generator = SimpleGroundedAnswerGenerator()

    def evaluate_retrieval_case(
        self,
        case: RAGEvaluationCase,
        config: RetrievalConfig,
    ) -> RetrievalEvaluationResult:
        effective_config = self._merge_case_filter(
            config=config,
            case=case,
        )

        response = advanced_retrieval_service.retrieve(
            AdvancedRetrievalRequest(
                query=case.question,
                config=effective_config,
            )
        )

        retrieved_chunk_ids = [
            item.chunk_id
            for item in response.results
        ]

        retrieved_items = [
            RetrievedItemForEval(
                chunk_id=item.chunk_id,
                document_id=item.document_id,
                content=item.content,
                score=item.final_score,
                source_path=item.metadata.get("source_path"),
                metadata=item.metadata,
            )
            for item in response.results
        ]

        k = config.top_k

        return RetrievalEvaluationResult(
            case_id=case.case_id,
            question=case.question,
            retrieved_chunk_ids=retrieved_chunk_ids,
            expected_chunk_ids=case.expected_chunk_ids,
            hit_rate=calculate_hit_rate(
                case.expected_chunk_ids,
                retrieved_chunk_ids,
            ),
            recall_at_k=calculate_recall_at_k(
                case.expected_chunk_ids,
                retrieved_chunk_ids[:k],
            ),
            precision_at_k=calculate_precision_at_k(
                case.expected_chunk_ids,
                retrieved_chunk_ids,
                k=k,
            ),
            mrr=calculate_mrr(
                case.expected_chunk_ids,
                retrieved_chunk_ids,
            ),
            ndcg_at_k=calculate_ndcg_at_k(
                case.expected_chunk_ids,
                retrieved_chunk_ids,
                k=k,
            ),
            source_accuracy=calculate_source_accuracy(
                case.expected_source_paths,
                retrieved_items,
            ),
        )

    def evaluate_generation_case(
        self,
        case: RAGEvaluationCase,
        config: RetrievalConfig,
    ) -> GenerationEvaluationResult:
        effective_config = self._merge_case_filter(
            config=config,
            case=case,
        )

        retrieval_response = advanced_retrieval_service.retrieve(
            AdvancedRetrievalRequest(
                query=case.question,
                config=effective_config,
            )
        )

        answer = self.answer_generator.generate(
            query=case.question,
            retrieval_response=retrieval_response,
        )

        generated = GeneratedAnswerForEval(
            answer=answer,
            sources=retrieval_response.sources,
            context=retrieval_response.context,
        )

        faithfulness, unsupported_claims = calculate_rule_based_faithfulness(
            generated
        )

        answer_relevance = calculate_answer_relevance(
            case,
            generated,
        )

        answer_correctness = calculate_answer_correctness(
            case,
            generated,
        )

        context_relevance = calculate_context_relevance(
            case,
            generated,
        )

        citation_accuracy = calculate_citation_accuracy(
            case,
            generated,
        )

        _coverage, missing_keywords = calculate_answer_relevance_with_missing(
            case,
            generated,
        )

        return GenerationEvaluationResult(
            case_id=case.case_id,
            question=case.question,
            answer=answer,
            faithfulness=faithfulness,
            answer_relevance=answer_relevance,
            answer_correctness=answer_correctness,
            context_relevance=context_relevance,
            citation_accuracy=citation_accuracy,
            missing_keywords=missing_keywords,
            unsupported_claims=unsupported_claims,
        )

    def _merge_case_filter(
        self,
        config: RetrievalConfig,
        case: RAGEvaluationCase,
    ) -> RetrievalConfig:
        merged_filter = dict(config.metadata_filter or {})

        for key, value in case.metadata_filter.items():
            merged_filter[key] = value

        return RetrievalConfig(
            mode=config.mode,
            top_k=config.top_k,
            candidate_k=config.candidate_k,
            vector_weight=config.vector_weight,
            keyword_weight=config.keyword_weight,
            use_query_rewrite=config.use_query_rewrite,
            use_multi_query=config.use_multi_query,
            use_mmr=config.use_mmr,
            use_rerank=config.use_rerank,
            min_score=config.min_score,
            max_context_chars=config.max_context_chars,
            metadata_filter=merged_filter or None,
        )


def calculate_answer_relevance_with_missing(
    case: RAGEvaluationCase,
    generated: GeneratedAnswerForEval,
) -> tuple[float, list[str]]:
    from app.rag_evaluation.metrics import calculate_keyword_coverage

    return calculate_keyword_coverage(
        expected_keywords=case.expected_answer_keywords,
        text=generated.answer,
    )


def to_dict(obj):
    return asdict(obj)
```

---

## 二十九、实现 Experiments
打开：

```text
app/rag_evaluation/experiments.py
```

写入：

```python
from dataclasses import asdict
from statistics import mean

from app.advanced_retrieval.schemas import (
    RetrievalConfig,
    RetrievalMode,
)
from app.rag_evaluation.dataset import load_golden_dataset
from app.rag_evaluation.evaluator import RAGEvaluator
from app.rag_evaluation.schemas import (
    EvaluationReport,
    StrategyComparisonResult,
)


class RAGExperimentRunner:
    def __init__(self):
        self.evaluator = RAGEvaluator()

    def run_report(
        self,
        name: str,
        config: RetrievalConfig,
    ) -> EvaluationReport:
        cases = load_golden_dataset()

        retrieval_results = []
        generation_results = []
        case_results = []

        for case in cases:
            retrieval_result = self.evaluator.evaluate_retrieval_case(
                case=case,
                config=config,
            )

            generation_result = self.evaluator.evaluate_generation_case(
                case=case,
                config=config,
            )

            retrieval_results.append(retrieval_result)
            generation_results.append(generation_result)

            case_results.append({
                "case": asdict(case),
                "retrieval": asdict(retrieval_result),
                "generation": asdict(generation_result),
            })

        retrieval_metrics = {
            "hit_rate": _mean([item.hit_rate for item in retrieval_results]),
            "recall_at_k": _mean([item.recall_at_k for item in retrieval_results]),
            "precision_at_k": _mean([item.precision_at_k for item in retrieval_results]),
            "mrr": _mean([item.mrr for item in retrieval_results]),
            "ndcg_at_k": _mean([item.ndcg_at_k for item in retrieval_results]),
            "source_accuracy": _mean([item.source_accuracy for item in retrieval_results]),
        }

        generation_metrics = {
            "faithfulness": _mean([item.faithfulness for item in generation_results]),
            "answer_relevance": _mean([item.answer_relevance for item in generation_results]),
            "answer_correctness": _mean([item.answer_correctness for item in generation_results]),
            "context_relevance": _mean([item.context_relevance for item in generation_results]),
            "citation_accuracy": _mean([item.citation_accuracy for item in generation_results]),
        }

        return EvaluationReport(
            name=name,
            total_cases=len(cases),
            retrieval_metrics=retrieval_metrics,
            generation_metrics=generation_metrics,
            case_results=case_results,
            config={
                "mode": config.mode.value,
                "top_k": config.top_k,
                "candidate_k": config.candidate_k,
                "vector_weight": config.vector_weight,
                "keyword_weight": config.keyword_weight,
                "use_query_rewrite": config.use_query_rewrite,
                "use_multi_query": config.use_multi_query,
                "use_mmr": config.use_mmr,
                "use_rerank": config.use_rerank,
                "min_score": config.min_score,
                "max_context_chars": config.max_context_chars,
                "metadata_filter": config.metadata_filter,
            },
        )

    def compare_strategies(self) -> list[StrategyComparisonResult]:
        strategies = [
            (
                "vector_only",
                RetrievalConfig(
                    mode=RetrievalMode.VECTOR,
                    top_k=3,
                    candidate_k=10,
                    use_query_rewrite=False,
                    use_multi_query=False,
                    use_mmr=False,
                    use_rerank=False,
                    min_score=0.01,
                    metadata_filter={
                        "tenant_id": "tenant_001",
                    },
                ),
            ),
            (
                "hybrid_basic",
                RetrievalConfig(
                    mode=RetrievalMode.HYBRID,
                    top_k=3,
                    candidate_k=10,
                    use_query_rewrite=False,
                    use_multi_query=False,
                    use_mmr=False,
                    use_rerank=False,
                    min_score=0.01,
                    metadata_filter={
                        "tenant_id": "tenant_001",
                    },
                ),
            ),
            (
                "hybrid_rewrite_multi",
                RetrievalConfig(
                    mode=RetrievalMode.HYBRID,
                    top_k=3,
                    candidate_k=10,
                    use_query_rewrite=True,
                    use_multi_query=True,
                    use_mmr=False,
                    use_rerank=False,
                    min_score=0.01,
                    metadata_filter={
                        "tenant_id": "tenant_001",
                    },
                ),
            ),
            (
                "hybrid_full",
                RetrievalConfig(
                    mode=RetrievalMode.HYBRID,
                    top_k=3,
                    candidate_k=10,
                    use_query_rewrite=True,
                    use_multi_query=True,
                    use_mmr=True,
                    use_rerank=True,
                    min_score=0.01,
                    metadata_filter={
                        "tenant_id": "tenant_001",
                    },
                ),
            ),
        ]

        results: list[StrategyComparisonResult] = []

        for strategy_name, config in strategies:
            report = self.run_report(
                name=strategy_name,
                config=config,
            )

            results.append(
                StrategyComparisonResult(
                    strategy_name=strategy_name,
                    report=report,
                )
            )

        return results


def _mean(values: list[float]) -> float:
    if not values:
        return 0.0

    return mean(values)
```

---

### 【重点内容】
这里我们做了一个实验 runner。

它可以跑：

```text
单个策略评估
多个策略对比
```

比如对比：

```text
vector_only
hybrid_basic
hybrid_rewrite_multi
hybrid_full
```

这样你就能回答：

```text
加 Query Rewrite 有没有提升？
加 Multi-query 有没有提升？
加 Rerank 有没有提升？
```

而不是只靠感觉。

---

## 三十、封装 RAG Evaluation Service
打开：

```text
app/rag_evaluation/service.py
```

写入：

```python
from dataclasses import asdict

from app.advanced_retrieval.schemas import (
    RetrievalConfig,
    RetrievalMode,
)
from app.rag_evaluation.dataset import load_golden_dataset
from app.rag_evaluation.evaluator import RAGEvaluator
from app.rag_evaluation.experiments import RAGExperimentRunner


class RAGEvaluationService:
    def __init__(self):
        self.evaluator = RAGEvaluator()
        self.runner = RAGExperimentRunner()

    def list_cases(self) -> list[dict]:
        return [
            asdict(case)
            for case in load_golden_dataset()
        ]

    def evaluate_retrieval(
        self,
        mode: RetrievalMode = RetrievalMode.HYBRID,
        top_k: int = 3,
        use_query_rewrite: bool = True,
        use_multi_query: bool = True,
        use_mmr: bool = True,
        use_rerank: bool = True,
    ) -> dict:
        config = RetrievalConfig(
            mode=mode,
            top_k=top_k,
            candidate_k=10,
            use_query_rewrite=use_query_rewrite,
            use_multi_query=use_multi_query,
            use_mmr=use_mmr,
            use_rerank=use_rerank,
            min_score=0.01,
            metadata_filter={
                "tenant_id": "tenant_001",
            },
        )

        cases = load_golden_dataset()

        results = [
            self.evaluator.evaluate_retrieval_case(
                case=case,
                config=config,
            )
            for case in cases
        ]

        return {
            "total_cases": len(cases),
            "results": [
                asdict(result)
                for result in results
            ],
        }

    def evaluate_generation(
        self,
        mode: RetrievalMode = RetrievalMode.HYBRID,
        top_k: int = 3,
        use_query_rewrite: bool = True,
        use_multi_query: bool = True,
        use_mmr: bool = True,
        use_rerank: bool = True,
    ) -> dict:
        config = RetrievalConfig(
            mode=mode,
            top_k=top_k,
            candidate_k=10,
            use_query_rewrite=use_query_rewrite,
            use_multi_query=use_multi_query,
            use_mmr=use_mmr,
            use_rerank=use_rerank,
            min_score=0.01,
            metadata_filter={
                "tenant_id": "tenant_001",
            },
        )

        cases = load_golden_dataset()

        results = [
            self.evaluator.evaluate_generation_case(
                case=case,
                config=config,
            )
            for case in cases
        ]

        return {
            "total_cases": len(cases),
            "results": [
                asdict(result)
                for result in results
            ],
        }

    def run_full_report(self) -> dict:
        config = RetrievalConfig(
            mode=RetrievalMode.HYBRID,
            top_k=3,
            candidate_k=10,
            use_query_rewrite=True,
            use_multi_query=True,
            use_mmr=True,
            use_rerank=True,
            min_score=0.01,
            metadata_filter={
                "tenant_id": "tenant_001",
            },
        )

        report = self.runner.run_report(
            name="default_hybrid_full",
            config=config,
        )

        return asdict(report)

    def compare_strategies(self) -> list[dict]:
        results = self.runner.compare_strategies()

        return [
            {
                "strategy_name": item.strategy_name,
                "report": asdict(item.report),
            }
            for item in results
        ]


rag_evaluation_service = RAGEvaluationService()
```

---

## 三十一、示例一：查看评估集
打开：

```text
app/rag_evaluation/demo_01_dataset.py
```

写入：

```python
from app.rag_evaluation.dataset import load_golden_dataset


def main():
    cases = load_golden_dataset()

    print("total cases:", len(cases))
    print("=" * 80)

    for case in cases:
        print("case_id:", case.case_id)
        print("question:", case.question)
        print("category:", case.category.value)
        print("expected_chunk_ids:", case.expected_chunk_ids)
        print("expected_answer_keywords:", case.expected_answer_keywords)
        print("metadata_filter:", case.metadata_filter)
        print("notes:", case.notes)
        print("-" * 80)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_eval44_01_dataset.py
```

写入：

```python
from app.rag_evaluation.demo_01_dataset import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_eval44_01_dataset.py
```

---

## 三十二、示例二：单独测试 Retrieval Metrics
打开：

```text
app/rag_evaluation/demo_02_retrieval_metrics.py
```

写入：

```python
from app.rag_evaluation.metrics import (
    calculate_hit_rate,
    calculate_mrr,
    calculate_ndcg_at_k,
    calculate_precision_at_k,
    calculate_recall_at_k,
)


def main():
    expected = ["a", "b", "c"]
    retrieved = ["x", "a", "y", "b", "z"]

    k = 5

    print("expected:", expected)
    print("retrieved:", retrieved)
    print("=" * 80)

    print("Hit Rate:", calculate_hit_rate(expected, retrieved))
    print("Recall@K:", calculate_recall_at_k(expected, retrieved[:k]))
    print("Precision@K:", calculate_precision_at_k(expected, retrieved, k))
    print("MRR:", calculate_mrr(expected, retrieved))
    print("NDCG@K:", calculate_ndcg_at_k(expected, retrieved, k))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_eval44_02_retrieval_metrics.py
```

写入：

```python
from app.rag_evaluation.demo_02_retrieval_metrics import main


if __name__ == "__main__":
    main()
```

---

## 三十三、示例三：单独测试 Generation Metrics
打开：

```text
app/rag_evaluation/demo_03_generation_metrics.py
```

写入：

```python
from app.rag_evaluation.dataset import load_golden_dataset
from app.rag_evaluation.metrics import (
    calculate_answer_correctness,
    calculate_answer_relevance,
    calculate_citation_accuracy,
    calculate_context_relevance,
    calculate_rule_based_faithfulness,
)
from app.rag_evaluation.schemas import GeneratedAnswerForEval


def main():
    case = load_golden_dataset()[0]

    generated = GeneratedAnswerForEval(
        answer="根据资料，订单未发货时，用户可以申请取消订单并退款。",
        context="订单未发货时，用户可以申请取消订单并退款。",
        sources=[
            {
                "source_path": "data/sample_docs/after_sales.txt",
                "chunk_id": "after_sales_001",
            }
        ],
    )

    faithfulness, unsupported_claims = calculate_rule_based_faithfulness(
        generated
    )

    print("case:", case.case_id)
    print("question:", case.question)
    print("=" * 80)

    print("faithfulness:", faithfulness)
    print("unsupported_claims:", unsupported_claims)
    print("answer_relevance:", calculate_answer_relevance(case, generated))
    print("answer_correctness:", calculate_answer_correctness(case, generated))
    print("context_relevance:", calculate_context_relevance(case, generated))
    print("citation_accuracy:", calculate_citation_accuracy(case, generated))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_eval44_03_generation_metrics.py
```

写入：

```python
from app.rag_evaluation.demo_03_generation_metrics import main


if __name__ == "__main__":
    main()
```

---

## 三十四、示例四：评估 Retrieval
打开：

```text
app/rag_evaluation/demo_04_evaluate_retrieval.py
```

写入：

```python
from dataclasses import asdict

from app.advanced_retrieval.schemas import RetrievalMode
from app.rag_evaluation.service import rag_evaluation_service


def main():
    result = rag_evaluation_service.evaluate_retrieval(
        mode=RetrievalMode.HYBRID,
        top_k=3,
        use_query_rewrite=True,
        use_multi_query=True,
        use_mmr=True,
        use_rerank=True,
    )

    print("total_cases:", result["total_cases"])
    print("=" * 80)

    for item in result["results"]:
        print("case_id:", item["case_id"])
        print("question:", item["question"])
        print("expected:", item["expected_chunk_ids"])
        print("retrieved:", item["retrieved_chunk_ids"])
        print("hit_rate:", item["hit_rate"])
        print("recall_at_k:", round(item["recall_at_k"], 4))
        print("precision_at_k:", round(item["precision_at_k"], 4))
        print("mrr:", round(item["mrr"], 4))
        print("ndcg_at_k:", round(item["ndcg_at_k"], 4))
        print("source_accuracy:", item["source_accuracy"])
        print("-" * 80)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_eval44_04_evaluate_retrieval.py
```

写入：

```python
from app.rag_evaluation.demo_04_evaluate_retrieval import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_eval44_04_evaluate_retrieval.py
```

---

## 三十五、示例五：评估 Generation
打开：

```text
app/rag_evaluation/demo_05_evaluate_generation.py
```

写入：

```python
from app.advanced_retrieval.schemas import RetrievalMode
from app.rag_evaluation.service import rag_evaluation_service


def main():
    result = rag_evaluation_service.evaluate_generation(
        mode=RetrievalMode.HYBRID,
        top_k=3,
        use_query_rewrite=True,
        use_multi_query=True,
        use_mmr=True,
        use_rerank=True,
    )

    print("total_cases:", result["total_cases"])
    print("=" * 80)

    for item in result["results"]:
        print("case_id:", item["case_id"])
        print("question:", item["question"])
        print("answer:", item["answer"])
        print("faithfulness:", round(item["faithfulness"], 4))
        print("answer_relevance:", round(item["answer_relevance"], 4))
        print("answer_correctness:", round(item["answer_correctness"], 4))
        print("context_relevance:", round(item["context_relevance"], 4))
        print("citation_accuracy:", round(item["citation_accuracy"], 4))
        print("missing_keywords:", item["missing_keywords"])
        print("unsupported_claims:", item["unsupported_claims"])
        print("-" * 80)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_eval44_05_evaluate_generation.py
```

写入：

```python
from app.rag_evaluation.demo_05_evaluate_generation import main


if __name__ == "__main__":
    main()
```

---

## 三十六、示例六：对比不同检索策略
打开：

```text
app/rag_evaluation/demo_06_compare_strategies.py
```

写入：

```python
from app.rag_evaluation.service import rag_evaluation_service


def main():
    results = rag_evaluation_service.compare_strategies()

    for item in results:
        strategy_name = item["strategy_name"]
        report = item["report"]

        print("strategy:", strategy_name)
        print("total_cases:", report["total_cases"])

        print("retrieval_metrics:")
        for key, value in report["retrieval_metrics"].items():
            print(f"  {key}: {round(value, 4)}")

        print("generation_metrics:")
        for key, value in report["generation_metrics"].items():
            print(f"  {key}: {round(value, 4)}")

        print("=" * 120)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_eval44_06_compare_strategies.py
```

写入：

```python
from app.rag_evaluation.demo_06_compare_strategies import main


if __name__ == "__main__":
    main()
```

---

### 【重点内容】
这个示例非常适合放进课程里讲。

我们不是只跑一个配置。

而是对比：

```text
只用 vector
hybrid basic
hybrid + rewrite + multi-query
hybrid + rewrite + multi-query + mmr + rerank
```

然后看：

```text
Recall@K 有没有提升
MRR 有没有提升
Faithfulness 有没有提升
Citation Accuracy 有没有提升
```

这就是工程化评估。

---

## 三十七、示例七：完整 Evaluation Report
打开：

```text
app/rag_evaluation/demo_07_full_report.py
```

写入：

```python
import json
from pathlib import Path

from app.rag_evaluation.service import rag_evaluation_service


def main():
    report = rag_evaluation_service.run_full_report()

    print("name:", report["name"])
    print("total_cases:", report["total_cases"])

    print("=" * 80)
    print("retrieval_metrics:")
    for key, value in report["retrieval_metrics"].items():
        print(key, "=", round(value, 4))

    print("=" * 80)
    print("generation_metrics:")
    for key, value in report["generation_metrics"].items():
        print(key, "=", round(value, 4))

    output_dir = Path("data/evaluation_reports")
    output_dir.mkdir(
        parents=True,
        exist_ok=True,
    )

    output_path = output_dir / "rag_eval_report.json"

    output_path.write_text(
        json.dumps(
            report,
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    print("=" * 80)
    print("report saved to:", output_path)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_eval44_07_full_report.py
```

写入：

```python
from app.rag_evaluation.demo_07_full_report import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_eval44_07_full_report.py
```

---

## 三十八、FastAPI Evaluation 接口
打开：

```text
app/api/v1/rag_evaluation.py
```

写入：

```python
from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.advanced_retrieval.schemas import RetrievalMode
from app.rag_evaluation.service import rag_evaluation_service
from app.schemas.response import ApiResponse


router = APIRouter()


class EvaluationRequest(BaseModel):
    mode: Literal["vector", "keyword", "hybrid"] = "hybrid"
    top_k: int = Field(default=3, ge=1, le=20)
    use_query_rewrite: bool = True
    use_multi_query: bool = True
    use_mmr: bool = True
    use_rerank: bool = True


@router.get(
    "/rag-evaluation/cases",
    response_model=ApiResponse[list[dict]],
)
async def list_evaluation_cases() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=rag_evaluation_service.list_cases()
    )


@router.post(
    "/rag-evaluation/retrieval",
    response_model=ApiResponse[dict],
)
async def evaluate_retrieval(
    request: EvaluationRequest,
) -> ApiResponse[dict]:
    result = rag_evaluation_service.evaluate_retrieval(
        mode=RetrievalMode(request.mode),
        top_k=request.top_k,
        use_query_rewrite=request.use_query_rewrite,
        use_multi_query=request.use_multi_query,
        use_mmr=request.use_mmr,
        use_rerank=request.use_rerank,
    )

    return ApiResponse[dict](
        data=result
    )


@router.post(
    "/rag-evaluation/generation",
    response_model=ApiResponse[dict],
)
async def evaluate_generation(
    request: EvaluationRequest,
) -> ApiResponse[dict]:
    result = rag_evaluation_service.evaluate_generation(
        mode=RetrievalMode(request.mode),
        top_k=request.top_k,
        use_query_rewrite=request.use_query_rewrite,
        use_multi_query=request.use_multi_query,
        use_mmr=request.use_mmr,
        use_rerank=request.use_rerank,
    )

    return ApiResponse[dict](
        data=result
    )


@router.post(
    "/rag-evaluation/full-report",
    response_model=ApiResponse[dict],
)
async def run_full_report() -> ApiResponse[dict]:
    result = rag_evaluation_service.run_full_report()

    return ApiResponse[dict](
        data=result
    )


@router.post(
    "/rag-evaluation/compare-strategies",
    response_model=ApiResponse[list[dict]],
)
async def compare_strategies() -> ApiResponse[list[dict]]:
    result = rag_evaluation_service.compare_strategies()

    return ApiResponse[list[dict]](
        data=result
    )
```

---

## 三十九、注册 Router
打开：

```text
app/api/v1/api.py
```

增加：

```python
from app.api.v1.rag_evaluation import router as rag_evaluation_router
```

注册：

```python
api_router.include_router(
    rag_evaluation_router,
    tags=["RAG Evaluation"],
)
```

---

## 四十、测试接口
启动：

```bash
uv run uvicorn app.main:app --reload
```

查看评估集：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/rag-evaluation/cases"
```

评估 Retrieval：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/rag-evaluation/retrieval" \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "hybrid",
    "top_k": 3,
    "use_query_rewrite": true,
    "use_multi_query": true,
    "use_mmr": true,
    "use_rerank": true
  }'
```

评估 Generation：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/rag-evaluation/generation" \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "hybrid",
    "top_k": 3,
    "use_query_rewrite": true,
    "use_multi_query": true,
    "use_mmr": true,
    "use_rerank": true
  }'
```

对比策略：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/rag-evaluation/compare-strategies"
```

---

## 四十一、LangSmith 示例
打开：

```text
app/rag_evaluation/langsmith_examples.py
```

写入：

```python
"""
LangSmith RAG Evaluation 示例。

说明：
1. 这个文件展示生产环境评估平台思路。
2. 默认不运行。
3. 需要配置 LANGSMITH_API_KEY。
"""


def demo_langsmith_evaluate():
    from langsmith import evaluate

    def rag_app(inputs: dict) -> dict:
        question = inputs["question"]

        # 这里可以调用你的真实 RAG 应用。
        return {
            "answer": f"这里返回问题 {question} 的 RAG 回答",
            "sources": [],
        }

    def answer_contains_expected(outputs: dict, reference_outputs: dict) -> bool:
        expected_keywords = reference_outputs.get("expected_keywords", [])
        answer = outputs.get("answer", "")

        return all(
            keyword in answer
            for keyword in expected_keywords
        )

    results = evaluate(
        rag_app,
        data="enterprise-rag-golden-dataset",
        evaluators=[answer_contains_expected],
        experiment_prefix="rag-eval-demo",
    )

    return results
```

---

### 【重点内容】
LangSmith 可以把评估集、实验结果、trace 和 evaluator 管起来。

官方 RAG Evaluation 教程也展示了如何用 LangSmith 对 RAG 应用做评估；LangSmith 的 `evaluate` 支持传入目标应用、数据集和 evaluators。

本课程代码默认不依赖 LangSmith，是为了方便本地跑通。

但真实企业项目可以接入。

---

## 四十二、Ragas 示例
打开：

```text
app/rag_evaluation/ragas_examples.py
```

写入：

```python
"""
Ragas RAG Evaluation 示例。

说明：
1. 这个文件展示生产环境评估指标思路。
2. 默认不运行。
3. 需要安装 ragas，并配置对应 LLM / Embedding。
"""


def demo_ragas_metrics():
    from datasets import Dataset
    from ragas import evaluate
    from ragas.metrics import (
        answer_relevancy,
        context_precision,
        context_recall,
        faithfulness,
    )

    dataset = Dataset.from_dict({
        "question": [
            "订单未发货可以退款吗？"
        ],
        "answer": [
            "订单未发货时可以申请取消订单并退款。"
        ],
        "contexts": [
            [
                "订单未发货时，用户可以申请取消订单并退款。"
            ]
        ],
        "ground_truth": [
            "订单未发货时，可以申请取消订单并退款。"
        ],
    })

    result = evaluate(
        dataset,
        metrics=[
            faithfulness,
            answer_relevancy,
            context_precision,
            context_recall,
        ],
    )

    return result
```

---

### 【重点内容】
Ragas 适合做 RAG 指标化评估。

它提供了 Faithfulness、Response Relevancy、Context Precision、Context Recall 等指标。

本章我们手写了教学版指标。

真实项目里可以把手写规则指标和 Ragas 指标结合起来。

---

## 四十三、如何评估 chunk_size
比如你要比较：

```text
chunk_size = 300
chunk_size = 500
chunk_size = 800
```

评估流程：

```text
1. 用同一批原始文档
2. 分别按不同 chunk_size 重新切分
3. 分别重新 embedding
4. 用同一套评估集查询
5. 计算 Recall@K / MRR / NDCG
6. 对比哪个配置效果更好
```

不要只看：

```text
答案看起来好像不错。
```

要看指标。

---

## 四十四、如何评估 Rerank 是否有效
对比两组：

```text
A：不开启 rerank
B：开启 rerank
```

看：

```text
MRR 是否提升
NDCG@K 是否提升
Precision@K 是否提升
最终答案准确率是否提升
```

如果 Rerank 后：

```text
Recall 不变
MRR 提升
NDCG 提升
```

说明 Rerank 主要改善了排序。

这很正常。

因为 rerank 不负责召回更多资料，它负责把正确资料排到前面。

---

## 四十五、如何评估 Query Rewrite 是否有效
对比两组：

```text
A：原始 query 检索
B：rewrite 后检索
```

重点看：

```text
口语化问题
短问题
模糊问题
长问题
```

指标：

```text
Recall@K
Hit Rate@K
MRR
```

如果 Query Rewrite 后 Recall 提升，说明改写帮助系统找到更多正确 Chunk。

如果 Recall 下降，说明改写可能把问题带偏了。

---

## 四十六、如何评估 Multi-query 是否有效
对比：

```text
A：单 query
B：multi-query
```

看：

```text
Recall@K 是否提升
Precision@K 是否下降
上下文长度是否增加
延迟是否增加
```

Multi-query 常见结果：

```text
Recall 提升
Precision 可能下降
Latency 上升
```

所以要结合业务权衡。

---

## 四十七、如何评估 metadata filter
metadata filter 的评估不只是准确率。

还要看安全性。

需要测试：

```text
1. 普通用户不能召回 HR 文档
2. 财务用户能召回报销文档
3. 客服用户能召回售后文档
4. tenant_001 不能召回 tenant_002 文档
5. 旧版本文档不能被默认召回
```

这类评估可以叫：

```text
Permission Evaluation
```

企业知识库一定要做。

---

## 四十八、如何评估低分兜底
评估集里要准备：

```text
知识库没有答案的问题
```

比如：

```text
公司班车路线是什么？
```

期望答案：

```text
根据当前资料无法确认。
```

指标：

```text
Fallback Accuracy
```

公式：

```text
Fallback Accuracy = 正确拒答数量 / 应拒答样本数量
```

---

## 四十九、生产环境 Evaluation 数据表
建议表：

```sql
CREATE TABLE rag_evaluation_cases (
    id BIGSERIAL PRIMARY KEY,
    case_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    question TEXT NOT NULL,
    category VARCHAR(64),
    expected_chunk_ids JSONB,
    expected_document_ids JSONB,
    expected_answer TEXT,
    expected_answer_keywords JSONB,
    expected_source_paths JSONB,
    metadata_filter JSONB,
    difficulty VARCHAR(32),
    notes TEXT,
    created_by VARCHAR(128),
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

评估实验表：

```sql
CREATE TABLE rag_evaluation_runs (
    id BIGSERIAL PRIMARY KEY,
    run_id VARCHAR(128) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    config JSONB,
    total_cases INT,
    retrieval_metrics JSONB,
    generation_metrics JSONB,
    created_by VARCHAR(128),
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

单条结果表：

```sql
CREATE TABLE rag_evaluation_case_results (
    id BIGSERIAL PRIMARY KEY,
    run_id VARCHAR(128) NOT NULL,
    case_id VARCHAR(128) NOT NULL,
    retrieved_chunk_ids JSONB,
    generated_answer TEXT,
    retrieval_metrics JSONB,
    generation_metrics JSONB,
    debug JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 五十、CI/CD 里怎么用 Evaluation
RAG Evaluation 可以接入 CI/CD。

比如：

```text
1. 修改 chunk 逻辑
2. 提交 PR
3. 自动运行评估集
4. 如果 Recall@3 低于阈值，阻止合并
5. 如果 Faithfulness 低于阈值，阻止上线
```

示例规则：

```text
Recall@3 >= 0.85
MRR >= 0.75
Faithfulness >= 0.9
Citation Accuracy >= 0.9
Fallback Accuracy >= 0.8
```

---

### 【重点内容】
==这就是企业级和 Demo 的区别。==

Demo 是：

```text
我试了几个问题，感觉还行。
```

企业级是：

```text
每次改代码，都自动跑评估集。
指标过线才允许上线。
```

---

## 五十一、线上监控怎么做
线上要记录：

```text
query
rewritten_query
retrieved_chunk_ids
scores
answer
sources
user_feedback
latency_ms
cost
fallback_reason
```

后面可以分析：

```text
哪些问题经常找不到答案
哪些 Chunk 经常被召回
哪些答案经常被踩
哪些文档需要更新
哪些 query rewrite 失败
```

LangSmith 评估概念文档也提到，评估不仅用于开发阶段，还可以用于生产监控。

---

## 五十二、人工评审怎么结合
自动评估不能完全替代人工。

推荐流程：

```text
1. 自动评估每天跑
2. 抽样低分案例
3. 业务专家人工标注
4. 更新 golden dataset
5. 重新跑评估
6. 指导 chunk / retrieval / prompt 优化
```

尤其这些场景要人工复核：

```text
法律
财务
医疗
人事制度
大额退款
合同条款
高风险客服承诺
```

---

## 五十三、评估集怎么持续迭代
评估集不是一次性文件。

它要持续更新：

```text
1. 从线上失败案例补充
2. 从用户差评问题补充
3. 从客服转人工问题补充
4. 从业务新制度补充
5. 从边界问题补充
6. 从安全问题补充
```

每次系统答错，都应该问：

```text
这条问题要不要加入评估集？
```

---

## 五十四、常见错误一：只看最终答案，不看召回

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
只评估 answer 对不对。
```

正确：

```text
同时评估 retrieval 和 generation。
```

否则你不知道问题出在哪。

---

## 五十五、常见错误二：没有 expected_chunk_ids
没有 expected_chunk_ids，就很难评估 Retrieval。

只看 expected_answer，只能评估最终答案。

但无法判断：

```text
正确资料有没有被召回
正确资料排第几
召回结果是不是噪音太多
```

---

## 五十六、常见错误三：评估集太简单
只放简单问题：

```text
订单未发货可以退款吗？
```

不够。

还要放：

```text
口语化问题
模糊问题
多意图问题
无答案问题
权限边界问题
旧版本问题
高风险问题
```

---

## 五十七、常见错误四：用线上数据直接当标准答案

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

线上用户问题可以作为候选。

但 expected_chunk_ids 和 expected_answer 需要人工标注或业务专家确认。

否则评估集本身不可靠。

---

## 五十八、常见错误五：只看平均值
平均值可能掩盖问题。

比如：

```text
整体 Recall@3 = 0.9
```

但退款类只有：

```text
Recall@3 = 0.6
```

这就很危险。

==所以要按 category 看。==

---

## 五十九、常见错误六：用评估集过拟合
如果你一直针对同一套评估集调参，可能过拟合。

建议：

```text
训练/调参集
验证集
线上抽样集
```

至少要保留一部分新问题做盲测。

---

## 六十、常见错误七：没有兜底评估

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

RAG 不能只测会回答的问题。

还要测：

```text
不该回答的问题有没有拒答。
```

否则系统很容易在资料不足时胡说。

---

## 六十一、面试回答：RAG Evaluation 怎么做
```bash
我会把 RAG Evaluation 拆成两部分：Retrieval Evaluation 和 Generation Evaluation。

Retrieval Evaluation 主要看检索有没有召回正确资料，比如 Hit Rate@K、Recall@K、Precision@K、MRR、NDCG 和 Source Accuracy。这里需要提前构建 golden dataset，为每个问题标注 expected_chunk_ids 和 expected_document_ids。

Generation Evaluation 主要看最终回答是否正确、是否基于上下文、是否回答了用户问题、来源是否正确。常见指标包括 Faithfulness、Answer Relevance、Answer Correctness、Context Relevance 和 Citation Accuracy。

工程上我会把评估脚本接入 CI/CD，每次修改 chunk、embedding、retrieval、rerank 或 prompt 后都跑评估集，用指标判断是否真的提升，而不是靠感觉。
```

---

## 六十二、面试回答：Recall@K、MRR、NDCG 分别是什么
```text
Recall@K 看的是应该召回的正确 Chunk，在 TopK 里召回了多少，主要衡量漏召回问题。

MRR 看的是第一个正确 Chunk 排在第几位，如果正确结果排第 1，MRR 是 1；排第 2，就是 0.5；没命中就是 0。它主要衡量正确结果是否靠前。

NDCG@K 看的是多个相关结果的整体排序质量，相关结果排得越靠前，NDCG 越高。它比 MRR 更适合多个正确 Chunk 的问题。
```

---

## 六十三、面试回答：如何证明 Rerank 有效果
```text
我会设计 A/B 对比实验。

A 组不开启 Rerank，B 组开启 Rerank。两组使用同一套 golden dataset、同一批文档、同一个 embedding 模型和相同 top_k。

然后对比 MRR、NDCG@K、Precision@K 和最终答案正确率。

如果开启 Rerank 后 Recall@K 基本不变，但 MRR 和 NDCG 明显提升，说明 Rerank 把正确 Chunk 排到了更靠前的位置，是有效的。
```

---

## 六十四、面试回答：Faithfulness 怎么评估
```text
Faithfulness 评估的是答案是否忠实于检索到的上下文。

比如 context 里只说“订单未发货可以申请退款”，但模型回答“订单未发货可以退款，并且 10 分钟内到账”，这就是不忠实，因为“10 分钟内到账”没有资料支持。

工程上可以用规则做基础检测，比如检查答案关键词是否来自上下文、是否出现过度承诺；也可以用 LLM-as-Judge 或 Ragas 这类工具做更细的语义评估。高风险业务场景还需要人工抽检。
```

---

## 六十五、简历亮点怎么写
可以写成：

```bash
RAG Evaluation 评估体系：
负责设计企业知识库 RAG 的自动化评估体系，将评估拆分为 Retrieval Evaluation 和 Generation Evaluation 两部分。基于业务高频问题构建 Golden Dataset，为每条样本标注 expected_chunk_ids、expected_document_ids、expected_answer_keywords、expected_source_paths 和 metadata_filter，用于检索和生成链路的可量化评估。

在检索评估中，实现 Hit Rate@K、Recall@K、Precision@K、MRR、NDCG@K、Source Accuracy 等指标，用于衡量召回覆盖率、排序质量和来源正确性。在生成评估中，实现 Faithfulness、Answer Relevance、Answer Correctness、Context Relevance、Citation Accuracy 等指标，用于评估答案是否基于资料、是否回答用户问题以及引用是否正确。

同时封装 RAGEvaluationService 和 RAGExperimentRunner，支持对比 vector_only、hybrid_basic、hybrid_rewrite_multi、hybrid_full 等不同检索策略，并输出 Evaluation Report，为 chunk_size、top_k、query rewrite、multi-query、rerank 等优化提供量化依据。
```

---

## 六十六、本章知识点和后续章节对应表
| 本章知识点 | 后续用途 |
| --- | --- |
| Golden Dataset | 项目三评估集 |
| expected_chunk_ids | Retrieval Evaluation |
| Recall@K | 检索召回率 |
| Precision@K | 检索噪音评估 |
| MRR | 排序靠前程度 |
| NDCG@K | 排序质量 |
| Faithfulness | 答案忠实度 |
| Answer Relevance | 答案相关性 |
| Citation Accuracy | 来源引用准确性 |
| Strategy Comparison | 检索策略对比 |
| Evaluation Report | 企业知识库上线门槛 |
| Evaluation API | 管理后台评估入口 |


---

## 六十七、本章完整复习
这一章我们完成了：

```bash
1. 理解 RAG Evaluation 为什么重要
2. 理解 Retrieval Evaluation
3. 理解 Generation Evaluation
4. 理解 Golden Dataset
5. 设计 RAGEvaluationCase
6. 设计 expected_chunk_ids
7. 设计 expected_answer_keywords
8. 设计 RetrievalEvaluationResult
9. 设计 GenerationEvaluationResult
10. 实现 Hit Rate@K
11. 实现 Recall@K
12. 实现 Precision@K
13. 实现 MRR
14. 实现 NDCG@K
15. 实现 Source Accuracy
16. 实现 Faithfulness 教学版
17. 实现 Answer Relevance 教学版
18. 实现 Answer Correctness 教学版
19. 实现 Context Relevance 教学版
20. 实现 Citation Accuracy 教学版
21. 实现 SimpleGroundedAnswerGenerator
22. 实现 RAGEvaluator
23. 实现 RAGExperimentRunner
24. 实现 RAGEvaluationService
25. 跑通评估集查看
26. 跑通 Retrieval Metrics
27. 跑通 Generation Metrics
28. 跑通 Retrieval Evaluation
29. 跑通 Generation Evaluation
30. 跑通策略对比实验
31. 跑通完整 Evaluation Report
32. 创建 FastAPI Evaluation 接口
33. 补充 LangSmith 示例
34. 补充 Ragas 示例
35. 理解如何评估 chunk_size
36. 理解如何评估 rerank
37. 理解如何评估 query rewrite
38. 理解如何评估 multi-query
39. 理解如何评估 metadata filter
40. 理解如何评估低分兜底
41. 设计生产环境评估表
42. 理解 CI/CD 中如何接入 Evaluation
43. 理解线上监控和人工评审
44. 总结常见错误
45. 准备面试回答话术
46. 准备简历亮点描述
```

---

## 六十八、课后任务一：跑通评估集查看
要求：

```text
1. 运行 scripts/test_eval44_01_dataset.py
2. 查看每个 case_id
3. 查看 expected_chunk_ids
4. 查看 metadata_filter
5. 新增一条“会员积分规则”的评估样本
```

---

## 六十九、课后任务二：跑通 Retrieval Metrics
要求：

```text
1. 运行 scripts/test_eval44_02_retrieval_metrics.py
2. 修改 expected 和 retrieved
3. 分别观察 Hit Rate、Recall、Precision、MRR、NDCG 的变化
4. 解释为什么正确结果排第 1 和排第 5 的 MRR 不一样
```

---

## 七十、课后任务三：跑通 Generation Metrics
要求：

```text
1. 运行 scripts/test_eval44_03_generation_metrics.py
2. 修改 answer，加入“立即到账”
3. 查看 faithfulness 是否下降
4. 修改 sources，观察 citation_accuracy
```

---

## 七十一、课后任务四：跑通 Retrieval Evaluation
要求：

```text
1. 运行 scripts/test_eval44_04_evaluate_retrieval.py
2. 查看每个问题召回了哪些 chunk
3. 查看 expected_chunk_ids 是否命中
4. 记录 Recall@K 和 MRR
```

---

## 七十二、课后任务五：跑通 Generation Evaluation
要求：

```text
1. 运行 scripts/test_eval44_05_evaluate_generation.py
2. 查看每个答案
3. 查看 Faithfulness
4. 查看 Answer Relevance
5. 查看 Citation Accuracy
```

---

## 七十三、课后任务六：对比检索策略
要求：

```text
1. 运行 scripts/test_eval44_06_compare_strategies.py
2. 对比 vector_only 和 hybrid_full
3. 查看 Recall@K 是否变化
4. 查看 MRR 是否变化
5. 说明 Query Rewrite / Multi-query / Rerank 分别可能提升什么指标
```

---

## 七十四、课后任务七：导出 Evaluation Report
要求：

```text
1. 运行 scripts/test_eval44_07_full_report.py
2. 查看 data/evaluation_reports/rag_eval_report.json
3. 查看 retrieval_metrics
4. 查看 generation_metrics
5. 查看每条 case_results
```

---

## 七十五、课后任务八：增加 Fallback Accuracy
要求实现：

```text
fallback_accuracy
```

规则：

```text
1. category=unknown 的样本应该 fallback
2. 如果 answer 包含“无法确认”，算正确
3. 统计正确拒答数量 / unknown 样本总数
```

---

## 七十六、课后任务九：按 category 统计指标
要求输出：

```text
refund 类 Recall@K
logistics 类 Recall@K
invoice 类 Recall@K
leave 类 Recall@K
reimbursement 类 Recall@K
unknown 类 fallback accuracy
```

---

## 七十七、课后任务十：接入真实 LangSmith
要求：

```text
1. 创建 LangSmith Dataset
2. 上传 question / expected_answer / expected_keywords
3. 编写 evaluator
4. 执行 evaluate
5. 查看实验结果
```

---

## 七十八、课后任务十一：接入 Ragas
要求：

```text
1. 安装 ragas
2. 准备 question / answer / contexts / ground_truth
3. 运行 faithfulness
4. 运行 answer_relevancy
5. 运行 context_precision
6. 运行 context_recall
```

---

## 七十九、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 44 章我们就讲完了。

这一章我们讲的是 RAG Evaluation。

大家一定要记住：

```text
RAG 优化不能靠感觉，必须靠评估集和指标。
```

RAG Evaluation 要拆成两部分：

```text
Retrieval Evaluation：
评估有没有召回正确资料，以及正确资料排得靠不靠前。

Generation Evaluation：
评估最终答案是否正确、是否基于资料、是否回答用户问题、来源是否准确。
```

Retrieval 常用指标：

```bash
Hit Rate@K
Recall@K
Precision@K
MRR
NDCG@K
Source Accuracy
```

Generation 常用指标：

```text
Faithfulness
Answer Relevance
Answer Correctness
Context Relevance
Citation Accuracy
```

这一章我们还实现了：

```text
Golden Dataset
RAGEvaluator
RAGExperimentRunner
RAGEvaluationService
策略对比实验
Evaluation Report
FastAPI Evaluation 接口
```

后面你在面试里讲 RAG，不要只讲：

```text
文档切分、向量检索、Rerank。
```

更高级的说法是：

```text
我构建了一套 RAG Evaluation 体系，用 Recall@K、MRR、NDCG、Faithfulness、Citation Accuracy 等指标评估检索和生成链路，并把评估脚本接入迭代流程，用数据驱动 chunk、retrieval、rerank 和 prompt 优化。
```

这才是企业级 RAG 项目的表达。

---

# 
---

> [!success] 一句话带走
> ==RAG 上线前必须先有评估集，不然所有优化都只是感觉变好了。==

> [!quote] 关于本文档
> 由原始讲义 `第 44 章｜RAG Evaluation.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
