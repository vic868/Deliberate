---
title: "第 59 章补充｜企业级 AI 数据分析 Multi-Agent"
chapter: "59"
source: "第 59 章｜项目六：企业级 AI 数据分析 Multi-Agent.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - multi-agent
  - 企业级
  - vue
---

# 第 59 章补充｜企业级 AI 数据分析 Multi-Agent

> [!abstract] 本章重点
>
> - ==多出三块：用户身份与数据权限、指标计算服务、前端界面== — 从「能跑」到「能给企业用」的差别就在这。
> - ==后端分层：请求响应 Schema / 数据仓储 / 服务层 / FastAPI API== — Agent 只是其中一层，不是全部。
> - ==Vue 3 + Vite 前端承接展示与交互== — 分析结果要能被人看懂、能点。
> - ==LangChain Agent 与 LangGraph 流程配合== — 组件与编排各归各层。

> [!note] 大白话
>
> - **数据权限**：同一个问题，不同角色能看到的数据范围不一样。

> [!info] 导航与来源
> - 原始讲义：[[第 59 章｜项目六：企业级 AI 数据分析 Multi-Agent|打开原始讲义]]
> - [[第 58 章｜Multi-Agent 协作模式：串行、并行、交接与层级协作|上一章｜第 58 章]]
> - [[第 60 章｜企业级 AI Agent 整体架构|下一章｜第 60 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、最终要实现什么？]]
- [[#二、整体技术架构]]
- [[#三、项目目录结构]]
- [[#四、后端初始化]]
- [[#五、定义请求和响应 Schema]]
- [[#六、用户身份和数据权限]]
- [[#七、数据仓储层]]
- [[#八、指标计算服务]]
- [[#九、LangChain Agent 与 LangGraph 工作流]]
- [[#十、业务分析服务]]
- [[#十一、FastAPI API 层]]
- [[#十二、前端初始化：Vue 3 + Vite]]
- [[#十三、定义前端类型与 API 请求]]
- [[#十四、Vue 组件实现]]

**代码：  
**[chapter59-enterprise-ai-data-analysis-multi-agent.zip]()

**技术栈：** Vue 3 + Vite + TypeScript + ECharts + FastAPI + LangChain + LangGraph + DeepAgents + uv

**项目定位：** 面向总部、分公司、部门和不同岗位的企业经营数据分析系统。

**本章目标：** 构建一个真正具有前后端交互的 AI 数据分析工作台。用户通过自然语言提出分析需求，后端执行权限校验、数据查询、指标计算和 Agent 分析，前端展示经营指标、销售趋势图、数据表格及分析报告。

本项目采用分层架构，不将所有代码放在一个 `main.py` 中。为了方便教学，第一版使用模拟数据，但保留数据仓储接口，后续可以替换成 PostgreSQL。

---

## 一、最终要实现什么？
### 1.1 页面功能


<img src="https://cdn.nlark.com/yuque/0/2026/png/207857/1793072008151-ca439aa9-dbac-465e-b6ad-600936667e79.png" width="606" height="407" title="" crop="0,0,1,1" id="u07eeb1a6" class="ne-image">



最终页面包含：

+ 自然语言分析输入框。
+ 演示用户切换，用于验证不同岗位的数据权限。
+ 销售额、订单量、平均订单金额指标卡片。
+ ECharts 销售趋势折线图。
+ 数据明细表格。
+ AI 分析报告。
+ 加载状态、错误提示和数据范围说明。

### 1.2 典型使用场景
用户输入：

==分析华东分公司 2028年 1 月到 3 月的销售表现，找出变化趋势并给出建议。==

系统完成以下流程：

1. 获取当前已认证的用户身份。
2. 根据用户所属组织和岗位确定数据权限。
3. 解析用户要求的时间范围和分析意图。
4. 从数据仓储获取授权范围内的销售记录。
5. 计算销售额、订单量和平均订单金额。
6. 使用 LangGraph 编排数据准备、指标分析和报告生成。
7. 使用 LangChain Agent 分析真实查询结果。
8. 返回结构化 JSON。
9. Vue 前端渲染图表、表格和分析报告。

**核心原则：模型负责理解和分析，业务代码负责权限、查询和精确计算。**

---

## 二、整体技术架构
```markdown
Vue 3 + Vite + TypeScript
           |
           | HTTP / JSON
           v
  FastAPI API 层
           |
           v
      应用服务层
           |
           +-------------------+
           |                   |
           v                   v
  身份与权限服务          数据分析服务
           |                   |
           v                   v
  数据权限上下文          LangGraph 工作流
                               |
                    +----------+----------+
                    |          |          |
                    v          v          v
                 数据准备    指标分析    报告生成
                               |
                               v
                      LangChain create_agent
                               |
                               v
                        模型服务 / DeepSeek
                               |
                               v
                       数据仓储 / PostgreSQL
```

技术职责如下：

| 技术 | 主要职责 |
| --- | --- |
| Vue 3 | 页面和组件状态管理 |
| Vite | 前端开发服务器和构建 |
| TypeScript | 前端类型检查 |
| ECharts | 数据可视化 |
| FastAPI | REST API、请求校验和响应 |
| LangChain | 创建专业 Agent |
| LangGraph | 工作流节点、状态和执行顺序 |
| DeepAgents | 后续复杂研究、文件和子任务处理的扩展选项 |
| 数据仓储 | 统一管理数据读取 |
| 权限服务 | 组织、部门、岗位和数据范围校验 |


本项目默认的可运行路径采用 LangChain + LangGraph。DeepAgents 在第十一节单独介绍扩展方式，避免为了使用更多框架而让简单的数据分析流程变得复杂。

---

## 三、项目目录结构
==建议将前后端放在同一个仓库中，分别维护依赖和构建流程。==

```markdown
chapter59-data-analysis-agent/
├── backend/
│   ├── .env
│   ├── .env.example
│   ├── .python-version
│   ├── pyproject.toml
│   ├── uv.lock
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── core/
│   │   │   ├── __init__.py
│   │   │   └── config.py
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   ├── deps.py
│   │   │   └── routes/
│   │   │       ├── __init__.py
│   │   │       ├── auth.py
│   │   │       └── analysis.py
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   └── analysis.py
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   └── user.py
│   │   ├── security/
│   │   │   ├── __init__.py
│   │   │   └── permissions.py
│   │   ├── repositories/
│   │   │   ├── __init__.py
│   │   │   └── sales_repository.py
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── analysis_service.py
│   │   │   └── metrics_service.py
│   │   └── agents/
│   │       ├── __init__.py
│   │       ├── insight_agent.py
│   │       └── workflow.py
│   └── tests/
│       ├── test_permissions.py
│       └── test_analysis_api.py
│
└── frontend/
    ├── .env.development
    ├── package.json
    ├── vite.config.ts
    ├── tsconfig.json
    ├── index.html
    └── src/
        ├── main.ts
        ├── App.vue
        ├── style.css
        ├── types/
        │   └── analysis.ts
        ├── api/
        │   └── analysis.ts
        └── components/
            ├── UserSwitcher.vue
            ├── AnalysisForm.vue
            ├── MetricCards.vue
            ├── SalesTrendChart.vue
            ├── SalesTable.vue
            └── AnalysisReport.vue
```

这个目录结构有几个重要特点：

+ `api` 只处理 HTTP 请求和响应。
+ `services` 负责业务流程。
+ `repositories` 负责数据访问。
+ `security` 负责权限策略。
+ `agents` 负责 Agent 和 LangGraph 编排。
+ `schemas` 负责输入输出的数据结构。
+ `components` 负责前端可复用的 UI 组件。

后续接入数据库、Redis、身份认证、审计日志时，不需要把所有逻辑重新塞进一个文件。

---

## 四、后端初始化
### 4.1 创建 Python 项目
进入项目根目录：

```bash
mkdir chapter59-data-analysis-agent
cd chapter59-data-analysis-agent

mkdir backend
cd backend

uv init --python 3.12
uv python pin 3.12
```

安装依赖：

```bash
uv add fastapi "uvicorn[standard]" \
       "langchain>=1.0,<2.0" \
       "langchain-openai>=1.0,<2.0" \
       "langgraph>=1.0,<2.0" \
       "deepagents>=0.3,<1.0" \
       "pydantic-settings>=2.0" \
       "python-dotenv>=1.0"
```

测试依赖：

```bash
uv add --dev pytest httpx
```

这些依赖使用兼容主版本范围。实际安装版本由 `uv.lock` 锁定。正式交付时，应在目标环境运行测试，并检查官方文档中对应版本的 API。

### 4.2 配置环境变量
创建 `backend/.env.example`：

```markdown
APP_NAME=Enterprise AI Data Analysis
APP_ENV=development
API_PREFIX=/api/v1

OPENAI_API_KEY=your_api_key
OPENAI_BASE_URL=https://api.deepseek.com
OPENAI_MODEL=deepseek-chat

CORS_ORIGINS=["http://localhost:5173"]
```

复制为 `.env`，并填入自己的 API Key。

```text
cp .env.example .env
```

创建 `.gitignore`：

```bash
.venv/
.env
__pycache__/
*.py[cod]
.pytest_cache/
```

不要将真实密钥提交到 Git。

### 4.3 配置文件
`backend/app/core/config.py`

```python
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Enterprise AI Data Analysis"
    app_env: str = "development"
    api_prefix: str = "/api/v1"

    openai_api_key: str
    openai_base_url: str = "https://api.deepseek.com"
    openai_model: str = "deepseek-chat"

    cors_origins: list[str] = ["http://localhost:5173"]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
```

这里使用 `pydantic-settings` 读取环境变量，避免在 Agent、API 路由和业务服务中反复读取 `.env`。

---

## 五、定义请求和响应 Schema
`backend/app/schemas/analysis.py`

```python
from typing import Literal

from pydantic import BaseModel, Field


class AnalysisRequest(BaseModel):
    question: str = Field(
        min_length=2,
        max_length=2000,
        description="用户自然语言分析需求",
    )


class MetricItem(BaseModel):
    name: str
    value: float
    unit: str


class SalesRow(BaseModel):
    branch: str
    department: str
    employee_id: str
    month: str
    sales: float
    orders: int


class ChartSeries(BaseModel):
    name: str
    data: list[float]


class ChartData(BaseModel):
    type: Literal["line"] = "line"
    title: str
    x_axis: list[str]
    series: list[ChartSeries]


class AnalysisResponse(BaseModel):
    question: str
    scope_description: str
    metrics: list[MetricItem]
    chart: ChartData
    rows: list[SalesRow]
    report: str
    workflow: list[str]
```

这个 Schema 是前后端的共同契约。

后端负责生成合法数据，前端根据字段渲染页面。不要只返回一段自然语言，然后让前端再去猜测销售额、月份和图表数据。

---

## 六、用户身份和数据权限
### 6.1 用户模型
`backend/app/models/user.py`

```python
from typing import Literal

from pydantic import BaseModel


Role = Literal[
"hq_manager",
"branch_manager",
"department_manager",
"employee",
]


class CurrentUser(BaseModel):
    user_id: str
    role: Role
    branch: str | None = None
    department: str | None = None
    employee_id: str | None = None
```

### 6.2 权限服务
`backend/app/security/permissions.py`

```python
from app.models.user import CurrentUser


def can_access_row(user: CurrentUser, row: dict) -> bool:
    """
    检查用户是否可以访问指定记录。

    此示例使用简单的 RBAC + 数据范围规则。
    实际企业系统应根据真实组织关系和权限策略实现。
    """

    if user.role == "hq_manager":
        return True

    if user.role == "branch_manager":
        return row["branch"] == user.branch

    if user.role == "department_manager":
        return (
            row["branch"] == user.branch
            and row["department"] == user.department
        )

    if user.role == "employee":
        return (
            row["branch"] == user.branch
            and row["department"] == user.department
            and row["employee_id"] == user.employee_id
        )

    return False


def filter_authorized_rows(
    user: CurrentUser,
    rows: list[dict],
) -> list[dict]:
    return [
        row for row in rows
        if can_access_row(user, row)
    ]


def get_scope_description(user: CurrentUser) -> str:
    if user.role == "hq_manager":
        return "总部授权范围内的全部分公司数据"

    if user.role == "branch_manager":
        return f"{user.branch} 分公司数据"

    if user.role == "department_manager":
        return f"{user.branch} 分公司 / {user.department} 部门数据"

    return f"{user.branch} 分公司 / {user.department} 部门 / 个人负责数据"
```

这里需要区分两个概念：

+ **角色权限**：用户可以执行哪些操作。
+ **数据范围权限**：用户可以访问哪些记录。

企业系统通常需要同时校验这两类权限。

### 6.3 本地演示用户
`backend/app/api/deps.py`

```python
from fastapi import Header, HTTPException

from app.models.user import CurrentUser


DEMO_USERS = {
    "hq_manager": CurrentUser(
        user_id="hq_manager",
        role="hq_manager",
    ),
    "east_manager": CurrentUser(
        user_id="east_manager",
        role="branch_manager",
        branch="east",
    ),
    "east_sales_manager": CurrentUser(
        user_id="east_sales_manager",
        role="department_manager",
        branch="east",
        department="sales",
    ),
    "employee_001": CurrentUser(
        user_id="employee_001",
        role="employee",
        branch="east",
        department="sales",
        employee_id="employee_001",
    ),
}


async def get_current_user(
    x_demo_user: str = Header(
        default="employee_001",
        alias="X-Demo-User",
    ),
) -> CurrentUser:
    """
    本地演示身份解析。

    生产环境必须替换成 JWT / SSO 等真实认证方式，
    不能相信客户端任意传入的用户 ID。
    """

    user = DEMO_USERS.get(x_demo_user)

    if not user:
        raise HTTPException(
            status_code=401,
            detail="演示用户不存在",
        )

    return user
```

**重要：**`**X-Demo-User**`** 只用于本地教学。** 它不是安全认证机制。生产环境必须从经过验证的 JWT、SSO 会话或服务端身份上下文中获取当前用户，不能让浏览器通过修改请求头冒充总部管理员。

---

## 七、数据仓储层
### 7.1 模拟数据仓储
`backend/app/repositories/sales_repository.py`

```python
from app.models.user import CurrentUser
from app.security.permissions import filter_authorized_rows


SALES_DATA = [
    {
        "branch": "east",
        "department": "sales",
        "employee_id": "employee_001",
        "month": "2026-01",
        "sales": 120000,
        "orders": 120,
    },
    {
        "branch": "east",
        "department": "sales",
        "employee_id": "employee_001",
        "month": "2026-02",
        "sales": 110000,
        "orders": 112,
    },
    {
        "branch": "east",
        "department": "sales",
        "employee_id": "employee_001",
        "month": "2026-03",
        "sales": 90000,
        "orders": 96,
    },
    {
        "branch": "east",
        "department": "sales",
        "employee_id": "employee_002",
        "month": "2026-01",
        "sales": 80000,
        "orders": 80,
    },
    {
        "branch": "east",
        "department": "sales",
        "employee_id": "employee_002",
        "month": "2026-02",
        "sales": 85000,
        "orders": 84,
    },
    {
        "branch": "east",
        "department": "sales",
        "employee_id": "employee_002",
        "month": "2026-03",
        "sales": 88000,
        "orders": 87,
    },
    {
        "branch": "south",
        "department": "sales",
        "employee_id": "employee_003",
        "month": "2026-01",
        "sales": 160000,
        "orders": 160,
    },
    {
        "branch": "south",
        "department": "sales",
        "employee_id": "employee_003",
        "month": "2026-02",
        "sales": 170000,
        "orders": 172,
    },
    {
        "branch": "south",
        "department": "sales",
        "employee_id": "employee_003",
        "month": "2026-03",
        "sales": 180000,
        "orders": 180,
    },
]


class SalesRepository:
    def get_authorized_sales(
        self,
        user: CurrentUser,
    ) -> list[dict]:
        return filter_authorized_rows(
            user,
            SALES_DATA,
        )
```

### 7.2 为什么数据仓储需要单独分层？
今天我们使用内存中的列表。

明天可能改成 PostgreSQL。

后天可能接入企业数据仓库、指标平台或者只读查询服务。

如果 Agent 直接操作数据库连接，业务代码就会和具体的数据源耦合。

通过 `SalesRepository`，业务服务只需要调用：

```text
rows = repository.get_authorized_sales(user)
```

未来可以创建 `PostgresSalesRepository` 实现相同的接口，而不需要重写前端和全部 Agent 代码。

需要注意：生产环境不能简单地把整个数据库表查询到内存中再过滤。应该将组织权限转换成数据库查询条件，在数据库层完成数据范围限制，并为敏感字段增加必要的授权策略。

---

## 八、指标计算服务
`backend/app/services/metrics_service.py`

```python
from collections import defaultdict


def calculate_metrics(rows: list[dict]) -> list[dict]:
    total_sales = sum(row["sales"] for row in rows)
    total_orders = sum(row["orders"] for row in rows)

    average_order_value = (
        total_sales / total_orders
        if total_orders
        else 0
    )

    return [
        {
            "name": "销售总额",
            "value": round(total_sales, 2),
            "unit": "元",
        },
        {
            "name": "订单总量",
            "value": total_orders,
            "unit": "单",
        },
        {
            "name": "平均订单金额",
            "value": round(average_order_value, 2),
            "unit": "元/单",
        },
    ]


def build_sales_chart(rows: list[dict]) -> dict:
    sales_by_month: dict[str, float] = defaultdict(float)

    for row in rows:
        sales_by_month[row["month"]] += row["sales"]

    months = sorted(sales_by_month.keys())

    return {
        "type": "line",
        "title": "月度销售额趋势",
        "x_axis": months,
        "series": [
            {
                "name": "销售额",
                "data": [
                    sales_by_month[month]
                    for month in months
                ],
            }
        ],
    }
```

这里的指标计算由确定性的 Python 代码完成，而不是让模型心算。

例如：

+ 销售总额是授权数据的销售额求和。
+ 订单总量是授权数据的订单量求和。
+ 平均订单金额是销售总额除以订单总量。

如果企业有统一的财务指标口径，应将公式集中到指标服务中，并明确退货、退款、税额、取消订单等业务规则。

---

## 九、LangChain Agent 与 LangGraph 工作流
这一层负责组织 AI 分析流程。

我们不手写 Agent 循环，而是直接使用 LangChain 的 `create_agent()` 创建专业 Agent，并使用 LangGraph `StateGraph` 编排数据准备和报告生成。

### 9.1 创建专业 Agent
`backend/app/agents/insight_agent.py`

```python
from langchain.agents import create_agent
from langchain_openai import ChatOpenAI

from app.core.config import get_settings


def create_insight_agent():
    settings = get_settings()

    model = ChatOpenAI(
        model=settings.openai_model,
        api_key=settings.openai_api_key,
        base_url=settings.openai_base_url,
        temperature=0.1,
    )

    return create_agent(
        model=model,
        tools=[],
        system_prompt="""
你是一名企业经营数据分析顾问。

你的任务是根据已查询的数据、计算完成的指标和用户问题，
输出有依据的经营分析报告。

必须遵守：
1. 只使用输入中实际提供的数据。
2. 不得编造销售额、订单量或历史数据。
3. 区分数据事实、推测和待验证假设。
4. 如果只有少量指标，不要直接断言销售变化的原因。
5. 给出可以执行的下一步分析建议。
6. 使用中文回答。
""",
    )
```

这里使用 `create_agent()` 创建真正的 LangChain Agent。

==当前 Agent 不需要工具调用，因为数据查询和指标计算已经由受控的业务服务完成。后续如果要让 Agent 自主选择查询指标，可以为它提供带权限上下文的业务工具，但权限必须在工具执行层校验。==

### 9.2 定义 LangGraph 工作流
`backend/app/agents/workflow.py`

```python
from typing import TypedDict

from langgraph.graph import END, START, StateGraph

from app.agents.insight_agent import create_insight_agent
from app.services.metrics_service import (
build_sales_chart,
calculate_metrics,
)


class AnalysisState(TypedDict, total=False):
    question: str
    rows: list[dict]
    metrics: list[dict]
    chart: dict
    report: str
    workflow: list[str]


def prepare_data(state: AnalysisState) -> dict:
    rows = state["rows"]

    return {
        "metrics": calculate_metrics(rows),
        "chart": build_sales_chart(rows),
        "workflow": ["数据准备完成"],
    }


def generate_insight(state: AnalysisState) -> dict:
    agent = create_insight_agent()

    prompt = f"""
用户问题：
{state["question"]}

授权范围内的数据：
{state["rows"]}

计算后的指标：
{state["metrics"]}

请根据实际数据生成经营分析报告，包含：
1. 数据范围
2. 核心指标
3. 主要趋势
4. 待验证的业务假设
5. 后续建议

不要编造数据，也不要把相关性直接说成因果关系。
"""

    result = agent.invoke(
        {
            "messages": [
                {
                    "role": "user",
                    "content": prompt,
                }
            ]
        }
    )

    return {
        "report": str(result["messages"][-1].content),
        "workflow": [
            "数据准备完成",
            "指标计算完成",
            "AI 分析报告生成完成",
        ],
    }


def build_analysis_graph():
    builder = StateGraph(AnalysisState)

    builder.add_node("prepare_data", prepare_data)
    builder.add_node("generate_insight", generate_insight)

    builder.add_edge(START, "prepare_data")
    builder.add_edge("prepare_data", "generate_insight")
    builder.add_edge("generate_insight", END)

    return builder.compile()


analysis_graph = build_analysis_graph()
```

这个图的执行过程是：

```text
START
  ↓
prepare_data
  ↓
generate_insight
  ↓
END
```

LangGraph 负责执行图中的节点，状态在节点之间传递。

如果以后要增加独立的异常检测 Agent、财务分析 Agent 或人工审核节点，可以在这个工作流中扩展节点和边。

### 9.3 为什么没有让模型直接生成图表数值？
因为图表数据应来自真实数据查询和指标计算。

如果让模型自行生成折线图中的销售额，模型可能输出看似合理但实际不存在的数据。

本项目的分工是：

+ Python 指标服务负责精确计算。
+ LangChain Agent 负责分析和解释。
+ LangGraph 负责流程编排。
+ Vue + ECharts 负责图表展示。

这比直接让模型输出所有数字更容易测试和审计。

---

## 十、业务分析服务
`backend/app/services/analysis_service.py`

```python
from app.agents.workflow import analysis_graph
from app.core.config import get_settings
from app.models.user import CurrentUser
from app.repositories.sales_repository import SalesRepository
from app.schemas.analysis import AnalysisResponse
from app.security.permissions import get_scope_description


class AnalysisService:
    def __init__(self) -> None:
        self.repository = SalesRepository()

    def analyze(
        self,
        question: str,
        user: CurrentUser,
    ) -> AnalysisResponse:
        rows = self.repository.get_authorized_sales(user)

        # 当前版本使用教学数据。
        # 实际项目应从问题中解析时间、分公司、指标等过滤条件，
        # 并在数据库查询层执行过滤。
        result = analysis_graph.invoke(
            {
                "question": question,
                "rows": rows,
            }
        )

        return AnalysisResponse(
            question=question,
            scope_description=get_scope_description(user),
            metrics=result["metrics"],
            chart=result["chart"],
            rows=rows,
            report=result["report"],
            workflow=result["workflow"],
        )
```

本章第一版为了聚焦架构，默认使用当前用户授权范围内的全部示例数据。

**重要：用户输入中提到某个分公司，并不意味着系统自动完成了时间和组织筛选。** 生产版本需要先将用户的时间范围、组织范围和指标需求解析成结构化过滤条件，再与服务端权限范围取交集，最后由数据访问层执行查询。不能直接将模型生成的组织范围作为授权依据。

---

## 十一、FastAPI API 层
### 11.1 分析接口
`backend/app/api/routes/analysis.py`

```python
from fastapi import APIRouter, Depends

from app.api.deps import get_current_user
from app.models.user import CurrentUser
from app.schemas.analysis import AnalysisRequest, AnalysisResponse
from app.services.analysis_service import AnalysisService

router = APIRouter(prefix="/analysis", tags=["analysis"])

analysis_service = AnalysisService()


@router.post("", response_model=AnalysisResponse)
def analyze(
    request: AnalysisRequest,
    user: CurrentUser = Depends(get_current_user),
) -> AnalysisResponse:
    return analysis_service.analyze(
        question=request.question,
        user=user,
    )
```

### 11.2 演示用户接口
`backend/app/api/routes/auth.py`

```python
from fastapi import APIRouter

from app.api.deps import DEMO_USERS

router = APIRouter(prefix="/auth", tags=["auth"])


@router.get("/demo-users")
def get_demo_users() -> list[dict]:
    """
    仅用于教学环境展示可切换的演示身份。
    生产环境不能通过此接口提供身份切换能力。
    """

    return [
        {
            "user_id": user.user_id,
            "role": user.role,
            "branch": user.branch,
            "department": user.department,
        }
        for user in DEMO_USERS.values()
    ]
```

### 11.3 注册 FastAPI 路由
`backend/app/main.py`

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.analysis import router as analysis_router
from app.api.routes.auth import router as auth_router
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "X-Demo-User"],
)

app.include_router(
    auth_router,
    prefix=settings.api_prefix,
)

app.include_router(
    analysis_router,
    prefix=settings.api_prefix,
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "app": settings.app_name,
    }
```

启动后端：

```bash
cd backend
uv run uvicorn app.main:app --reload --port 8000
```

打开 API 文档：

[https://localhost:8000/docs](https://localhost:8000/docs)

本地开发实际地址是 `http://localhost:8000/docs`。

健康检查：

[http://localhost:8000/health](http://localhost:8000/health)

---

## 十二、前端初始化：Vue 3 + Vite
回到项目根目录：

```bash
cd ..
npm create vite@latest frontend -- --template vue-ts
cd frontend
npm install
npm install axios echarts
```

`axios` 用于调用 FastAPI，`echarts` 用于绘制销售趋势图。

### 12.1 配置 API 地址
`frontend/.env.development`

```http
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

==Vite 环境变量中以 `VITE_` 开头的变量会暴露给前端，因此不能在这里放 API Key、数据库密码或其他秘密信息。==

### 12.2 Vite 配置
`frontend/vite.config.ts`

```python
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
    plugins: [vue()],
    server: {
        port: 5173,
    },
})
```

---

## 十三、定义前端类型与 API 请求
### 13.1 类型定义
`frontend/src/types/analysis.ts`

```tsx
export interface MetricItem {
  name: string
  value: number
  unit: string
}

export interface SalesRow {
  branch: string
  department: string
  employee_id: string
  month: string
  sales: number
  orders: number
}

export interface ChartSeries {
  name: string
  data: number[]
}

export interface ChartData {
  type: 'line'
  title: string
  x_axis: string[]
  series: ChartSeries[]
}

export interface AnalysisResponse {
  question: string
  scope_description: string
  metrics: MetricItem[]
  chart: ChartData
  rows: SalesRow[]
  report: string
  workflow: string[]
}

export interface DemoUser {
  user_id: string
  role: string
  branch: string | null
  department: string | null
}
```

### 13.2 API 请求封装
`frontend/src/api/analysis.ts`

```tsx
import axios from 'axios'

import type {
  AnalysisResponse,
  DemoUser,
} from '../types/analysis'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 120_000,
})

export async function fetchDemoUsers(): Promise<DemoUser[]> {
  const response = await api.get<DemoUser[]>('/auth/demo-users')
  return response.data
}

export async function runAnalysis(
  question: string,
  demoUserId: string,
): Promise<AnalysisResponse> {
  const response = await api.post<AnalysisResponse>(
    '/analysis',
    { question },
    {
      headers: {
        // 仅为本地演示身份切换。
        // 生产环境应使用真实认证机制。
        'X-Demo-User': demoUserId,
      },
    },
  )

  return response.data
}
```

这层只负责 HTTP 通信，不在这里处理 Agent 编排和数据权限逻辑。

---

## 十四、Vue 组件实现
### 14.1 演示用户切换组件
`frontend/src/components/UserSwitcher.vue`

```vue
<script setup lang="ts">
  import type { DemoUser } from '../types/analysis'

  defineProps<{
    users: DemoUser[]
      modelValue: string
  }>()

    const emit = defineEmits<{
    'update:modelValue': [value: string]
  }>()
    </script>

<template>
  <label class="user-switcher">
    <span>演示身份</span>

    <select
      :value="modelValue"
      @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
      >
      <option
        v-for="user in users"
        :key="user.user_id"
        :value="user.user_id"
        >
        {{ user.user_id }} · {{ user.role }}
      </option>
    </select>
  </label>
</template>
```

### 14.2 自然语言分析输入组件
`frontend/src/components/AnalysisForm.vue`

```vue
<script setup lang="ts">
  import { ref } from 'vue'

  const emit = defineEmits<{
    submit: [question: string]
  }>()

    const question = ref(
      '分析 2026 年 1 月到 3 月的销售表现，找出变化趋势并给出建议。',
    )

  function submit() {
    const value = question.value.trim()

    if (!value) return

    emit('submit', value)
  }
</script>

<template>
  <section class="panel">
    <h2>经营数据分析</h2>

    <textarea
      v-model="question"
      rows="3"
      placeholder="例如：分析华东分公司最近三个月的销售表现"
      />

    <div class="form-actions">
      <button @click="submit">
        开始分析
      </button>
    </div>
  </section>
</template>
```

### 14.3 指标卡片
`frontend/src/components/MetricCards.vue`

```vue
<script setup lang="ts">
  import type { MetricItem } from '../types/analysis'

  defineProps<{
    metrics: MetricItem[]
  }>()

    function formatValue(value: number) {
      return new Intl.NumberFormat('zh-CN', {
        maximumFractionDigits: 2,
      }).format(value)
    }
</script>

<template>
  <section class="metric-grid">
    <article
      v-for="metric in metrics"
      :key="metric.name"
      class="metric-card"
      >
      <p>{{ metric.name }}</p>

      <strong>{{ formatValue(metric.value) }}</strong>

      <span>{{ metric.unit }}</span>
    </article>
  </section>
</template>
```

### 14.4 ECharts 销售趋势图
`frontend/src/components/SalesTrendChart.vue`

```vue
<script setup lang="ts">
  import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
  import * as echarts from 'echarts'

  import type { ChartData } from '../types/analysis'

  const props = defineProps<{
    chart: ChartData | null
  }>()

    const chartElement = ref<HTMLDivElement | null>(null)

  let chartInstance: echarts.ECharts | null = null

  function renderChart() {
    if (!chartElement.value || !props.chart) return

    if (!chartInstance) {
      chartInstance = echarts.init(chartElement.value)
    }

    chartInstance.setOption({
      title: {
        text: props.chart.title,
      },
      tooltip: {
        trigger: 'axis',
      },
      legend: {
        data: props.chart.series.map(item => item.name),
      },
      xAxis: {
        type: 'category',
        data: props.chart.x_axis,
      },
      yAxis: {
        type: 'value',
        name: '金额',
      },
      series: props.chart.series.map(item => ({
        name: item.name,
        type: 'line',
        smooth: true,
        data: item.data,
      })),
    })
  }

  function handleResize() {
    chartInstance?.resize()
  }

  onMounted(() => {
    renderChart()
    window.addEventListener('resize', handleResize)
  })

  watch(
    () => props.chart,
    () => renderChart(),
    { deep: true },
  )

  onBeforeUnmount(() => {
    window.removeEventListener('resize', handleResize)
    chartInstance?.dispose()
    chartInstance = null
  })
</script>

<template>
  <section class="panel">
    <h2>销售趋势</h2>

    <div
      v-if="chart"
      ref="chartElement"
      class="chart-container"
      />

    <p v-else class="muted">
      完成一次分析后显示图表
    </p>
  </section>
</template>
```

图表数值直接使用后端返回的结构化数据，不由前端或模型自行编造。

### 14.5 数据明细表格
`frontend/src/components/SalesTable.vue`

```vue
<script setup lang="ts">
  import type { SalesRow } from '../types/analysis'

  defineProps<{
    rows: SalesRow[]
  }>()
    </script>

<template>
  <section class="panel">
    <h2>数据明细</h2>

    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>分公司</th>
            <th>部门</th>
            <th>员工</th>
            <th>月份</th>
            <th>销售额</th>
            <th>订单量</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="(row, index) in rows" :key="`${row.employee_id}-${row.month}-${index}`">
            <td>{{ row.branch }}</td>
            <td>{{ row.department }}</td>
            <td>{{ row.employee_id }}</td>
            <td>{{ row.month }}</td>
            <td>{{ row.sales.toLocaleString('zh-CN') }}</td>
            <td>{{ row.orders }}</td>
          </tr>

          <tr v-if="rows.length === 0">
            <td colspan="6">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
```

### 14.6 AI 分析报告
`frontend/src/components/AnalysisReport.vue`

```vue
<script setup lang="ts">
  defineProps<{
    report: string
      workflow: string[]
    }>()
      </script>

<template>
  <section class="panel">
    <h2>AI 分析报告</h2>

    <ol class="workflow-list">
      <li
        v-for="(step, index) in workflow"
        :key="index"
        >
        {{ step }}
      </li>
    </ol>

    <pre class="report-content">{{ report || '完成分析后显示报告' }}</pre>
  </section>
</template>
```

这里使用 `pre` 将报告作为纯文本显示，避免将模型输出当作 HTML 直接执行。如果后续需要 Markdown 渲染，应使用可靠的 Markdown 渲染方案，并按需要清理不安全内容。

---

## 十五、组装主页面
`frontend/src/App.vue`

```vue
<script setup lang="ts">
  import { onMounted, ref } from 'vue'

  import {
    fetchDemoUsers,
    runAnalysis,
  } from './api/analysis'

  import AnalysisForm from './components/AnalysisForm.vue'
  import AnalysisReport from './components/AnalysisReport.vue'
  import MetricCards from './components/MetricCards.vue'
  import SalesTable from './components/SalesTable.vue'
  import SalesTrendChart from './components/SalesTrendChart.vue'
  import UserSwitcher from './components/UserSwitcher.vue'

  import type {
    AnalysisResponse,
      DemoUser,
      } from './types/analysis'

  const users = ref<DemoUser[]>([])
    const currentUserId = ref('employee_001')

  const result = ref<AnalysisResponse | null>(null)
  const loading = ref(false)
  const errorMessage = ref('')

  onMounted(async () => {
    try {
      users.value = await fetchDemoUsers()

      if (users.value.length > 0) {
        currentUserId.value = users.value[0].user_id
      }
    } catch {
      errorMessage.value = '无法连接后端，请确认 FastAPI 已启动。'
    }
  })

  async function handleAnalysis(question: string) {
    loading.value = true
    errorMessage.value = ''

    try {
      result.value = await runAnalysis(
        question,
        currentUserId.value,
      )
    } catch (error: any) {
      errorMessage.value =
        error?.response?.data?.detail
        ?? error?.message
        ?? '分析失败，请稍后重试。'
    } finally {
      loading.value = false
    }
  }
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-icon">AI</div>

        <div>
          <strong>DataPilot</strong>
          <span>企业智能分析</span>
        </div>
      </div>

      <nav>
        <a class="nav-item active">经营分析</a>
        <a class="nav-item">数据查询</a>
        <a class="nav-item">分析历史</a>
      </nav>

      <div class="sidebar-footer">
        LangChain · LangGraph
      </div>
    </aside>

    <main class="main-content">
      <header class="topbar">
        <div>
          <h1>企业 AI 数据分析平台</h1>
          <p>让经营数据分析更简单</p>
        </div>

        <UserSwitcher
          v-model="currentUserId"
          :users="users"
          />
      </header>

      <section class="welcome">
        <div>
          <p class="eyebrow">AI BUSINESS ANALYTICS</p>
          <h2>你好，今天想分析什么？</h2>
          <p>
            使用自然语言查询经营指标，查看数据趋势与分析建议。
          </p>
        </div>
      </section>

      <AnalysisForm @submit="handleAnalysis" />

      <div v-if="loading" class="loading-state">
        <span class="spinner" />
        <span>正在查询数据并生成分析报告，请稍候……</span>
      </div>

      <div v-if="errorMessage" class="error-message">
        {{ errorMessage }}
      </div>

      <template v-if="result">
        <div class="scope-notice">
          当前数据范围：{{ result.scope_description }}
        </div>

        <MetricCards :metrics="result.metrics" />

        <SalesTrendChart :chart="result.chart" />

        <SalesTable :rows="result.rows" />

        <AnalysisReport
          :report="result.report"
          :workflow="result.workflow"
          />
      </template>

      <footer class="page-footer">
        Enterprise AI Data Analysis · 教学演示版本
      </footer>
    </main>
  </div>
</template>
```

---

## 十六、页面样式
`frontend/src/style.css`

```css
:root {
  font-family:
    Inter,
    -apple-system,
    BlinkMacSystemFont,
    "Segoe UI",
    sans-serif;

  color: #172033;
  background: #f5f7fb;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
}

button,
textarea,
select {
  font: inherit;
}

button {
  cursor: pointer;
}

.app-shell {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 230px minmax(0, 1fr);
}

.sidebar {
  background: #17233d;
  color: #fff;
  padding: 28px 18px;
  display: flex;
  flex-direction: column;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 8px 34px;
}

.brand-icon {
  width: 42px;
  height: 42px;
  border-radius: 13px;
  display: grid;
  place-items: center;
  background: #4361ee;
  font-weight: 800;
}

.brand strong,
.brand span {
  display: block;
}

.brand span {
  margin-top: 4px;
  color: #b7c3dc;
  font-size: 12px;
}

.sidebar nav {
  display: grid;
  gap: 8px;
}

.nav-item {
  color: #cbd5e7;
  text-decoration: none;
  padding: 13px 14px;
  border-radius: 10px;
}

.nav-item.active {
  background: #2b3b60;
  color: #fff;
}

.sidebar-footer {
  margin-top: auto;
  color: #9cabc7;
  font-size: 12px;
  padding: 12px 8px;
}

.main-content {
  width: 100%;
  max-width: 1500px;
  margin: 0 auto;
  padding: 30px;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 28px;
}

.topbar h1 {
  margin: 0;
  font-size: 24px;
}

.topbar p {
  margin: 8px 0 0;
  color: #778198;
}

.user-switcher {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #58647a;
  font-size: 13px;
}

.user-switcher select {
  max-width: 250px;
  border: 1px solid #dfe4ed;
  border-radius: 9px;
  background: #fff;
  padding: 10px;
}

.welcome {
  background: linear-gradient(120deg, #e9efff, #f5f2ff);
  border: 1px solid #e2e8ff;
  border-radius: 18px;
  padding: 28px;
  margin-bottom: 20px;
}

.eyebrow {
  color: #4d64cf;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.4px;
}

.welcome h2 {
  margin: 10px 0;
  font-size: 26px;
}

.welcome p:last-child {
  color: #66728a;
}

.panel {
  background: #fff;
  border: 1px solid #e8ebf2;
  border-radius: 15px;
  padding: 22px;
  margin-bottom: 20px;
  box-shadow: 0 4px 16px rgb(23 35 61 / 3%);
}

.panel h2 {
  font-size: 17px;
  margin: 0 0 18px;
}

textarea {
  width: 100%;
  resize: vertical;
  border: 1px solid #dfe4ed;
  border-radius: 10px;
  padding: 14px;
  line-height: 1.6;
  outline: none;
}

textarea:focus {
  border-color: #637af0;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
}

.form-actions button {
  background: #4059df;
  color: #fff;
  border: 0;
  border-radius: 9px;
  padding: 11px 22px;
}

.form-actions button:hover {
  background: #3048c5;
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.metric-card {
  background: #fff;
  border: 1px solid #e8ebf2;
  border-radius: 14px;
  padding: 22px;
}

.metric-card p {
  margin: 0 0 12px;
  color: #7a8497;
  font-size: 13px;
}

.metric-card strong {
  display: block;
  font-size: 27px;
  overflow-wrap: anywhere;
}

.metric-card span {
  display: block;
  margin-top: 8px;
  color: #8a93a5;
  font-size: 12px;
}

.chart-container {
  height: 320px;
  width: 100%;
}

.table-wrapper {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  white-space: nowrap;
}

th,
td {
  padding: 13px 12px;
  border-bottom: 1px solid #edf0f5;
  text-align: left;
  font-size: 13px;
}

th {
  color: #707b91;
  background: #f8f9fc;
  font-weight: 600;
}

td {
  color: #344057;
}

.workflow-list {
  color: #68758c;
  font-size: 13px;
  line-height: 1.8;
}

.report-content {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-family: inherit;
  line-height: 1.85;
  color: #344057;
}

.scope-notice {
  margin: 18px 0;
  background: #eef5ff;
  border: 1px solid #dce8ff;
  border-radius: 9px;
  padding: 12px 15px;
  color: #39528b;
  font-size: 13px;
}

.loading-state {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #53617a;
  padding: 20px 0;
}

.spinner {
  width: 18px;
  height: 18px;
  border: 2px solid #dce3ff;
  border-top-color: #4059df;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.error-message {
  color: #b42318;
  background: #fff0ef;
  padding: 13px 16px;
  border-radius: 10px;
  margin: 18px 0;
}

.muted {
  color: #8791a4;
}

.page-footer {
  text-align: center;
  color: #939bad;
  font-size: 12px;
  padding: 20px 0;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 900px) {
  .app-shell {
    grid-template-columns: 1fr;
  }

  .sidebar {
    display: none;
  }

  .main-content {
    padding: 18px;
  }

  .metric-grid {
    grid-template-columns: 1fr;
  }

  .topbar {
    align-items: flex-start;
    flex-direction: column;
  }
}
```

### 16.1 前端入口
`frontend/src/main.ts`

```python
import { createApp } from 'vue'

import App from './App.vue'
import './style.css'

createApp(App).mount('#app')
```

---

## 十七、启动整个项目
确保后端和前端分别运行在两个终端。

### 17.1 启动后端
终端一：

```bash
cd chapter59-data-analysis-agent/backend

uv run uvicorn app.main:app --reload --port 8000
```

确认健康检查：

```bash
curl http://localhost:8000/health
```

确认演示用户接口：

```bash
curl http://localhost:8000/api/v1/auth/demo-users
```

### 17.2 启动前端
终端二：

```bash
cd chapter59-data-analysis-agent/frontend

npm install
npm run dev
```

访问：

<text color="default" weight="medium">[http://localhost:5173](http://localhost:5173/)</text>

页面加载后，选择演示用户，输入分析需求，点击“开始分析”。

成功后，页面会显示指标卡片、销售趋势图、数据表格和 AI 分析报告。

### 17.3 如果启动失败，优先检查这些地方
| 问题 | 检查方向 |
| --- | --- |
| 后端提示 API Key 缺失 | 检查 `backend/.env`<br/> 和启动目录 |
| 前端无法请求后端 | 检查 Vite API 地址和 FastAPI CORS 配置 |
| 模型调用失败 | 检查 API Key、模型名称、服务地址和网络 |
| Agent 返回错误 | 检查实际锁定版本与官方 API 兼容性 |
| 图表不显示 | 检查接口返回的 `chart`<br/> 字段和浏览器控制台 |
| 权限结果不符合预期 | 检查演示用户身份和权限过滤逻辑 |


---

## 十八、权限自动化测试
==企业数据分析项目必须测试越权场景，不能只验证正常查询。==

`backend/tests/test_permissions.py`

```python
from app.models.user import CurrentUser
from app.security.permissions import filter_authorized_rows


def test_branch_manager_cannot_access_other_branch():
    user = CurrentUser(
        user_id="east_manager",
        role="branch_manager",
        branch="east",
    )

    rows = [
        {
            "branch": "east",
            "department": "sales",
            "employee_id": "employee_001",
        },
        {
            "branch": "south",
            "department": "sales",
            "employee_id": "employee_003",
        },
    ]

    result = filter_authorized_rows(user, rows)

    assert len(result) == 1
    assert result[0]["branch"] == "east"


def test_employee_can_only_access_own_records():
    user = CurrentUser(
        user_id="employee_001",
        role="employee",
        branch="east",
        department="sales",
        employee_id="employee_001",
    )

    rows = [
        {
            "branch": "east",
            "department": "sales",
            "employee_id": "employee_001",
        },
        {
            "branch": "east",
            "department": "sales",
            "employee_id": "employee_002",
        },
    ]

    result = filter_authorized_rows(user, rows)

    assert len(result) == 1
    assert result[0]["employee_id"] == "employee_001"
```

运行测试：

```bash
cd backend
uv run pytest -q
```

这两个测试验证了基础数据范围规则。生产系统还应增加总部权限、未知角色拒绝、跨部门访问、敏感字段访问、导出权限和 SQL 查询范围等测试。

---

## 十九、后续如何替换成 PostgreSQL？
本章使用模拟数据仓储，是为了先把完整前后端交互跑通。

后续可以增加：

```text
backend/app/
├── db/
│   ├── session.py
│   └── models.py
├── repositories/
│   ├── sales_repository.py
│   └── postgres_sales_repository.py
└── services/
    └── metrics_service.py
```

安装依赖：

```bash
uv add sqlalchemy "psycopg[binary]"
```

建议遵循以下原则：

1. 通过环境变量配置数据库连接。
2. 使用 SQLAlchemy 管理数据库会话。
3. 查询前先从可信身份上下文获得授权范围。
4. 在 SQL 层应用组织范围过滤。
5. 使用参数化查询。
6. 对数据库账号设置只读权限。
7. 对敏感指标设置字段级权限。
8. 对耗时查询设置超时和结果数量上限。
9. 为关键查询记录审计日志。

==不要将未经验证的模型输出直接拼接到 SQL 中。自然语言转 SQL 也必须经过权限校验、语法检查、查询限制和只读执行策略。==

---

## 二十、DeepAgents 如何扩展本项目？
当前主工作流使用 LangChain `create_agent()` 和 LangGraph，适合执行相对明确的数据分析任务。

如果后续增加复杂的研究型任务，例如：

+ 读取多个经营分析文件。
+ 分析数十个指标并生成综合报告。
+ 拆分多个研究子任务。
+ 管理中间分析文件。
+ 对较长任务进行规划和委派。

可以考虑将其中的复杂分析节点替换为 DeepAgents。

示例：

```python
from deepagents import create_deep_agent

deep_analysis_agent = create_deep_agent(
    model=model,
    tools=[],
    system_prompt="""
你是企业经营研究 Agent。

请根据已经授权的数据与计算结果，
制定必要的分析步骤，完成多阶段研究，并输出结构化结论。

不得编造数据，不得突破现有数据授权范围。
""",
)
```

这段代码展示官方创建 API 的使用方式，并不代表已经将 DeepAgents 接入本项目的默认执行链路。若要替换实际节点，需要在 Agent 服务层配置模型、工具、状态输入和输出格式，并进行版本兼容性验证。

**不要为了使用 DeepAgents 而强行重构所有节点。** 简单的数据查询与确定性指标计算不需要额外引入复杂的规划层。

---

## 二十一、企业级生产版本的改造清单
当前版本是可运行的教学项目骨架，不应直接当作生产系统部署。

正式上线前至少需要完成：

| 模块 | 生产改造 |
| --- | --- |
| 认证 | 接入 JWT、SSO 或企业用户中心 |
| 授权 | 从服务端身份解析组织、部门、岗位和数据范围 |
| 数据库 | 接入 PostgreSQL 或企业数据仓库 |
| 数据查询 | 按授权范围在数据库层过滤 |
| 指标管理 | 统一指标定义、口径和数据血缘 |
| Agent | 超时、重试、调用限制、错误处理 |
| 模型 | 密钥保护、模型路由、成本预算 |
| 前端 | 登录状态、权限提示、请求取消和错误恢复 |
| 图表 | 只使用真实授权查询结果 |
| 审计 | 记录用户、查询范围、工具调用与结果状态 |
| 测试 | 权限测试、API 测试、指标准确性和 Agent 评估 |
| 部署 | Docker、CI/CD、HTTPS、日志和监控 |


尤其要注意：示例中的演示用户接口和 `X-Demo-User` 请求头仅用于教学，不能作为真实身份认证。生产系统也不能只靠 System Prompt 控制数据权限。

---

## 二十二、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

本章将原来集中在一个文件中的代码拆分成了真正的前后端分层结构。

后端负责认证、权限、数据访问、指标计算、Agent 创建和 LangGraph 编排；前端负责自然语言输入、数据展示、ECharts 可视化和交互状态。

==项目形成了以下核心链路：==

```markdown
Vue 3 页面
   ↓
FastAPI API
   ↓
身份与权限校验
   ↓
数据仓储
   ↓
指标计算
   ↓
LangGraph 工作流
   ↓
LangChain Agent
   ↓
结构化 JSON
   ↓
ECharts + 表格 + AI 分析报告
```

这套架构更适合后续继续演进成企业级数据分析 Agent：增加 PostgreSQL、统一权限服务、指标平台、调用审计和真实业务工具时，可以在现有分层上扩展，而不需要重写整个项目。

  


---

> [!success] 一句话带走
> ==企业级版本的核心增量是权限、分层与可交付界面，不是换个更大的模型。==

> [!quote] 关于本文档
> 由原始讲义 `第 59 章｜项目六：企业级 AI 数据分析 Multi-Agent.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
