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
 *   'api'      { items: LcApiClass[] }      类文档（类名 + import + 方法表）
 */

export type CalloutTone = 'tldr' | 'info' | 'tip' | 'important' | 'warning' | 'danger'

export interface LcApiMethod {
  sig: string      // 方法签名，如 .invoke(input)
  desc: string     // 作用
  note?: string    // 可选补充
}

export interface LcApiClass {
  name: string         // 类名，如 ChatOpenAI
  importPath: string   // import 路径，如 langchain_openai
  symbol?: string      // import 的具体符号；省略则由 name 推断（聚合类需显式写）
  role: string         // 一句话定位
  methods: LcApiMethod[]
  note?: string        // 类级提醒
}

export interface LcBlock {
  type: 'callout' | 'paragraph' | 'table' | 'code' | 'cards' | 'steps' | 'pills' | 'api'
  tone?: CalloutTone
  title?: string
  text?: string
  head?: string[]
  rows?: string[][]
  lang?: string
  code?: string
  items?: Array<{ tag?: string; title?: string; desc?: string; label?: string; n?: string; text?: string }>
  classes?: LcApiClass[]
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
    id: 'classes',
    num: '08',
    tag: 'CLASS REFERENCE',
    title: '核心类速查 · 方法手册',
    desc: '按类组织当前 V1.x 常用 API：类名 + import 路径 + 方法签名 + 作用。只收 V1.0 当前写法；原理回看前几章，完整代码片段见 Obsidian 笔记 09。',
    blocks: [
      {
        type: 'callout',
        tone: 'info',
        title: '包分工（决定 import 路径）',
        text: 'langchain_core.* = 抽象接口（Runnable / Prompt / Parser）；langchain.* = Agent 高层 API；langchain_community.* = 第三方集成；langgraph.* = 状态持久化；langserve = 部署。看到 from langchain.chains / prompts / llms import 就是旧代码。',
      },
      {
        type: 'api',
        title: '① 模型与消息',
        classes: [
          {
            name: 'ChatOpenAI', importPath: 'langchain_openai',
            role: 'OpenAI 兼容端点对话模型（阿里百炼 / DeepSeek / 混元都用它，换 base_url + model 即可）',
            methods: [
              { sig: 'ChatOpenAI(api_key, base_url, model, temperature)', desc: '构造客户端', note: 'API-KEY 从环境变量读，不写进代码' },
              { sig: '.invoke(messages)', desc: '同步单次调用，返回 AIMessage' },
              { sig: '.stream(messages)', desc: '流式输出，逐块 yield' },
              { sig: '.batch([m1, m2])', desc: '批量调用' },
              { sig: '.bind_tools(tools)', desc: '绑定工具，只拿到调用请求、不执行' },
              { sig: '.with_structured_output(schema)', desc: '结构化输出' },
            ],
          },
          {
            name: 'init_chat_model', importPath: 'langchain.chat_models',
            role: '非 OpenAI 兼容模型的通用工厂',
            methods: [
              { sig: 'init_chat_model(model, ...)', desc: '按模型名自动选提供商', note: '讲义只给选型未给完整示例，签名以装的版本为准' },
            ],
          },
          {
            name: 'Message 家族', importPath: 'langchain.messages',
            symbol: 'SystemMessage, HumanMessage, AIMessage, ToolMessage',
            role: '四类消息，构成 Agent 的 messages 状态',
            methods: [
              { sig: 'SystemMessage(content)', desc: '角色 / 行为准则 / 约束' },
              { sig: 'HumanMessage(content)', desc: '用户输入' },
              { sig: 'AIMessage(content)', desc: '模型回复，含 tool_calls、content_blocks' },
              { sig: 'ToolMessage(content)', desc: '工具执行结果，回灌给模型' },
            ],
          },
          {
            name: 'DashScopeEmbeddings', importPath: 'langchain_community.embeddings',
            role: '文本向量化（与对话模型不是同一个客户端）',
            methods: [
              { sig: 'DashScopeEmbeddings(model, dashscope_api_key)', desc: '构造嵌入模型', note: '常用 model=text-embedding-v3' },
              { sig: '.embed_documents(texts)', desc: '批量文档向量' },
              { sig: '.embed_query(text)', desc: '单条查询向量' },
            ],
          },
        ],
      },
      {
        type: 'api',
        title: '② 提示词与输出解析（Model I/O）',
        classes: [
          {
            name: 'ChatPromptTemplate', importPath: 'langchain_core.prompts',
            role: '多角色消息模板（V1.0 主用）',
            methods: [
              { sig: '.from_messages([...])', desc: '从消息列表建模板，支持 ("system"/"human", "...") 元组简写' },
              { sig: '.from_template(s)', desc: '单模板快速创建' },
              { sig: '.format(**kw)', desc: '得到纯字符串，角色语义会丢失', note: '多轮 / 工具调用别用这个' },
              { sig: '.format_messages(**kw)', desc: '得到消息列表，保留角色' },
              { sig: '.format_prompt(**kw)', desc: '得到 PromptValue；LCEL 链里自动走它' },
              { sig: '.partial(**kw)', desc: '先固定部分变量，运行时再填其余' },
            ],
          },
          {
            name: 'MessagesPlaceholder', importPath: 'langchain_core.prompts',
            role: '在模板里预留历史消息的槽位',
            methods: [
              { sig: 'MessagesPlaceholder(variable_name="history")', desc: '配合 session_id / thread_id 注入多轮历史' },
            ],
          },
          {
            name: 'StrOutputParser', importPath: 'langchain_core.output_parsers',
            role: '去掉 AIMessage 外壳取纯字符串（最常用）',
            methods: [
              { sig: 'StrOutputParser()', desc: '作为链的最后一环：prompt | client | StrOutputParser()' },
            ],
            note: '同家族还有 JsonOutputParser / CommaSeparatedListOutputParser / DatetimeOutputParser / XMLOutputParser；带格式约束的要先 parser.get_format_instructions() 注入提示词。',
          },
        ],
      },
      {
        type: 'api',
        title: '③ LCEL 组合层（Runnable）',
        classes: [
          {
            name: 'Runnable（统一接口）', importPath: 'langchain_core.runnables',
            role: '所有组件的组合协议；所有 Runnable 都有这些方法',
            methods: [
              { sig: '.invoke(x) / .ainvoke(x)', desc: '单次同步 / 异步调用' },
              { sig: '.stream(x) / .astream(x)', desc: '流式输出' },
              { sig: '.batch([..]) / .abatch(..)', desc: '批量调用' },
              { sig: '.bind(**kw)', desc: '固定额外参数' },
              { sig: '.with_types(input_type, output_type)', desc: '声明输入输出 schema' },
              { sig: '`|` 管道', desc: '把多个 Runnable 串成链，输出类型须匹配下一步输入' },
            ],
            note: 'V1.0 没有废弃 LCEL——它是地基，create_agent 也建立在这套抽象上。',
          },
          {
            name: 'RunnableLambda / @chain', importPath: 'langchain_core.runnables',
            role: '把普通函数变成 Runnable',
            methods: [
              { sig: 'RunnableLambda(func)', desc: '包装函数入链' },
              { sig: '@chain', desc: '装饰器写法，等价效果' },
            ],
          },
          {
            name: 'RunnableParallel', importPath: 'langchain_core.runnables',
            role: '并行准备多个字段；字典字面量 {..} 会自动转成它',
            methods: [
              { sig: 'RunnableParallel(a=r1, b=r2)', desc: '并行执行，输出 dict', note: '每个值必须是 Runnable 或可调用对象' },
            ],
          },
          {
            name: 'RunnablePassthrough', importPath: 'langchain_core.runnables',
            role: '原样透传输入，常用来把用户问题动态送进提示词',
            methods: [
              { sig: 'RunnablePassthrough()', desc: '原样透传' },
              { sig: '.assign(query=...)', desc: '透传同时追加字段' },
            ],
          },
        ],
      },
      {
        type: 'api',
        title: '④ RAG 数据连接',
        classes: [
          {
            name: '文档加载器 Loader', importPath: 'langchain_community.document_loaders',
            symbol: 'WebBaseLoader, PyPDFLoader, TextLoader, CSVLoader, DirectoryLoader',
            role: '统一接口 load() → Document 列表',
            methods: [
              { sig: 'WebBaseLoader(web_path=[..]).load()', desc: '网页' },
              { sig: 'PyPDFLoader(path).load()', desc: 'PDF' },
              { sig: 'TextLoader / CSVLoader / JSONLoader', desc: 'TXT / CSV / JSON' },
              { sig: 'DirectoryLoader(path).load()', desc: '整目录' },
            ],
          },
          {
            name: 'RecursiveCharacterTextSplitter', importPath: 'langchain_text_splitters',
            role: '按字符递归切分文档',
            methods: [
              { sig: 'RecursiveCharacterTextSplitter(chunk_size, chunk_overlap)', desc: '构造切分器' },
              { sig: '.split_documents(docs)', desc: '切分 Document 列表' },
              { sig: '.split_text(text)', desc: '切分纯文本' },
            ],
          },
          {
            name: 'Chroma（向量库）', importPath: 'langchain_chroma',
            role: '向量存储与检索',
            methods: [
              { sig: 'Chroma.from_documents(documents, embedding)', desc: '用 Document 列表建库' },
              { sig: '.similarity_search(query)', desc: '相似检索' },
              { sig: '.similarity_search_with_score(query)', desc: '带分数（Chroma 默认 L2，越小越近）' },
              { sig: '.as_retriever()', desc: '转成统一 Retriever，换库不改查询代码' },
            ],
            note: '同层还有 FAISS（需 faiss-cpu）、BM25Retriever（需 rank_bm25，精确术语）、EnsembleRetriever（混合检索，weights 调权重）。',
          },
        ],
      },
      {
        type: 'api',
        title: '⑤ Agent 与工具（V1.0 主战场）',
        classes: [
          {
            name: '@tool', importPath: 'langchain.tools',
            role: '把函数变成工具；docstring 就是给模型看的说明书',
            methods: [
              { sig: '@tool\n def fn(...):', desc: '装饰函数，类型标注自动生成 JSON Schema', note: 'docstring 写含糊会选错工具' },
            ],
          },
          {
            name: 'create_agent', importPath: 'langchain.agents',
            role: 'V1.0 唯一的 Agent 创建入口（底层 LangGraph 循环）',
            methods: [
              { sig: 'create_agent(model, tools, system_prompt, checkpointer, middleware, response_format)', desc: '创建 Agent', note: '返回可 invoke 的图对象' },
              { sig: '.invoke({"messages": [...]}, config={"configurable": {"thread_id": ...}})', desc: '调用；config 传 thread_id 区分会话' },
              { sig: 'result["messages"][-1].content', desc: '取最终答案（返回是含中间步骤的 dict）' },
              { sig: 'result["structured_response"]', desc: '传 response_format 后取校验对象' },
            ],
          },
          {
            name: 'InMemorySaver', importPath: 'langgraph.checkpoint.memory',
            role: 'checkpointer：状态持久化，实现多轮记忆',
            methods: [
              { sig: 'InMemorySaver()', desc: '内存版，传给 create_agent(checkpointer=...)', note: '生产换持久化 saver；副作用节点要幂等键' },
            ],
          },
          {
            name: 'AgentMiddleware', importPath: 'langchain.agents.middleware',
            role: '自定义中间件基类，可挂多个钩子',
            methods: [
              { sig: '.before_model(state)', desc: '模型调用前' },
              { sig: '.after_model(state)', desc: '模型调用后' },
              { sig: '.before_agent / .after_agent', desc: '整次 invoke 各一次' },
              { sig: '.wrap_model_call / .wrap_tool_call', desc: '包裹型，可重试 / 短路' },
            ],
            note: '优先用内置：PIIMiddleware / SummarizationMiddleware / HumanInTheLoopMiddleware / ModelCallLimitMiddleware / ToolCallLimitMiddleware。钩子签名曾变动，落地前核对版本。',
          },
        ],
      },
      {
        type: 'api',
        title: '⑥ 服务化（LangServe）',
        classes: [
          {
            name: 'add_routes', importPath: 'langserve',
            role: '把 Runnable / 链挂成 REST API',
            methods: [
              { sig: 'add_routes(app, chain, path="/qa")', desc: '一行部署，自动生成 /invoke /stream /batch /playground 与 /docs' },
            ],
            note: '请求体别猜：单输入链与多变量字典链的 schema 不同，打开 /docs 看该端点生成的 schema 照着填。',
          },
          {
            name: 'RemoteRunnable', importPath: 'langserve',
            role: '客户端调用远端服务，实现 Runnable 接口',
            methods: [
              { sig: 'RemoteRunnable(url).invoke({..})', desc: '远程调用，也能 .batch() / .stream()' },
            ],
          },
        ],
      },
      {
        type: 'callout',
        tone: 'warning',
        title: '落地前核对',
        text: '① import 路径按装的版本验（core / langchain / community / langgraph 各有归属）；② 请求体打开 /docs 看 schema；③ response_format 与自定义中间件钩子签名讲义只给机制、曾变动；④ Python 3.10+，部分检索器要额外装 rank_bm25 / faiss-cpu。',
      },
    ],
  },
  {
    id: 'sources',
    num: '09',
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
