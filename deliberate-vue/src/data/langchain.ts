/**
 * LangChain 知识库内容（结构化数据）
 * ------------------------------------------------------------
 * 来源：Obsidian 笔记《10-网上精选 中间件执行语义与工程化》+
 *       V1.0 课程体系（00–09）。网上素材见腾讯云《万字拆解 Agent Harness》、
 *       langchaincn.com、官方文档 v1。
 *
 * 这个文件只放内容，不含样式。想增删章节/条目，改这里即可，页面自动渲染。
 * 块类型 block.type：
 *   'callout'  { tone, title, text }       高亮提示框
 *   'paragraph'{ text }                    普通段落
 *   'table'    { head: string[], rows: string[][] }
 *   'code'     { lang, code }              代码块
 *   'cards'    { items: {tag,title,desc}[] }卡片网格
 *   'steps'    { items: {n,title,desc}[] }  流程步骤（带连线）
 *   'pills'    { items: {label,text}[] }    关键词条
 */

export type CalloutTone = 'tldr' | 'info' | 'tip' | 'important' | 'warning' | 'danger'

export interface LcBlock {
  type: 'callout' | 'paragraph' | 'table' | 'code' | 'cards' | 'steps' | 'pills'
  tone?: CalloutTone
  title?: string
  text?: string
  head?: string[]
  rows?: string[][]
  lang?: string
  code?: string
  items?: Array<{ tag?: string; title?: string; desc?: string; label?: string; n?: string; text?: string }>
}

export interface LcSection {
  id: string
  num: string
  tag: string
  title: string
  desc: string
  blocks: LcBlock[]
}

export const langchainMeta = {
  eyebrow: '// DOMAIN :: LANGCHAIN · V1.x',
  title: 'LangChain',
  desc: '中间件执行语义 · 三层框架选型 · 上下文工程 · 生产化落地',
  version: 'LangChain 1.x（v1 GA 2025-10）',
  noteCount: 23,
  sourceNote: '10-网上精选 中间件执行语义与工程化',
}

export const langchainSections: LcSection[] = [
  {
    id: 'overview',
    num: '00',
    tag: 'OVERVIEW',
    title: '总览 · 这一篇讲什么',
    desc: '课程笔记 `01–09` 已覆盖 V1.0 完整体系；本篇是增量，专补三处课程只讲到"了解层"的空白。',
    blocks: [
      {
        type: 'callout',
        tone: 'tldr',
        title: '一句话',
        text: 'LangChain 1.0 = 建在 LangGraph 之上的 Agent 工程化框架。主线：Model I/O → LCEL 链 → RAG 数据连接 → Agent / 中间件 → FastAPI + LangServe 部署。本篇深挖其中"中间件"与"工程化落地"。',
      },
      {
        type: 'callout',
        tone: 'info',
        title: '三个增量点',
        text: '① 中间件的执行语义（六钩子 + 洋葱模型 + 三条顺序规则）；② 三层框架怎么选（LangChain / LangGraph / Deep Agents）；③ 怎么从"能跑 demo"走到"能上生产"（上下文工程、幂等恢复、会话隔离）。',
      },
      {
        type: 'callout',
        tone: 'warning',
        title: '判断文章跟上 v1 没有',
        text: '看三件套即可：create_agent、middleware=[...]、content_blocks。2023–2024 的 v0.x 教程（AgentExecutor / initialize_agent）不能照抄。网传"官方中文文档"都不是官方，以 docs.langchain.com 为准。',
      },
    ],
  },
  {
    id: 'layers',
    num: '01',
    tag: 'ARCHITECTURE',
    title: '三层框架 · 怎么选',
    desc: '2026 年的框架已不是"一个 LangChain"，而是三层分工。选错层的代价是代码量翻倍或控制力不足。',
    blocks: [
      {
        type: 'table',
        head: ['层', '定位', '一句话场景'],
        rows: [
          ['LangChain\ncreate_agent', '开箱即用的 Agent 框架，构建在 LangGraph 上', '想要一个函数就能跑的 Agent，需要可定制但不必手写流程'],
          ['LangGraph', '底层编排：图结构 + 持久化 + 人在回路', '要把确定性工作流与智能体混合，精确控制每一步'],
          ['Deep Agents', '更高一层：文件系统 + 子智能体 + 自动压缩', '复杂多步任务，代理需要"工作台"和分工'],
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: '大白话',
        text: '像一支装修队：LangChain 是"包工头+标准工具箱"，喊一声就按套路干；LangGraph 是"图纸和施工规范"，自己一砖一瓦控制；Deep Agents 是"带学徒、带仓库的班组"，活儿大而杂时它自己分解、记笔记。大多数人从 LangChain 起步，够用就别往上爬。',
      },
      {
        type: 'callout',
        tone: 'important',
        title: '选型速查',
        text: '快速交付会调工具的助手 → create_agent；需要人工审批/分支/崩溃续跑 → LangGraph；任务复杂、上下文会爆、要子代理分工 → Deep Agents；只是固定步骤串联 → LCEL 管道。',
      },
      {
        type: 'callout',
        tone: 'warning',
        title: '常见误区',
        text: '"用 LangChain 就得先学 LangGraph"——不必。LangGraph 是底层运行时，用 create_agent 时它隐身在后；只有手动编排图时才需深入。先学 create_agent 再学 LangGraph 是平滑路径。',
      },
    ],
  },
  {
    id: 'harness',
    num: '02',
    tag: 'HARNESS',
    title: 'Agent Harness · create_agent 的本质',
    desc: '官方把 create_agent 称为"定义性特征"的载体；拆解视角下它其实是一个 StateGraph 工厂。',
    blocks: [
      {
        type: 'steps',
        items: [
          { n: '1', title: '用户输入', desc: 'messages 消息列表进入 Agent' },
          { n: '2', title: '模型节点', desc: 'call model，判断是否要调工具' },
          { n: '3', title: '工具节点', desc: '有 tool_call → 执行 → ToolMessage 回灌' },
          { n: '4', title: '循环结束', desc: '无 tool_call → 答案取 messages[-1]' },
        ],
      },
      {
        type: 'table',
        head: ['角色', '是什么', '类比'],
        rows: [
          ['模型', '只负责决策（调哪个工具、传什么参数）', '大脑'],
          ['Harness', 'Prompt + 工具 + 中间件，围绕模型循环的一切', '流水线厂房 / 可插拔组件'],
          ['Agent', '模型 + 运行框架', '工人 + 厂房'],
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: '大白话',
        text: 'create_agent 不是某种神奇的新模型，而是搭好了一条"想一想 → 要工具就伸手 → 拿到结果再想 → 直到想完"的流水线。真正决定它聪明程度的，是你塞进去的提示词、工具和中间件（也就是 Harness）。',
      },
    ],
  },
  {
    id: 'middleware',
    num: '03',
    tag: 'MIDDLEWARE · 核心',
    title: '中间件执行语义 · 本篇核心',
    desc: '课程里只标"了解层"，网上最好的文章把它当核心扩展轴。六个钩子、洋葱模型、三条顺序规则。',
    blocks: [
      {
        type: 'callout',
        tone: 'important',
        title: '六个钩子，分两类',
        text: '节点型：before_agent / before_model / after_model / after_agent（收到 state，返回 dict 或 None）。包裹型：wrap_model_call / wrap_tool_call（收到 (request, handler)，自己决定调 handler 零次、一次还是多次）。',
      },
      {
        type: 'table',
        head: ['钩子', '类型', '何时执行', '典型用途'],
        rows: [
          ['before_agent', '节点型', '每次 invoke 一次', '加载记忆、校验输入'],
          ['before_model', '节点型', '每次 LLM 调用前', '更新提示、裁剪消息'],
          ['after_model', '节点型', '每次 LLM 响应后', '校验输出、套护栏'],
          ['after_agent', '节点型', '每次 invoke 结束', '保存结果、清理'],
          ['wrap_model_call', '包裹型', '围绕每次 LLM 调用', '拦截改请求/响应，可重试/短路'],
          ['wrap_tool_call', '包裹型', '围绕每次工具调用', '拦截改工具执行'],
        ],
      },
      {
        type: 'steps',
        items: [
          { n: '①', title: 'before_* 顺序', desc: '按注册顺序执行：m1 → m2 → m3' },
          { n: '②', title: 'after_* 逆序', desc: '按注册顺序的逆序：m3 → m2 → m1' },
          { n: '③', title: 'wrap_* 嵌套', desc: '像函数调用嵌套，第一个中间件在最外层' },
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: '洋葱模型 · 大白话',
        text: '三个人套娃式拆快递：先进的最后出来。before 按排队顺序上，after 反着退；贴着模型的保镖能看到每一次原始动作，站最外的能看到最终结果。所以审计中间件放最外层=看最终结果，放最里层=看每次原始调用。',
      },
      {
        type: 'callout',
        tone: 'info',
        title: '早退 jump_to · 状态合并',
        text: '节点型钩子返回 dict 带 "jump_to" 可提前跳转到 end / tools / model 三个目标，但必须用 @hook_config(can_jump_to=[...]) 事先声明。状态写回按 reducer 合并（消息列表是追加而非覆盖），所以改状态不会冲掉聊天历史。',
      },
    ],
  },
  {
    id: 'builtin',
    num: '04',
    tag: 'BUILT-IN',
    title: '内置中间件 · 全景与组合',
    desc: '课程只列 5 个；实战文章给出分层的十几个，并给了"按问题链路"的组合顺序。',
    blocks: [
      {
        type: 'table',
        head: ['层', '中间件', '解决什么'],
        rows: [
          ['可靠性', 'ModelRetry / ToolRetry / ModelFallback', '失败重试、主模型挂了切备用'],
          ['成本/失控', 'ModelCallLimit / ToolCallLimit', '限制调用次数，防死循环与费用失控'],
          ['上下文', 'Summarization / ContextEditing / LLMToolSelector', '对话压缩、编辑上下文、按问题挑工具'],
          ['高风险治理', 'PII / HumanInTheLoop', '发模型前脱敏、敏感工具人工批准'],
          ['能力注入', 'ShellTool / Filesystem / SubAgent', '加 shell、文件工作台、子代理'],
        ],
      },
      {
        type: 'code',
        lang: 'python',
        code: `from langchain.agents import create_agent
from langchain.agents.middleware import (
    ModelRetryMiddleware, ToolRetryMiddleware,
    SummarizationMiddleware, PIIMiddleware,
    HumanInTheLoopMiddleware,
)
from langgraph.checkpoint.memory import InMemorySaver

agent = create_agent(
    model="openai:gpt-5.4",   # 按你本地锁定版本替换
    tools=[...],
    middleware=[
        ModelRetryMiddleware(max_retries=2),        # ① 可靠性
        ToolRetryMiddleware(max_retries=2),
        SummarizationMiddleware(trigger=("tokens", 4000)),
        PIIMiddleware("email", strategy="redact",   # ④ 治理
                      apply_to_input=True),
        HumanInTheLoopMiddleware(
            interrupt_on={"send_email": True}),
    ],
    checkpointer=InMemorySaver(),
)`,
      },
      {
        type: 'callout',
        tone: 'tip',
        title: '组合顺序 · 大白话',
        text: '中间件不是越多越好，而按出事概率排序：先保证"失败能重试"，再防"跑飞了烧钱"，再管"聊太久记不住"，最后才上"别泄密、危险操作要人点头"。像开车先装刹车和安全带，再考虑行车记录仪。',
      },
    ],
  },
  {
    id: 'context',
    num: '05',
    tag: 'CONTEXT ENGINEERING',
    title: '上下文工程',
    desc: 'V1.x 相对 v0.x 的设计重心转移：从"怎么拼链"转向"怎么控制模型每一轮看到什么"。',
    blocks: [
      {
        type: 'callout',
        tone: 'tldr',
        title: '官方原话',
        text: '优秀的 Agent 需要上下文工程——在正确的时间把正确的信息传给模型。Middleware 正是做这件事的可组合抽象：动态提示、对话摘要、选择性工具访问、状态管理、护栏。',
      },
      {
        type: 'pills',
        items: [
          { label: '主战场', text: 'before_model / wrap_model_call' },
          { label: '决定内容', text: '塞多少历史 · 给哪些工具 · 加什么提示' },
          { label: 'Deep Agents', text: '把上下文压缩做成默认能力' },
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: '大白话',
        text: '模型没变聪明，变聪明的是"你喂给它什么"。上下文工程就是精挑细选地喂料：这轮看哪几条聊天记录、给哪几个工具、加哪句提醒——喂得准，比换更大的模型还管用。',
      },
    ],
  },
  {
    id: 'memory',
    num: '06',
    tag: 'MEMORY & RECOVERY',
    title: '记忆与故障恢复',
    desc: '课程讲了 checkpointer 用法；这里补的是会话隔离的本质与崩溃续跑的陷阱。',
    blocks: [
      {
        type: 'cards',
        items: [
          {
            tag: 'THREAD_ID',
            title: '会话隔离的钥匙',
            desc: 'V1.x 没有独立 Memory 组件，靠 checkpointer + thread_id。thread_id 不变=接着聊；换一个=全新会话。不同用户必须用不同 id，否则"串线"。',
          },
          {
            tag: 'IDEMPOTENCY',
            title: '幂等键防重复副作用',
            desc: 'checkpoint 保存"走到第几步"，崩溃恢复时某些步骤会重放。发邮件、扣款、下单这类有副作用的节点，必须用幂等键（同一业务 ID 只执行一次）。',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: '大白话',
        text: 'checkpoint 像游戏存档，崩了能从存档点重来——但存档点之后的动作可能重放一遍。查数据库没事（查几次都一样），"发邮件"重放就尴尬了。所以给这类动作发个唯一票号，重复来就认票不重复办。',
      },
      {
        type: 'callout',
        tone: 'info',
        title: '旧代码迁移',
        text: 'ConversationBufferMemory → v1：用 InMemorySaver / RedisSaver 等 checkpointer + 传 thread_id，历史裁剪交给 SummarizationMiddleware。thread_id 就是旧 session_id 换名。',
      },
    ],
  },
  {
    id: 'production',
    num: '07',
    tag: 'PRODUCTION',
    title: '生产实践 · 上线前检查',
    desc: 'demo 能跑 ≠ 能上线。四个问题答不上来，就别急着发布。',
    blocks: [
      {
        type: 'table',
        head: ['检查项', '要点'],
        rows: [
          ['恢复', 'checkpoint 是否持久化？副作用节点有无幂等键？'],
          ['延迟', '流式输出开了吗？Summarization 阈值合适吗？'],
          ['追踪', 'LangSmith 环境变量配了吗？追踪里有没有敏感信息？'],
          ['兼容', 'import 路径对不对（langchain / langchain_core / langchain_classic）？'],
          ['版本', '依赖写进 requirements.txt 并锁版本'],
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: '大白话',
        text: '上线前就问四件事：崩了能续吗、慢不慢、出问题查得到吗、换台机器还跑得起来吗。最后那条最容易被忽略——把版本钉死，别让"我这能跑"变成"你那跑不了"。',
      },
    ],
  },
  {
    id: 'sources',
    num: '08',
    tag: 'SOURCES',
    title: '来源与可信度',
    desc: '这些不是"公认排名"（无独立评测可量化），而是按一手性、版本标注、可复现性、结构完整性筛出来的。',
    blocks: [
      {
        type: 'table',
        head: ['来源', '类型', '为什么选它'],
        rows: [
          ['腾讯云《万字拆解 Agent Harness 设计》', '原创深度长文', '中文圈把中间件执行语义讲得最透的一篇'],
          ['langchaincn.com 系统学习 / 全部文章', '原创可复现站', '每页标版本、结论实测；选型表和迁移 runbook 出自这里'],
          ['langchain-doc.cn v1/python', '中文翻译镜像', '概念讲解较清晰；非官方，以英文原文为准'],
          ['掘金《LangChain1.0 速通指南》', '原创系列', '高阶功能（MCP、结构化输出、中间件）、多模态 RAG 实战'],
          ['阿里云《一张地图搞懂》', '原创入门', '一张地图串起模型/链/RAG/图/智能体'],
        ],
      },
      {
        type: 'callout',
        tone: 'warning',
        title: '两点如实说明',
        text: '① 文章里的模型名（gpt-5.4 / gpt-5.5）来自站点示例，未逐一实测，请按本地锁定版本替换；② API 行为/版本/定价一律以英文官方文档 docs.langchain.com 为最终依据。',
      },
    ],
  },
]
