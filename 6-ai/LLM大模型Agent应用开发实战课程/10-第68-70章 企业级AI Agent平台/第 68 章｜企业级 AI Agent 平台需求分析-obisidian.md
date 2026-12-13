---
title: "第 68 章｜企业级 AI Agent 平台需求分析"
chapter: "68"
source: "第 68 章｜企业级 AI Agent 平台需求分析.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - 企业级
  - 需求分析
  - platform
---

# 第 68 章｜企业级 AI Agent 平台需求分析

> [!abstract] 本章重点
>
> - ==先写清「谁用、干什么」，再谈架构== — 角色、场景、模块清单都从需求推出来。
> - ==目标用户与核心业务场景分开列== — 管理员、开发者、业务人员看到的功能完全不同。
> - ==模块总览：工作台 / Agent 管理 / 模型管理 / Prompt 管理 / 知识库 / 工具 / 权限 / 审计== — 这些模块后面会被逐一摆进架构分层。
> - ==用户故事把模块串成可验收的动作== — 需求写到「谁能点什么、得到什么」才算落地。

> [!note] 大白话
>
> - **需求分析**：在写代码前，把用户、场景、功能边界和验收标准写清楚。

> [!info] 导航与来源
> - 原始讲义：[[第 68 章｜企业级 AI Agent 平台需求分析|打开原始讲义]]
> - `第 67 章｜CI | CD 与生产部署.md`
> - [[第 69 章｜企业级 AI Agent 平台架构设计|下一章｜第 69 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#Enterprise AI Agent Platform]]
- [[#二、本章一句话结论]]
- [[#三、为什么要先做需求分析]]
- [[#四、平台愿景]]
- [[#五、平台目标用户]]
- [[#六、平台核心业务场景]]
- [[#七、平台核心模块总览]]
- [[#八、模块一：工作台 Dashboard]]
- [[#九、模块二：Agent 管理]]
- [[#十、模块三：模型管理]]
- [[#十一、模块四：Prompt 管理]]
- [[#十二、模块五：知识库管理]]
- [[#十三、模块六：Tool 管理]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

上一章我们讲了：

```bash
第 67 章｜CI/CD 与生产部署
```

到这里，我们已经完成了企业级 AI Agent 平台的基础能力：

```bash
第 60 章｜企业级 AI Agent 整体架构
第 61 章｜AI 应用权限体系
第 62 章｜AI 应用限流与成本控制
第 63 章｜AI Agent 安全
第 64 章｜AI 可观测性
第 65 章｜AI 应用性能优化
第 66 章｜Docker 化部署
第 67 章｜CI/CD 与生产部署
```

从这一章开始，我们进入毕业项目阶段：

## Enterprise AI Agent Platform
也就是：

```text
企业级 AI Agent 平台
```

这一章不是直接写代码。

这一章先做需求分析。

因为企业级项目最怕什么？

不是代码写不出来。

而是：

```text
需求没想清楚，
边界没定清楚，
用户角色没拆清楚，
MVP 范围没控住，
最后做成一个什么都想要、但什么都不好用的系统。
```

---

## 二、本章一句话结论
一句话：

```text
企业级 AI Agent 平台的需求分析，本质上是把企业里“谁来创建 Agent、谁来使用 Agent、Agent 能接什么模型、能查什么知识库、能调什么工具、怎么管权限、怎么控成本、怎么审计追踪”全部拆成可落地的产品模块。
```

口语化一点：

```text
不是做一个聊天框就叫 Agent 平台。

真正的企业级 Agent 平台，要让企业能够：
创建 Agent，
配置模型，
绑定知识库，
接入工具，
接入 MCP，
管理权限，
控制成本，
查看 Trace，
审批高风险动作，
持续运营和迭代。
```

---

## 三、为什么要先做需求分析
很多同学做 AI 项目容易犯一个错误：

```text
一上来就写代码。
```

比如：

```text
先写聊天接口
先接 OpenAI
先接 LangChain
先做 RAG
先做 Tool Calling
```

结果写到一半发现：

```text
谁能创建 Agent？
一个企业能有几个 Agent？
Agent 配置怎么保存？
知识库怎么绑定？
工具怎么授权？
用户怎么分角色？
高风险工具谁审批？
成本怎么看？
Trace 怎么查？
版本怎么发布？
```

==所以企业级项目一定要先做需求分析。==

需求分析的目标不是写一堆虚的 PRD，而是把这些问题变成：

```text
模块
页面
接口
实体
权限点
流程图
验收标准
MVP 边界
```

---

## 四、平台愿景
我们这个毕业项目的愿景是：

```text
帮助企业快速创建、管理、发布和治理多个 AI Agent，让 Agent 可以安全地使用企业知识库、业务工具和 MCP 能力，并通过权限、成本、安全、可观测和部署体系实现生产级落地。
```

换成人话：

```text
企业不应该每做一个 Agent 都从 0 写一套。

平台应该把通用能力沉淀下来：
模型接入、
知识库接入、
工具接入、
权限治理、
成本统计、
安全防护、
Trace 追踪、
发布部署。

业务团队只需要配置自己的 Agent。
```

---

## 五、平台目标用户
企业级 AI Agent 平台至少有 7 类用户。

---

### 1. 平台管理员
职责：

```text
1. 管理租户
2. 管理用户
3. 管理角色
4. 管理模型 Provider
5. 管理全局安全策略
6. 管理全局成本预算
7. 查看全平台审计日志
```

典型用户：

```text
企业 IT 管理员
AI 平台负责人
架构师
技术负责人
```

---

### 2. Agent 创建者
职责：

```text
1. 创建 Agent
2. 配置 Agent 角色和 Prompt
3. 选择模型
4. 绑定知识库
5. 绑定工具
6. 配置工作流
7. 测试 Agent
8. 发布 Agent
```

典型用户：

```text
业务产品经理
AI 应用工程师
业务系统负责人
解决方案顾问
```

---

### 3. 知识库管理员
职责：

```text
1. 创建知识库
2. 上传文档
3. 解析文档
4. 切分 Chunk
5. 配置 Embedding
6. 查看召回效果
7. 管理文档权限
8. 处理失效文档
```

典型用户：

```text
运营人员
客服知识库负责人
HR 政策负责人
售前资料负责人
文档管理员
```

---

### 4. Tool / MCP 管理员
职责：

```text
1. 注册 Tool
2. 注册 MCP Server
3. 配置 Tool Schema
4. 配置权限
5. 配置风险等级
6. 配置审批策略
7. 查看调用日志
8. 处理工具异常
```

MCP Server 可以向模型提供 tools、resources 等能力；MCP 的工具能力让服务器暴露可由模型调用的功能，这就是为什么平台需求里必须有 Tool / MCP 管理模块，而不能只做聊天页面。

---

### 5. 业务使用者
职责：

```text
1. 使用 Agent 提问
2. 上传文件
3. 查看回答
4. 查看引用来源
5. 触发业务工具
6. 提交反馈
7. 保存会话
```

典型用户：

```text
客服
销售
运营
HR
财务
研发
管理者
```

---

### 6. 审批人
职责：

```text
1. 审批高风险 Tool
2. 审批高风险 MCP 调用
3. 审批数据导出
4. 审批邮件发送
5. 审批退款动作
6. 查看审批上下文
```

典型用户：

```text
主管
经理
财务审核人
合规负责人
安全负责人
```

---

### 7. 运维 / 观测人员
职责：

```text
1. 查看 Agent Trace
2. 查看模型调用
3. 查看 RAG 检索
4. 查看 Tool / MCP 调用
5. 查看错误日志
6. 查看成本趋势
7. 查看性能指标
8. 排查线上问题
```

OpenTelemetry 把 traces、metrics、logs 作为核心可观测信号，企业级 Agent 平台也应该围绕这些信号记录 Agent Run、LLM、RAG、Tool、MCP、成本和错误。

---

## 六、平台核心业务场景

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

==企业级 AI Agent 平台至少要支持 8 类核心场景。==

---

### 场景一：企业客服 Agent
用户：

```text
客服团队
售后团队
客服主管
```

能力：

```text
1. 查询退款规则
2. 查询物流政策
3. 查询订单状态
4. 创建售后工单
5. 推荐客服话术
6. 总结客户问题
7. 高风险退款需要审批
```

价值：

```text
降低客服培训成本
提升回答一致性
减少人工查资料时间
让新人客服也能快速上手
```

---

### 场景二：企业知识库问答 Agent
用户：

```text
全员
部门员工
知识库管理员
```

能力：

```text
1. 上传企业文档
2. 自动解析切分
3. Embedding 入库
4. 按权限检索
5. 回答时带引用来源
6. 支持文档更新
7. 支持召回评估
```

价值：

```text
减少企业内部信息查找成本
把散落在文档里的知识变成可问答资产
```

---

### 场景三：销售助手 Agent
用户：

```text
销售
售前
客户成功
管理者
```

能力：

```text
1. 根据客户行业生成话术
2. 查询产品资料
3. 生成方案初稿
4. 总结客户会议纪要
5. 查询 CRM 客户信息
6. 生成跟进邮件
7. 高风险邮件发送需要审批
```

价值：

```text
提升销售准备效率
减少方案撰写时间
沉淀优秀销售话术
```

---

### 场景四：研发效能 Agent
用户：

```text
研发
测试
架构师
研发管理者
```

能力：

```bash
1. 查询项目文档
2. 查询代码仓库说明
3. 生成接口文档
4. 分析错误日志
5. 生成排查建议
6. 创建研发任务
7. 查询 CI/CD 状态
```

价值：

```text
提升研发排障效率
减少重复文档工作
辅助新人理解系统
```

---

### 场景五：数据分析 Agent
用户：

```text
运营
数据分析师
业务负责人
管理层
```

能力：

```text
1. 上传 CSV / Excel
2. 自动识别指标
3. 生成趋势分析
4. 生成异常归因
5. 生成图表配置
6. 输出经营分析报告
7. Reviewer 检查指标合理性
```

价值：

```text
降低数据分析门槛
让业务人员快速获得经营洞察
```

---

### 场景六：HR 政策 Agent
用户：

```text
HR
员工
管理者
```

能力：

```text
1. 查询请假政策
2. 查询报销政策
3. 查询福利制度
4. 生成员工答疑
5. 判断政策适用范围
6. 敏感员工信息权限隔离
```

价值：

```text
减少 HR 重复答疑
提高员工自助查询效率
```

---

### 场景七：合规 / 风险 Agent
用户：

```text
合规团队
法务
审计
安全团队
```

能力：

```text
1. 查询合规条款
2. 分析合同风险
3. 检查流程是否违规
4. 输出风险清单
5. 生成整改建议
6. 需要审计日志
```

价值：

```text
辅助合规审查
提高风险识别效率
```

---

### 场景八：Deep Research Agent
用户：

```text
战略团队
投资团队
产品团队
市场团队
```

能力：

```text
1. 拆解研究问题
2. 搜索多个资料源
3. 多 Agent 分工调研
4. 整理证据
5. 输出研究报告
6. Reviewer 审核
7. Trace 可追踪
```

LangGraph 面向长时间运行、有状态的 Agent 工作流，提供持久化、流式输出、人类参与等能力，这类能力非常适合 Deep Research、审批型 Agent 和多步骤企业工作流。

---

## 七、平台核心模块总览

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

==企业级 AI Agent 平台可以拆成 12 个核心模块。==

```text
1. 工作台 Dashboard
2. Agent 管理
3. 模型管理
4. Prompt 管理
5. 知识库管理
6. Tool 管理
7. MCP 管理
8. 会话与运行管理
9. 权限与审批
10. 成本与限流
11. 安全与审计
12. 可观测与运维
```

---

## 八、模块一：工作台 Dashboard
目标：

```text
让管理员一眼看到平台运行情况。
```

核心指标：

```text
1. Agent 数量
2. 今日运行次数
3. 今日 Token 消耗
4. 今日成本
5. 今日错误数
6. 今日安全拦截数
7. 待审批数量
8. 热门 Agent
9. 成本最高 Agent
10. 错误率最高 Tool
```

页面组件：

```text
指标卡片
趋势图
排行榜
告警列表
待办审批
最近 Trace
```

---

## 九、模块二：Agent 管理
目标：

```text
让业务团队可以创建、配置、测试、发布自己的 Agent。
```

核心功能：

```text
1. Agent 列表
2. 创建 Agent
3. 编辑 Agent 基础信息
4. 配置 Agent Prompt
5. 选择模型
6. 绑定知识库
7. 绑定 Tool
8. 绑定 MCP Server
9. 配置运行参数
10. 调试 Agent
11. 发布 Agent
12. 版本管理
13. 下线 Agent
```

Agent 配置项：

```text
agent_name
agent_code
description
avatar
system_prompt
model_provider
model_name
temperature
max_tokens
max_steps
max_tool_calls
knowledge_base_ids
tool_ids
mcp_server_ids
visibility
status
version
```

---

## 十、模块三：模型管理
目标：

```text
统一管理企业能用哪些模型，以及不同模型的成本、能力和使用范围。
```

核心功能：

```text
1. Provider 管理
2. Model 管理
3. API Key 配置
4. 模型价格配置
5. 模型能力标签
6. 模型路由策略
7. 模型调用日志
8. 模型禁用 / 启用
```

模型能力标签：

```text
chat
tool_calling
structured_output
vision
long_context
reasoning
embedding
rerank
low_latency
low_cost
```

---

## 十一、模块四：Prompt 管理
目标：

```text
让 Prompt 可以版本化、灰度、评估和回滚。
```

核心功能：

```text
1. Prompt 模板列表
2. 创建 Prompt
3. 编辑 Prompt
4. 变量配置
5. 版本管理
6. 变更记录
7. Prompt 测试
8. Prompt 发布
9. Prompt 回滚
10. Prompt 评估
```

为什么 Prompt 要单独管理？

```text
Prompt 是 AI 应用的核心逻辑。
Prompt 一改，Agent 行为就可能变化。
所以要像代码一样管理版本。
```

---

## 十二、模块五：知识库管理
目标：

```text
让企业可以把文档变成 Agent 可检索的知识资产。
```

核心功能：

```text
1. 知识库列表
2. 创建知识库
3. 上传文档
4. 文档解析
5. Chunk 切分
6. Embedding 入库
7. 文档权限
8. 召回测试
9. Rerank 测试
10. 文档更新
11. 文档删除
12. 引用来源查看
```

知识库配置项：

```text
kb_name
kb_code
description
embedding_model
chunk_strategy
chunk_size
chunk_overlap
retrieval_strategy
top_k
rerank_enabled
permission_scope
```

---

## 十三、模块六：Tool 管理
目标：

```text
统一管理 Agent 可以调用的业务工具。
```

核心功能：

```text
1. Tool 列表
2. 注册 Tool
3. Tool Schema 配置
4. Tool 参数说明
5. Tool 返回结构
6. Tool 权限配置
7. Tool 风险等级
8. Tool 审批策略
9. Tool 调用日志
10. Tool 测试
```

Tool 类型：

```text
HTTP API Tool
Database Query Tool
Internal Service Tool
File Tool
Email Tool
Ticket Tool
Order Tool
Custom Function Tool
```

---

## 十四、模块七：MCP 管理
目标：

```text
让平台可以统一接入、授权和观测 MCP Server。
```

核心功能：

```bash
1. MCP Server 列表
2. 注册 MCP Server
3. 连接测试
4. Tool 列表同步
5. Resource 列表同步
6. Prompt 列表同步
7. MCP 权限配置
8. MCP 风险等级
9. MCP 调用日志
10. MCP 健康检查
```

MCP 配置项：

```text
server_name
server_code
transport
command
url
headers
auth_type
enabled_tools
enabled_resources
risk_level
timeout_seconds
```

---

## 十五、模块八：会话与运行管理
目标：

```text
保存用户和 Agent 的对话过程，并记录每一次 Agent Run。
```

核心功能：

```text
1. 会话列表
2. 会话详情
3. 消息记录
4. Agent Run 记录
5. 运行状态
6. 中断恢复
7. 重新生成
8. 用户反馈
9. 会话归档
10. 会话导出
```

Agent Run 状态：

```text
pending
running
waiting_approval
success
failed
cancelled
timeout
```

---

## 十六、模块九：权限与审批
目标：

```text
控制谁能用哪个 Agent，谁能看哪个知识库，谁能调哪个工具，谁能审批高风险动作。
```

核心功能：

```text
1. 用户管理
2. 角色管理
3. 权限点管理
4. Agent 授权
5. 知识库授权
6. 文档授权
7. Tool 授权
8. MCP 授权
9. 审批策略
10. 审批列表
11. 审批详情
12. 审批流转
```

审批场景：

```text
退款
发邮件
删文件
写数据库
导出数据
修改权限
调用高风险 MCP Tool
```

---

## 十七、模块十：成本与限流
目标：

```text
控制 AI 使用成本，防止 Token 预算失控。
```

核心功能：

```text
1. 成本总览
2. 用户成本
3. 租户成本
4. Agent 成本
5. 模型成本
6. Token 用量
7. 配额管理
8. 限流规则
9. 预算告警
10. 成本导出
```

限流维度：

```text
tenant
user
agent
model
tool
mcp_server
endpoint
global
```

---

## 十八、模块十一：安全与审计
目标：

```text
发现并拦截 Prompt Injection、RAG 越权、敏感信息泄露和高风险动作。
```

核心功能：

```text
1. 安全事件列表
2. Prompt Injection 记录
3. 敏感信息脱敏记录
4. RAG 权限过滤记录
5. Tool 风险记录
6. MCP 风险记录
7. 输出安全检查
8. 审计日志
9. 安全规则管理
10. 安全测试集
```

---

## 十九、模块十二：可观测与运维
目标：

```text
让平台能追踪每一次 Agent 为什么这么回答、查了什么、调了什么、慢在哪里、贵在哪里。
```

核心功能：

```text
1. Trace 列表
2. Trace 详情
3. Span Tree
4. LLM 调用日志
5. RAG 检索日志
6. Tool 调用日志
7. MCP 调用日志
8. 错误日志
9. 性能指标
10. 告警中心
```

---

## 二十、MVP 范围定义
毕业项目不能一上来做全量。

我们先定义 MVP。

MVP 目标：

```text
做一个可以真正跑通的企业级 AI Agent 平台最小闭环。
```

MVP 必须包含：

```bash
1. 登录后的管理后台框架
2. Agent 列表和创建
3. Agent Prompt 配置
4. 模型配置
5. 知识库上传和检索
6. Tool 注册和调用
7. MCP Server 注册和调用
8. Chat 调试页面
9. Agent Run Trace
10. 基础权限
11. 基础成本统计
12. Docker 一键启动
```

MVP 暂时不做：

```text
1. 复杂审批流引擎
2. 多租户商业计费
3. 高级 BI 看板
4. 复杂 Prompt A/B 实验
5. 复杂灰度发布
6. 复杂组织架构同步
7. 多集群部署
8. 企业 SSO
```

注意：

```text
MVP 不是简陋。
MVP 是先做闭环。
```

---

## 二十一、版本规划
### V0.1 教学版
目标：

```text
单机可运行，理解平台结构。
```

包含：

```text
内存模拟数据
Demo LLM
Demo RAG
Demo Tool
Demo MCP
基础页面
基础接口
```

---

### V0.2 数据库版
目标：

```text
核心数据落 PostgreSQL。
```

包含：

```text
Agent 表
Knowledge Base 表
Document 表
Tool 表
MCP Server 表
Conversation 表
Trace 表
Cost 表
```

---

### V0.3 真实模型版
目标：

```text
接入真实 LLM Provider。
```

包含：

```text
OpenAI
DeepSeek
Qwen
Claude
统一 Model Gateway
真实 Token Usage
真实 Streaming
```

---

### V0.4 企业治理版
目标：

```text
权限、成本、安全、审计完整闭环。
```

包含：

```text
RBAC
Tool Approval
Cost Budget
Security Guard
Audit Log
Trace Timeline
```

---

### V1.0 可交付版
目标：

```text
具备企业试点交付能力。
```

包含：

```bash
前端管理后台
后端 API
Docker 部署
CI/CD
文档
演示数据
项目说明
```

---

## 二十二、前端页面清单
==企业级 AI Agent 平台前端建议拆成这些页面。==

```text
1. 登录页
2. 工作台 Dashboard
3. Agent 列表页
4. Agent 创建 / 编辑页
5. Agent 调试页
6. Agent 版本页
7. 模型 Provider 管理页
8. 模型列表页
9. Prompt 模板页
10. 知识库列表页
11. 知识库详情页
12. 文档管理页
13. 召回测试页
14. Tool 列表页
15. Tool 详情页
16. MCP Server 列表页
17. MCP Server 详情页
18. 会话列表页
19. 会话详情页
20. Trace 列表页
21. Trace 详情页
22. 成本看板页
23. 限流配置页
24. 权限管理页
25. 审批列表页
26. 安全事件页
27. 审计日志页
28. 系统设置页
```

---

## 二十三、前端菜单结构
```text
企业级 AI Agent 平台
├── 工作台
├── Agent 管理
│   ├── Agent 列表
│   ├── Agent 创建
│   ├── Agent 调试
│   └── 版本管理
├── 知识库
│   ├── 知识库列表
│   ├── 文档管理
│   └── 召回测试
├── 能力中心
│   ├── 模型管理
│   ├── Prompt 管理
│   ├── Tool 管理
│   └── MCP 管理
├── 运行中心
│   ├── 会话记录
│   ├── Agent Run
│   └── Trace 详情
├── 治理中心
│   ├── 权限管理
│   ├── 审批管理
│   ├── 成本看板
│   ├── 限流配置
│   └── 安全事件
└── 系统设置
    ├── 用户管理
    ├── 角色管理
    └── 审计日志
```

---

## 二十四、后端服务清单
后端建议按领域拆服务。

```text
app/
├── modules/
│   ├── auth/
│   ├── tenants/
│   ├── users/
│   ├── agents/
│   ├── prompts/
│   ├── models/
│   ├── knowledge_bases/
│   ├── documents/
│   ├── retrieval/
│   ├── tools/
│   ├── mcp/
│   ├── conversations/
│   ├── agent_runs/
│   ├── permissions/
│   ├── approvals/
│   ├── costs/
│   ├── security/
│   ├── observability/
│   └── settings/
```

---

## 二十五、核心数据实体

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

第一批核心实体：

```text
Tenant
User
Role
Permission
Agent
AgentVersion
PromptTemplate
ModelProvider
ModelConfig
KnowledgeBase
Document
DocumentChunk
ToolDefinition
MCPServer
MCPTool
Conversation
Message
AgentRun
AgentRunStep
Trace
Span
CostRecord
ApprovalRequest
AuditLog
SecurityEvent
```

---

## 二十六、核心 ER 关系
```text
Tenant 1 - N User
Tenant 1 - N Agent
Tenant 1 - N KnowledgeBase
Tenant 1 - N ToolDefinition
Tenant 1 - N MCPServer

Agent 1 - N AgentVersion
Agent N - N KnowledgeBase
Agent N - N ToolDefinition
Agent N - N MCPServer

KnowledgeBase 1 - N Document
Document 1 - N DocumentChunk

Conversation 1 - N Message
Conversation 1 - N AgentRun
AgentRun 1 - N AgentRunStep

Trace 1 - N Span
AgentRun 1 - 1 Trace

AgentRun 1 - N CostRecord
AgentRun 1 - N SecurityEvent
AgentRun 1 - N AuditLog

ApprovalRequest N - 1 AgentRun
```

---

## 二十七、用户故事：Agent 创建者
```text
作为 Agent 创建者，
我希望可以创建一个客服 Agent，
配置它的名称、描述、Prompt、模型、知识库和工具，
这样我就可以让客服团队使用统一的 AI 助手回答售后问题。
```

验收标准：

```text
1. 可以创建 Agent
2. Agent 必须有名称和唯一 code
3. 可以选择模型
4. 可以绑定知识库
5. 可以绑定 Tool
6. 可以保存草稿
7. 可以发布上线
8. 发布后业务用户可以在 Chat 页面使用
```

---

## 二十八、用户故事：知识库管理员
```text
作为知识库管理员，
我希望可以上传售后政策 PDF，
系统自动解析、切分、向量化，
这样 Agent 就可以基于最新政策回答用户问题。
```

验收标准：

```text
1. 可以创建知识库
2. 可以上传 PDF / Word / Markdown
3. 系统显示解析状态
4. 系统显示 Chunk 数量
5. 可以进行召回测试
6. Agent 绑定知识库后可以检索
7. 回答带来源引用
```

---

## 二十九、用户故事：业务使用者
```text
作为客服人员，
我希望在 Chat 页面输入客户问题，
Agent 能结合知识库和订单工具给出回答，
这样我就不用在多个系统里来回查询。
```

验收标准：

```text
1. 可以选择 Agent
2. 可以发送问题
3. 可以看到流式回答
4. 可以看到引用来源
5. 可以看到工具调用状态
6. 高风险操作需要审批
7. 可以对回答点赞或点踩
```

---

## 三十、用户故事：审批人
```text
作为客服主管，
我希望收到高风险退款审批请求，
查看 Agent 申请退款的原因、订单信息和上下文，
然后决定通过或拒绝，
这样可以避免 Agent 直接执行高风险业务动作。
```

验收标准：

```text
1. 高风险 Tool 会创建审批单
2. 审批人可以查看申请原因
3. 审批人可以查看 Tool 参数
4. 审批人可以查看 Agent Run 上下文
5. 审批人可以通过或拒绝
6. 审批结果写入审计日志
```

---

## 三十一、用户故事：运维人员
```text
作为运维人员，
我希望可以通过 Trace 查看一次 Agent 回答的完整过程，
包括模型调用、RAG 检索、工具调用、MCP 调用和成本，
这样我就能排查回答错误、接口慢和成本异常。
```

验收标准：

```text
1. 每次 Agent Run 都生成 trace_id
2. Trace 详情展示 Span Tree
3. LLM Span 展示模型和 Token
4. RAG Span 展示 Chunk 和得分
5. Tool Span 展示参数和结果
6. MCP Span 展示 Server 和 Tool
7. Trace 展示总成本和总耗时
```

---

## 三十二、关键业务流程一：创建 Agent
```text
进入 Agent 列表
 ↓
点击创建 Agent
 ↓
填写基础信息
 ↓
配置 System Prompt
 ↓
选择模型
 ↓
绑定知识库
 ↓
绑定 Tool
 ↓
绑定 MCP Server
 ↓
配置运行参数
 ↓
保存草稿
 ↓
调试 Agent
 ↓
发布上线
```

---

## 三十三、关键业务流程二：用户使用 Agent
```text
用户进入 Chat 页面
 ↓
选择 Agent
 ↓
输入问题
 ↓
API 校验权限
 ↓
创建 Conversation / Message
 ↓
创建 AgentRun
 ↓
加载 Agent 配置
 ↓
执行 RAG / Tool / MCP
 ↓
流式输出答案
 ↓
记录 Trace / Cost / Audit
 ↓
用户反馈
```

---

## 三十四、关键业务流程三：知识库入库
```text
创建知识库
 ↓
上传文档
 ↓
文档解析
 ↓
清洗正文
 ↓
Chunk 切分
 ↓
Embedding
 ↓
写入 Vector DB
 ↓
召回测试
 ↓
绑定 Agent
```

---

## 三十五、关键业务流程四：高风险工具审批
```text
Agent 计划调用高风险 Tool
 ↓
ToolGuard 检测 risk_level=high
 ↓
创建 ApprovalRequest
 ↓
AgentRun 状态变为 waiting_approval
 ↓
审批人查看审批单
 ↓
审批通过 / 拒绝
 ↓
通过后恢复执行
 ↓
写入 AuditLog
```

---

## 三十六、关键业务流程五：问题排查
```text
用户反馈回答错误
 ↓
管理员查 Conversation
 ↓
定位 AgentRun
 ↓
打开 Trace
 ↓
查看 RAG Chunk
 ↓
查看 Tool / MCP 结果
 ↓
查看 LLM Prompt / Output
 ↓
定位问题原因
 ↓
调整 Prompt / 知识库 / 工具 / 模型
```

---

## 三十七、功能优先级：MoSCoW
### Must Have
```bash
1. Agent 创建和编辑
2. 模型配置
3. Prompt 配置
4. 知识库上传和检索
5. Chat 调试
6. Tool 注册和调用
7. MCP 注册和调用
8. Agent Run Trace
9. 基础权限
10. Docker 一键启动
```

---

### Should Have
```text
1. 成本统计
2. 安全检测
3. 审批流程
4. Prompt 版本管理
5. Agent 版本管理
6. 召回测试
7. Trace Timeline
8. 用户反馈
```

---

### Could Have
```text
1. Prompt A/B Test
2. 多租户商业计费
3. 高级 BI 看板
4. 多模型自动路由
5. 灰度发布
6. 企业 SSO
7. 组织架构同步
```

---

### Won't Have in MVP
```text
1. 完整工作流低代码编排器
2. 类似 Dify 的全量应用市场
3. 多云多集群部署
4. 复杂插件市场
5. 完整计费系统
```

---

## 三十八、非功能需求
### 1. 性能需求
```text
1. 普通 Chat 首 Token 延迟 < 2s
2. 普通 RAG 问答总耗时 < 8s
3. 简单 Tool 查询总耗时 < 5s
4. Trace 查询响应 < 1s
5. 列表页分页加载
```

---

### 2. 安全需求
```text
1. 所有接口需要认证
2. 所有资源带 tenant_id
3. RAG 检索必须权限过滤
4. Tool 调用必须服务端校验
5. 高风险动作必须审批
6. 输出敏感信息脱敏
7. 审计日志不可删除
```

---

### 3. 可用性需求
```text
1. API 服务异常自动重启
2. Redis 异常不影响基础 Chat
3. 单个 Tool 失败不拖垮整个 Agent
4. MCP Server 超时要降级
5. Agent Run 失败要有错误说明
```

---

### 4. 可观测需求
```text
1. 每次 Agent Run 生成 trace_id
2. LLM 调用记录 token 和 cost
3. RAG 记录 chunk_id 和 score
4. Tool / MCP 记录参数和结果
5. 错误可追踪
6. 支持成本聚合
```

---

### 5. 可维护需求
```bash
1. 后端模块按领域拆分
2. 前端页面按业务模块拆分
3. Prompt 版本化
4. Agent 配置版本化
5. 数据库迁移可追踪
6. Docker 一键启动
7. CI/CD 自动发布
```

---

## 三十九、核心权限点设计

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

```text
agent:create
agent:update
agent:delete
agent:publish
agent:use
agent:debug
agent:trace:view

model:create
model:update
model:delete
model:use

prompt:create
prompt:update
prompt:publish
prompt:rollback

kb:create
kb:update
kb:delete
kb:read
kb:upload_document
kb:manage_document

tool:create
tool:update
tool:delete
tool:call
tool:approve

mcp:create
mcp:update
mcp:delete
mcp:connect
mcp_tool:call
mcp_resource:read

cost:view
cost:manage_quota

security:view
audit:view
approval:approve
```

---

## 四十、核心接口清单

> [!important] 重点标记
> 这一节是本章核心，建议慢读。

### Agent API
```http
GET    /api/v1/agents
POST   /api/v1/agents
GET    /api/v1/agents/{agent_id}
PUT    /api/v1/agents/{agent_id}
DELETE /api/v1/agents/{agent_id}
POST   /api/v1/agents/{agent_id}/publish
POST   /api/v1/agents/{agent_id}/debug
```

---

### Chat API
```http
POST /api/v1/chat
POST /api/v1/chat/stream
GET  /api/v1/conversations
GET  /api/v1/conversations/{conversation_id}
POST /api/v1/conversations/{conversation_id}/feedback
```

---

### Knowledge Base API
```http
GET    /api/v1/knowledge-bases
POST   /api/v1/knowledge-bases
GET    /api/v1/knowledge-bases/{kb_id}
POST   /api/v1/knowledge-bases/{kb_id}/documents
POST   /api/v1/knowledge-bases/{kb_id}/retrieval-test
DELETE /api/v1/documents/{document_id}
```

---

### Tool API
```http
GET  /api/v1/tools
POST /api/v1/tools
GET  /api/v1/tools/{tool_id}
PUT  /api/v1/tools/{tool_id}
POST /api/v1/tools/{tool_id}/test
GET  /api/v1/tools/{tool_id}/logs
```

---

### MCP API
```http
GET  /api/v1/mcp-servers
POST /api/v1/mcp-servers
GET  /api/v1/mcp-servers/{server_id}
POST /api/v1/mcp-servers/{server_id}/connect-test
POST /api/v1/mcp-servers/{server_id}/sync-tools
GET  /api/v1/mcp-servers/{server_id}/tools
GET  /api/v1/mcp-servers/{server_id}/resources
```

---

### Trace API
```http
GET /api/v1/traces
GET /api/v1/traces/{trace_id}
GET /api/v1/traces/{trace_id}/tree
GET /api/v1/runs/{run_id}/trace
```

---

### Cost API
```http
GET /api/v1/costs/summary
GET /api/v1/costs/by-agent
GET /api/v1/costs/by-model
GET /api/v1/costs/by-user
GET /api/v1/quotas
PUT /api/v1/quotas/{quota_id}
```

---

## 四十一、本章代码目标
本章实现一个教学版需求分析模块。

这个模块不是最终业务代码，而是帮助我们把需求结构化。

目录：

```text
app/platform_requirements/
├── __init__.py
├── schemas.py
├── catalog.py
├── service.py
├── demo_01_personas.py
├── demo_02_modules.py
├── demo_03_user_stories.py
├── demo_04_mvp_scope.py
├── demo_05_api_inventory.py
└── demo_06_requirement_report.py

app/api/v1/platform_requirements.py

scripts/
├── test_ch68_01_personas.py
├── test_ch68_02_modules.py
├── test_ch68_03_user_stories.py
├── test_ch68_04_mvp_scope.py
├── test_ch68_05_api_inventory.py
└── test_ch68_06_requirement_report.py
```

---

## 四十二、创建目录和文件
```bash
mkdir -p app/platform_requirements

touch app/platform_requirements/__init__.py
touch app/platform_requirements/schemas.py
touch app/platform_requirements/catalog.py
touch app/platform_requirements/service.py
touch app/platform_requirements/demo_01_personas.py
touch app/platform_requirements/demo_02_modules.py
touch app/platform_requirements/demo_03_user_stories.py
touch app/platform_requirements/demo_04_mvp_scope.py
touch app/platform_requirements/demo_05_api_inventory.py
touch app/platform_requirements/demo_06_requirement_report.py

touch app/api/v1/platform_requirements.py

touch scripts/test_ch68_01_personas.py
touch scripts/test_ch68_02_modules.py
touch scripts/test_ch68_03_user_stories.py
touch scripts/test_ch68_04_mvp_scope.py
touch scripts/test_ch68_05_api_inventory.py
touch scripts/test_ch68_06_requirement_report.py
```

---

## 四十三、定义 Schema
打开：

```text
app/platform_requirements/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum


class RequirementPriority(str, Enum):
    MUST = "must"
    SHOULD = "should"
    COULD = "could"
    WONT = "wont"


class ModuleCategory(str, Enum):
    WORKBENCH = "workbench"
    AGENT = "agent"
    KNOWLEDGE = "knowledge"
    CAPABILITY = "capability"
    GOVERNANCE = "governance"
    OBSERVABILITY = "observability"
    SYSTEM = "system"


@dataclass
class Persona:
    persona_id: str
    name: str
    description: str
    responsibilities: list[str]
    pain_points: list[str]


@dataclass
class PlatformModule:
    module_id: str
    name: str
    category: ModuleCategory
    description: str
    features: list[str]
    priority: RequirementPriority


@dataclass
class UserStory:
    story_id: str
    persona: str
    title: str
    story: str
    acceptance_criteria: list[str]
    priority: RequirementPriority


@dataclass
class PageRequirement:
    page_id: str
    name: str
    route: str
    module_id: str
    description: str
    key_components: list[str]


@dataclass
class ApiRequirement:
    api_id: str
    method: str
    path: str
    module_id: str
    description: str
    priority: RequirementPriority


@dataclass
class EntityRequirement:
    entity_id: str
    name: str
    description: str
    fields: list[str]


@dataclass
class MVPScope:
    included: list[str] = field(default_factory=list)
    excluded: list[str] = field(default_factory=list)
    success_metrics: list[str] = field(default_factory=list)


@dataclass
class RequirementReport:
    title: str
    personas: list[Persona]
    modules: list[PlatformModule]
    user_stories: list[UserStory]
    pages: list[PageRequirement]
    apis: list[ApiRequirement]
    entities: list[EntityRequirement]
    mvp_scope: MVPScope
```

---

## 四十四、需求目录 catalog.py
打开：

```text
app/platform_requirements/catalog.py
```

写入：

```python
from app.platform_requirements.schemas import (
    ApiRequirement,
    EntityRequirement,
    ModuleCategory,
    MVPScope,
    PageRequirement,
    Persona,
    PlatformModule,
    RequirementPriority,
    UserStory,
)


PERSONAS = [
    Persona(
        persona_id="platform_admin",
        name="平台管理员",
        description="负责平台全局配置、用户、权限、模型和审计。",
        responsibilities=[
            "管理用户和角色",
            "管理模型 Provider",
            "配置全局安全策略",
            "查看审计日志",
        ],
        pain_points=[
            "多个业务团队重复建设 Agent",
            "模型和工具缺少统一管理",
            "成本和安全风险不可控",
        ],
    ),
    Persona(
        persona_id="agent_creator",
        name="Agent 创建者",
        description="负责创建、配置、调试和发布业务 Agent。",
        responsibilities=[
            "创建 Agent",
            "配置 Prompt",
            "绑定知识库",
            "绑定 Tool 和 MCP",
            "发布 Agent",
        ],
        pain_points=[
            "每个 Agent 都从 0 开发成本高",
            "Prompt 修改没有版本记录",
            "调试过程缺少 Trace",
        ],
    ),
    Persona(
        persona_id="business_user",
        name="业务使用者",
        description="使用 Agent 完成业务问答、查询、分析和辅助操作。",
        responsibilities=[
            "使用 Agent 提问",
            "查看引用来源",
            "触发低风险工具",
            "提交反馈",
        ],
        pain_points=[
            "资料分散在多个系统",
            "重复查询效率低",
            "新人不熟悉业务规则",
        ],
    ),
    Persona(
        persona_id="approver",
        name="审批人",
        description="负责审批高风险 Tool / MCP 调用。",
        responsibilities=[
            "查看审批上下文",
            "审批退款、发邮件、导出等动作",
            "追踪审批记录",
        ],
        pain_points=[
            "Agent 自动执行高风险动作风险高",
            "审批缺少上下文无法判断",
        ],
    ),
    Persona(
        persona_id="operator",
        name="运维观测人员",
        description="负责排查 Agent 运行问题、成本问题和安全事件。",
        responsibilities=[
            "查看 Trace",
            "排查错误",
            "查看成本",
            "处理告警",
        ],
        pain_points=[
            "Agent 为什么答错难定位",
            "不知道哪一步慢",
            "不知道哪个 Agent 成本高",
        ],
    ),
]


MODULES = [
    PlatformModule(
        module_id="dashboard",
        name="工作台 Dashboard",
        category=ModuleCategory.WORKBENCH,
        description="展示平台运行状态、成本、告警和待办。",
        features=[
            "指标卡片",
            "成本趋势",
            "热门 Agent",
            "待审批列表",
            "最近 Trace",
        ],
        priority=RequirementPriority.MUST,
    ),
    PlatformModule(
        module_id="agent_management",
        name="Agent 管理",
        category=ModuleCategory.AGENT,
        description="创建、配置、调试、发布和版本化 Agent。",
        features=[
            "Agent 列表",
            "Agent 创建",
            "Prompt 配置",
            "模型选择",
            "知识库绑定",
            "Tool / MCP 绑定",
            "发布管理",
        ],
        priority=RequirementPriority.MUST,
    ),
    PlatformModule(
        module_id="knowledge_base",
        name="知识库管理",
        category=ModuleCategory.KNOWLEDGE,
        description="上传企业文档并构建 RAG 知识库。",
        features=[
            "知识库创建",
            "文档上传",
            "文档解析",
            "Chunk 切分",
            "Embedding 入库",
            "召回测试",
        ],
        priority=RequirementPriority.MUST,
    ),
    PlatformModule(
        module_id="tool_management",
        name="Tool 管理",
        category=ModuleCategory.CAPABILITY,
        description="管理 Agent 可调用的业务工具。",
        features=[
            "Tool 注册",
            "Tool Schema",
            "Tool 测试",
            "权限配置",
            "风险等级",
            "调用日志",
        ],
        priority=RequirementPriority.MUST,
    ),
    PlatformModule(
        module_id="mcp_management",
        name="MCP 管理",
        category=ModuleCategory.CAPABILITY,
        description="管理 MCP Server、MCP Tool 和 MCP Resource。",
        features=[
            "MCP Server 注册",
            "连接测试",
            "Tool 同步",
            "Resource 同步",
            "权限配置",
            "调用日志",
        ],
        priority=RequirementPriority.MUST,
    ),
    PlatformModule(
        module_id="governance",
        name="权限、成本与安全治理",
        category=ModuleCategory.GOVERNANCE,
        description="统一管理权限、审批、成本、限流和安全事件。",
        features=[
            "权限管理",
            "审批管理",
            "成本看板",
            "限流配置",
            "安全事件",
            "审计日志",
        ],
        priority=RequirementPriority.SHOULD,
    ),
    PlatformModule(
        module_id="observability",
        name="可观测与 Trace",
        category=ModuleCategory.OBSERVABILITY,
        description="追踪 Agent Run 的 LLM、RAG、Tool、MCP 和成本。",
        features=[
            "Trace 列表",
            "Trace Tree",
            "LLM 调用日志",
            "RAG 检索日志",
            "Tool / MCP 调用日志",
            "错误分析",
        ],
        priority=RequirementPriority.MUST,
    ),
]


USER_STORIES = [
    UserStory(
        story_id="story_create_agent",
        persona="Agent 创建者",
        title="创建客服 Agent",
        story="作为 Agent 创建者，我希望可以创建一个客服 Agent，并配置模型、Prompt、知识库和工具，这样客服团队可以统一使用它回答售后问题。",
        acceptance_criteria=[
            "可以创建 Agent",
            "可以配置 Prompt",
            "可以选择模型",
            "可以绑定知识库",
            "可以绑定 Tool",
            "可以发布 Agent",
        ],
        priority=RequirementPriority.MUST,
    ),
    UserStory(
        story_id="story_upload_kb",
        persona="知识库管理员",
        title="上传售后政策文档",
        story="作为知识库管理员，我希望上传售后政策文档后，系统自动解析、切分和向量化，这样 Agent 可以基于最新政策回答问题。",
        acceptance_criteria=[
            "可以上传文档",
            "可以查看解析状态",
            "可以查看 Chunk 数量",
            "可以进行召回测试",
            "回答可以展示引用来源",
        ],
        priority=RequirementPriority.MUST,
    ),
    UserStory(
        story_id="story_chat_agent",
        persona="业务使用者",
        title="使用 Agent 处理客户问题",
        story="作为客服人员，我希望在 Chat 页面输入客户问题，Agent 能结合知识库和订单工具给出回答。",
        acceptance_criteria=[
            "可以选择 Agent",
            "可以发送问题",
            "可以看到流式回答",
            "可以看到引用来源",
            "可以看到工具调用状态",
        ],
        priority=RequirementPriority.MUST,
    ),
    UserStory(
        story_id="story_approval",
        persona="审批人",
        title="审批高风险退款",
        story="作为客服主管，我希望可以审批 Agent 发起的退款请求，避免 Agent 直接执行高风险动作。",
        acceptance_criteria=[
            "高风险 Tool 创建审批单",
            "审批人可查看上下文",
            "审批人可通过或拒绝",
            "审批结果写入审计日志",
        ],
        priority=RequirementPriority.SHOULD,
    ),
]


PAGES = [
    PageRequirement(
        page_id="page_dashboard",
        name="工作台",
        route="/dashboard",
        module_id="dashboard",
        description="展示平台总览数据。",
        key_components=[
            "指标卡片",
            "成本趋势图",
            "待审批列表",
            "最近 Trace",
        ],
    ),
    PageRequirement(
        page_id="page_agents",
        name="Agent 列表",
        route="/agents",
        module_id="agent_management",
        description="管理所有 Agent。",
        key_components=[
            "搜索框",
            "Agent 表格",
            "创建按钮",
            "状态筛选",
        ],
    ),
    PageRequirement(
        page_id="page_agent_editor",
        name="Agent 编辑",
        route="/agents/:id/edit",
        module_id="agent_management",
        description="编辑 Agent 配置。",
        key_components=[
            "基础信息表单",
            "Prompt 编辑器",
            "模型选择",
            "知识库选择",
            "Tool / MCP 选择",
            "发布按钮",
        ],
    ),
    PageRequirement(
        page_id="page_agent_debug",
        name="Agent 调试",
        route="/agents/:id/debug",
        module_id="agent_management",
        description="调试 Agent 问答和执行过程。",
        key_components=[
            "Chat 面板",
            "引用来源",
            "Tool 调用日志",
            "Trace Timeline",
        ],
    ),
    PageRequirement(
        page_id="page_kb",
        name="知识库列表",
        route="/knowledge-bases",
        module_id="knowledge_base",
        description="管理知识库。",
        key_components=[
            "知识库表格",
            "创建知识库",
            "文档数量",
            "召回测试入口",
        ],
    ),
    PageRequirement(
        page_id="page_trace_detail",
        name="Trace 详情",
        route="/traces/:trace_id",
        module_id="observability",
        description="查看 Agent Run 执行链路。",
        key_components=[
            "Trace Tree",
            "Span Detail",
            "Token Cost",
            "Error Panel",
        ],
    ),
]


APIS = [
    ApiRequirement(
        api_id="api_list_agents",
        method="GET",
        path="/api/v1/agents",
        module_id="agent_management",
        description="查询 Agent 列表。",
        priority=RequirementPriority.MUST,
    ),
    ApiRequirement(
        api_id="api_create_agent",
        method="POST",
        path="/api/v1/agents",
        module_id="agent_management",
        description="创建 Agent。",
        priority=RequirementPriority.MUST,
    ),
    ApiRequirement(
        api_id="api_debug_agent",
        method="POST",
        path="/api/v1/agents/{agent_id}/debug",
        module_id="agent_management",
        description="调试 Agent。",
        priority=RequirementPriority.MUST,
    ),
    ApiRequirement(
        api_id="api_upload_document",
        method="POST",
        path="/api/v1/knowledge-bases/{kb_id}/documents",
        module_id="knowledge_base",
        description="上传知识库文档。",
        priority=RequirementPriority.MUST,
    ),
    ApiRequirement(
        api_id="api_retrieval_test",
        method="POST",
        path="/api/v1/knowledge-bases/{kb_id}/retrieval-test",
        module_id="knowledge_base",
        description="知识库召回测试。",
        priority=RequirementPriority.MUST,
    ),
    ApiRequirement(
        api_id="api_list_traces",
        method="GET",
        path="/api/v1/traces",
        module_id="observability",
        description="查询 Trace 列表。",
        priority=RequirementPriority.MUST,
    ),
    ApiRequirement(
        api_id="api_trace_detail",
        method="GET",
        path="/api/v1/traces/{trace_id}",
        module_id="observability",
        description="查询 Trace 详情。",
        priority=RequirementPriority.MUST,
    ),
]


ENTITIES = [
    EntityRequirement(
        entity_id="entity_agent",
        name="Agent",
        description="Agent 应用定义。",
        fields=[
            "agent_id",
            "tenant_id",
            "name",
            "code",
            "description",
            "status",
            "created_by",
            "created_at",
        ],
    ),
    EntityRequirement(
        entity_id="entity_agent_version",
        name="AgentVersion",
        description="Agent 版本配置。",
        fields=[
            "version_id",
            "agent_id",
            "version",
            "system_prompt",
            "model_config",
            "knowledge_base_ids",
            "tool_ids",
            "mcp_server_ids",
            "status",
        ],
    ),
    EntityRequirement(
        entity_id="entity_knowledge_base",
        name="KnowledgeBase",
        description="知识库定义。",
        fields=[
            "kb_id",
            "tenant_id",
            "name",
            "embedding_model",
            "chunk_strategy",
            "retrieval_strategy",
            "status",
        ],
    ),
    EntityRequirement(
        entity_id="entity_tool",
        name="ToolDefinition",
        description="业务工具定义。",
        fields=[
            "tool_id",
            "tenant_id",
            "name",
            "schema",
            "risk_level",
            "requires_approval",
            "status",
        ],
    ),
    EntityRequirement(
        entity_id="entity_trace",
        name="Trace",
        description="Agent Run 执行追踪。",
        fields=[
            "trace_id",
            "run_id",
            "tenant_id",
            "agent_id",
            "user_id",
            "status",
            "total_latency_ms",
            "total_tokens",
            "total_cost",
        ],
    ),
]


MVP_SCOPE = MVPScope(
    included=[
        "Agent 创建、编辑、发布",
        "模型配置",
        "Prompt 配置",
        "知识库上传和召回",
        "Tool 注册和调用",
        "MCP Server 注册和调用",
        "Chat 调试",
        "Agent Run Trace",
        "基础权限",
        "基础成本统计",
        "Docker 一键启动",
    ],
    excluded=[
        "复杂工作流低代码编排器",
        "复杂商业计费系统",
        "企业 SSO",
        "多集群部署",
        "完整插件市场",
    ],
    success_metrics=[
        "可以创建并发布一个客服 Agent",
        "Agent 可以绑定知识库并回答问题",
        "Agent 可以调用一个 Demo Tool",
        "Agent 可以调用一个 Demo MCP Tool",
        "每次运行都有 Trace",
        "Docker Compose 可以一键启动",
    ],
)
```

---

## 四十五、封装 Service
打开：

```text
app/platform_requirements/service.py
```

写入：

```python
from dataclasses import asdict

from app.platform_requirements.catalog import (
    APIS,
    ENTITIES,
    MODULES,
    MVP_SCOPE,
    PAGES,
    PERSONAS,
    USER_STORIES,
)
from app.platform_requirements.schemas import RequirementReport


class PlatformRequirementsService:
    def list_personas(self) -> list[dict]:
        return [asdict(item) for item in PERSONAS]

    def list_modules(self) -> list[dict]:
        return [asdict(item) for item in MODULES]

    def list_user_stories(self) -> list[dict]:
        return [asdict(item) for item in USER_STORIES]

    def list_pages(self) -> list[dict]:
        return [asdict(item) for item in PAGES]

    def list_apis(self) -> list[dict]:
        return [asdict(item) for item in APIS]

    def list_entities(self) -> list[dict]:
        return [asdict(item) for item in ENTITIES]

    def get_mvp_scope(self) -> dict:
        return asdict(MVP_SCOPE)

    def build_report(self) -> dict:
        report = RequirementReport(
            title="Enterprise AI Agent Platform 需求分析报告",
            personas=PERSONAS,
            modules=MODULES,
            user_stories=USER_STORIES,
            pages=PAGES,
            apis=APIS,
            entities=ENTITIES,
            mvp_scope=MVP_SCOPE,
        )

        return asdict(report)

    def build_markdown_report(self) -> str:
        lines: list[str] = []

        lines.append("# Enterprise AI Agent Platform 需求分析报告")
        lines.append("")

        lines.append("## 一、用户角色")
        for persona in PERSONAS:
            lines.append(f"### {persona.name}")
            lines.append(persona.description)
            lines.append("")
            lines.append("职责：")
            for item in persona.responsibilities:
                lines.append(f"- {item}")
            lines.append("")
            lines.append("痛点：")
            for item in persona.pain_points:
                lines.append(f"- {item}")
            lines.append("")

        lines.append("## 二、核心模块")
        for module in MODULES:
            lines.append(f"### {module.name}")
            lines.append(module.description)
            lines.append(f"优先级：{module.priority.value}")
            lines.append("")
            for feature in module.features:
                lines.append(f"- {feature}")
            lines.append("")

        lines.append("## 三、MVP 范围")
        lines.append("### 包含")
        for item in MVP_SCOPE.included:
            lines.append(f"- {item}")

        lines.append("")
        lines.append("### 暂不包含")
        for item in MVP_SCOPE.excluded:
            lines.append(f"- {item}")

        lines.append("")
        lines.append("### 成功标准")
        for item in MVP_SCOPE.success_metrics:
            lines.append(f"- {item}")

        return "\n".join(lines)


platform_requirements_service = PlatformRequirementsService()
```

---

## 四十六、Demo 01：用户角色
打开：

```text
app/platform_requirements/demo_01_personas.py
```

写入：

```python
from app.platform_requirements.service import platform_requirements_service


def main():
    personas = platform_requirements_service.list_personas()

    for persona in personas:
        print(persona["name"])
        print("职责：", persona["responsibilities"])
        print("痛点：", persona["pain_points"])
        print("=" * 100)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch68_01_personas.py
```

写入：

```python
from app.platform_requirements.demo_01_personas import main


if __name__ == "__main__":
    main()
```

---

## 四十七、Demo 02：模块清单
打开：

```text
app/platform_requirements/demo_02_modules.py
```

写入：

```python
from app.platform_requirements.service import platform_requirements_service


def main():
    modules = platform_requirements_service.list_modules()

    for module in modules:
        print(module["name"], module["priority"])
        for feature in module["features"]:
            print("-", feature)
        print("=" * 100)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch68_02_modules.py
```

写入：

```python
from app.platform_requirements.demo_02_modules import main


if __name__ == "__main__":
    main()
```

---

## 四十八、Demo 03：用户故事
打开：

```text
app/platform_requirements/demo_03_user_stories.py
```

写入：

```python
from app.platform_requirements.service import platform_requirements_service


def main():
    stories = platform_requirements_service.list_user_stories()

    for story in stories:
        print(story["title"])
        print(story["story"])
        print("验收标准：")
        for item in story["acceptance_criteria"]:
            print("-", item)
        print("=" * 100)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch68_03_user_stories.py
```

写入：

```python
from app.platform_requirements.demo_03_user_stories import main


if __name__ == "__main__":
    main()
```

---

## 四十九、Demo 04：MVP 范围
打开：

```text
app/platform_requirements/demo_04_mvp_scope.py
```

写入：

```python
from app.platform_requirements.service import platform_requirements_service


def main():
    scope = platform_requirements_service.get_mvp_scope()

    print("MVP 包含：")
    for item in scope["included"]:
        print("-", item)

    print("=" * 100)

    print("MVP 暂不包含：")
    for item in scope["excluded"]:
        print("-", item)

    print("=" * 100)

    print("成功标准：")
    for item in scope["success_metrics"]:
        print("-", item)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch68_04_mvp_scope.py
```

写入：

```python
from app.platform_requirements.demo_04_mvp_scope import main


if __name__ == "__main__":
    main()
```

---

## 五十、Demo 05：API 清单
打开：

```text
app/platform_requirements/demo_05_api_inventory.py
```

写入：

```python
from app.platform_requirements.service import platform_requirements_service


def main():
    apis = platform_requirements_service.list_apis()

    for api in apis:
        print(
            api["method"],
            api["path"],
            api["priority"],
            api["description"],
        )


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch68_05_api_inventory.py
```

写入：

```python
from app.platform_requirements.demo_05_api_inventory import main


if __name__ == "__main__":
    main()
```

---

## 五十一、Demo 06：需求报告
打开：

```text
app/platform_requirements/demo_06_requirement_report.py
```

写入：

```python
from app.platform_requirements.service import platform_requirements_service


def main():
    report = platform_requirements_service.build_markdown_report()

    print(report)


if __name__ == "__main__":
    main()
```

脚本：

```text
scripts/test_ch68_06_requirement_report.py
```

写入：

```python
from app.platform_requirements.demo_06_requirement_report import main


if __name__ == "__main__":
    main()
```

---

## 五十二、FastAPI Router
打开：

```text
app/api/v1/platform_requirements.py
```

写入：

```python
from fastapi import APIRouter

from app.platform_requirements.service import platform_requirements_service
from app.schemas.response import ApiResponse


router = APIRouter()


@router.get(
    "/platform-requirements/personas",
    response_model=ApiResponse[list[dict]],
)
async def personas() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=platform_requirements_service.list_personas()
    )


@router.get(
    "/platform-requirements/modules",
    response_model=ApiResponse[list[dict]],
)
async def modules() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=platform_requirements_service.list_modules()
    )


@router.get(
    "/platform-requirements/user-stories",
    response_model=ApiResponse[list[dict]],
)
async def user_stories() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=platform_requirements_service.list_user_stories()
    )


@router.get(
    "/platform-requirements/pages",
    response_model=ApiResponse[list[dict]],
)
async def pages() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=platform_requirements_service.list_pages()
    )


@router.get(
    "/platform-requirements/apis",
    response_model=ApiResponse[list[dict]],
)
async def apis() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=platform_requirements_service.list_apis()
    )


@router.get(
    "/platform-requirements/entities",
    response_model=ApiResponse[list[dict]],
)
async def entities() -> ApiResponse[list[dict]]:
    return ApiResponse[list[dict]](
        data=platform_requirements_service.list_entities()
    )


@router.get(
    "/platform-requirements/mvp-scope",
    response_model=ApiResponse[dict],
)
async def mvp_scope() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=platform_requirements_service.get_mvp_scope()
    )


@router.get(
    "/platform-requirements/report",
    response_model=ApiResponse[dict],
)
async def report() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data=platform_requirements_service.build_report()
    )


@router.get(
    "/platform-requirements/report/markdown",
    response_model=ApiResponse[dict],
)
async def markdown_report() -> ApiResponse[dict]:
    return ApiResponse[dict](
        data={
            "markdown": platform_requirements_service.build_markdown_report()
        }
    )
```

注册 Router：

```python
from app.api.v1.platform_requirements import router as platform_requirements_router

api_router.include_router(
    platform_requirements_router,
    tags=["Platform Requirements"],
)
```

---

## 五十三、接口测试
启动：

```bash
uv run uvicorn app.main:app --reload
```

查看用户角色：

```bash
curl http://127.0.0.1:8000/api/v1/platform-requirements/personas
```

查看模块：

```bash
curl http://127.0.0.1:8000/api/v1/platform-requirements/modules
```

查看 MVP：

```bash
curl http://127.0.0.1:8000/api/v1/platform-requirements/mvp-scope
```

查看需求报告：

```bash
curl http://127.0.0.1:8000/api/v1/platform-requirements/report/markdown
```

---

## 五十四、需求评审清单
需求分析完成后，要开需求评审。

评审问题：

```text
1. 目标用户是否清楚？
2. 核心业务场景是否清楚？
3. MVP 范围是否过大？
4. 页面清单是否完整？
5. 后端模块是否清楚？
6. 核心实体是否清楚？
7. 权限点是否清楚？
8. 高风险动作是否有审批？
9. 成本和安全是否考虑？
10. Trace 和审计是否考虑？
```

---

## 五十五、需求风险清单
常见风险：

```text
1. 平台想做得太大
2. MVP 失控
3. Agent 创建流程太复杂
4. 知识库效果不稳定
5. Tool / MCP 接入成本高
6. 权限模型设计太晚
7. 成本统计上线后才补
8. Trace 没有提前设计
9. 前端页面过多导致延期
10. 模型 API Key 和数据安全风险
```

应对策略：

```text
1. 先做一个客服 Agent 闭环
2. 先支持一个模型 Provider
3. 先支持一种知识库流程
4. 先支持 Demo Tool 和 Demo MCP
5. 先做基础 Trace
6. 治理能力先做最小可用
7. 后续逐步增强
```

---

## 五十六、项目难点一：MVP 边界控制
面试可以这样讲：

```text
企业级 AI Agent 平台很容易做大，因为它涉及 Agent 创建、模型、Prompt、知识库、Tool、MCP、权限、成本、安全、Trace 和部署。

我的做法是先定义 MVP，只做最小闭环。比如先支持创建一个 Agent，绑定一个模型、一个知识库、一个 Tool、一个 MCP Server，然后能在 Chat 页面调试，并记录 Trace 和成本。复杂审批流、A/B 测试、灰度发布、SSO、商业计费都放到后续版本。
```

---

## 五十七、项目难点二：需求从业务闭环出发
可以这样讲：

```text
我不会一开始就按技术点堆模块，而是先从业务闭环出发。

比如客服 Agent 的闭环是：创建 Agent、配置 Prompt、绑定售后知识库、绑定订单查询工具、客服提问、Agent 检索规则、调用订单工具、生成回答、记录 Trace、用户反馈。这个闭环跑通以后，再扩展更多 Agent 类型和治理能力。
```

---

## 五十八、项目难点三：平台能力和业务 Agent 解耦
可以这样讲：

```text
平台能力和业务 Agent 要解耦。

平台负责模型网关、知识库、Tool Registry、MCP Gateway、权限、成本、安全、可观测和部署。业务 Agent 只负责定义自己的角色、Prompt、知识库绑定、工具绑定和运行参数。

这样新增一个销售 Agent、HR Agent、研发 Agent 时，不需要重新开发底层能力，只需要配置和少量扩展。
```

---

## 五十九、项目难点四：治理能力前置设计
可以这样讲：

```text
AI Agent 平台的权限、成本、安全和 Trace 不能等上线后再补。

因为 Agent 会访问知识库、调用工具、连接 MCP Server，如果没有权限和审计，风险很大；如果没有成本统计，Token 很容易烧爆；如果没有 Trace，回答错了也没法排查。所以我会在需求阶段就把治理能力作为平台基础能力设计进去。
```

---

## 六十、简历亮点怎么写
```bash
企业级 AI Agent 平台需求分析与产品架构：
负责 Enterprise AI Agent Platform 的需求分析和产品架构设计，从平台管理员、Agent 创建者、知识库管理员、Tool / MCP 管理员、业务使用者、审批人和运维观测人员等角色出发，拆解企业客服、知识库问答、销售助手、研发效能、数据分析、HR 政策、合规风控和 Deep Research 等核心业务场景。

在需求建模上，将平台拆分为工作台、Agent 管理、模型管理、Prompt 管理、知识库管理、Tool 管理、MCP 管理、会话运行、权限审批、成本限流、安全审计和可观测运维等模块，明确前端页面清单、后端服务边界、核心数据实体、权限点、API 清单、MVP 范围、版本规划和验收标准。

通过 MoSCoW 方法控制需求优先级，先实现 Agent 创建、模型配置、知识库绑定、Tool / MCP 接入、Chat 调试、Trace 追踪、基础权限和 Docker 一键启动的最小闭环，再逐步扩展审批流、成本看板、安全测试、Prompt 版本、Agent 灰度和企业级治理能力。
```

---

## 六十一、面试回答：企业级 AI Agent 平台怎么做需求分析
```bash
我会先从用户角色和业务场景入手，而不是直接从技术模块入手。

第一步先明确平台有哪些用户，比如平台管理员、Agent 创建者、知识库管理员、Tool / MCP 管理员、业务使用者、审批人和运维人员。

第二步拆业务场景，比如客服 Agent、企业知识库问答、销售助手、研发效能、数据分析和合规 Agent。

第三步再沉淀平台模块，包括 Agent 管理、模型管理、Prompt 管理、知识库管理、Tool 管理、MCP 管理、权限审批、成本限流、安全审计和 Trace 可观测。

最后定义 MVP，只做最小闭环：创建 Agent、绑定模型、绑定知识库、绑定 Tool / MCP、Chat 调试、Trace 记录和 Docker 启动。这样可以避免需求过大导致项目失控。
```

---

## 六十二、面试回答：MVP 怎么控制
```text
我会把 MVP 控制在“一个 Agent 从创建到使用再到观测”的完整闭环。

比如先做客服 Agent：能创建 Agent，配置 Prompt，选择模型，绑定售后知识库，绑定订单查询 Tool，Chat 页面能提问，回答能展示引用来源，Tool 调用能记录，Trace 能追踪，成本能统计。

复杂功能比如 Prompt A/B Test、灰度发布、商业计费、企业 SSO、复杂工作流编排先不做。这样 MVP 虽然小，但业务闭环完整，可以演示、可以交付、可以继续迭代。
```

---

## 六十三、面试回答：为什么 Agent 平台不是一个聊天框
```text
因为聊天框只是入口，不是平台。

企业级 Agent 平台要解决的是 Agent 的创建、配置、发布、治理和运营。它要支持模型管理、Prompt 版本、知识库管理、Tool / MCP 接入、权限控制、成本统计、安全防护、Trace 可观测、审批和审计。

如果只有聊天框，没有这些治理能力，企业很难把 Agent 真正放到生产环境使用。
```

---

## 六十四、面试回答：平台能力和业务能力怎么拆
```text
我会把平台能力和业务 Agent 解耦。

平台能力包括 Model Gateway、RAG Service、Tool Registry、MCP Gateway、Permission Service、Cost Service、Security Guard、Trace Service 和 Deployment。业务 Agent 只保存自己的配置，比如角色、Prompt、模型、知识库、工具、MCP Server 和运行参数。

这样新增一个客服 Agent、销售 Agent、HR Agent 时，不需要重写底层能力，只需要新增 Agent 配置和少量业务工具。
```

---

## 六十五、常见错误一：直接做聊天框

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
只做一个 Chat 页面，然后接一个模型。
```

正确：

```text
先定义平台模块：Agent、模型、知识库、Tool、MCP、权限、成本、安全、Trace。
```

---

## 六十六、常见错误二：MVP 范围太大
错误：

```text
第一版就要做完整低代码编排器、插件市场、SSO、商业计费、灰度发布。
```

正确：

```text
第一版先跑通一个 Agent 创建到使用的闭环。
```

---

## 六十七、常见错误三：不拆用户角色
错误：

```text
所有功能都给一个管理员。
```

正确：

```text
区分平台管理员、Agent 创建者、业务使用者、审批人、运维人员。
```

---

## 六十八、常见错误四：治理能力后补

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
先上线 Agent，权限、成本、安全、Trace 后面再说。
```

正确：

```text
需求阶段就把权限、成本、安全、Trace 作为基础能力。
```

---

## 六十九、常见错误五：只按技术模块拆需求
错误：

```text
LangGraph 模块、RAG 模块、MCP 模块、LLM 模块。
```

正确：

```text
先按业务闭环拆，再沉淀技术能力。
```

---

## 七十、本章完整复习
这一章我们完成了：

```text
1. 理解为什么企业级 Agent 平台要先做需求分析
2. 明确平台愿景
3. 拆解平台目标用户
4. 拆解平台核心业务场景
5. 设计 12 个核心模块
6. 设计工作台 Dashboard
7. 设计 Agent 管理
8. 设计模型管理
9. 设计 Prompt 管理
10. 设计知识库管理
11. 设计 Tool 管理
12. 设计 MCP 管理
13. 设计会话与运行管理
14. 设计权限与审批
15. 设计成本与限流
16. 设计安全与审计
17. 设计可观测与运维
18. 定义 MVP 范围
19. 规划 V0.1 到 V1.0
20. 梳理前端页面清单
21. 梳理前端菜单结构
22. 梳理后端服务清单
23. 梳理核心数据实体
24. 梳理核心 ER 关系
25. 编写用户故事
26. 编写验收标准
27. 梳理关键业务流程
28. 使用 MoSCoW 管理优先级
29. 梳理非功能需求
30. 梳理核心权限点
31. 梳理核心 API 清单
32. 实现 platform_requirements 模块
33. 实现需求目录 catalog
34. 实现需求报告生成 Service
35. 实现 FastAPI Router
36. 跑通用户角色 Demo
37. 跑通模块清单 Demo
38. 跑通用户故事 Demo
39. 跑通 MVP 范围 Demo
40. 跑通 API 清单 Demo
41. 跑通需求报告 Demo
42. 准备需求评审清单
43. 准备需求风险清单
44. 准备简历亮点
45. 准备面试话术
46. 总结常见错误
```

---

## 七十一、课后任务一：补充业务场景
要求：

```text
1. 在 PERSONAS 里增加“销售负责人”
2. 在 MODULES 里增加“销售 Agent 场景”
3. 在 USER_STORIES 里增加销售助手用户故事
4. 输出需求报告
```

---

## 七十二、课后任务二：补充页面清单
要求：

```text
1. 增加成本看板页
2. 增加审批列表页
3. 增加安全事件页
4. 增加 MCP Server 详情页
5. 重新输出页面列表
```

---

## 七十三、课后任务三：补充 API 清单
要求：

```text
1. 增加 Agent 发布接口
2. 增加 Tool 测试接口
3. 增加 MCP 连接测试接口
4. 增加审批通过接口
5. 增加成本汇总接口
```

---

## 七十四、课后任务四：做一份 PRD
要求：

```text
基于本章内容，整理一份 PRD，至少包含：

1. 背景
2. 目标
3. 用户角色
4. 业务流程
5. 功能模块
6. 页面清单
7. 接口清单
8. 数据实体
9. MVP 范围
10. 验收标准
```

---

## 七十五、课后任务五：设计客服 Agent MVP
要求：

```text
围绕客服 Agent，单独写一份 MVP 需求：

1. 客服要解决什么问题
2. 需要哪些知识库
3. 需要哪些 Tool
4. 哪些动作需要审批
5. Chat 页面怎么设计
6. Trace 怎么展示
7. 怎么验收
```

---

## 七十六、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 68 章我们就讲完了。

这一章开始，我们正式进入毕业项目：

## Enterprise AI Agent Platform
这一章不是直接写业务代码，而是做需求分析。

大家要记住：

```text
企业级 AI Agent 平台，不是一个聊天框。
它是一套支持 Agent 创建、配置、发布、治理、观测和运营的平台。
```

我们从用户角色开始拆：

```text
平台管理员
Agent 创建者
知识库管理员
Tool / MCP 管理员
业务使用者
审批人
运维观测人员
```

然后拆业务场景：

```text
客服 Agent
知识库问答 Agent
销售助手 Agent
研发效能 Agent
数据分析 Agent
HR 政策 Agent
合规风控 Agent
Deep Research Agent
```

再沉淀平台模块：

```text
工作台
Agent 管理
模型管理
Prompt 管理
知识库管理
Tool 管理
MCP 管理
会话运行
权限审批
成本限流
安全审计
可观测运维
```

最重要的是：

```text
MVP 一定要控住。
```

第一版先跑通一个闭环：

```bash
创建 Agent
配置模型
配置 Prompt
绑定知识库
绑定 Tool / MCP
Chat 调试
Trace 追踪
基础权限
基础成本
Docker 启动
```

面试里你可以这样总结：

```text
我做企业级 AI Agent 平台需求分析时，会先从用户角色和业务场景入手，而不是直接堆技术模块。先明确平台管理员、Agent 创建者、业务使用者、审批人和运维人员的诉求，再拆客服、知识库、销售、研发、数据分析等核心场景，最后沉淀 Agent 管理、模型管理、Prompt 管理、知识库、Tool、MCP、权限、成本、安全和可观测模块。MVP 阶段只做一个 Agent 从创建到使用再到 Trace 追踪的最小闭环，避免需求过大导致项目失控。
```

==这就是企业级 AI Agent 平台需求分析的核心。==

---

---

> [!success] 一句话带走
> ==平台项目的第一步不是选技术栈，是把模块清单和用户故事定下来。==

> [!quote] 关于本文档
> 由原始讲义 `第 68 章｜企业级 AI Agent 平台需求分析.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
