---
title: "第 51 章｜项目四：Deep Research Agent"
chapter: "51"
source: "第 51 章｜项目四：Deep Research Agent.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - deepagents
  - 项目实战
  - deep-research
---

# 第 51 章｜项目四：Deep Research Agent

> [!tip] 设计理念版（新增）
> [[第 51 章｜设计理念｜Deep Research Agent]] — 只讲「为什么这样设计、不这样会怎样、什么时候不该用」；本页仍是讲义全文，未改动。

> [!abstract] 本章重点
>
> - ==核心链路：拆题 → 检索 → 读源 → 写报告 → 落盘== — 每一步的产物都写进 Workspace，不靠上下文硬扛。
> - ==Workspace 与 Source 管理是项目骨架== — 报告、原始资料、引用分开存，才谈得上可复核。
> - ==Planning + Sub-Agent + Context 管理在这章合体== — 项目四是整个 DeepAgents 阶段的总验收。
> - ==结果要能追溯到来源== — 研究报告没出处，就只是一段流畅的猜测。

> [!note] 大白话
>
> - **Deep Research**：让 Agent 自己查资料、读资料，最后写出一份带引用的长报告。

> [!info] 导航与来源
> - 原始讲义：[[第 51 章｜项目四：Deep Research Agent|打开原始讲义]]
> - [[第 50 章｜DeepAgents Context 管理|上一章｜第 50 章]]
> - [[第 52 章｜MCP 到底解决什么问题|下一章｜第 52 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#项目四：Deep Research Agent]]
- [[#二、本章最终效果]]
- [[#三、项目一句话介绍]]
- [[#四、项目整体架构]]
- [[#五、项目核心链路]]
- [[#六、本章学习目标]]
- [[#七、本章项目结构]]
- [[#八、创建目录和文件]]
- [[#九、定义项目 Schema]]
- [[#十、实现 Workspace]]
- [[#十一、实现 Source 管理]]
- [[#十二、实现工具层]]
- [[#十三、实现 Planner]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

前面我们已经完成 DeepAgents 阶段的基础能力：

```text
第 46 章｜为什么需要 DeepAgents
第 47 章｜DeepAgents 核心架构
第 48 章｜DeepAgents Planning
第 49 章｜DeepAgents Sub-Agent
第 50 章｜DeepAgents Context 管理
```

这一章是项目整合章。

也就是完成：

## 项目四：Deep Research Agent
DeepAgents 官方文档把 deep agent 定位成一种适合复杂、多步骤任务的 agent harness，内置 planning、filesystem、subagent-spawning 和 long-term memory 等能力，并使用 LangGraph runtime 支持 durable execution、streaming 和 human-in-the-loop。这个项目就是把这些能力落到一个“深度研究助手”场景里。

---

## 二、本章最终效果
用户输入一个研究主题：

```text
帮我调研 2026 年企业级 AI Agent 平台的发展趋势，
重点分析产品能力、技术架构、目标用户、商业模式和落地风险。
```

系统会自动完成：

```text
1. 创建研究任务
2. 生成 Research Plan
3. 拆分研究步骤
4. 调用企业知识库检索内部资料
5. 模拟外部资料搜索
6. Research Sub-Agent 整理研究笔记
7. Analysis Sub-Agent 做结构化分析
8. Writer Sub-Agent 生成报告草稿
9. Reviewer Sub-Agent 审查报告
10. Context Manager 控制上下文
11. Workspace 保存中间文件
12. 输出 final_report.md
13. 返回 sources、trace、files、final_answer
```

---

## 三、项目一句话介绍
可以这样说：

```text
Deep Research Agent 是一个面向复杂研究任务的深度智能体系统，支持用户输入研究主题后，自动进行任务规划、资料检索、子 Agent 分工、上下文管理、报告生成和结果审查，最终输出带来源、带过程、可追踪的结构化研究报告。
```

面试里可以说得更项目化：

```text
我做过一个 Deep Research Agent 项目，主要解决复杂调研任务中资料来源多、上下文长、步骤容易遗漏、输出不可追踪的问题。系统基于 DeepAgents 思路设计，主 Agent 负责 Planning 和 Orchestration，Research、Analysis、Writer、Reviewer 等 Sub-Agent 分别处理资料收集、结构化分析、报告写作和质量审查。中间资料通过 Workspace 文件系统保存，通过 Context Manager 做上下文预算、摘要压缩和文件指针管理，最终输出带 sources、trace 和 review notes 的研究报告。
```

---

## 四、项目整体架构
```text
User Research Topic
        ↓
FastAPI Router
        ↓
DeepResearchAgentService
        ↓
Research Planner
        ↓
Main Orchestrator
        ↓
┌─────────────────────────────────────────────┐
│                Sub-Agents                    │
│  Research Agent  -> 收集资料 / 研究笔记        │
│  Analysis Agent  -> 结构化分析 / 风险判断      │
│  Writer Agent    -> 报告草稿                  │
│  Reviewer Agent  -> 审查和修改建议            │
└─────────────────────────────────────────────┘
        ↓
Context Manager + Workspace
        ↓
Final Research Report
        ↓
sources + files + trace + review
```

---

## 五、项目核心链路

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

```text
用户输入研究主题
 ↓
创建 task_id / thread_id
 ↓
生成 ResearchPlan
 ↓
Research Sub-Agent 收集资料
 ↓
资料写入 /research_notes.md
 ↓
Analysis Sub-Agent 分析
 ↓
分析写入 /analysis_notes.md
 ↓
Writer Sub-Agent 写草稿
 ↓
草稿写入 /draft_report.md
 ↓
Reviewer Sub-Agent 审查
 ↓
审查写入 /review_notes.md
 ↓
Context Manager 构建最终上下文
 ↓
生成 /final_report.md
 ↓
返回报告、来源、文件、Trace
```

---

## 六、本章学习目标
学完这一章以后，学员需要掌握：

```bash
1. 如何把 DeepAgents 阶段能力整合成项目
2. Deep Research Agent 的架构怎么设计
3. 主 Agent 和 Sub-Agent 怎么协作
4. Research Plan 怎么设计
5. 研究资料 Source 怎么建模
6. Workspace 文件怎么组织
7. Context 管理怎么接入研究任务
8. 研究报告怎么生成
9. Review 流程怎么设计
10. FastAPI 接口怎么封装
11. 生产环境如何接真实搜索、RAG 和 DeepAgents
12. 简历里怎么包装 Deep Research Agent
13. 面试中怎么讲项目难点和亮点
```

---

## 七、本章项目结构
新增目录：

```text
ai-agent-course/
├── app/
│   ├── deep_research_agent/
│   │   ├── __init__.py
│   │   ├── schemas.py
│   │   ├── workspace.py
│   │   ├── sources.py
│   │   ├── tools.py
│   │   ├── planner.py
│   │   ├── subagents.py
│   │   ├── context.py
│   │   ├── report.py
│   │   ├── service.py
│   │   ├── demo_01_create_plan.py
│   │   ├── demo_02_research_sources.py
│   │   ├── demo_03_subagents.py
│   │   ├── demo_04_context_pack.py
│   │   ├── demo_05_report_generation.py
│   │   ├── demo_06_full_research_flow.py
│   │   └── demo_07_failure_case.py
│   │
│   ├── api/
│   │   └── v1/
│   │       └── deep_research_agent.py
│
├── data/
│   └── deep_research_workspace/
│
├── scripts/
│   ├── test_deep51_01_create_plan.py
│   ├── test_deep51_02_research_sources.py
│   ├── test_deep51_03_subagents.py
│   ├── test_deep51_04_context_pack.py
│   ├── test_deep51_05_report_generation.py
│   ├── test_deep51_06_full_research_flow.py
│   └── test_deep51_07_failure_case.py
```

---

## 八、创建目录和文件
执行：

```bash
mkdir -p app/deep_research_agent
mkdir -p data/deep_research_workspace

touch app/deep_research_agent/__init__.py
touch app/deep_research_agent/schemas.py
touch app/deep_research_agent/workspace.py
touch app/deep_research_agent/sources.py
touch app/deep_research_agent/tools.py
touch app/deep_research_agent/planner.py
touch app/deep_research_agent/subagents.py
touch app/deep_research_agent/context.py
touch app/deep_research_agent/report.py
touch app/deep_research_agent/service.py
touch app/deep_research_agent/demo_01_create_plan.py
touch app/deep_research_agent/demo_02_research_sources.py
touch app/deep_research_agent/demo_03_subagents.py
touch app/deep_research_agent/demo_04_context_pack.py
touch app/deep_research_agent/demo_05_report_generation.py
touch app/deep_research_agent/demo_06_full_research_flow.py
touch app/deep_research_agent/demo_07_failure_case.py

touch app/api/v1/deep_research_agent.py

touch scripts/test_deep51_01_create_plan.py
touch scripts/test_deep51_02_research_sources.py
touch scripts/test_deep51_03_subagents.py
touch scripts/test_deep51_04_context_pack.py
touch scripts/test_deep51_05_report_generation.py
touch scripts/test_deep51_06_full_research_flow.py
touch scripts/test_deep51_07_failure_case.py
```

---

## 九、定义项目 Schema
打开：

```text
app/deep_research_agent/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class ResearchTaskStatus(str, Enum):
    CREATED = "created"
    PLANNING = "planning"
    RESEARCHING = "researching"
    ANALYZING = "analyzing"
    WRITING = "writing"
    REVIEWING = "reviewing"
    COMPLETED = "completed"
    FAILED = "failed"


class ResearchStepStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"
    SKIPPED = "skipped"


class ResearchSourceType(str, Enum):
    WEB = "web"
    ENTERPRISE_KB = "enterprise_kb"
    USER_FILE = "user_file"
    MEMORY = "memory"
    GENERATED = "generated"


class ResearchSubAgentRole(str, Enum):
    RESEARCHER = "researcher"
    ANALYST = "analyst"
    WRITER = "writer"
    REVIEWER = "reviewer"


@dataclass
class ResearchSource:
    source_id: str
    source_type: ResearchSourceType
    title: str
    content: str
    url: str | None = None
    file_path: str | None = None
    score: float = 0.0
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class ResearchPlanStep:
    step_id: str
    title: str
    description: str
    owner: ResearchSubAgentRole | None = None
    status: ResearchStepStatus = ResearchStepStatus.PENDING
    output_file: str | None = None
    result_summary: str | None = None
    error_message: str | None = None


@dataclass
class ResearchPlan:
    plan_id: str
    topic: str
    objective: str
    steps: list[ResearchPlanStep]
    dimensions: list[str] = field(default_factory=list)


@dataclass
class ResearchNote:
    note_id: str
    topic: str
    key_points: list[str]
    sources: list[ResearchSource]
    output_file: str | None = None


@dataclass
class AnalysisResult:
    analysis_id: str
    findings: list[str]
    risks: list[str]
    opportunities: list[str]
    recommendations: list[str]
    output_file: str | None = None


@dataclass
class ReviewResult:
    review_id: str
    passed: bool
    issues: list[str]
    suggestions: list[str]
    output_file: str | None = None


@dataclass
class DeepResearchRequest:
    topic: str
    objective: str = "输出一份结构化研究报告"
    tenant_id: str = "tenant_001"
    user_id: str = "anonymous"
    max_sources: int = 8
    include_enterprise_kb: bool = True
    include_web: bool = True


@dataclass
class DeepResearchResult:
    task_id: str
    thread_id: str
    status: ResearchTaskStatus
    topic: str
    plan: ResearchPlan
    final_answer: str
    sources: list[ResearchSource]
    files: list[str]
    trace: list[str]
    review: ReviewResult | None = None
    error_message: str | None = None
```

---

## 十、实现 Workspace
打开：

```text
app/deep_research_agent/workspace.py
```

写入：

```python
from pathlib import Path


class DeepResearchWorkspace:
    def __init__(
        self,
        root_dir: str = "data/deep_research_workspace",
    ):
        self.root_dir = Path(root_dir)
        self.root_dir.mkdir(
            parents=True,
            exist_ok=True,
        )

    def write_file(
        self,
        file_path: str,
        content: str,
    ) -> str:
        target = self.root_dir / file_path.lstrip("/")
        target.parent.mkdir(
            parents=True,
            exist_ok=True,
        )
        target.write_text(
            content,
            encoding="utf-8",
        )
        return str(target)

    def read_file(
        self,
        file_path: str,
    ) -> str:
        target = self.root_dir / file_path.lstrip("/")

        if not target.exists():
            raise FileNotFoundError(
                f"文件不存在：{target}"
            )

        return target.read_text(
            encoding="utf-8",
        )

    def list_files(self) -> list[str]:
        return [
            "/" + str(path.relative_to(self.root_dir))
            for path in self.root_dir.rglob("*")
            if path.is_file()
        ]

    def clear(self) -> None:
        for path in self.root_dir.rglob("*"):
            if path.is_file():
                path.unlink()
```

---

## 十一、实现 Source 管理
打开：

```text
app/deep_research_agent/sources.py
```

写入：

```python
import uuid

from app.deep_research_agent.schemas import (
    ResearchSource,
    ResearchSourceType,
)


class ResearchSourceFactory:
    def create_web_source(
        self,
        title: str,
        content: str,
        url: str | None = None,
        score: float = 0.8,
    ) -> ResearchSource:
        return ResearchSource(
            source_id=f"src_web_{uuid.uuid4().hex[:10]}",
            source_type=ResearchSourceType.WEB,
            title=title,
            content=content,
            url=url,
            score=score,
        )

    def create_kb_source(
        self,
        title: str,
        content: str,
        file_path: str | None = None,
        score: float = 0.85,
    ) -> ResearchSource:
        return ResearchSource(
            source_id=f"src_kb_{uuid.uuid4().hex[:10]}",
            source_type=ResearchSourceType.ENTERPRISE_KB,
            title=title,
            content=content,
            file_path=file_path,
            score=score,
        )


class ResearchSourceDeduplicator:
    def deduplicate(
        self,
        sources: list[ResearchSource],
    ) -> list[ResearchSource]:
        seen: set[str] = set()
        results: list[ResearchSource] = []

        for source in sources:
            key = self._normalize(source.title + source.content[:120])

            if key in seen:
                continue

            seen.add(key)
            results.append(source)

        return results

    def _normalize(
        self,
        text: str,
    ) -> str:
        return (
            text.lower()
            .replace(" ", "")
            .replace("\n", "")
            .replace("\t", "")
        )
```

---

## 十二、实现工具层
打开：

```text
app/deep_research_agent/tools.py
```

写入：

```python
from app.deep_research_agent.schemas import ResearchSource
from app.deep_research_agent.sources import ResearchSourceFactory


class MockWebSearchTool:
    """
    教学版外部搜索工具。

    生产环境可替换为：
    1. Tavily
    2. Bing Search
    3. SerpAPI
    4. 自建搜索服务
    """

    def __init__(self):
        self.source_factory = ResearchSourceFactory()

    def search(
        self,
        query: str,
        limit: int = 5,
    ) -> list[ResearchSource]:
        candidates = [
            (
                "AI Agent 平台趋势",
                "AI Agent 平台正在从单点 Chatbot 走向可编排、可观测、可评估的企业级 Agent 平台。",
            ),
            (
                "Deep Research 场景",
                "Deep Research 类任务通常需要规划、资料检索、分析、写作、审查和来源追踪。",
            ),
            (
                "多 Agent 协作",
                "复杂任务可以通过 Research、Analysis、Writer、Reviewer 等 Sub-Agent 分工完成。",
            ),
            (
                "企业落地风险",
                "企业落地 AI Agent 需要关注权限、数据安全、成本、可观测性、评估和人工确认。",
            ),
            (
                "RAG 与 Agent 结合",
                "RAG 可以为 Agent 提供企业内部知识来源，Agent 则负责围绕目标进行规划和执行。",
            ),
        ]

        return [
            self.source_factory.create_web_source(
                title=title,
                content=f"查询：{query}\n{content}",
                url=f"https://example.com/{index}",
                score=0.9 - index * 0.05,
            )
            for index, (title, content) in enumerate(candidates[:limit])
        ]


class MockEnterpriseKBTool:
    """
    教学版企业知识库工具。

    生产环境可替换为第 45 章企业 AI 知识库项目的检索接口。
    """

    def __init__(self):
        self.source_factory = ResearchSourceFactory()

    def search(
        self,
        query: str,
        limit: int = 5,
    ) -> list[ResearchSource]:
        candidates = [
            (
                "企业知识库 RAG 架构",
                "企业知识库包含文档解析、Chunk、Embedding、Vector Store、高级 Retrieval 和 Evaluation。",
            ),
            (
                "DeepAgents 内部规范",
                "复杂任务应先 Planning，再通过 Sub-Agent 分工，长内容写入 Workspace。",
            ),
            (
                "Agent 安全规范",
                "高风险工具调用需要权限校验、Human-in-the-loop、日志审计和 Trace 记录。",
            ),
            (
                "Context 管理规范",
                "messages 只放当前必要信息，长工具结果和 Sub-Agent 原始输出应写入 workspace。",
            ),
        ]

        return [
            self.source_factory.create_kb_source(
                title=title,
                content=f"查询：{query}\n{content}",
                file_path=f"/kb/{index}.md",
                score=0.95 - index * 0.04,
            )
            for index, (title, content) in enumerate(candidates[:limit])
        ]
```

---

## 十三、实现 Planner
打开：

```text
app/deep_research_agent/planner.py
```

写入：

```python
import uuid

from app.deep_research_agent.schemas import (
    ResearchPlan,
    ResearchPlanStep,
    ResearchStepStatus,
    ResearchSubAgentRole,
)


class DeepResearchPlanner:
    def create_plan(
        self,
        topic: str,
        objective: str,
    ) -> ResearchPlan:
        dimensions = self._extract_dimensions(topic)

        steps = [
            ResearchPlanStep(
                step_id="step_001",
                title="明确研究目标",
                description="确认研究主题、研究目标、输出格式和分析维度。",
                owner=None,
                status=ResearchStepStatus.PENDING,
                output_file="/plan/task_brief.md",
            ),
            ResearchPlanStep(
                step_id="step_002",
                title="收集研究资料",
                description="调用外部搜索和企业知识库，收集相关资料。",
                owner=ResearchSubAgentRole.RESEARCHER,
                status=ResearchStepStatus.PENDING,
                output_file="/research/research_notes.md",
            ),
            ResearchPlanStep(
                step_id="step_003",
                title="结构化分析",
                description="基于资料分析趋势、机会、风险和落地建议。",
                owner=ResearchSubAgentRole.ANALYST,
                status=ResearchStepStatus.PENDING,
                output_file="/analysis/analysis_notes.md",
            ),
            ResearchPlanStep(
                step_id="step_004",
                title="生成报告草稿",
                description="根据研究笔记和分析结论生成结构化报告草稿。",
                owner=ResearchSubAgentRole.WRITER,
                status=ResearchStepStatus.PENDING,
                output_file="/reports/draft_report.md",
            ),
            ResearchPlanStep(
                step_id="step_005",
                title="审查报告质量",
                description="检查报告是否覆盖研究目标、来源、风险和建议。",
                owner=ResearchSubAgentRole.REVIEWER,
                status=ResearchStepStatus.PENDING,
                output_file="/reports/review_notes.md",
            ),
            ResearchPlanStep(
                step_id="step_006",
                title="输出最终报告",
                description="结合审查意见输出最终研究报告。",
                owner=ResearchSubAgentRole.WRITER,
                status=ResearchStepStatus.PENDING,
                output_file="/reports/final_report.md",
            ),
        ]

        return ResearchPlan(
            plan_id=f"research_plan_{uuid.uuid4().hex[:12]}",
            topic=topic,
            objective=objective,
            dimensions=dimensions,
            steps=steps,
        )

    def format_plan_markdown(
        self,
        plan: ResearchPlan,
    ) -> str:
        lines = [
            "# Deep Research Plan",
            "",
            f"Plan ID：{plan.plan_id}",
            f"Topic：{plan.topic}",
            f"Objective：{plan.objective}",
            "",
            "## 研究维度",
        ]

        for dimension in plan.dimensions:
            lines.append(f"- {dimension}")

        lines.extend([
            "",
            "## 执行步骤",
        ])

        for step in plan.steps:
            lines.extend([
                "",
                f"### {step.step_id}｜{step.title}",
                f"- owner：{step.owner.value if step.owner else 'main-agent'}",
                f"- status：{step.status.value}",
                f"- output_file：{step.output_file}",
                f"- description：{step.description}",
            ])

        return "\n".join(lines)

    def _extract_dimensions(
        self,
        topic: str,
    ) -> list[str]:
        default_dimensions = [
            "产品能力",
            "技术架构",
            "目标用户",
            "商业模式",
            "企业落地风险",
            "未来趋势",
        ]

        custom_dimensions = []

        for item in default_dimensions:
            if item in topic:
                custom_dimensions.append(item)

        if custom_dimensions:
            return custom_dimensions

        return default_dimensions
```

---

## 十四、实现 Sub-Agents
打开：

```text
app/deep_research_agent/subagents.py
```

写入：

```python
import uuid

from app.deep_research_agent.schemas import (
    AnalysisResult,
    ResearchNote,
    ResearchSource,
    ReviewResult,
)


class ResearchSubAgent:
    def run(
        self,
        topic: str,
        web_sources: list[ResearchSource],
        kb_sources: list[ResearchSource],
        write_file,
    ) -> ResearchNote:
        sources = web_sources + kb_sources

        key_points = [
            "AI Agent 平台正在从单点 Chatbot 走向企业级可编排平台。",
            "Deep Research 类任务需要 Planning、Sub-Agent、Workspace 和 Context 管理。",
            "企业落地重点不是模型本身，而是权限、数据、工具、安全、评估和可观测性。",
            "RAG 可以为 DeepAgent 提供企业内部知识，Sub-Agent 可以隔离复杂研究上下文。",
        ]

        content = [
            "# Research Notes",
            "",
            f"研究主题：{topic}",
            "",
            "## 关键发现",
        ]

        for point in key_points:
            content.append(f"- {point}")

        content.extend([
            "",
            "## Sources",
        ])

        for source in sources:
            content.extend([
                "",
                f"### {source.title}",
                f"- type：{source.source_type.value}",
                f"- score：{source.score}",
                f"- url：{source.url or ''}",
                f"- file_path：{source.file_path or ''}",
                "",
                source.content,
            ])

        output_file = "/research/research_notes.md"
        write_file(output_file, "\n".join(content))

        return ResearchNote(
            note_id=f"research_note_{uuid.uuid4().hex[:10]}",
            topic=topic,
            key_points=key_points,
            sources=sources,
            output_file=output_file,
        )


class AnalysisSubAgent:
    def run(
        self,
        research_note: ResearchNote,
        write_file,
    ) -> AnalysisResult:
        findings = [
            "AI Agent 平台的竞争点正在从模型接入转向任务编排、工具生态、企业数据集成和评估闭环。",
            "Deep Research Agent 适合处理资料来源多、步骤长、需要反复分析和写作的任务。",
            "企业级 Agent 项目必须把 Planning、Context 管理、权限、Trace、Evaluation 放进架构设计。",
        ]

        risks = [
            "上下文管理不当会导致成本高、速度慢、输出不稳定。",
            "Sub-Agent 权限过大可能带来数据泄露或误操作风险。",
            "资料来源缺少引用会降低报告可信度。",
            "没有 Evaluation 会导致系统只能靠主观感觉优化。",
        ]

        opportunities = [
            "企业知识库 + Deep Research 可以形成内部咨询助手。",
            "结合 RAG 和 Sub-Agent 可以降低长任务上下文压力。",
            "通过 Query Log、Trace 和 Review 可以形成持续优化闭环。",
        ]

        recommendations = [
            "先从企业内部知识库和研究报告生成场景落地。",
            "把 Research、Analysis、Writer、Reviewer 拆成独立 Sub-Agent。",
            "长内容写入 Workspace，只把摘要和文件指针放入主上下文。",
            "高风险工具必须加入人工确认和审计。",
        ]

        lines = [
            "# Analysis Notes",
            "",
            "## Findings",
            *[f"- {item}" for item in findings],
            "",
            "## Risks",
            *[f"- {item}" for item in risks],
            "",
            "## Opportunities",
            *[f"- {item}" for item in opportunities],
            "",
            "## Recommendations",
            *[f"- {item}" for item in recommendations],
        ]

        output_file = "/analysis/analysis_notes.md"
        write_file(output_file, "\n".join(lines))

        return AnalysisResult(
            analysis_id=f"analysis_{uuid.uuid4().hex[:10]}",
            findings=findings,
            risks=risks,
            opportunities=opportunities,
            recommendations=recommendations,
            output_file=output_file,
        )


class WriterSubAgent:
    def write_draft(
        self,
        topic: str,
        objective: str,
        research_note: ResearchNote,
        analysis_result: AnalysisResult,
        write_file,
    ) -> str:
        sources_text = "\n".join(
            f"- {source.title}（{source.source_type.value}，score={source.score}）"
            for source in research_note.sources
        )

        content = f"""
# Deep Research Report Draft

## 一、研究主题

{topic}

## 二、研究目标

{objective}

## 三、核心结论

{self._format_list(analysis_result.findings)}

## 四、机会点

{self._format_list(analysis_result.opportunities)}

## 五、主要风险

{self._format_list(analysis_result.risks)}

## 六、落地建议

{self._format_list(analysis_result.recommendations)}

## 七、参考来源

{sources_text}
""".strip()

        output_file = "/reports/draft_report.md"
        write_file(output_file, content)

        return output_file

    def write_final(
        self,
        draft: str,
        review: ReviewResult,
        write_file,
    ) -> str:
        review_text = "\n".join(
            f"- {item}"
            for item in review.suggestions
        )

        final_report = f"""
{draft}

## 八、Review 后补充

{review_text}

## 九、最终说明

本报告由 Deep Research Agent 自动完成，包含任务规划、资料收集、结构化分析、报告生成和审查流程。实际生产环境中，外部资料和企业知识库资料都应返回真实来源链接、文档 ID、chunk ID 和检索分数。
""".strip()

        output_file = "/reports/final_report.md"
        write_file(output_file, final_report)

        return final_report

    def _format_list(
        self,
        items: list[str],
    ) -> str:
        return "\n".join(
            f"- {item}"
            for item in items
        )


class ReviewerSubAgent:
    def run(
        self,
        draft: str,
        write_file,
    ) -> ReviewResult:
        issues: list[str] = []
        suggestions: list[str] = []

        if "核心结论" not in draft:
            issues.append("报告缺少核心结论。")
            suggestions.append("补充核心结论章节。")

        if "主要风险" not in draft:
            issues.append("报告缺少风险分析。")
            suggestions.append("补充企业落地风险。")

        if "参考来源" not in draft:
            issues.append("报告缺少参考来源。")
            suggestions.append("补充来源列表。")

        if not issues:
            suggestions.extend([
                "报告结构完整，可以补充更多真实来源链接。",
                "建议在生产环境加入 citation 校验。",
                "建议把 Review 结果保存到任务日志，便于后续评估。",
            ])

        passed = len(issues) == 0

        content = [
            "# Review Notes",
            "",
            f"passed：{passed}",
            "",
            "## Issues",
            *[f"- {item}" for item in issues],
            "",
            "## Suggestions",
            *[f"- {item}" for item in suggestions],
        ]

        output_file = "/reports/review_notes.md"
        write_file(output_file, "\n".join(content))

        return ReviewResult(
            review_id=f"review_{uuid.uuid4().hex[:10]}",
            passed=passed,
            issues=issues,
            suggestions=suggestions,
            output_file=output_file,
        )
```

---

## 十五、实现 Context 管理
打开：

```text
app/deep_research_agent/context.py
```

写入：

```python
from app.deep_research_agent.schemas import (
    AnalysisResult,
    ResearchNote,
    ResearchPlan,
)


class DeepResearchContextManager:
    """
    项目四教学版 Context Manager。

    目标：
    1. 不把所有 source content 都塞进最终 prompt。
    2. 只构造报告生成需要的摘要上下文。
    3. 保留文件指针，方便追溯。
    """

    def build_writer_context(
        self,
        plan: ResearchPlan,
        research_note: ResearchNote,
        analysis_result: AnalysisResult,
    ) -> str:
        source_summary = "\n".join(
            f"- {source.title}｜type={source.source_type.value}｜score={source.score}"
            for source in research_note.sources[:8]
        )

        key_points = "\n".join(
            f"- {item}"
            for item in research_note.key_points
        )

        findings = "\n".join(
            f"- {item}"
            for item in analysis_result.findings
        )

        risks = "\n".join(
            f"- {item}"
            for item in analysis_result.risks
        )

        return f"""
# Writer Context Pack

## Topic

{plan.topic}

## Objective

{plan.objective}

## Research Key Points

{key_points}

## Analysis Findings

{findings}

## Risks

{risks}

## Source Pointers

{source_summary}

## Workspace Files

- research_notes: {research_note.output_file}
- analysis_notes: {analysis_result.output_file}
""".strip()

    def build_final_summary(
        self,
        final_report: str,
        max_chars: int = 1200,
    ) -> str:
        if len(final_report) <= max_chars:
            return final_report

        return final_report[:max_chars] + "\n\n...【报告已截断，完整内容请查看 /reports/final_report.md】"
```

---

## 十六、实现 Report Builder
打开：

```text
app/deep_research_agent/report.py
```

写入：

```python
from app.deep_research_agent.schemas import (
    ResearchPlan,
    ResearchSource,
    ReviewResult,
)


class DeepResearchReportBuilder:
    def build_sources_section(
        self,
        sources: list[ResearchSource],
    ) -> str:
        lines = [
            "## Sources",
            "",
        ]

        for index, source in enumerate(sources, start=1):
            lines.extend([
                f"{index}. {source.title}",
                f"   - type: {source.source_type.value}",
                f"   - score: {source.score}",
                f"   - url: {source.url or ''}",
                f"   - file_path: {source.file_path or ''}",
                "",
            ])

        return "\n".join(lines)

    def build_task_summary(
        self,
        plan: ResearchPlan,
        review: ReviewResult | None,
    ) -> str:
        review_status = "未审查"

        if review:
            review_status = "通过" if review.passed else "未通过"

        return f"""
# Research Task Summary

- plan_id：{plan.plan_id}
- topic：{plan.topic}
- objective：{plan.objective}
- dimensions：{", ".join(plan.dimensions)}
- review_status：{review_status}
""".strip()
```

---

## 十七、实现核心 Service

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

打开：

```text
app/deep_research_agent/service.py
```

写入：

```python
import uuid
from dataclasses import asdict

from app.deep_research_agent.context import DeepResearchContextManager
from app.deep_research_agent.planner import DeepResearchPlanner
from app.deep_research_agent.report import DeepResearchReportBuilder
from app.deep_research_agent.schemas import (
    DeepResearchRequest,
    DeepResearchResult,
    ResearchTaskStatus,
    ResearchStepStatus,
)
from app.deep_research_agent.sources import ResearchSourceDeduplicator
from app.deep_research_agent.subagents import (
    AnalysisSubAgent,
    ResearchSubAgent,
    ReviewerSubAgent,
    WriterSubAgent,
)
from app.deep_research_agent.tools import (
    MockEnterpriseKBTool,
    MockWebSearchTool,
)
from app.deep_research_agent.workspace import DeepResearchWorkspace


class DeepResearchAgentService:
    def __init__(self):
        self.workspace = DeepResearchWorkspace()
        self.planner = DeepResearchPlanner()
        self.web_tool = MockWebSearchTool()
        self.kb_tool = MockEnterpriseKBTool()
        self.deduplicator = ResearchSourceDeduplicator()
        self.research_agent = ResearchSubAgent()
        self.analysis_agent = AnalysisSubAgent()
        self.writer_agent = WriterSubAgent()
        self.reviewer_agent = ReviewerSubAgent()
        self.context_manager = DeepResearchContextManager()
        self.report_builder = DeepResearchReportBuilder()

    def run(
        self,
        request: DeepResearchRequest,
    ) -> DeepResearchResult:
        task_id = f"research_task_{uuid.uuid4().hex[:12]}"
        thread_id = f"research_thread_{uuid.uuid4().hex[:12]}"
        trace: list[str] = []

        try:
            self.workspace.clear()

            trace.append(f"创建研究任务：{task_id}")
            trace.append(f"thread_id：{thread_id}")

            status = ResearchTaskStatus.PLANNING

            plan = self.planner.create_plan(
                topic=request.topic,
                objective=request.objective,
            )
            self.workspace.write_file(
                "/plan/research_plan.md",
                self.planner.format_plan_markdown(plan),
            )
            trace.append("已生成 ResearchPlan，并写入 /plan/research_plan.md")

            self._mark_step(plan, "step_001", ResearchStepStatus.SUCCESS, "研究目标已明确。")

            status = ResearchTaskStatus.RESEARCHING
            trace.append("开始资料收集")

            web_sources = []
            kb_sources = []

            if request.include_web:
                web_sources = self.web_tool.search(
                    query=request.topic,
                    limit=request.max_sources,
                )
                trace.append(f"外部搜索返回 {len(web_sources)} 条资料")

            if request.include_enterprise_kb:
                kb_sources = self.kb_tool.search(
                    query=request.topic,
                    limit=request.max_sources,
                )
                trace.append(f"企业知识库返回 {len(kb_sources)} 条资料")

            sources = self.deduplicator.deduplicate(
                web_sources + kb_sources
            )

            research_note = self.research_agent.run(
                topic=request.topic,
                web_sources=web_sources,
                kb_sources=kb_sources,
                write_file=self.workspace.write_file,
            )
            self._mark_step(
                plan,
                "step_002",
                ResearchStepStatus.SUCCESS,
                "Research Sub-Agent 已完成资料收集。",
            )
            trace.append("Research Sub-Agent 已输出 /research/research_notes.md")

            status = ResearchTaskStatus.ANALYZING

            analysis_result = self.analysis_agent.run(
                research_note=research_note,
                write_file=self.workspace.write_file,
            )
            self._mark_step(
                plan,
                "step_003",
                ResearchStepStatus.SUCCESS,
                "Analysis Sub-Agent 已完成结构化分析。",
            )
            trace.append("Analysis Sub-Agent 已输出 /analysis/analysis_notes.md")

            status = ResearchTaskStatus.WRITING

            writer_context = self.context_manager.build_writer_context(
                plan=plan,
                research_note=research_note,
                analysis_result=analysis_result,
            )
            self.workspace.write_file(
                "/context/writer_context.md",
                writer_context,
            )
            trace.append("已构建 writer context pack，并写入 /context/writer_context.md")

            draft_file = self.writer_agent.write_draft(
                topic=request.topic,
                objective=request.objective,
                research_note=research_note,
                analysis_result=analysis_result,
                write_file=self.workspace.write_file,
            )
            draft = self.workspace.read_file(draft_file)
            self._mark_step(
                plan,
                "step_004",
                ResearchStepStatus.SUCCESS,
                "Writer Sub-Agent 已完成报告草稿。",
            )
            trace.append("Writer Sub-Agent 已输出 /reports/draft_report.md")

            status = ResearchTaskStatus.REVIEWING

            review = self.reviewer_agent.run(
                draft=draft,
                write_file=self.workspace.write_file,
            )
            self._mark_step(
                plan,
                "step_005",
                ResearchStepStatus.SUCCESS,
                "Reviewer Sub-Agent 已完成报告审查。",
            )
            trace.append("Reviewer Sub-Agent 已输出 /reports/review_notes.md")

            final_report = self.writer_agent.write_final(
                draft=draft,
                review=review,
                write_file=self.workspace.write_file,
            )
            self._mark_step(
                plan,
                "step_006",
                ResearchStepStatus.SUCCESS,
                "已输出最终报告。",
            )
            trace.append("最终报告已写入 /reports/final_report.md")

            self.workspace.write_file(
                "/plan/research_plan.md",
                self.planner.format_plan_markdown(plan),
            )
            self.workspace.write_file(
                "/reports/sources.md",
                self.report_builder.build_sources_section(sources),
            )
            self.workspace.write_file(
                "/reports/task_summary.md",
                self.report_builder.build_task_summary(plan, review),
            )

            status = ResearchTaskStatus.COMPLETED

            final_answer = self.context_manager.build_final_summary(
                final_report=final_report,
            )

            return DeepResearchResult(
                task_id=task_id,
                thread_id=thread_id,
                status=status,
                topic=request.topic,
                plan=plan,
                final_answer=final_answer,
                sources=sources,
                files=self.workspace.list_files(),
                trace=trace,
                review=review,
            )

        except Exception as exc:
            trace.append(f"任务失败：{exc}")

            fallback_plan = self.planner.create_plan(
                topic=request.topic,
                objective=request.objective,
            )

            return DeepResearchResult(
                task_id=task_id,
                thread_id=thread_id,
                status=ResearchTaskStatus.FAILED,
                topic=request.topic,
                plan=fallback_plan,
                final_answer="Deep Research Agent 执行失败。",
                sources=[],
                files=self.workspace.list_files(),
                trace=trace,
                review=None,
                error_message=str(exc),
            )

    def read_file(
        self,
        file_path: str,
    ) -> str:
        return self.workspace.read_file(file_path)

    def list_files(self) -> list[str]:
        return self.workspace.list_files()

    def clear_workspace(self) -> None:
        self.workspace.clear()

    def _mark_step(
        self,
        plan,
        step_id: str,
        status: ResearchStepStatus,
        result_summary: str,
    ) -> None:
        for step in plan.steps:
            if step.step_id == step_id:
                step.status = status
                step.result_summary = result_summary
                return

    def result_to_dict(
        self,
        result: DeepResearchResult,
    ) -> dict:
        return asdict(result)


deep_research_agent_service = DeepResearchAgentService()
```

---

## 十八、示例一：生成研究计划
打开：

```text
app/deep_research_agent/demo_01_create_plan.py
```

写入：

```python
from dataclasses import asdict

from app.deep_research_agent.planner import DeepResearchPlanner


def main():
    planner = DeepResearchPlanner()

    plan = planner.create_plan(
        topic="调研企业级 AI Agent 平台的发展趋势",
        objective="输出一份结构化研究报告",
    )

    print(asdict(plan))
    print("=" * 100)
    print(planner.format_plan_markdown(plan))


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep51_01_create_plan.py
```

写入：

```python
from app.deep_research_agent.demo_01_create_plan import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_deep51_01_create_plan.py
```

---

## 十九、示例二：研究资料 Sources
打开：

```text
app/deep_research_agent/demo_02_research_sources.py
```

写入：

```python
from dataclasses import asdict

from app.deep_research_agent.sources import ResearchSourceDeduplicator
from app.deep_research_agent.tools import MockEnterpriseKBTool, MockWebSearchTool


def main():
    web_tool = MockWebSearchTool()
    kb_tool = MockEnterpriseKBTool()
    deduplicator = ResearchSourceDeduplicator()

    web_sources = web_tool.search(
        "企业级 AI Agent 平台趋势",
        limit=3,
    )
    kb_sources = kb_tool.search(
        "企业级 AI Agent 平台趋势",
        limit=3,
    )

    sources = deduplicator.deduplicate(
        web_sources + kb_sources
    )

    for source in sources:
        print(asdict(source))
        print("=" * 100)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep51_02_research_sources.py
```

写入：

```python
from app.deep_research_agent.demo_02_research_sources import main


if __name__ == "__main__":
    main()
```

---

## 二十、示例三：Sub-Agent 执行
打开：

```text
app/deep_research_agent/demo_03_subagents.py
```

写入：

```python
from dataclasses import asdict

from app.deep_research_agent.subagents import (
    AnalysisSubAgent,
    ResearchSubAgent,
    ReviewerSubAgent,
    WriterSubAgent,
)
from app.deep_research_agent.tools import MockEnterpriseKBTool, MockWebSearchTool
from app.deep_research_agent.workspace import DeepResearchWorkspace


def main():
    workspace = DeepResearchWorkspace(
        "data/deep_research_workspace_demo_03"
    )
    workspace.clear()

    topic = "企业级 AI Agent 平台趋势"

    web_sources = MockWebSearchTool().search(topic, limit=2)
    kb_sources = MockEnterpriseKBTool().search(topic, limit=2)

    research_note = ResearchSubAgent().run(
        topic=topic,
        web_sources=web_sources,
        kb_sources=kb_sources,
        write_file=workspace.write_file,
    )

    analysis = AnalysisSubAgent().run(
        research_note=research_note,
        write_file=workspace.write_file,
    )

    draft_file = WriterSubAgent().write_draft(
        topic=topic,
        objective="输出研究报告",
        research_note=research_note,
        analysis_result=analysis,
        write_file=workspace.write_file,
    )

    draft = workspace.read_file(draft_file)

    review = ReviewerSubAgent().run(
        draft=draft,
        write_file=workspace.write_file,
    )

    print("research_note:")
    print(asdict(research_note))

    print("=" * 100)
    print("analysis:")
    print(asdict(analysis))

    print("=" * 100)
    print("review:")
    print(asdict(review))

    print("=" * 100)
    print("files:")
    for file in workspace.list_files():
        print(file)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep51_03_subagents.py
```

写入：

```python
from app.deep_research_agent.demo_03_subagents import main


if __name__ == "__main__":
    main()
```

---

## 二十一、示例四：Context Pack
打开：

```text
app/deep_research_agent/demo_04_context_pack.py
```

写入：

```python
from app.deep_research_agent.context import DeepResearchContextManager
from app.deep_research_agent.planner import DeepResearchPlanner
from app.deep_research_agent.subagents import AnalysisSubAgent, ResearchSubAgent
from app.deep_research_agent.tools import MockEnterpriseKBTool, MockWebSearchTool
from app.deep_research_agent.workspace import DeepResearchWorkspace


def main():
    workspace = DeepResearchWorkspace(
        "data/deep_research_workspace_demo_04"
    )
    workspace.clear()

    topic = "Deep Research Agent 架构设计"
    planner = DeepResearchPlanner()
    plan = planner.create_plan(topic, "输出架构设计报告")

    research_note = ResearchSubAgent().run(
        topic=topic,
        web_sources=MockWebSearchTool().search(topic, limit=2),
        kb_sources=MockEnterpriseKBTool().search(topic, limit=2),
        write_file=workspace.write_file,
    )

    analysis = AnalysisSubAgent().run(
        research_note=research_note,
        write_file=workspace.write_file,
    )

    context = DeepResearchContextManager().build_writer_context(
        plan=plan,
        research_note=research_note,
        analysis_result=analysis,
    )

    workspace.write_file(
        "/context/writer_context.md",
        context,
    )

    print(context)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep51_04_context_pack.py
```

写入：

```python
from app.deep_research_agent.demo_04_context_pack import main


if __name__ == "__main__":
    main()
```

---

## 二十二、示例五：报告生成
打开：

```text
app/deep_research_agent/demo_05_report_generation.py
```

写入：

```python
from app.deep_research_agent.service import deep_research_agent_service
from app.deep_research_agent.schemas import DeepResearchRequest


def main():
    result = deep_research_agent_service.run(
        DeepResearchRequest(
            topic="调研企业级 AI Agent 平台趋势",
            objective="输出一份包含趋势、风险和落地建议的报告",
            user_id="u_10001",
            max_sources=4,
        )
    )

    print(result.final_answer)
    print("=" * 100)
    print("files:")
    for file in result.files:
        print(file)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep51_05_report_generation.py
```

写入：

```python
from app.deep_research_agent.demo_05_report_generation import main


if __name__ == "__main__":
    main()
```

---

## 二十三、示例六：完整流程
打开：

```text
app/deep_research_agent/demo_06_full_research_flow.py
```

写入：

```python
from dataclasses import asdict

from app.deep_research_agent.schemas import DeepResearchRequest
from app.deep_research_agent.service import deep_research_agent_service


def main():
    result = deep_research_agent_service.run(
        DeepResearchRequest(
            topic=(
                "调研 2026 年企业级 AI Agent 平台的发展趋势，"
                "重点分析产品能力、技术架构、目标用户、商业模式和落地风险。"
            ),
            objective="输出一份结构化 Deep Research 报告",
            tenant_id="tenant_001",
            user_id="u_10001",
            max_sources=5,
        )
    )

    print("task_id:", result.task_id)
    print("thread_id:", result.thread_id)
    print("status:", result.status.value)

    print("=" * 100)
    print("plan:")
    print(asdict(result.plan))

    print("=" * 100)
    print("trace:")
    for item in result.trace:
        print("-", item)

    print("=" * 100)
    print("sources:")
    for source in result.sources:
        print(source.title, source.source_type.value, source.score)

    print("=" * 100)
    print("files:")
    for file in result.files:
        print(file)

    print("=" * 100)
    print("review:")
    print(asdict(result.review) if result.review else None)

    print("=" * 100)
    print("final_answer:")
    print(result.final_answer)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep51_06_full_research_flow.py
```

写入：

```python
from app.deep_research_agent.demo_06_full_research_flow import main


if __name__ == "__main__":
    main()
```

运行：

```bash
python scripts/test_deep51_06_full_research_flow.py
```

---

## 二十四、示例七：失败场景
打开：

```text
app/deep_research_agent/demo_07_failure_case.py
```

写入：

```python
from app.deep_research_agent.schemas import DeepResearchRequest
from app.deep_research_agent.service import deep_research_agent_service


def main():
    # 教学版：关闭 web 和企业知识库，模拟资料不足。
    result = deep_research_agent_service.run(
        DeepResearchRequest(
            topic="一个完全没有资料来源的未知研究主题",
            objective="输出研究报告",
            include_web=False,
            include_enterprise_kb=False,
        )
    )

    print("status:", result.status.value)
    print("sources:", len(result.sources))
    print("trace:")
    for item in result.trace:
        print("-", item)

    print("=" * 100)
    print(result.final_answer)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_deep51_07_failure_case.py
```

写入：

```python
from app.deep_research_agent.demo_07_failure_case import main


if __name__ == "__main__":
    main()
```

---

## 二十五、FastAPI 接口设计
本章提供 5 个接口：

```http
POST /deep-research/run
GET  /deep-research/files
GET  /deep-research/files/read
POST /deep-research/clear
GET  /deep-research/health
```

---

## 二十六、实现 FastAPI Router
打开：

```text
app/api/v1/deep_research_agent.py
```

写入：

```python
from dataclasses import asdict

from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.deep_research_agent.schemas import DeepResearchRequest
from app.deep_research_agent.service import deep_research_agent_service
from app.schemas.response import ApiResponse


router = APIRouter()


class DeepResearchApiRequest(BaseModel):
    topic: str = Field(..., min_length=1)
    objective: str = Field(default="输出一份结构化研究报告")
    tenant_id: str = Field(default="tenant_001")
    user_id: str = Field(default="anonymous")
    max_sources: int = Field(default=6, ge=1, le=20)
    include_enterprise_kb: bool = True
    include_web: bool = True


@router.post(
    "/deep-research/run",
    response_model=ApiResponse[dict],
)
async def run_deep_research(
    request: DeepResearchApiRequest,
) -> ApiResponse[dict]:
    result = deep_research_agent_service.run(
        DeepResearchRequest(
            topic=request.topic,
            objective=request.objective,
            tenant_id=request.tenant_id,
            user_id=request.user_id,
            max_sources=request.max_sources,
            include_enterprise_kb=request.include_enterprise_kb,
            include_web=request.include_web,
        )
    )

    return ApiResponse[dict](
        data=asdict(result)
    )


@router.get(
    "/deep-research/files",
    response_model=ApiResponse[list[str]],
)
async def list_files() -> ApiResponse[list[str]]:
    return ApiResponse[list[str]](
        data=deep_research_agent_service.list_files()
    )


@router.get(
    "/deep-research/files/read",
    response_model=ApiResponse[dict],
)
async def read_file(
    file_path: str,
) -> ApiResponse[dict]:
    content = deep_research_agent_service.read_file(
        file_path=file_path
    )

    return ApiResponse[dict](
        data={
            "file_path": file_path,
            "content": content,
        }
    )


@router.post(
    "/deep-research/clear",
    response_model=ApiResponse[dict],
)
async def clear_workspace() -> ApiResponse[dict]:
    deep_research_agent_service.clear_workspace()

    return ApiResponse[dict](
        data={
            "message": "workspace cleared"
        }
    )


@router.get(
    "/deep-research/health",
    response_model=ApiResponse[dict],
)
async def health() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data={
            "status": "ok",
            "service": "Deep Research Agent"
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
from app.api.v1.deep_research_agent import router as deep_research_agent_router
```

注册：

```python
api_router.include_router(
    deep_research_agent_router,
    tags=["Deep Research Agent"],
)
```

---

## 二十八、测试接口
启动：

```bash
uv run uvicorn app.main:app --reload
```

运行研究任务：

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/deep-research/run" \
  -H "Content-Type: application/json" \
  -d '{
    "topic": "调研 2026 年企业级 AI Agent 平台的发展趋势，重点分析产品能力、技术架构、目标用户、商业模式和落地风险。",
    "objective": "输出一份结构化 Deep Research 报告",
    "tenant_id": "tenant_001",
    "user_id": "u_10001",
    "max_sources": 5,
    "include_enterprise_kb": true,
    "include_web": true
  }'
```

查看文件：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/deep-research/files"
```

读取最终报告：

```bash
curl -X GET "http://127.0.0.1:8000/api/v1/deep-research/files/read?file_path=/reports/final_report.md"
```

---

## 二十九、真实 DeepAgents 版本怎么接
教学版跑通后，真实项目可以使用 `create_deep_agent` 接入真实模型、工具和 subagents。DeepAgents Quickstart 说明可以创建带 planning、filesystem tools 和 subagent capabilities 的 deep agent；官方 Deep Research 示例也展示了 deep research agent 的构建思路。

示例：

```python
from deepagents import create_deep_agent


def search_enterprise_kb(query: str) -> str:
    """Search enterprise knowledge base."""
    return "企业知识库检索结果..."


def web_search(query: str) -> str:
    """Search public web information."""
    return "外部搜索结果..."


research_agent = {
    "name": "research-agent",
    "description": "负责资料收集和研究笔记整理。",
    "prompt": """
你是 Research Sub-Agent。
你只负责资料收集、事实抽取、来源整理。
不要写最终报告。
输出 Markdown：事实摘要、关键发现、不确定点、来源。
""",
    "tools": [web_search, search_enterprise_kb],
}


reviewer_agent = {
    "name": "reviewer-agent",
    "description": "负责审查研究报告质量、事实依据和遗漏点。",
    "prompt": """
你是 Reviewer Sub-Agent。
你只负责审查，不要重写全文。
输出问题列表、风险点和修改建议。
""",
}


DEEP_RESEARCH_PROMPT = """
你是企业级 Deep Research Agent。

工作方式：
1. 遇到研究任务，先制定计划。
2. 资料收集交给 research-agent。
3. 报告完成后交给 reviewer-agent 审查。
4. 长资料写入 workspace。
5. 主上下文只保留摘要、来源和文件指针。
6. 不要编造没有资料支持的内容。
7. 资料不足时明确说明。
"""


agent = create_deep_agent(
    model="openai:gpt-4.1",
    tools=[web_search, search_enterprise_kb],
    system_prompt=DEEP_RESEARCH_PROMPT,
    subagents=[
        research_agent,
        reviewer_agent,
    ],
)
```

调用：

```python
result = agent.invoke({
    "messages": [
        {
            "role": "user",
            "content": "帮我调研企业级 AI Agent 平台的发展趋势，并输出报告。",
        }
    ]
})
```

DeepAgents 的 Subagents 文档明确说明，subagents 可以用于委派工作、保持主 Agent 上下文干净，并提供专门 instructions；Context Engineering 文档也强调可使用 filesystem 持久化大输出，让活跃上下文保持精简。

---

## 三十、生产环境架构升级
教学版：

```text
MockWebSearchTool
MockEnterpriseKBTool
Rule-based Planner
Rule-based SubAgents
Local Workspace
Rule-based Review
```

生产版：

```text
真实 LLM：
OpenAI / Claude / Gemini / Qwen / DeepSeek

真实搜索：
Tavily / Bing / SerpAPI / 内部搜索服务

企业知识库：
第 45 章企业 AI 知识库 / pgvector / Qdrant / Milvus

DeepAgents：
create_deep_agent + subagents + backend + store

LangGraph：
checkpointer / thread_id / human-in-the-loop

存储：
PostgreSQL + Redis + 对象存储

观测：
LangSmith / OpenTelemetry / 自研 trace

评估：
Research Quality Evaluation / Citation Accuracy / Faithfulness
```

---

## 三十一、生产数据库表设计
### 1. 研究任务表
```sql
CREATE TABLE deep_research_tasks (
    id BIGSERIAL PRIMARY KEY,
    task_id VARCHAR(128) NOT NULL UNIQUE,
    thread_id VARCHAR(128) NOT NULL,
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    topic TEXT NOT NULL,
    objective TEXT,
    status VARCHAR(32) NOT NULL,
    final_answer TEXT,
    error_message TEXT,
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 2. 研究计划表
```sql
CREATE TABLE deep_research_plans (
    id BIGSERIAL PRIMARY KEY,
    plan_id VARCHAR(128) NOT NULL UNIQUE,
    task_id VARCHAR(128) NOT NULL,
    topic TEXT NOT NULL,
    objective TEXT,
    dimensions JSONB,
    plan_json JSONB NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 3. 研究来源表
```sql
CREATE TABLE deep_research_sources (
    id BIGSERIAL PRIMARY KEY,
    source_id VARCHAR(128) NOT NULL UNIQUE,
    task_id VARCHAR(128) NOT NULL,
    source_type VARCHAR(64) NOT NULL,
    title TEXT NOT NULL,
    url TEXT,
    file_path TEXT,
    score FLOAT,
    content TEXT,
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 4. 子任务表
```sql
CREATE TABLE deep_research_subtasks (
    id BIGSERIAL PRIMARY KEY,
    subtask_id VARCHAR(128) NOT NULL UNIQUE,
    task_id VARCHAR(128) NOT NULL,
    agent_role VARCHAR(64) NOT NULL,
    instruction TEXT NOT NULL,
    status VARCHAR(32) NOT NULL,
    output_file TEXT,
    summary TEXT,
    error_message TEXT,
    started_at TIMESTAMP,
    finished_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

### 5. 文件表
```sql
CREATE TABLE deep_research_files (
    id BIGSERIAL PRIMARY KEY,
    task_id VARCHAR(128) NOT NULL,
    thread_id VARCHAR(128) NOT NULL,
    file_path TEXT NOT NULL,
    content TEXT,
    file_type VARCHAR(64),
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

---

## 三十二、项目难点一：研究任务规划
可以这样讲：

```text
Deep Research 不是普通问答，必须先做任务规划。我在项目里把用户研究主题转换成 ResearchPlan，并拆成明确步骤：明确目标、收集资料、结构化分析、生成草稿、审查报告、输出最终报告。每一步都有 owner、status、output_file 和 result_summary，便于任务追踪和失败排查。
```

---

## 三十三、项目难点二：Sub-Agent 分工
可以这样讲：

```text
我没有让一个 Agent 负责所有事情，而是把复杂研究任务拆给不同 Sub-Agent。Research Agent 负责资料收集，Analysis Agent 负责结构化分析，Writer Agent 负责报告生成，Reviewer Agent 负责质量审查。主 Agent 只负责计划、调度和结果整合，这样可以降低主上下文压力，也让每个角色职责更清晰。
```

---

## 三十四、项目难点三：Context 管理
可以这样讲：

```text
Deep Research 最大的问题是上下文很容易爆炸。搜索结果、企业知识库资料、Sub-Agent 输出、草稿和 Review 都可能很长。我在项目里通过 Workspace 保存长内容，通过 Context Manager 只把摘要、关键发现、风险、来源指针放入当前上下文，避免把所有原始资料都塞进 messages。
```

---

## 三十五、项目难点四：来源追踪
可以这样讲：

```text
研究报告必须可信，所以系统对每条资料都建模为 ResearchSource，包含 source_id、source_type、title、content、url、file_path、score 和 metadata。最终报告会返回 sources 列表，并把 sources.md 写入 workspace，后续可以扩展 citation 校验和来源点击。
```

---

## 三十六、项目难点五：Review 机制
可以这样讲：

```text
我在报告生成后增加了 Reviewer Sub-Agent。它不会重写全文，只负责检查报告是否包含核心结论、风险分析和参考来源，并输出 issues 和 suggestions。最终报告会结合 Review 意见补充说明，这样可以降低报告结构缺失和结论空泛的问题。
```

---

## 三十七、项目亮点总结

> [!success] 复盘要点
> 复盘时重点看这一节。

可以包装成 8 个亮点：

```bash
1. Deep Research 任务规划
2. Research / Analysis / Writer / Reviewer Sub-Agent 分工
3. 企业知识库 + 外部搜索双资料源
4. Workspace 中间文件管理
5. Context Pack 控制长上下文
6. ResearchSource 来源追踪
7. Review 质量审查
8. Trace 可观测和任务排查
```

---

## 三十八、简历项目描述
可以直接写到简历里：

```text
Deep Research Agent｜Python + FastAPI + DeepAgents + RAG

项目背景：
复杂研究任务通常需要收集多来源资料、分析趋势、整理结论、撰写报告和审查结果。传统 Chatbot 容易出现步骤遗漏、上下文膨胀、来源不可追踪和输出质量不稳定的问题。因此设计并实现 Deep Research Agent，用于支持企业内部竞品调研、行业分析、技术方案研究和报告生成。

核心职责：
1. 设计 Deep Research Agent 整体架构，将任务拆分为 Planning、Research、Analysis、Writing、Review 和 Finalize 多阶段流程。
2. 实现 ResearchPlan 和 ResearchPlanStep，支持步骤状态、owner、output_file、result_summary 和 trace 记录。
3. 设计 Research、Analysis、Writer、Reviewer 等 Sub-Agent 分工体系，主 Agent 负责任务规划和结果整合，子 Agent 负责专业任务执行。
4. 接入企业知识库和外部搜索双资料源，统一建模为 ResearchSource，记录 source_type、title、url、file_path、score 和 metadata。
5. 通过 Workspace 保存 research_notes、analysis_notes、draft_report、review_notes 和 final_report，避免长内容全部进入模型上下文。
6. 设计 Context Manager 构建 Writer Context Pack，只把研究要点、分析结论、风险和来源指针传给写作阶段，降低上下文膨胀。
7. 增加 Reviewer Sub-Agent，对报告结构、核心结论、风险分析和来源完整性进行审查，并把 review notes 合并到最终报告。
8. 通过 FastAPI 暴露 /deep-research/run、files、read、clear 等接口，支持前端触发研究任务、查看中间文件和最终报告。
```

---

## 三十九、简历亮点短版
```bash
基于 FastAPI + DeepAgents 思路实现 Deep Research Agent，支持研究主题输入、任务规划、企业知识库和外部资料检索、Research / Analysis / Writer / Reviewer 多 Sub-Agent 分工、Workspace 中间文件管理、Context Pack 长上下文控制、ResearchSource 来源追踪、报告 Review 和 Trace 可观测。解决复杂研究任务中步骤遗漏、上下文膨胀、来源不可追踪和输出质量不稳定的问题。
```

---

## 四十、面试回答：项目整体怎么讲
```text
我做的 Deep Research Agent 是一个面向复杂研究任务的智能体项目。

它不是普通问答，而是用户输入一个研究主题后，系统先生成 ResearchPlan，把任务拆成明确步骤，比如明确目标、资料收集、结构化分析、报告写作、质量审查和最终输出。

执行时，主 Agent 不直接处理所有细节，而是负责任务规划和调度。Research Sub-Agent 负责收集外部搜索和企业知识库资料，Analysis Sub-Agent 负责结构化分析，Writer Sub-Agent 负责写报告，Reviewer Sub-Agent 负责审查报告质量。

中间资料不会全部塞进模型上下文，而是写入 workspace，比如 research_notes.md、analysis_notes.md、draft_report.md、review_notes.md 和 final_report.md。最终返回报告、sources、files 和 trace，方便前端展示和后续排查。
```

---

## 四十一、面试回答：为什么不用普通 Agent
```text
普通 Agent 更适合短任务，比如查订单、查物流、简单知识库问答。

Deep Research 任务不一样，它通常需要多阶段执行：先规划，再收集资料，再分析，再写报告，再审查。资料来源也多，上下文很长，如果用普通 Agent 很容易出现步骤遗漏、上下文爆炸、来源混乱和报告质量不稳定。

所以我用了 DeepAgents 的思路，把复杂任务拆成 Planning、Sub-Agent 分工、Workspace 文件管理和 Context 管理几个部分，让整个研究过程可追踪、可恢复、可审查。
```

---

## 四十二、面试回答：Context 怎么处理
```bash
Deep Research 最大的问题是上下文长。

我的处理方式是把长资料写入 workspace，而不是全部放 messages。比如搜索结果写到 research_notes.md，分析结果写到 analysis_notes.md，草稿写到 draft_report.md，审查结果写到 review_notes.md。

每次进入下一阶段时，会由 Context Manager 构造当前阶段需要的 Context Pack。比如写报告时，只传研究要点、分析结论、风险、建议和 source pointers，不传所有原始资料。这样可以减少上下文膨胀，也能降低成本和提升稳定性。
```

---

## 四十三、面试回答：Sub-Agent 怎么分工
```text
我把主 Agent 设计成 Orchestrator，它负责理解用户目标、生成计划、委派任务、收集结果和最终整合。

子 Agent 分成四类：Research Agent 负责资料收集和研究笔记；Analysis Agent 负责结构化分析和风险判断；Writer Agent 负责生成报告草稿和最终报告；Reviewer Agent 负责检查报告结构、来源和风险。

这样每个 Agent 职责清楚，工具权限也可以隔离。比如 Research Agent 只需要搜索和知识库检索，Reviewer Agent 只需要读报告和输出审查意见，不需要写数据库或发邮件。
```

---

## 四十四、面试回答：来源怎么保证可信
```text
项目里每条资料都会统一建模为 ResearchSource，包含 source_id、source_type、title、content、url、file_path、score 和 metadata。

外部搜索资料和企业知识库资料都会进入 sources 列表，并且最终报告会生成 sources.md。生产环境里可以进一步加 citation 校验，让报告中的关键结论引用到具体 source_id、document_id、chunk_id 或 URL。

如果资料不足，系统应该明确说明资料限制，而不是编造。
```

---

## 四十五、面试回答：生产环境还要补什么
```text
教学版主要跑通架构流程。生产环境还需要补几个能力：

第一，接真实搜索服务和企业知识库，比如 Tavily、Bing、内部搜索、pgvector 或 Qdrant。

第二，接真实 DeepAgents 和 LangGraph checkpointer，支持 thread_id、断点恢复和 human-in-the-loop。

第三，把 task、plan、sources、subtasks、files、trace 存到 PostgreSQL，workspace 文件可以放对象存储。

第四，增加权限控制，确保不同租户和用户只能访问自己的研究任务和资料。

第五，增加 Research Evaluation，比如来源覆盖率、Citation Accuracy、Faithfulness、报告完整性和用户反馈。
```

---

## 四十六、常见错误一：直接让模型写报告

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
用户输入研究主题后，直接让模型生成报告。
```

问题：

```text
没有资料收集
没有来源
没有分析过程
没有 Review
不可追踪
```

正确：

```text
先 Planning，再 Research，再 Analysis，再 Writing，再 Review。
```

---

## 四十七、常见错误二：把所有搜索结果塞进 Prompt
错误：

```text
搜索结果全部拼到 prompt。
```

正确：

```text
原始资料写入 workspace；
主上下文只保留摘要和来源指针。
```

---

## 四十八、常见错误三：Sub-Agent 职责不清

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
Research Agent 既搜索、又分析、又写报告、又审查。
```

正确：

```text
Research 只收集资料；
Analysis 只分析；
Writer 只写作；
Reviewer 只审查。
```

---

## 四十九、常见错误四：没有来源建模
错误：

```text
报告里只写“根据资料显示”。
```

正确：

```text
每条资料都有 ResearchSource；
最终返回 sources 列表；
报告能追溯到 source_id。
```

---

## 五十、常见错误五：没有 Review
错误：

```text
报告草稿生成后直接返回用户。
```

正确：

```text
Reviewer Sub-Agent 检查结构、来源、风险和遗漏点。
```

---

## 五十一、本章完整复习
这一章我们完成了：

```text
1. 理解 Deep Research Agent 的项目定位
2. 设计 Deep Research 整体架构
3. 设计用户输入到最终报告的完整链路
4. 定义 ResearchTaskStatus
5. 定义 ResearchSource
6. 定义 ResearchPlan
7. 定义 ResearchPlanStep
8. 定义 ResearchNote
9. 定义 AnalysisResult
10. 定义 ReviewResult
11. 定义 DeepResearchRequest
12. 定义 DeepResearchResult
13. 实现 DeepResearchWorkspace
14. 实现 ResearchSourceFactory
15. 实现 ResearchSourceDeduplicator
16. 实现 MockWebSearchTool
17. 实现 MockEnterpriseKBTool
18. 实现 DeepResearchPlanner
19. 实现 ResearchSubAgent
20. 实现 AnalysisSubAgent
21. 实现 WriterSubAgent
22. 实现 ReviewerSubAgent
23. 实现 DeepResearchContextManager
24. 实现 DeepResearchReportBuilder
25. 实现 DeepResearchAgentService
26. 跑通创建计划 Demo
27. 跑通资料 Sources Demo
28. 跑通 Sub-Agent Demo
29. 跑通 Context Pack Demo
30. 跑通报告生成 Demo
31. 跑通完整 Deep Research Flow
32. 跑通失败场景 Demo
33. 实现 FastAPI Router
34. 补充真实 DeepAgents 接入方式
35. 设计生产数据库表
36. 总结项目难点
37. 总结项目亮点
38. 准备简历项目描述
39. 准备面试回答话术
40. 总结常见错误
```

---

## 五十二、课后任务一：跑通研究计划
要求：

```text
1. 运行 scripts/test_deep51_01_create_plan.py
2. 查看 ResearchPlan
3. 查看 steps
4. 修改 topic
5. 查看 dimensions 是否变化
```

---

## 五十三、课后任务二：跑通资料收集
要求：

```text
1. 运行 scripts/test_deep51_02_research_sources.py
2. 查看 WEB source
3. 查看 ENTERPRISE_KB source
4. 查看 source_id
5. 查看 score
```

---

## 五十四、课后任务三：跑通 Sub-Agent
要求：

```text
1. 运行 scripts/test_deep51_03_subagents.py
2. 查看 research_notes.md
3. 查看 analysis_notes.md
4. 查看 draft_report.md
5. 查看 review_notes.md
```

---

## 五十五、课后任务四：跑通 Context Pack
要求：

```bash
1. 运行 scripts/test_deep51_04_context_pack.py
2. 查看 writer context
3. 查看 source pointers
4. 思考为什么不把全部 source content 放进去
```

---

## 五十六、课后任务五：跑通报告生成
要求：

```text
1. 运行 scripts/test_deep51_05_report_generation.py
2. 查看 final_answer
3. 查看 files
4. 读取 /reports/final_report.md
```

---

## 五十七、课后任务六：跑通完整流程
要求：

```text
1. 运行 scripts/test_deep51_06_full_research_flow.py
2. 查看 task_id
3. 查看 plan
4. 查看 trace
5. 查看 sources
6. 查看 review
7. 查看 final_answer
```

---

## 五十八、课后任务七：失败场景
要求：

```text
1. 运行 scripts/test_deep51_07_failure_case.py
2. 关闭 include_web
3. 关闭 include_enterprise_kb
4. 查看 sources 是否为空
5. 思考生产环境如何处理资料不足
```

---

## 五十九、课后任务八：接入第 45 章企业知识库
要求：

```text
1. 把 MockEnterpriseKBTool 替换为第 45 章 enterprise_kb_service
2. 调用 knowledge search
3. 把返回结果转换成 ResearchSource
4. 保留 document_id、chunk_id、score、source_path
5. 最终报告 sources 支持企业文档引用
```

---

## 六十、课后任务九：增加真实 Citation
要求：

```text
1. 给报告中的关键结论增加 source_id
2. 实现 citation map
3. 检查每个结论是否至少有一个 source
4. 如果没有 source，标记为推断
5. 增加 Citation Accuracy 评估
```

---

## 六十一、课后任务十：增加异步并行 Research
要求：

```text
1. 使用 asyncio.gather
2. 并行调用 web search 和 enterprise kb search
3. 并行调研多个竞品
4. 汇总结果后再进入 Analysis
5. 对比串行和并行耗时
```

---

## 六十二、课后任务十一：增加 HITL Review
要求：

```text
1. 报告生成后不直接发布
2. 增加 waiting_review 状态
3. 人工审核通过后输出 final_report
4. 人工驳回后返回 writer 修改
5. 保存审核记录
```

---

## 六十三、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【最终内容】
好了，到这里，第 51 章我们就讲完了。

这一章我们完成了 DeepAgents 阶段的项目：

## 项目四：Deep Research Agent
这个项目把第 46 到 50 章的能力全部串起来了：

```text
为什么需要 DeepAgents
DeepAgents 核心架构
DeepAgents Planning
DeepAgents Sub-Agent
DeepAgents Context 管理
```

最终形成了一套完整链路：

```text
用户输入研究主题
 ↓
生成 ResearchPlan
 ↓
Research Sub-Agent 收集资料
 ↓
Analysis Sub-Agent 结构化分析
 ↓
Writer Sub-Agent 生成报告
 ↓
Reviewer Sub-Agent 审查报告
 ↓
Context Manager 控制上下文
 ↓
Workspace 保存中间文件
 ↓
输出 final_report.md
 ↓
返回 sources、trace、files
```

面试里你不要只说：

```text
我做了一个研究报告生成工具。
```

你要说：

```text
我做的是 Deep Research Agent，覆盖任务规划、资料检索、Sub-Agent 分工、Context 管理、Workspace 中间文件、来源追踪、报告审查和 FastAPI 服务化。
```

这才是项目四的价值。

---

## 六十四、下一章预告
下一章开始进入新阶段：

## 第八阶段：MCP 企业工具生态
下一章：

## 第 52 章｜MCP 到底解决什么问题
后面会讲：

```text
第 52 章｜MCP 到底解决什么问题
第 53 章｜MCP Server 开发
第 54 章｜Agent + MCP
第 55 章｜项目五：企业 MCP Agent
```

前面我们已经有：

```text
Chat
Tool Calling
LangChain
LangGraph
RAG
DeepAgents
```

但企业应用里还有一个问题：

```text
Agent 如何稳定、安全、标准化地连接企业工具？
```

==这就是 MCP 要解决的问题。==

下一章继续。

---

> [!success] 一句话带走
> ==深度研究类任务，本质是「长流程 + 大量中间产物」的工程问题。==

> [!quote] 关于本文档
> 由原始讲义 `第 51 章｜项目四：Deep Research Agent.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
