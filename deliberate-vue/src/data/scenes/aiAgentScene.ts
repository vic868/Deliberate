/**
 * AI Agent 3D 知识沙盘场景
 * 组织主线：一个目标的自主决策循环 —— 目标 → 规划 → 工具选择 → 执行 → 观察 → 记忆 → 反思 → 输出
 * 数据来源：14-AI agent 目录笔记（与 LangChain 3D 沙盘互补，这里聚焦通用 Agent 决策机制）
 */
export const AI_AGENT_SCENE = {
  meta: {
    id: 'ai-agent-core',
    title: 'AI Agent 自主决策循环',
    subtitle: '目标 / 规划 / ReAct / 工具调用 / 记忆 / 反思 / 多 Agent 协作',
  },
  zones: [
    { id: 'z_input', name: '① 目标与规划层', x: -15.0, z: -2.4, w: 4.6, d: 8.4, color: '#c084fc' },
    { id: 'z_loop', name: '② 推理决策循环', x: -5.8, z: -3.0, w: 10.4, d: 9.2, color: '#a855f7' },
    { id: 'z_tool', name: '③ 工具与执行层', x: 5.8, z: -3.0, w: 9.4, d: 9.2, color: '#22c55e' },
    { id: 'z_memory', name: '④ 记忆与协作层', x: 0.0, z: 6.3, w: 18.0, d: 5.6, color: '#38bdf8' },
  ],
  nodes: [
    {
      id: 'goal', name: '用户目标 Goal', zone: 'z_input', pos: [-15.0, 1.0, -2.4],
      modelType: 'holo_screen', color: '#c084fc', protocol: '自然语言指令',
      metaphor: '交给助理的任务目标',
      role: '用户给出一个目标而非具体步骤，Agent 需要自己拆解任务、制定计划并达成。目标越清晰、约束越明确，Agent 表现越稳定。',
      params: 'system prompt · 目标 · 约束 · 成功标准',
      pitfalls: '目标模糊会导致 Agent 反复试探；给清角色、工具边界、完成条件能显著提升成功率。',
      voiceText: '用户给出目标，Agent自己规划步骤去达成。',
    },
    {
      id: 'planner', name: '规划器 Planner', zone: 'z_input', pos: [-12.0, 1.0, -5.2],
      modelType: 'chip_router', color: '#a855f7', protocol: '任务分解 / CoT / ReAct',
      metaphor: '把大目标拆成步骤清单',
      role: '规划器把复杂目标拆成可执行的子任务序列。常见范式有 CoT（思维链）、ReAct（推理+行动交替）、Plan-and-Execute（先规划后执行）。',
      params: 'Chain-of-Thought · ReAct · Task Decomposition',
      pitfalls: '规划过长容易偏离，需在执行中动态重规划；让模型输出结构化计划便于解析。',
      voiceText: '规划器把目标拆成可执行的子任务步骤。',
      subModules: [
        { id: 'p-react', name: 'ReAct 范式', role: '思考-行动-观察', detail: 'Thought（推理）→ Action（调用工具）→ Observation（观察结果）循环，直到得出答案。', params: 'Thought/Action/Observation', color: '#d8b4fe', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'llm', name: 'LLM 大脑', zone: 'z_loop', pos: [-8.0, 1.05, -5.2],
      modelType: 'crystal_core', color: '#9333ea', protocol: '大模型推理核心',
      metaphor: '负责决策的大脑',
      role: 'LLM 是 Agent 的推理核心，根据目标、上下文和工具描述决定下一步：直接回答、调用哪个工具、还是继续思考。它是无状态的，靠上下文维持对话。',
      params: 'model · temperature · system prompt · context',
      pitfalls: '模型有上下文窗口限制；关键决策用低 temperature 保证稳定；提示词工程决定 Agent 上限。',
      voiceText: 'LLM是Agent的大脑，决定下一步做什么。',
    },
    {
      id: 'state', name: '状态 State', zone: 'z_loop', pos: [-4.0, 1.0, -5.2],
      modelType: 'glass_pod', color: '#c084fc', protocol: 'Agent State / 上下文',
      metaphor: '记事本，记录当前进展',
      role: 'Agent 维护一个状态对象，累积消息、工具结果、中间结论。每轮循环更新状态，供 LLM 下一步决策使用，也是中断恢复的依据。',
      params: 'messages · scratchpad · 状态更新',
      pitfalls: '状态无限增长会超出上下文；需裁剪历史或摘要压缩，关键状态要持久化。',
      voiceText: '状态对象累积每轮进展，供下一步决策使用。',
    },
    {
      id: 'toolselect', name: '工具选择', zone: 'z_loop', pos: [-5.8, 1.0, -0.6],
      modelType: 'chip_router', color: '#f59e0b', protocol: 'function calling / tool binding',
      metaphor: '从工具箱挑合适的工具',
      role: 'LLM 根据工具描述（名称、参数、用途）选择调用哪个工具并生成参数。工具描述写得越清楚，模型选得越准。',
      params: 'bind_tools · tool schema · JSON args',
      pitfalls: '工具描述模糊会导致误选；参数用结构化 schema（JSON Schema/Pydantic）约束，别用万能 dict。',
      voiceText: 'LLM根据工具描述选择合适工具并生成参数。',
    },
    {
      id: 'tool', name: '工具执行', zone: 'z_tool', pos: [4.0, 1.05, -5.2],
      modelType: 'glass_pod', color: '#22c55e', protocol: 'Tool / API / 代码执行',
      metaphor: '真正动手干活的机器',
      role: '工具是 Agent 连接外部世界的接口：查数据库、调 API、搜索网页、执行代码。工具返回结构化结果，回灌给 Agent 作为观察。',
      params: '@tool · API · SQL · 代码解释器',
      pitfalls: '工具要有权限控制和超时；高风险操作（转账、删除）需人工确认；工具结果要做清洗。',
      voiceText: '工具连接外部世界，执行后把结果回灌给Agent。',
      subModules: [
        { id: 't-perm', name: '权限与确认', role: '安全边界', detail: '高风险工具需人类审批（Human-in-the-loop），并记录审计日志。', params: 'HITL · approval', color: '#86efac', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'observe', name: '观察与反思', zone: 'z_tool', pos: [8.6, 1.0, -5.2],
      modelType: 'holo_screen', color: '#16a34a', protocol: 'Observation / Reflection',
      metaphor: '看结果并复盘',
      role: 'Agent 观察工具结果，判断是否符合预期。反思机制让 Agent 评估自己的输出并改进，自我批评能提升复杂任务质量。',
      params: 'Observation · self-reflection · critic',
      pitfalls: '工具失败要能识别并重试或换策略；盲目相信工具输出会累积错误。',
      voiceText: 'Agent观察工具结果并反思，决定继续或调整策略。',
    },
    {
      id: 'memory', name: '记忆系统', zone: 'z_memory', pos: [-6.0, 1.0, 6.3],
      modelType: 'disk_stack', color: '#38bdf8', protocol: '短期 / 长期记忆',
      metaphor: '既记当前对话也记长期经验',
      role: '短期记忆是上下文窗口内的对话历史，长期记忆用向量库/数据库持久化用户偏好与知识，通过检索注入上下文。',
      params: '对话历史 · 向量库 · checkpointer · 摘要',
      pitfalls: '全量塞历史会超上下文；长期记忆要做相关性检索与去重；敏感信息要注意合规。',
      voiceText: '短期记忆是对话上下文，长期记忆靠向量库检索注入。',
      subModules: [
        { id: 'm-long', name: '长期记忆', role: '持久化检索', detail: '把经验/偏好存向量库，需要时按相关性检索注入，实现跨会话记忆。', params: 'vector store · retrieval', color: '#7dd3fc', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'guardrail', name: '护栏与可观测', zone: 'z_memory', pos: [-1.5, 1.0, 6.3],
      modelType: 'chip_router', color: '#f472b6', protocol: 'Guardrail / Tracing',
      metaphor: '安全气囊与行车记录仪',
      role: '护栏约束 Agent 行为边界（内容安全、格式校验、成本上限），可观测性记录每一步轨迹便于调试与审计。',
      params: 'guardrail · LangSmith · trace · token 预算',
      pitfalls: '没有 trace 的 Agent 极难调试；要设最大步数与 token 预算防止失控循环。',
      voiceText: '护栏约束行为边界，轨迹记录支撑调试审计。',
    },
    {
      id: 'multiagent', name: '多 Agent 协作', zone: 'z_memory', pos: [4.5, 1.0, 6.3],
      modelType: 'glass_pod_sidecar', color: '#818cf8', protocol: '角色分工 / 编排',
      metaphor: '一个团队协作完成大项目',
      role: '复杂任务可由多个专精 Agent 协作：分工（研究员、编码员、审查员）、编排（顺序、并行、监督）、共享消息总线交换结果。',
      params: 'role prompt · supervisor · message bus',
      pitfalls: '多 Agent 成本与延迟高、易互相矛盾；能用单 Agent + 好工具解决就别上多 Agent。',
      voiceText: '多Agent靠角色分工和编排协作，但成本更高。',
    },
  ],
  edges: [
    ['goal', 'planner', '#c084fc'],
    ['planner', 'llm', '#a855f7'],
    ['llm', 'state', '#c084fc'],
    ['llm', 'toolselect', '#f59e0b'],
    ['toolselect', 'tool', '#22c55e'],
    ['tool', 'observe', '#16a34a'],
    ['observe', 'llm', '#9333ea'],
    ['state', 'memory', '#38bdf8'],
    ['tool', 'guardrail', '#f472b6'],
    ['memory', 'multiagent', '#818cf8'],
  ],
  scenarios: [
    {
      id: 'agent-v1', name: 'v1.0 ReAct 思考-行动-观察循环',
      aiSummary: '演示 Agent 如何围绕目标不断推理、调用工具、观察结果并更新状态，直到达成目标。',
      steps: [
        { from: 'goal', to: 'planner', badge: '① 规划', title: '1. 拆解目标', desc: '规划器把目标拆成子任务，确定执行策略（ReAct / Plan-Execute）。', voice: '把目标拆成可执行的子任务。' },
        { from: 'planner', to: 'llm', badge: '② 思考', title: '2. LLM 推理下一步', desc: 'LLM 结合目标、状态与工具描述，决定直接回答还是调用工具。', voice: 'LLM推理决定下一步行动。' },
        { from: 'llm', to: 'tool', badge: '③ 行动', title: '3. 调用工具执行', desc: '选择工具并生成参数，工具连接外部世界执行任务。', voice: '调用工具去执行具体动作。' },
        { from: 'tool', to: 'observe', badge: '④ 观察', title: '4. 观察结果并反思', desc: '把工具结果回灌，Agent 判断是否达成目标或需要继续循环。', voice: '观察结果判断是否继续。' },
        { from: 'observe', to: 'llm', badge: '⑤ 循环', title: '5. 更新状态进入下一轮', desc: '状态累积后再次推理，直到输出最终答案。', voice: '更新状态进入下一轮循环。' },
      ],
    },
    {
      id: 'agent-v2', name: 'v2.0 记忆与中断恢复',
      aiSummary: '演示短期状态与长期记忆如何配合，以及 checkpointer 如何让 Agent 中断后恢复。',
      steps: [
        { from: 'state', to: 'memory', badge: '① 记忆', title: '1. 状态写入记忆', desc: '对话历史进短期记忆，重要经验向量化存入长期记忆。', voice: '状态写入短期和长期记忆。' },
        { from: 'memory', to: 'llm', badge: '② 检索', title: '2. 检索注入上下文', desc: '需要时按相关性检索长期记忆，注入上下文辅助决策。', voice: '检索相关记忆注入上下文。' },
        { from: 'state', to: 'state', badge: '③ 恢复', title: '3. checkpointer 恢复', desc: '状态持久化后，Agent 可从中断点继续执行而非从头开始。', voice: '从检查点恢复继续执行。' },
      ],
    },
    {
      id: 'agent-v3', name: 'v3.0 护栏与多 Agent 协作',
      aiSummary: '演示护栏如何约束行为，以及多 Agent 如何分工协作完成复杂任务。',
      steps: [
        { from: 'tool', to: 'guardrail', badge: '① 护栏', title: '1. 行为边界校验', desc: '高风险操作需人工确认，限制步数与成本，记录完整轨迹。', voice: '护栏校验行为边界和成本。' },
        { from: 'guardrail', to: 'multiagent', badge: '② 协作', title: '2. 多 Agent 分工', desc: '研究员、执行员、审查员各司其职，通过消息总线交换结果。', voice: '多个Agent分工协作。' },
      ],
    },
  ],
  cheatsheet: [
    { title: 'Agent 核心范式', headers: ['范式', '特点'], rows: [
      ['ReAct', '推理与行动交替，边想边做'],
      ['Plan-and-Execute', '先整体规划再逐步执行'],
      ['Reflection', '自我批评迭代改进'],
      ['多 Agent', '角色分工协作'],
    ] },
    { title: '关键组件', headers: ['组件', '作用'], rows: [
      ['LLM', '推理决策大脑'],
      ['规划器', '任务分解'],
      ['工具', '连接外部世界'],
      ['记忆', '短期上下文 + 长期检索'],
      ['护栏', '安全与成本边界'],
    ] },
    { title: '易混概念', text: 'Agent 是决策循环，Tool Calling 只是能力；Agent 会自己决定何时用工具、用几次。GIL 与 Agent 无关（那是 Python）。短期记忆是上下文，长期记忆靠检索。能单 Agent 解决就别上多 Agent。' },
  ],
  quizzes: [
    { q: '1. ReAct 范式的核心是？', opts: ['只规划不执行', '思考-行动-观察交替循环'], ans: 1, highlightNodeId: 'planner', exp: 'ReAct 让模型交替进行推理和调用工具，观察结果后再决策。' },
    { q: '2. GIL 会限制 Python 写 Agent 吗？', opts: ['会，无法调用工具', '不会，GIL 只影响 CPU 多线程，Agent 多靠 IO'], ans: 1, highlightNodeId: 'llm', exp: 'Agent 主要是 IO 密集（调模型/工具），GIL 影响的是 CPU 密集多线程。' },
    { q: '3. 长期记忆通常靠什么实现？', opts: ['无限增大上下文', '向量库检索 + 摘要'], ans: 1, highlightNodeId: 'memory', exp: '长期记忆把经验存向量库，按需检索注入，而非全塞上下文。' },
    { q: '4. 高风险操作应如何设计？', opts: ['让它自动执行', '加人工确认护栏'], ans: 1, highlightNodeId: 'guardrail', exp: '转账、删除等高风险操作需 Human-in-the-loop 确认。' },
  ],
}

export default AI_AGENT_SCENE
