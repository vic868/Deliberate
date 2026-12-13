---
title: "第 59 章｜项目六：AI 数据分析 Multi-Agent"
chapter: "59"
source: "第 59 章｜项目六：AI 数据分析 Multi-Agent.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - multi-agent
  - 项目实战
  - 数据分析
---

# 第 59 章｜项目六：AI 数据分析 Multi-Agent

> [!abstract] 本章重点
>
> - ==把取数 → 算指标 → 解读 → 复核分给不同 Agent== — 每一步的输出结构固定，汇总结点才好合并。
> - ==先定 Schema 和 API，再写 Agent== — 接口清晰了，多智能体的协作边界才清晰。
> - ==明确本项目采用哪种协作模式== — 模式一旦选定，图和状态就跟着定下来。
> - ==业务闭环完整，适合作为简历项目== — 有输入数据、有分析过程、有可展示结果。

> [!note] 大白话
>
> - **项目六**：Multi-Agent 阶段的总验收项目，用数据分析场景串起前几章。

> [!info] 导航与来源
> - 原始讲义：[[第 59 章｜项目六：AI 数据分析 Multi-Agent|打开原始讲义]]
> - [[第 58 章｜Multi-Agent 协作模式：串行、并行、交接与层级协作|上一章｜第 58 章]]
> - [[第 60 章｜企业级 AI Agent 整体架构|下一章｜第 60 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#项目六：AI 数据分析 Multi-Agent]]
- [[#二、项目一句话介绍]]
- [[#三、项目最终效果]]
- [[#四、为什么这个项目适合包装简历]]
- [[#五、项目架构]]
- [[#六、项目中的 Agent 分工]]
- [[#七、本项目采用什么协作模式]]
- [[#八、本章代码目标]]
- [[#九、项目结构]]
- [[#十、创建目录和文件]]
- [[#十一、定义 Schema]]
- [[#十二、准备示例数据]]
- [[#十三、实现 Data Loader]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

前面我们已经完成：

```text
第 56 章｜Multi-Agent 为什么出现
第 57 章｜Supervisor Agent
第 58 章｜Multi-Agent 协作模式
```

这一章是 Multi-Agent 阶段的大项目：

## 项目六：AI 数据分析 Multi-Agent
前面讲的是概念和模式，这一章要真正落到一个项目里。

这个项目非常适合前端、全栈、AI 应用开发同学包装简历，因为它同时包含：

```text
1. Multi-Agent 多智能体协作
2. Supervisor 任务调度
3. 数据分析
4. 指标计算
5. 业务洞察
6. 图表配置生成
7. 报告生成
8. Reviewer 审查
9. FastAPI 接口
10. 前端可视化对接
```

LangChain 的 Multi-Agent 文档强调，多智能体设计的核心是 context engineering，也就是控制每个 Agent 能看到什么信息、拥有哪些工具、负责什么任务；LangGraph 则适合把复杂 Agent 工作流建模成图，并支持持久化、流式输出、调试和部署。

---

## 二、项目一句话介绍
可以这样介绍：

```text
AI 数据分析 Multi-Agent 是一个面向企业经营数据分析的多智能体系统。用户输入分析目标后，Supervisor Agent 会自动拆解任务，并调度 Data Agent、Metric Agent、Insight Agent、Chart Agent、Writer Agent 和 Reviewer Agent 分工协作，最终输出包含核心指标、异常归因、图表配置、业务建议和质量审查结果的结构化分析报告。
```

面试里可以说得更项目化一点：

```text
我做过一个 AI 数据分析 Multi-Agent 项目，主要解决传统数据分析流程中取数、算指标、找原因、写报告、做图表、做审查都依赖人工串联的问题。系统基于 Supervisor + Worker 架构，把经营分析任务拆解给多个 Agent：Data Agent 负责读取和清洗数据，Metric Agent 负责计算收入、订单、转化率、客单价等指标，Insight Agent 负责异常归因，Chart Agent 生成 ECharts 图表配置，Writer Agent 生成 Markdown 分析报告，Reviewer Agent 审查结论是否有数据支撑。最终通过 FastAPI 对外提供分析接口，前端可以直接渲染报告和图表。
```

---

## 三、项目最终效果
用户输入：

```text
帮我分析最近 3 个月销售数据，找出收入下降原因，并给出下个月增长建议。
```

系统输出：

```text
1. 数据概览
2. 核心指标
   - 总收入
   - 总订单数
   - 访客数
   - 转化率
   - 客单价
   - 广告 ROI
   - 退款率

3. 趋势分析
   - 月度收入趋势
   - 渠道收入对比
   - 商品收入对比

4. 异常归因
   - 哪个月收入下降
   - 哪个渠道下降明显
   - 哪个商品拖累收入
   - 是否和转化率、客单价、退款率有关

5. 图表配置
   - 收入趋势折线图
   - 渠道收入柱状图
   - 商品收入柱状图

6. 业务建议
   - 渠道优化
   - 商品策略
   - 转化率提升
   - 退款率控制

7. Reviewer 审查
   - 结论是否有数据依据
   - 是否缺少关键指标
   - 是否存在风险提示
```

---

## 四、为什么这个项目适合包装简历
因为它不像普通“AI 聊天机器人”。

普通聊天机器人太泛了：

```text
用户问一句
模型答一句
最多接一个知识库
```

而这个项目有完整工程闭环：

```text
用户目标
 ↓
Supervisor 拆解任务
 ↓
多个 Agent 分工协作
 ↓
数据分析
 ↓
图表生成
 ↓
报告生成
 ↓
质量审查
 ↓
FastAPI 输出
 ↓
前端展示
```

这就很像企业真实项目。

==尤其前端同学可以重点包装：==

```text
1. 后端 AI Agent 编排
2. 数据分析服务
3. ECharts 图表配置生成
4. 前端报表展示
5. 任务 Trace 面板
6. 分析报告页面
```

---

## 五、项目架构
```text
User
 ↓
FastAPI
 ↓
DataAnalysisMultiAgentService
 ↓
Supervisor Agent
 ↓
┌───────────────────────────────┐
│ Worker Agents                  │
│  Data Agent                    │
│  Metric Agent                  │
│  Insight Agent                 │
│  Chart Agent                   │
│  Writer Agent                  │
│  Reviewer Agent                │
└───────────────────────────────┘
 ↓
Analysis Report + Chart Options + Review
```

更细一点：

```text
用户分析目标
 ↓
Supervisor 创建分析计划
 ↓
Data Agent 读取数据
 ↓
Metric Agent 计算指标
 ↓
Insight Agent 生成业务洞察
 ↓
Chart Agent 生成 ECharts option
 ↓
Writer Agent 生成 Markdown 报告
 ↓
Reviewer Agent 审查报告
 ↓
返回完整结果
```

LangGraph 的 workflow 文档说明，可以把每个节点设计成函数、LLM 调用或完整 Agent，并用图结构表达顺序、分支、循环和并行执行；这正适合后续把本章教学版升级成真实 LangGraph 版。

---

## 六、项目中的 Agent 分工
### 1. Supervisor Agent
负责：

```text
1. 理解用户分析目标
2. 创建任务计划
3. 控制执行顺序
4. 分配 Worker Agent
5. 收集 Worker 输出
6. 记录 Trace
7. 汇总最终结果
```

---

### 2. Data Agent
负责：

```text
1. 读取 CSV 数据
2. 做基础字段检查
3. 做类型转换
4. 输出干净数据
5. 生成数据质量摘要
```

---

### 3. Metric Agent
负责：

```text
1. 计算总收入
2. 计算订单数
3. 计算访客数
4. 计算转化率
5. 计算客单价
6. 计算广告 ROI
7. 计算退款率
8. 按月份、渠道、商品聚合
```

---

### 4. Insight Agent
负责：

```text
1. 找收入下降月份
2. 找下降明显渠道
3. 找拖累商品
4. 结合转化率、客单价、退款率做归因
5. 输出业务洞察和建议
```

---

### 5. Chart Agent
负责：

```text
1. 生成 ECharts 折线图 option
2. 生成 ECharts 柱状图 option
3. 生成前端可直接渲染的图表配置
4. 输出 chart_id、title、option
```

---

### 6. Writer Agent
负责：

```text
1. 生成 Markdown 分析报告
2. 整合指标、洞察和建议
3. 输出结构化报告
```

---

### 7. Reviewer Agent
负责：

```text
1. 检查报告有没有数据依据
2. 检查有没有关键指标缺失
3. 检查有没有风险提示
4. 输出评分、问题和改进建议
```

---

## 七、本项目采用什么协作模式
本项目采用：

```text
Supervisor + Pipeline + Reviewer
```

也就是：

```text
Supervisor 统一调度
Pipeline 保证数据分析流程稳定
Reviewer 做最终质量审查
```

为什么不用完全自由的 Swarm？

因为数据分析任务更适合稳定流程：

```text
先读数据
再算指标
再找洞察
再生成图表
再写报告
最后审查
```

==这就是 Pipeline。==

为什么还需要 Supervisor？

因为 Supervisor 要负责：

```text
创建计划
记录 Trace
处理失败
统一聚合
为后续升级成 LangGraph 做准备
```

---

## 八、本章代码目标
本章要实现完整项目：

```text
1. 定义数据分析任务 Schema
2. 内置一份示例经营数据
3. 实现 CSV 数据读取
4. 实现 Data Agent
5. 实现 Metric Agent
6. 实现 Insight Agent
7. 实现 Chart Agent
8. 实现 Writer Agent
9. 实现 Reviewer Agent
10. 实现 Supervisor Agent
11. 实现 Service
12. 实现 FastAPI Router
13. 实现脚本测试
14. 输出报告、指标、图表、Review、Trace
```

---

## 九、项目结构
新增目录：

```text
ai-agent-course/
├── app/
│   ├── data_analysis_multi_agent/
│   │   ├── __init__.py
│   │   ├── schemas.py
│   │   ├── sample_data.py
│   │   ├── data_loader.py
│   │   ├── agents.py
│   │   ├── supervisor.py
│   │   ├── service.py
│   │   ├── langgraph_example.py
│   │   ├── demo_01_sample_data.py
│   │   ├── demo_02_data_agent.py
│   │   ├── demo_03_metric_agent.py
│   │   ├── demo_04_insight_agent.py
│   │   ├── demo_05_chart_agent.py
│   │   ├── demo_06_full_flow.py
│   │   └── demo_07_review.py
│   │
│   ├── api/
│   │   └── v1/
│   │       └── data_analysis_multi_agent.py
│
├── data/
│   └── data_analysis/
│       └── sales_sample.csv
│
├── scripts/
│   ├── test_multi59_01_sample_data.py
│   ├── test_multi59_02_data_agent.py
│   ├── test_multi59_03_metric_agent.py
│   ├── test_multi59_04_insight_agent.py
│   ├── test_multi59_05_chart_agent.py
│   ├── test_multi59_06_full_flow.py
│   └── test_multi59_07_review.py
```

---

## 十、创建目录和文件
执行：

```bash
mkdir -p app/data_analysis_multi_agent
mkdir -p data/data_analysis

touch app/data_analysis_multi_agent/__init__.py
touch app/data_analysis_multi_agent/schemas.py
touch app/data_analysis_multi_agent/sample_data.py
touch app/data_analysis_multi_agent/data_loader.py
touch app/data_analysis_multi_agent/agents.py
touch app/data_analysis_multi_agent/supervisor.py
touch app/data_analysis_multi_agent/service.py
touch app/data_analysis_multi_agent/langgraph_example.py
touch app/data_analysis_multi_agent/demo_01_sample_data.py
touch app/data_analysis_multi_agent/demo_02_data_agent.py
touch app/data_analysis_multi_agent/demo_03_metric_agent.py
touch app/data_analysis_multi_agent/demo_04_insight_agent.py
touch app/data_analysis_multi_agent/demo_05_chart_agent.py
touch app/data_analysis_multi_agent/demo_06_full_flow.py
touch app/data_analysis_multi_agent/demo_07_review.py

touch app/api/v1/data_analysis_multi_agent.py

touch scripts/test_multi59_01_sample_data.py
touch scripts/test_multi59_02_data_agent.py
touch scripts/test_multi59_03_metric_agent.py
touch scripts/test_multi59_04_insight_agent.py
touch scripts/test_multi59_05_chart_agent.py
touch scripts/test_multi59_06_full_flow.py
touch scripts/test_multi59_07_review.py
```

---

## 十一、定义 Schema
打开：

```text
app/data_analysis_multi_agent/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class DataAnalysisAgentRole(str, Enum):
    SUPERVISOR = "supervisor"
    DATA = "data_agent"
    METRIC = "metric_agent"
    INSIGHT = "insight_agent"
    CHART = "chart_agent"
    WRITER = "writer_agent"
    REVIEWER = "reviewer_agent"


class DataAnalysisTaskStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"


@dataclass
class SalesRecord:
    date: str
    month: str
    channel: str
    product: str
    revenue: float
    orders: int
    visitors: int
    ad_spend: float
    refunds: int
    satisfaction: float


@dataclass
class DataQualityReport:
    row_count: int
    missing_fields: list[str]
    warnings: list[str]


@dataclass
class MetricSummary:
    total_revenue: float
    total_orders: int
    total_visitors: int
    total_ad_spend: float
    total_refunds: int
    conversion_rate: float
    average_order_value: float
    ad_roi: float
    refund_rate: float
    monthly_revenue: dict[str, float]
    channel_revenue: dict[str, float]
    product_revenue: dict[str, float]


@dataclass
class BusinessInsight:
    title: str
    finding: str
    evidence: str
    suggestion: str
    severity: str = "medium"


@dataclass
class ChartSpec:
    chart_id: str
    title: str
    chart_type: str
    option: dict[str, Any]


@dataclass
class AgentStepResult:
    role: DataAnalysisAgentRole
    status: DataAnalysisTaskStatus
    summary: str
    output: Any = None
    error_message: str | None = None


@dataclass
class AnalysisReview:
    score: int
    passed: bool
    issues: list[str]
    suggestions: list[str]


@dataclass
class DataAnalysisRunRequest:
    user_goal: str
    csv_text: str | None = None
    use_sample_data: bool = True
    enable_review: bool = True


@dataclass
class DataAnalysisRunResult:
    user_goal: str
    metrics: MetricSummary | None
    insights: list[BusinessInsight]
    charts: list[ChartSpec]
    report_markdown: str
    review: AnalysisReview | None
    step_results: list[AgentStepResult] = field(default_factory=list)
    trace: list[str] = field(default_factory=list)
```

---

## 十二、准备示例数据
打开：

```text
app/data_analysis_multi_agent/sample_data.py
```

写入：

```python
from pathlib import Path


SALES_SAMPLE_CSV = """date,month,channel,product,revenue,orders,visitors,ad_spend,refunds,satisfaction
2026-05-01,2026-05,自然流量,AI课程A,12000,80,1600,1000,3,4.7
2026-05-02,2026-05,自然流量,AI课程B,8200,52,1200,800,2,4.6
2026-05-03,2026-05,短视频投放,AI课程A,18800,110,2500,5200,5,4.5
2026-05-04,2026-05,社群转化,AI课程C,9600,60,900,600,1,4.8
2026-06-01,2026-06,自然流量,AI课程A,10500,72,1700,1200,4,4.5
2026-06-02,2026-06,自然流量,AI课程B,7600,50,1300,900,3,4.4
2026-06-03,2026-06,短视频投放,AI课程A,14200,86,2600,5600,8,4.1
2026-06-04,2026-06,社群转化,AI课程C,10200,65,920,700,1,4.7
2026-07-01,2026-07,自然流量,AI课程A,9800,68,1750,1300,4,4.4
2026-07-02,2026-07,自然流量,AI课程B,6900,44,1350,950,4,4.2
2026-07-03,2026-07,短视频投放,AI课程A,9800,63,2750,6000,12,3.8
2026-07-04,2026-07,社群转化,AI课程C,11600,72,950,700,2,4.8
"""


def ensure_sample_csv(
    file_path: str = "data/data_analysis/sales_sample.csv",
) -> str:
    path = Path(file_path)
    path.parent.mkdir(parents=True, exist_ok=True)

    if not path.exists():
        path.write_text(
            SALES_SAMPLE_CSV,
            encoding="utf-8",
        )

    return str(path)
```

---

## 十三、实现 Data Loader
打开：

```text
app/data_analysis_multi_agent/data_loader.py
```

写入：

```python
import csv
from io import StringIO
from pathlib import Path

from app.data_analysis_multi_agent.sample_data import (
    SALES_SAMPLE_CSV,
    ensure_sample_csv,
)
from app.data_analysis_multi_agent.schemas import (
    DataQualityReport,
    SalesRecord,
)


REQUIRED_FIELDS = [
    "date",
    "month",
    "channel",
    "product",
    "revenue",
    "orders",
    "visitors",
    "ad_spend",
    "refunds",
    "satisfaction",
]


class SalesDataLoader:
    def load_from_text(
        self,
        csv_text: str,
    ) -> tuple[list[SalesRecord], DataQualityReport]:
        reader = csv.DictReader(
            StringIO(csv_text)
        )

        return self._parse_rows(
            rows=list(reader),
            fieldnames=reader.fieldnames or [],
        )

    def load_sample(
        self,
    ) -> tuple[list[SalesRecord], DataQualityReport]:
        ensure_sample_csv()
        return self.load_from_text(SALES_SAMPLE_CSV)

    def load_from_file(
        self,
        file_path: str,
    ) -> tuple[list[SalesRecord], DataQualityReport]:
        text = Path(file_path).read_text(
            encoding="utf-8"
        )

        return self.load_from_text(text)

    def _parse_rows(
        self,
        rows: list[dict],
        fieldnames: list[str],
    ) -> tuple[list[SalesRecord], DataQualityReport]:
        missing_fields = [
            field for field in REQUIRED_FIELDS
            if field not in fieldnames
        ]

        warnings: list[str] = []

        if missing_fields:
            return [], DataQualityReport(
                row_count=0,
                missing_fields=missing_fields,
                warnings=[
                    "CSV 缺少必要字段，无法继续分析。"
                ],
            )

        records: list[SalesRecord] = []

        for index, row in enumerate(rows, start=1):
            try:
                records.append(
                    SalesRecord(
                        date=row["date"],
                        month=row["month"],
                        channel=row["channel"],
                        product=row["product"],
                        revenue=float(row["revenue"]),
                        orders=int(row["orders"]),
                        visitors=int(row["visitors"]),
                        ad_spend=float(row["ad_spend"]),
                        refunds=int(row["refunds"]),
                        satisfaction=float(row["satisfaction"]),
                    )
                )
            except Exception as exc:
                warnings.append(
                    f"第 {index} 行解析失败：{exc}"
                )

        if not records:
            warnings.append(
                "没有解析到有效数据。"
            )

        return records, DataQualityReport(
            row_count=len(records),
            missing_fields=[],
            warnings=warnings,
        )
```

---

## 十四、实现 Worker Agents
打开：

```text
app/data_analysis_multi_agent/agents.py
```

写入：

```python
from collections import defaultdict

from app.data_analysis_multi_agent.data_loader import SalesDataLoader
from app.data_analysis_multi_agent.schemas import (
    AgentStepResult,
    AnalysisReview,
    BusinessInsight,
    ChartSpec,
    DataAnalysisAgentRole,
    DataAnalysisTaskStatus,
    DataQualityReport,
    MetricSummary,
    SalesRecord,
)


class DataAgent:
    role = DataAnalysisAgentRole.DATA

    def __init__(self):
        self.loader = SalesDataLoader()

    def run(
        self,
        csv_text: str | None,
        use_sample_data: bool,
    ) -> AgentStepResult:
        try:
            if csv_text:
                records, quality = self.loader.load_from_text(csv_text)
            elif use_sample_data:
                records, quality = self.loader.load_sample()
            else:
                return AgentStepResult(
                    role=self.role,
                    status=DataAnalysisTaskStatus.FAILED,
                    summary="没有提供 CSV 数据，也没有启用示例数据。",
                    error_message="missing_data",
                )

            if quality.missing_fields:
                return AgentStepResult(
                    role=self.role,
                    status=DataAnalysisTaskStatus.FAILED,
                    summary="CSV 字段不完整。",
                    output={
                        "records": records,
                        "quality": quality,
                    },
                    error_message=f"missing_fields={quality.missing_fields}",
                )

            return AgentStepResult(
                role=self.role,
                status=DataAnalysisTaskStatus.SUCCESS,
                summary=f"Data Agent 已读取 {quality.row_count} 行销售数据。",
                output={
                    "records": records,
                    "quality": quality,
                },
            )
        except Exception as exc:
            return AgentStepResult(
                role=self.role,
                status=DataAnalysisTaskStatus.FAILED,
                summary="Data Agent 读取数据失败。",
                error_message=str(exc),
            )


class MetricAgent:
    role = DataAnalysisAgentRole.METRIC

    def run(
        self,
        records: list[SalesRecord],
    ) -> AgentStepResult:
        if not records:
            return AgentStepResult(
                role=self.role,
                status=DataAnalysisTaskStatus.FAILED,
                summary="没有可分析的数据。",
                error_message="empty_records",
            )

        total_revenue = sum(item.revenue for item in records)
        total_orders = sum(item.orders for item in records)
        total_visitors = sum(item.visitors for item in records)
        total_ad_spend = sum(item.ad_spend for item in records)
        total_refunds = sum(item.refunds for item in records)

        monthly_revenue = self._group_sum(
            records,
            key="month",
            value="revenue",
        )
        channel_revenue = self._group_sum(
            records,
            key="channel",
            value="revenue",
        )
        product_revenue = self._group_sum(
            records,
            key="product",
            value="revenue",
        )

        metrics = MetricSummary(
            total_revenue=round(total_revenue, 2),
            total_orders=total_orders,
            total_visitors=total_visitors,
            total_ad_spend=round(total_ad_spend, 2),
            total_refunds=total_refunds,
            conversion_rate=round(total_orders / total_visitors, 4)
            if total_visitors else 0,
            average_order_value=round(total_revenue / total_orders, 2)
            if total_orders else 0,
            ad_roi=round(total_revenue / total_ad_spend, 2)
            if total_ad_spend else 0,
            refund_rate=round(total_refunds / total_orders, 4)
            if total_orders else 0,
            monthly_revenue=monthly_revenue,
            channel_revenue=channel_revenue,
            product_revenue=product_revenue,
        )

        return AgentStepResult(
            role=self.role,
            status=DataAnalysisTaskStatus.SUCCESS,
            summary="Metric Agent 已完成核心指标计算。",
            output=metrics,
        )

    def _group_sum(
        self,
        records: list[SalesRecord],
        key: str,
        value: str,
    ) -> dict[str, float]:
        result: dict[str, float] = defaultdict(float)

        for item in records:
            group_key = getattr(item, key)
            group_value = getattr(item, value)
            result[group_key] += float(group_value)

        return {
            key: round(value, 2)
            for key, value in result.items()
        }


class InsightAgent:
    role = DataAnalysisAgentRole.INSIGHT

    def run(
        self,
        metrics: MetricSummary,
    ) -> AgentStepResult:
        insights: list[BusinessInsight] = []

        monthly_items = sorted(
            metrics.monthly_revenue.items()
        )

        if len(monthly_items) >= 2:
            prev_month, prev_revenue = monthly_items[-2]
            current_month, current_revenue = monthly_items[-1]
            change = current_revenue - prev_revenue
            change_rate = change / prev_revenue if prev_revenue else 0

            if change < 0:
                insights.append(
                    BusinessInsight(
                        title="最近一个月收入下降",
                        finding=(
                            f"{current_month} 收入为 {current_revenue}，"
                            f"相比 {prev_month} 的 {prev_revenue} 下降 "
                            f"{round(abs(change_rate) * 100, 2)}%。"
                        ),
                        evidence=(
                            f"monthly_revenue={metrics.monthly_revenue}"
                        ),
                        suggestion=(
                            "优先排查收入下降月份的渠道投放、商品转化和退款情况。"
                        ),
                        severity="high",
                    )
                )
            else:
                insights.append(
                    BusinessInsight(
                        title="最近一个月收入未继续下降",
                        finding=(
                            f"{current_month} 收入相比 {prev_month} 有所提升或持平。"
                        ),
                        evidence=(
                            f"monthly_revenue={metrics.monthly_revenue}"
                        ),
                        suggestion=(
                            "继续观察增长是否稳定，并分析表现较好的渠道。"
                        ),
                        severity="medium",
                    )
                )

        worst_channel = min(
            metrics.channel_revenue.items(),
            key=lambda item: item[1],
        )
        best_channel = max(
            metrics.channel_revenue.items(),
            key=lambda item: item[1],
        )

        insights.append(
            BusinessInsight(
                title="渠道收入差异明显",
                finding=(
                    f"收入最高渠道是 {best_channel[0]}，收入 {best_channel[1]}；"
                    f"收入最低渠道是 {worst_channel[0]}，收入 {worst_channel[1]}。"
                ),
                evidence=f"channel_revenue={metrics.channel_revenue}",
                suggestion=(
                    "建议对低收入渠道做转化漏斗拆解，判断是流量不足、转化不足还是客单价不足。"
                ),
                severity="medium",
            )
        )

        if metrics.refund_rate > 0.08:
            insights.append(
                BusinessInsight(
                    title="退款率偏高",
                    finding=(
                        f"整体退款率为 {round(metrics.refund_rate * 100, 2)}%，"
                        "可能影响收入质量和用户满意度。"
                    ),
                    evidence=(
                        f"total_refunds={metrics.total_refunds}, "
                        f"total_orders={metrics.total_orders}"
                    ),
                    suggestion=(
                        "建议重点排查退款集中商品、售后原因和承诺不一致问题。"
                    ),
                    severity="high",
                )
            )

        if metrics.ad_roi < 4:
            insights.append(
                BusinessInsight(
                    title="广告 ROI 需要关注",
                    finding=(
                        f"整体广告 ROI 为 {metrics.ad_roi}，需要结合投放渠道进一步判断。"
                    ),
                    evidence=(
                        f"total_revenue={metrics.total_revenue}, "
                        f"total_ad_spend={metrics.total_ad_spend}"
                    ),
                    suggestion=(
                        "建议减少低转化投放，优先保留 ROI 高的渠道和素材。"
                    ),
                    severity="medium",
                )
            )

        return AgentStepResult(
            role=self.role,
            status=DataAnalysisTaskStatus.SUCCESS,
            summary=f"Insight Agent 已生成 {len(insights)} 条业务洞察。",
            output=insights,
        )


class ChartAgent:
    role = DataAnalysisAgentRole.CHART

    def run(
        self,
        metrics: MetricSummary,
    ) -> AgentStepResult:
        charts = [
            self._line_chart(
                chart_id="monthly_revenue",
                title="月度收入趋势",
                data=metrics.monthly_revenue,
            ),
            self._bar_chart(
                chart_id="channel_revenue",
                title="渠道收入对比",
                data=metrics.channel_revenue,
            ),
            self._bar_chart(
                chart_id="product_revenue",
                title="商品收入对比",
                data=metrics.product_revenue,
            ),
        ]

        return AgentStepResult(
            role=self.role,
            status=DataAnalysisTaskStatus.SUCCESS,
            summary=f"Chart Agent 已生成 {len(charts)} 个 ECharts 图表配置。",
            output=charts,
        )

    def _line_chart(
        self,
        chart_id: str,
        title: str,
        data: dict[str, float],
    ) -> ChartSpec:
        x_data = list(data.keys())
        y_data = list(data.values())

        return ChartSpec(
            chart_id=chart_id,
            title=title,
            chart_type="line",
            option={
                "title": {
                    "text": title,
                },
                "tooltip": {
                    "trigger": "axis",
                },
                "xAxis": {
                    "type": "category",
                    "data": x_data,
                },
                "yAxis": {
                    "type": "value",
                },
                "series": [
                    {
                        "name": "收入",
                        "type": "line",
                        "smooth": True,
                        "data": y_data,
                    }
                ],
            },
        )

    def _bar_chart(
        self,
        chart_id: str,
        title: str,
        data: dict[str, float],
    ) -> ChartSpec:
        x_data = list(data.keys())
        y_data = list(data.values())

        return ChartSpec(
            chart_id=chart_id,
            title=title,
            chart_type="bar",
            option={
                "title": {
                    "text": title,
                },
                "tooltip": {
                    "trigger": "axis",
                },
                "xAxis": {
                    "type": "category",
                    "data": x_data,
                },
                "yAxis": {
                    "type": "value",
                },
                "series": [
                    {
                        "name": "收入",
                        "type": "bar",
                        "data": y_data,
                    }
                ],
            },
        )


class WriterAgent:
    role = DataAnalysisAgentRole.WRITER

    def run(
        self,
        user_goal: str,
        quality: DataQualityReport,
        metrics: MetricSummary,
        insights: list[BusinessInsight],
        charts: list[ChartSpec],
    ) -> AgentStepResult:
        lines = [
            "# AI 数据分析 Multi-Agent 报告",
            "",
            f"## 一、分析目标",
            "",
            user_goal,
            "",
            "## 二、数据概览",
            "",
            f"- 数据行数：{quality.row_count}",
            f"- 数据质量警告：{quality.warnings or '暂无'}",
            "",
            "## 三、核心指标",
            "",
            f"- 总收入：{metrics.total_revenue}",
            f"- 总订单数：{metrics.total_orders}",
            f"- 总访客数：{metrics.total_visitors}",
            f"- 转化率：{round(metrics.conversion_rate * 100, 2)}%",
            f"- 客单价：{metrics.average_order_value}",
            f"- 广告 ROI：{metrics.ad_roi}",
            f"- 退款率：{round(metrics.refund_rate * 100, 2)}%",
            "",
            "## 四、月度收入趋势",
            "",
            str(metrics.monthly_revenue),
            "",
            "## 五、业务洞察",
            "",
        ]

        for index, insight in enumerate(insights, start=1):
            lines.extend([
                f"### {index}. {insight.title}",
                "",
                f"- 发现：{insight.finding}",
                f"- 依据：{insight.evidence}",
                f"- 建议：{insight.suggestion}",
                f"- 严重级别：{insight.severity}",
                "",
            ])

        lines.extend([
            "## 六、图表清单",
            "",
        ])

        for chart in charts:
            lines.append(
                f"- {chart.chart_id}：{chart.title}｜{chart.chart_type}"
            )

        lines.extend([
            "",
            "## 七、下个月增长建议",
            "",
            "1. 优先优化收入下降明显的渠道，拆解流量、转化率和客单价。",
            "2. 对退款率偏高的商品做售后原因复盘，减少无效承诺和交付偏差。",
            "3. 保留 ROI 较高的投放渠道，降低低效广告预算。",
            "4. 对社群转化表现较好的链路做复用，沉淀标准转化话术和活动节奏。",
            "",
            "## 八、Multi-Agent 分工说明",
            "",
            "本报告由 Data Agent、Metric Agent、Insight Agent、Chart Agent、Writer Agent 和 Reviewer Agent 协作完成。",
        ])

        return AgentStepResult(
            role=self.role,
            status=DataAnalysisTaskStatus.SUCCESS,
            summary="Writer Agent 已生成 Markdown 分析报告。",
            output="\n".join(lines),
        )


class ReviewerAgent:
    role = DataAnalysisAgentRole.REVIEWER

    def run(
        self,
        report_markdown: str,
        metrics: MetricSummary,
        insights: list[BusinessInsight],
        charts: list[ChartSpec],
    ) -> AgentStepResult:
        issues: list[str] = []
        suggestions: list[str] = []
        score = 100

        required_sections = [
            "分析目标",
            "数据概览",
            "核心指标",
            "业务洞察",
            "图表清单",
            "增长建议",
        ]

        for section in required_sections:
            if section not in report_markdown:
                issues.append(
                    f"报告缺少章节：{section}"
                )
                score -= 10

        if not insights:
            issues.append(
                "报告没有业务洞察。"
            )
            score -= 20

        if not charts:
            suggestions.append(
                "建议补充图表配置，方便前端可视化。"
            )
            score -= 5

        if metrics.total_revenue <= 0:
            issues.append(
                "总收入异常，可能数据读取或字段映射有问题。"
            )
            score -= 20

        if "依据" not in report_markdown:
            suggestions.append(
                "建议每条结论都带数据依据。"
            )
            score -= 5

        review = AnalysisReview(
            score=max(score, 0),
            passed=len(issues) == 0,
            issues=issues,
            suggestions=suggestions or [
                "报告结构完整，可以继续接入真实 CSV 上传和前端图表渲染。"
            ],
        )

        return AgentStepResult(
            role=self.role,
            status=DataAnalysisTaskStatus.SUCCESS,
            summary=f"Reviewer Agent 已完成审查，score={review.score}。",
            output=review,
        )
```

---

## 十五、实现 Supervisor
打开：

```text
app/data_analysis_multi_agent/supervisor.py
```

写入：

```python
from app.data_analysis_multi_agent.agents import (
    ChartAgent,
    DataAgent,
    InsightAgent,
    MetricAgent,
    ReviewerAgent,
    WriterAgent,
)
from app.data_analysis_multi_agent.schemas import (
    AgentStepResult,
    AnalysisReview,
    BusinessInsight,
    ChartSpec,
    DataAnalysisRunRequest,
    DataAnalysisRunResult,
    DataAnalysisTaskStatus,
    DataQualityReport,
    MetricSummary,
    SalesRecord,
)


class DataAnalysisSupervisor:
    def __init__(self):
        self.data_agent = DataAgent()
        self.metric_agent = MetricAgent()
        self.insight_agent = InsightAgent()
        self.chart_agent = ChartAgent()
        self.writer_agent = WriterAgent()
        self.reviewer_agent = ReviewerAgent()

    def run(
        self,
        request: DataAnalysisRunRequest,
    ) -> DataAnalysisRunResult:
        trace: list[str] = []
        step_results: list[AgentStepResult] = []

        trace.append(
            "Supervisor 接收到数据分析任务。"
        )

        trace.append(
            "Supervisor 创建执行计划：Data -> Metric -> Insight + Chart -> Writer -> Reviewer。"
        )

        data_step = self.data_agent.run(
            csv_text=request.csv_text,
            use_sample_data=request.use_sample_data,
        )
        step_results.append(data_step)
        trace.append(data_step.summary)

        if data_step.status != DataAnalysisTaskStatus.SUCCESS:
            return self._failed_result(
                request=request,
                step_results=step_results,
                trace=trace,
                error_message=data_step.error_message or "数据读取失败",
            )

        records: list[SalesRecord] = data_step.output["records"]
        quality: DataQualityReport = data_step.output["quality"]

        metric_step = self.metric_agent.run(records)
        step_results.append(metric_step)
        trace.append(metric_step.summary)

        if metric_step.status != DataAnalysisTaskStatus.SUCCESS:
            return self._failed_result(
                request=request,
                step_results=step_results,
                trace=trace,
                error_message=metric_step.error_message or "指标计算失败",
            )

        metrics: MetricSummary = metric_step.output

        insight_step = self.insight_agent.run(metrics)
        step_results.append(insight_step)
        trace.append(insight_step.summary)

        insights: list[BusinessInsight] = insight_step.output or []

        chart_step = self.chart_agent.run(metrics)
        step_results.append(chart_step)
        trace.append(chart_step.summary)

        charts: list[ChartSpec] = chart_step.output or []

        writer_step = self.writer_agent.run(
            user_goal=request.user_goal,
            quality=quality,
            metrics=metrics,
            insights=insights,
            charts=charts,
        )
        step_results.append(writer_step)
        trace.append(writer_step.summary)

        report_markdown = writer_step.output or ""

        review: AnalysisReview | None = None

        if request.enable_review:
            review_step = self.reviewer_agent.run(
                report_markdown=report_markdown,
                metrics=metrics,
                insights=insights,
                charts=charts,
            )
            step_results.append(review_step)
            trace.append(review_step.summary)
            review = review_step.output

        trace.append(
            "Supervisor 汇总所有 Agent 输出，生成最终结果。"
        )

        return DataAnalysisRunResult(
            user_goal=request.user_goal,
            metrics=metrics,
            insights=insights,
            charts=charts,
            report_markdown=report_markdown,
            review=review,
            step_results=step_results,
            trace=trace,
        )

    def _failed_result(
        self,
        request: DataAnalysisRunRequest,
        step_results: list[AgentStepResult],
        trace: list[str],
        error_message: str,
    ) -> DataAnalysisRunResult:
        trace.append(
            f"Supervisor 终止任务：{error_message}"
        )

        return DataAnalysisRunResult(
            user_goal=request.user_goal,
            metrics=None,
            insights=[],
            charts=[],
            report_markdown=f"任务执行失败：{error_message}",
            review=None,
            step_results=step_results,
            trace=trace,
        )
```

---

## 十六、封装 Service
打开：

```text
app/data_analysis_multi_agent/service.py
```

写入：

```python
from dataclasses import asdict

from app.data_analysis_multi_agent.sample_data import (
    SALES_SAMPLE_CSV,
    ensure_sample_csv,
)
from app.data_analysis_multi_agent.schemas import (
    DataAnalysisRunRequest,
)
from app.data_analysis_multi_agent.supervisor import (
    DataAnalysisSupervisor,
)


class DataAnalysisMultiAgentService:
    def __init__(self):
        self.supervisor = DataAnalysisSupervisor()

    def get_sample_csv(self) -> dict:
        file_path = ensure_sample_csv()

        return {
            "file_path": file_path,
            "csv_text": SALES_SAMPLE_CSV,
        }

    def run(
        self,
        user_goal: str,
        csv_text: str | None = None,
        use_sample_data: bool = True,
        enable_review: bool = True,
    ) -> dict:
        result = self.supervisor.run(
            DataAnalysisRunRequest(
                user_goal=user_goal,
                csv_text=csv_text,
                use_sample_data=use_sample_data,
                enable_review=enable_review,
            )
        )

        return asdict(result)


data_analysis_multi_agent_service = DataAnalysisMultiAgentService()
```

---

## 十七、真实 LangGraph 升级示例
打开：

```text
app/data_analysis_multi_agent/langgraph_example.py
```

写入：

```python
"""
真实 LangGraph 版本参考。

说明：
1. 本文件用于课程展示。
2. 真正运行需要安装 langgraph、langchain-openai。
3. 教学版主流程不依赖真实 LLM，方便学员下载后直接跑。
"""


def langgraph_data_analysis_example() -> str:
    return r'''
from typing import TypedDict, Annotated
from operator import add

from langgraph.graph import StateGraph, START, END


class DataAnalysisState(TypedDict):
    user_goal: str
    csv_text: str | None
    records: list
    metrics: dict
    insights: list
    charts: list
    report_markdown: str
    review: dict
    trace: Annotated[list[str], add]


def data_node(state: DataAnalysisState):
    # Data Agent: 读取数据
    return {
        "records": [],
        "trace": ["Data Agent 完成数据读取。"],
    }


def metric_node(state: DataAnalysisState):
    # Metric Agent: 计算指标
    return {
        "metrics": {},
        "trace": ["Metric Agent 完成指标计算。"],
    }


def insight_node(state: DataAnalysisState):
    # Insight Agent: 生成洞察
    return {
        "insights": [],
        "trace": ["Insight Agent 完成洞察分析。"],
    }


def chart_node(state: DataAnalysisState):
    # Chart Agent: 生成图表配置
    return {
        "charts": [],
        "trace": ["Chart Agent 完成图表配置。"],
    }


def writer_node(state: DataAnalysisState):
    # Writer Agent: 生成报告
    return {
        "report_markdown": "# 分析报告",
        "trace": ["Writer Agent 完成报告写作。"],
    }


def reviewer_node(state: DataAnalysisState):
    # Reviewer Agent: 审查报告
    return {
        "review": {"score": 90, "passed": True},
        "trace": ["Reviewer Agent 完成审查。"],
    }


workflow = StateGraph(DataAnalysisState)

workflow.add_node("data", data_node)
workflow.add_node("metric", metric_node)
workflow.add_node("insight", insight_node)
workflow.add_node("chart", chart_node)
workflow.add_node("writer", writer_node)
workflow.add_node("reviewer", reviewer_node)

workflow.add_edge(START, "data")
workflow.add_edge("data", "metric")
workflow.add_edge("metric", "insight")
workflow.add_edge("insight", "chart")
workflow.add_edge("chart", "writer")
workflow.add_edge("writer", "reviewer")
workflow.add_edge("reviewer", END)

app = workflow.compile()
'''
```

---

## 十八、Demo 01：示例数据
打开：

```text
app/data_analysis_multi_agent/demo_01_sample_data.py
```

写入：

```python
from app.data_analysis_multi_agent.service import (
    data_analysis_multi_agent_service,
)


def main():
    result = data_analysis_multi_agent_service.get_sample_csv()

    print("file_path:", result["file_path"])
    print(result["csv_text"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi59_01_sample_data.py
```

写入：

```python
from app.data_analysis_multi_agent.demo_01_sample_data import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_multi59_01_sample_data.py
```

---

## 十九、Demo 02：Data Agent
打开：

```text
app/data_analysis_multi_agent/demo_02_data_agent.py
```

写入：

```python
from app.data_analysis_multi_agent.agents import DataAgent


def main():
    agent = DataAgent()

    result = agent.run(
        csv_text=None,
        use_sample_data=True,
    )

    print("status:", result.status)
    print("summary:", result.summary)

    output = result.output
    print("quality:", output["quality"])
    print("first_record:", output["records"][0])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi59_02_data_agent.py
```

写入：

```python
from app.data_analysis_multi_agent.demo_02_data_agent import main


if __name__ == "__main__":
    main()
```

---

## 二十、Demo 03：Metric Agent
打开：

```text
app/data_analysis_multi_agent/demo_03_metric_agent.py
```

写入：

```python
from app.data_analysis_multi_agent.agents import (
    DataAgent,
    MetricAgent,
)


def main():
    data_result = DataAgent().run(
        csv_text=None,
        use_sample_data=True,
    )

    records = data_result.output["records"]

    metric_result = MetricAgent().run(records)

    print("status:", metric_result.status)
    print("summary:", metric_result.summary)
    print(metric_result.output)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi59_03_metric_agent.py
```

写入：

```python
from app.data_analysis_multi_agent.demo_03_metric_agent import main


if __name__ == "__main__":
    main()
```

---

## 二十一、Demo 04：Insight Agent
打开：

```text
app/data_analysis_multi_agent/demo_04_insight_agent.py
```

写入：

```python
from app.data_analysis_multi_agent.agents import (
    DataAgent,
    InsightAgent,
    MetricAgent,
)


def main():
    records = DataAgent().run(
        csv_text=None,
        use_sample_data=True,
    ).output["records"]

    metrics = MetricAgent().run(records).output

    result = InsightAgent().run(metrics)

    print("status:", result.status)
    print("summary:", result.summary)

    for insight in result.output:
        print(insight)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi59_04_insight_agent.py
```

写入：

```python
from app.data_analysis_multi_agent.demo_04_insight_agent import main


if __name__ == "__main__":
    main()
```

---

## 二十二、Demo 05：Chart Agent
打开：

```text
app/data_analysis_multi_agent/demo_05_chart_agent.py
```

写入：

```python
from app.data_analysis_multi_agent.agents import (
    ChartAgent,
    DataAgent,
    MetricAgent,
)


def main():
    records = DataAgent().run(
        csv_text=None,
        use_sample_data=True,
    ).output["records"]

    metrics = MetricAgent().run(records).output

    result = ChartAgent().run(metrics)

    print("status:", result.status)
    print("summary:", result.summary)

    for chart in result.output:
        print(chart.chart_id)
        print(chart.option)
        print("=" * 100)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi59_05_chart_agent.py
```

写入：

```python
from app.data_analysis_multi_agent.demo_05_chart_agent import main


if __name__ == "__main__":
    main()
```

---

## 二十三、Demo 06：完整流程
打开：

```text
app/data_analysis_multi_agent/demo_06_full_flow.py
```

写入：

```python
from app.data_analysis_multi_agent.service import (
    data_analysis_multi_agent_service,
)


def main():
    result = data_analysis_multi_agent_service.run(
        user_goal=(
            "帮我分析最近 3 个月销售数据，找出收入下降原因，"
            "并给出下个月增长建议。"
        ),
        use_sample_data=True,
        enable_review=True,
    )

    print("metrics:")
    print(result["metrics"])

    print("=" * 100)
    print("insights:")
    for insight in result["insights"]:
        print(insight)

    print("=" * 100)
    print("charts:")
    for chart in result["charts"]:
        print(chart["chart_id"], chart["title"])

    print("=" * 100)
    print("review:")
    print(result["review"])

    print("=" * 100)
    print("trace:")
    for item in result["trace"]:
        print("-", item)

    print("=" * 100)
    print("report:")
    print(result["report_markdown"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi59_06_full_flow.py
```

写入：

```python
from app.data_analysis_multi_agent.demo_06_full_flow import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_multi59_06_full_flow.py
```

---

## 二十四、Demo 07：Review
打开：

```text
app/data_analysis_multi_agent/demo_07_review.py
```

写入：

```python
from app.data_analysis_multi_agent.service import (
    data_analysis_multi_agent_service,
)


def main():
    result = data_analysis_multi_agent_service.run(
        user_goal="帮我生成销售数据分析报告，并检查报告质量。",
        use_sample_data=True,
        enable_review=True,
    )

    print(result["review"])


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_multi59_07_review.py
```

写入：

```python
from app.data_analysis_multi_agent.demo_07_review import main


if __name__ == "__main__":
    main()
```

---

## 二十五、FastAPI 接口设计
本项目提供 4 个接口：

```http
GET  /data-analysis-agent/sample-csv
POST /data-analysis-agent/run
POST /data-analysis-agent/run-with-csv
GET  /data-analysis-agent/health
```

---

## 二十六、实现 FastAPI Router
打开：

```text
app/api/v1/data_analysis_multi_agent.py
```

写入：

```python
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.data_analysis_multi_agent.service import (
    data_analysis_multi_agent_service,
)
from app.schemas.response import ApiResponse


router = APIRouter()


class DataAnalysisRunApiRequest(BaseModel):
    user_goal: str = Field(..., min_length=1)
    use_sample_data: bool = True
    enable_review: bool = True


class DataAnalysisRunWithCsvApiRequest(BaseModel):
    user_goal: str = Field(..., min_length=1)
    csv_text: str = Field(..., min_length=1)
    enable_review: bool = True


@router.get(
    "/data-analysis-agent/sample-csv",
    response_model=ApiResponse[dict],
)
async def sample_csv() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=data_analysis_multi_agent_service.get_sample_csv()
    )


@router.post(
    "/data-analysis-agent/run",
    response_model=ApiResponse[dict],
)
async def run_with_sample(
    request: DataAnalysisRunApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=data_analysis_multi_agent_service.run(
            user_goal=request.user_goal,
            use_sample_data=request.use_sample_data,
            enable_review=request.enable_review,
        )
    )


@router.post(
    "/data-analysis-agent/run-with-csv",
    response_model=ApiResponse[dict],
)
async def run_with_csv(
    request: DataAnalysisRunWithCsvApiRequest,
) -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=data_analysis_multi_agent_service.run(
            user_goal=request.user_goal,
            csv_text=request.csv_text,
            use_sample_data=False,
            enable_review=request.enable_review,
        )
    )


@router.get(
    "/data-analysis-agent/health",
    response_model=ApiResponse[dict],
)
async def health() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data={
            "status": "ok",
            "service": "AI Data Analysis Multi-Agent",
        }
    )
```

---

## 二十七、注册 Router
打开：

```text
app/api/v1/api.py
```

增加：

```python
from app.api.v1.data_analysis_multi_agent import router as data_analysis_multi_agent_router
```

注册：

```python
api_router.include_router(
    data_analysis_multi_agent_router,
    tags=["Data Analysis Multi-Agent"],
)
```

---

## 二十八、测试 FastAPI 接口
启动：

```bash
uv run uvicorn app.main:app --reload
```

查看示例 CSV：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/data-analysis-agent/sample-csv"
```

运行示例数据分析：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/data-analysis-agent/run" \
  -H "Content-Type: application/json" \
  -d '{
    "user_goal": "帮我分析最近 3 个月销售数据，找出收入下降原因，并给出下个月增长建议。",
    "use_sample_data": true,
    "enable_review": true
  }'
```

使用自定义 CSV：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/data-analysis-agent/run-with-csv" \
  -H "Content-Type: application/json" \
  -d '{
    "user_goal": "分析销售数据并输出经营建议。",
    "csv_text": "date,month,channel,product,revenue,orders,visitors,ad_spend,refunds,satisfaction\n2026-07-01,2026-07,自然流量,AI课程A,9800,68,1750,1300,4,4.4",
    "enable_review": true
  }'
```

---

## 二十九、前端页面怎么设计
这个项目非常适合做一个前端可视化页面。

页面结构：

```text
AI 数据分析页面
├── 左侧：用户输入区
│   ├── 分析目标输入框
│   ├── CSV 上传
│   ├── 使用示例数据开关
│   └── 开始分析按钮
│
├── 中间：分析报告
│   ├── Markdown 报告渲染
│   ├── 核心指标卡片
│   ├── 业务洞察列表
│   └── Reviewer 审查结果
│
└── 右侧：执行过程
    ├── Agent Step Timeline
    ├── Trace 日志
    ├── Data Agent 输出
    ├── Metric Agent 输出
    ├── Chart Agent 输出
    └── Review 详情
```

---

## 三十、前端指标卡片
可以展示：

```text
总收入
总订单数
访客数
转化率
客单价
广告 ROI
退款率
```

数据来自：

```text
result.metrics
```

---

## 三十一、前端 ECharts 渲染
接口返回：

```text
result.charts
```

每个 chart 包含：

```json
{
  "chart_id": "monthly_revenue",
  "title": "月度收入趋势",
  "chart_type": "line",
  "option": {}
}
```

前端可以直接：

```tsx
import ReactECharts from 'echarts-for-react'

function ChartPanel({ charts }) {
  return (
    <div>
      {charts.map((chart) => (
        <div key={chart.chart_id}>
          <h3>{chart.title}</h3>
          <ReactECharts option={chart.option} />
        </div>
      ))}
    </div>
  )
}
```

---

## 三十二、前端 Trace 面板
Trace 可以展示为时间线：

```tsx
function AgentTracePanel({ trace }) {
  return (
    <div>
      <h3>Agent 执行过程</h3>
      <ol>
        {trace.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ol>
    </div>
  )
}
```

---

## 三十三、生产环境升级方向
教学版是本地规则分析。

生产环境可以升级成：

```text
1. CSV / Excel 上传
2. pandas 数据分析
3. SQL 数据库查询
4. Data Agent 调 MCP 数据库 Server
5. Insight Agent 接真实 LLM
6. Writer Agent 接真实 LLM
7. Reviewer Agent 接规则 + LLM Judge
8. LangGraph 编排
9. SSE 流式返回 Trace
10. 前端实时展示 Agent 执行过程
```

LangGraph 支持把工作流建模为图，并提供 persistence、streaming、debugging 和 deployment 等能力；这些能力非常适合把本章同步教学版升级成生产级数据分析 Multi-Agent。

---

## 三十四、生产版架构
```text
React / Vue 前端
 ↓
FastAPI
 ↓
LangGraph Data Analysis Workflow
 ↓
Supervisor Node
 ↓
┌─────────────────────────────┐
│ Data Agent Node              │
│ SQL Agent Node               │
│ Metric Agent Node            │
│ Insight Agent Node           │
│ Chart Agent Node             │
│ Writer Agent Node            │
│ Reviewer Agent Node          │
└─────────────────────────────┘
 ↓
MCP Gateway
 ↓
Database MCP Server / BI MCP Server / File MCP Server
 ↓
PostgreSQL / ClickHouse / Data Warehouse
```

---

## 三十五、生产数据库表设计
### 分析任务表
```sql
CREATE TABLE data_analysis_runs (
    id BIGSERIAL PRIMARY KEY,
    run_id VARCHAR(128) NOT NULL UNIQUE,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    user_goal TEXT NOT NULL,
    status VARCHAR(32) NOT NULL,
    report_markdown TEXT,
    review_score INT,
    review_passed BOOLEAN,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### Agent Step 表
```sql
CREATE TABLE data_analysis_agent_steps (
    id BIGSERIAL PRIMARY KEY,
    step_id VARCHAR(128) NOT NULL UNIQUE,
    run_id VARCHAR(128) NOT NULL,
    agent_role VARCHAR(128) NOT NULL,
    status VARCHAR(32) NOT NULL,
    summary TEXT,
    output JSONB,
    error_message TEXT,
    started_at TIMESTAMP,
    finished_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 图表表
```sql
CREATE TABLE data_analysis_charts (
    id BIGSERIAL PRIMARY KEY,
    chart_id VARCHAR(128) NOT NULL UNIQUE,
    run_id VARCHAR(128) NOT NULL,
    title TEXT NOT NULL,
    chart_type VARCHAR(64) NOT NULL,
    option JSONB NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 三十六、项目难点一：指标口径统一
面试可以这样讲：

```text
这个项目的第一个难点是指标口径统一。

数据分析不是简单把数据喂给模型，而是要明确每个指标怎么算。比如转化率是 orders / visitors，客单价是 revenue / orders，广告 ROI 是 revenue / ad_spend，退款率是 refunds / orders。

我把这些指标计算放到 Metric Agent 里，让它统一负责指标口径，避免 Writer Agent 或 Insight Agent 自己随意解释数据。
```

---

## 三十七、项目难点二：Agent 职责边界
可以这样讲：

```text
这个项目的第二个难点是 Agent 职责边界。

Data Agent 只负责读数据和数据质量检查，不负责写报告。Metric Agent 只负责指标计算。Insight Agent 只负责根据指标生成业务洞察。Chart Agent 只负责生成图表配置。Writer Agent 负责把已有结果组织成报告。Reviewer Agent 负责质量审查。

这样拆分以后，每个 Agent 的上下文更小，输出也更稳定。
```

---

## 三十八、项目难点三：图表和报告联动
可以这样讲：

```text
第三个难点是图表和报告联动。

很多 AI 分析项目只输出一段文字，但企业前端需要图表。所以我设计了 Chart Agent，它根据 Metric Agent 的聚合结果生成 ECharts option，比如月度收入趋势、渠道收入对比、商品收入对比。

这样前端可以直接拿接口返回的 charts 渲染图表，报告和图表使用同一份指标数据，避免文字结论和图表不一致。
```

---

## 三十九、项目难点四：Reviewer 质量审查
可以这样讲：

```text
第四个难点是质量审查。

AI 生成的数据报告可能看起来很完整，但结论不一定有数据依据。所以我增加 Reviewer Agent，对报告结构、关键指标、洞察数量、图表配置、总收入异常等做审查，并输出 score、issues 和 suggestions。

生产环境里 Reviewer 可以升级成规则审查 + LLM-as-judge，进一步检查结论是否被数据支持。
```

---

## 四十、简历项目描述
可以直接写：

```text
AI 数据分析 Multi-Agent｜Python + FastAPI + Multi-Agent + ECharts

项目背景：
企业经营分析通常需要人工完成数据读取、指标计算、异常归因、图表制作和报告撰写，流程长、重复劳动多、分析口径容易不一致。因此设计并实现 AI 数据分析 Multi-Agent，通过 Supervisor Agent 调度多个专业 Agent，自动完成从数据读取到报告输出的完整分析链路。

核心职责：
1. 设计 Supervisor + Worker 多智能体架构，将任务拆分为 Data Agent、Metric Agent、Insight Agent、Chart Agent、Writer Agent 和 Reviewer Agent。
2. 实现 Data Agent，支持读取 CSV 销售数据，并完成字段校验、类型转换和数据质量报告。
3. 实现 Metric Agent，统一计算总收入、订单数、访客数、转化率、客单价、广告 ROI、退款率，并按月份、渠道、商品做聚合分析。
4. 实现 Insight Agent，根据月度收入、渠道收入、退款率和广告 ROI 自动生成业务洞察、数据依据和优化建议。
5. 实现 Chart Agent，将聚合指标转换为 ECharts option，支持月度收入趋势、渠道收入对比、商品收入对比等前端图表。
6. 实现 Writer Agent，整合指标、洞察、图表清单和增长建议，生成 Markdown 数据分析报告。
7. 实现 Reviewer Agent，对报告结构、关键指标、业务洞察和图表配置进行质量审查，输出评分、问题和建议。
8. 通过 FastAPI 暴露 sample-csv、run、run-with-csv 等接口，支持前端上传 CSV、展示指标卡片、渲染 ECharts 图表和查看 Agent 执行 Trace。
```

---

## 四十一、简历亮点短版
```text
基于 FastAPI 实现 AI 数据分析 Multi-Agent，采用 Supervisor + Worker 架构，将经营分析任务拆解给 Data、Metric、Insight、Chart、Writer、Reviewer 等 Agent 分工执行。系统支持 CSV 数据读取、核心指标计算、异常归因、业务建议生成、ECharts 图表配置输出、Markdown 报告生成和 Reviewer 质量审查，并通过 Trace 记录完整 Agent 执行链路，解决传统数据分析流程人工串联、指标口径不统一和报告质量不可控的问题。
```

---

## 四十二、面试回答：项目整体怎么讲
```text
这个项目是一个 AI 数据分析 Multi-Agent，主要面向企业经营数据分析场景。

用户输入一个分析目标，比如“分析最近 3 个月销售数据，找出收入下降原因，并给出增长建议”。系统会由 Supervisor Agent 创建执行计划，然后按顺序调度多个 Worker Agent。

Data Agent 负责读取 CSV 和数据质量检查；Metric Agent 负责计算核心指标，比如收入、订单、转化率、客单价、广告 ROI、退款率；Insight Agent 根据指标生成业务洞察；Chart Agent 生成 ECharts 图表配置；Writer Agent 生成 Markdown 分析报告；Reviewer Agent 对报告做质量审查。

最后 FastAPI 会返回 metrics、insights、charts、report、review 和 trace，前端可以直接渲染指标卡片、图表和分析报告。
```

---

## 四十三、面试回答：为什么用 Multi-Agent
```text
因为数据分析任务不是单一问答，它天然包含多个环节：读数据、清洗数据、算指标、找异常、生成洞察、做图表、写报告、审查质量。

如果全部交给一个 Agent，容易出现上下文太长、指标口径不统一、结论没有依据、图表和报告不一致等问题。

所以我把它拆成多个 Agent，每个 Agent 只负责自己的专业任务。Supervisor 负责调度和汇总，这样职责更清晰，结果也更稳定。
```

---

## 四十四、面试回答：指标怎么算
```text
我把指标口径统一放在 Metric Agent 里。

比如总收入是 revenue 求和，总订单数是 orders 求和，总访客数是 visitors 求和。转化率是 orders / visitors，客单价是 revenue / orders，广告 ROI 是 revenue / ad_spend，退款率是 refunds / orders。

然后还会按 month、channel、product 做收入聚合，给 Insight Agent 和 Chart Agent 使用，保证洞察、图表和报告使用的是同一份指标结果。
```

---

## 四十五、面试回答：Chart Agent 怎么设计
```text
Chart Agent 的职责是把指标数据转换成前端可渲染的图表配置。

比如 monthly_revenue 会生成折线图 option，channel_revenue 和 product_revenue 会生成柱状图 option。返回结构里包含 chart_id、title、chart_type 和 option。

前端拿到 option 后可以直接用 ECharts 或 ReactECharts 渲染，这样 AI 分析报告不只是文字，还能直接配套可视化图表。
```

---

## 四十六、面试回答：Reviewer Agent 有什么价值
```text
Reviewer Agent 主要解决 AI 数据报告质量不可控的问题。

报告生成后，Reviewer 会检查几个方面：有没有分析目标、数据概览、核心指标、业务洞察、图表清单和增长建议；洞察是否为空；图表是否生成；总收入是否异常；结论有没有数据依据。

最后 Reviewer 会输出 score、passed、issues 和 suggestions。生产环境里还可以升级成规则校验 + LLM-as-judge，让它检查每个结论是否真的被数据支撑。
```

---

## 四十七、常见错误一：让一个 Agent 做所有事

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
一个 Agent 同时读数据、算指标、写报告、生成图表、做审查。
```

正确：

```text
Data / Metric / Insight / Chart / Writer / Reviewer 分工。
```

---

## 四十八、常见错误二：指标口径不统一
错误：

```text
Writer Agent 自己解释转化率；
Insight Agent 又按另一种方式解释。
```

正确：

```text
所有指标统一由 Metric Agent 计算。
```

---

## 四十九、常见错误三：只有文字，没有图表
错误：

```text
输出一大段经营分析报告。
```

正确：

```text
同时输出 charts，让前端能可视化展示。
```

---

## 五十、常见错误四：报告没有审查

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
Writer Agent 写完直接返回。
```

正确：

```text
Reviewer Agent 检查结构、指标、依据、图表和风险。
```

---

## 五十一、本章完整复习
这一章我们完成了：

```text
1. 理解 AI 数据分析 Multi-Agent 项目定位
2. 理解为什么该项目适合包装简历
3. 设计 Supervisor + Pipeline + Reviewer 架构
4. 定义 DataAnalysisAgentRole
5. 定义 SalesRecord
6. 定义 DataQualityReport
7. 定义 MetricSummary
8. 定义 BusinessInsight
9. 定义 ChartSpec
10. 定义 AnalysisReview
11. 准备示例 CSV 数据
12. 实现 SalesDataLoader
13. 实现 Data Agent
14. 实现 Metric Agent
15. 实现 Insight Agent
16. 实现 Chart Agent
17. 实现 Writer Agent
18. 实现 Reviewer Agent
19. 实现 DataAnalysisSupervisor
20. 实现 DataAnalysisMultiAgentService
21. 提供 LangGraph 升级示例
22. 跑通 Sample Data Demo
23. 跑通 Data Agent Demo
24. 跑通 Metric Agent Demo
25. 跑通 Insight Agent Demo
26. 跑通 Chart Agent Demo
27. 跑通完整分析流程 Demo
28. 跑通 Review Demo
29. 实现 FastAPI Router
30. 设计前端页面
31. 设计 ECharts 渲染方式
32. 设计生产版架构
33. 设计数据库表
34. 总结项目难点
35. 准备简历项目描述
36. 准备面试回答话术
37. 总结常见错误
```

---

## 五十二、课后任务一：跑通示例数据
要求：

```text
1. 运行 scripts/test_multi59_01_sample_data.py
2. 查看 sales_sample.csv 是否生成
3. 查看字段是否完整
4. 理解每个字段含义
```

---

## 五十三、课后任务二：跑通 Data Agent
要求：

```text
1. 运行 scripts/test_multi59_02_data_agent.py
2. 查看 row_count
3. 查看 first_record
4. 删除一个字段测试 missing_fields
```

---

## 五十四、课后任务三：跑通 Metric Agent
要求：

```text
1. 运行 scripts/test_multi59_03_metric_agent.py
2. 查看 total_revenue
3. 查看 conversion_rate
4. 查看 monthly_revenue
5. 查看 channel_revenue
```

---

## 五十五、课后任务四：跑通 Insight Agent
要求：

```text
1. 运行 scripts/test_multi59_04_insight_agent.py
2. 查看业务洞察
3. 查看 evidence
4. 查看 suggestion
5. 修改示例数据观察洞察变化
```

---

## 五十六、课后任务五：跑通 Chart Agent
要求：

```text
1. 运行 scripts/test_multi59_05_chart_agent.py
2. 查看 monthly_revenue option
3. 查看 channel_revenue option
4. 把 option 复制到 ECharts Demo 里测试
```

---

## 五十七、课后任务六：跑通完整流程
要求：

```text
1. 运行 scripts/test_multi59_06_full_flow.py
2. 查看 metrics
3. 查看 insights
4. 查看 charts
5. 查看 report
6. 查看 review
7. 查看 trace
```

---

## 五十八、课后任务七：接入真实上传文件
要求：

```text
1. FastAPI 增加 UploadFile 接口
2. 读取上传的 CSV 文件内容
3. 调用 data_analysis_multi_agent_service.run
4. 前端上传 CSV 后展示分析结果
```

---

## 五十九、课后任务八：升级成 pandas
要求：

```text
1. 安装 pandas
2. 用 pandas.read_csv 替换 csv.DictReader
3. 用 groupby 计算 monthly_revenue
4. 用 groupby 计算 channel_revenue
5. 对比代码复杂度
```

---

## 六十、课后任务九：升级成 LangGraph
要求：

```text
1. 使用 StateGraph 定义 DataAnalysisState
2. data_node 读取数据
3. metric_node 计算指标
4. insight_node 生成洞察
5. chart_node 生成图表
6. writer_node 生成报告
7. reviewer_node 审查报告
8. compile 后 invoke
```

---

## 六十一、课后任务十：前端可视化页面
要求：

```text
1. 左侧输入分析目标
2. 支持上传 CSV
3. 展示指标卡片
4. 使用 ECharts 渲染 charts
5. Markdown 渲染 report_markdown
6. 展示 Reviewer 评分
7. 展示 Agent Trace Timeline
```

---

## 六十二、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 59 章我们就讲完了。

这一章我们完成了 Multi-Agent 阶段的大项目：

## AI 数据分析 Multi-Agent
这个项目不是普通聊天机器人，而是一个完整的数据分析智能体系统。

它的核心链路是：

```text
用户分析目标
 ↓
Supervisor Agent
 ↓
Data Agent 读取数据
 ↓
Metric Agent 计算指标
 ↓
Insight Agent 生成洞察
 ↓
Chart Agent 生成图表配置
 ↓
Writer Agent 生成报告
 ↓
Reviewer Agent 审查质量
 ↓
FastAPI 返回完整结果
```

我们实现了：

```text
SalesDataLoader
DataAgent
MetricAgent
InsightAgent
ChartAgent
WriterAgent
ReviewerAgent
DataAnalysisSupervisor
DataAnalysisMultiAgentService
FastAPI Router
```

这个项目最适合包装的亮点是：

```text
Multi-Agent 分工协作
指标口径统一
数据洞察生成
ECharts 图表配置
Markdown 报告生成
Reviewer 质量审查
Trace 执行链路
FastAPI 服务化
```

面试里你可以这样讲：

```text
我做过一个 AI 数据分析 Multi-Agent 项目，基于 Supervisor + Worker 架构，把数据分析任务拆给 Data、Metric、Insight、Chart、Writer、Reviewer 等 Agent。Data Agent 负责读取 CSV 和数据质量检查，Metric Agent 统一计算指标口径，Insight Agent 负责异常归因和业务建议，Chart Agent 输出 ECharts option，Writer Agent 生成 Markdown 报告，Reviewer Agent 审查报告是否有数据依据。最终通过 FastAPI 输出 metrics、insights、charts、report、review 和 trace，前端可以直接渲染指标卡片、图表和分析报告。
```

==这就是 Multi-Agent 项目的完整落地。==

---

---

> [!success] 一句话带走
> ==多智能体项目好不好讲，取决于分工和状态设计，而不是用了几个模型。==

> [!quote] 关于本文档
> 由原始讲义 `第 59 章｜项目六：AI 数据分析 Multi-Agent.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
