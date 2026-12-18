/**
 * 数据仓库 3D 知识沙盘场景
 * 组织主线：一条数据的分层流转之旅 —— 源数据 → ODS → DWD → DWS → DWT → ADS，配合维度建模与 ETL
 * 数据来源：10-数据仓库 目录笔记
 */
export const DWH_SCENE = {
  meta: {
    id: 'dwh-core',
    title: '数据仓库分层与维度建模',
    subtitle: 'ODS / DWD / DWS / DWT / ADS / 事实表·维度表 / ETL / 数据质量',
  },
  zones: [
    { id: 'z_src', name: '① 数据源与贴源层', x: -15.0, z: -2.4, w: 4.6, d: 8.4, color: '#14b8a6' },
    { id: 'z_detail', name: '② 明细与汇总层', x: -5.8, z: -3.0, w: 10.4, d: 9.2, color: '#22c55e' },
    { id: 'z_app', name: '③ 应用数据层', x: 5.8, z: -3.0, w: 9.4, d: 9.2, color: '#38bdf8' },
    { id: 'z_gov', name: '④ 建模与治理层', x: 0.0, z: 6.3, w: 18.0, d: 5.6, color: '#a855f7' },
  ],
  nodes: [
    {
      id: 'source', name: '业务源系统', zone: 'z_src', pos: [-15.0, 1.0, -2.4],
      modelType: 'holo_screen', color: '#14b8a6', protocol: 'OLTP 业务库 / 日志',
      metaphor: '产生原始数据的事务系统',
      role: '数据仓库的数据来自各业务系统：订单、用户、支付等 OLTP 数据库，以及埋点日志。这些是面向事务的、规范化的实时数据。',
      params: 'MySQL binlog CDC · 埋点日志',
      pitfalls: '直接查业务库做分析会影响线上；应通过 CDC/同步工具把数据抽取到数仓。',
      voiceText: '数据来自各业务系统的事务库和日志，通过同步进入数仓。',
    },
    {
      id: 'ods', name: 'ODS 贴源层', zone: 'z_src', pos: [-12.0, 1.0, -5.2],
      modelType: 'disk_stack', color: '#0d9488', protocol: '原始数据快照',
      metaphor: '原样保存的原料仓库',
      role: 'ODS（Operational Data Store）存最接近源系统的原始数据，基本不做加工，只做同步与轻度清洗。保留历史快照，便于追溯与重算。',
      params: '增量/全量同步 · 分区 · 数据日期 dt',
      pitfalls: 'ODS 要保留原始性，别过度清洗；按日期分区便于回溯某个时间点的数据。',
      voiceText: 'ODS层原样保存源系统数据，保留历史快照便于追溯。',
    },
    {
      id: 'dwd', name: 'DWD 明细层', zone: 'z_detail', pos: [-8.0, 1.05, -5.2],
      modelType: 'crystal_core', color: '#22c55e', protocol: '事实明细 · 维度退化',
      metaphor: '清洗加工后的标准件',
      role: 'DWD（Data Warehouse Detail）对 ODS 做清洗、去重、维度退化，形成最细粒度的事实明细。这是数仓的核心底座，保证数据一致与可复用。',
      params: '清洗 · 去重 · 事实表 · 粒度',
      pitfalls: 'DWD 粒度要设计好（通常一行一个业务事件）；粒度太粗无法下钻，太细存储成本高。',
      voiceText: 'DWD层清洗加工成最细粒度的事实明细，是数仓底座。',
      subModules: [
        { id: 'd-clean', name: '数据清洗', role: '去重与规范化', detail: '处理空值、异常值、重复数据，统一编码和口径，保证明细质量。', params: 'ETL 清洗规则', color: '#86efac', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'dws', name: 'DWS 汇总层', zone: 'z_detail', pos: [-4.0, 1.0, -5.2],
      modelType: 'turbine_ring', color: '#16a34a', protocol: '轻度汇总 · 宽表',
      metaphor: '按主题预计算的半成品',
      role: 'DWS（Data Warehouse Summary）按主题域对 DWD 做轻度聚合，形成汇总宽表（如用户粒度、商品粒度的指标），提升上层查询效率。',
      params: '按维度预聚合 · 宽表 · 主题域',
      pitfalls: '汇总粒度要匹配常见查询需求；过度汇总会失去灵活性。',
      voiceText: 'DWS层按主题做轻度汇总，形成宽表提升查询效率。',
    },
    {
      id: 'dwt', name: 'DWT 主题宽表层', zone: 'z_detail', pos: [-5.8, 1.0, -0.6],
      modelType: 'glass_pod', color: '#4ade80', protocol: '大宽表 · 主题聚合',
      metaphor: '为某个主题准备的全景档案',
      role: 'DWT（Data Warehouse Topic）构建面向分析主题的大宽表，把多维属性与指标打平，方便上层快速取数与多维分析。有些公司把 DWS/DWT 合并。',
      params: '主题宽表 · 打平维度 · 复用',
      pitfalls: '宽表列数过多会影响存储与查询；要平衡复用性与灵活性。',
      voiceText: 'DWT层构建主题大宽表，方便上层快速多维分析。',
    },
    {
      id: 'ads', name: 'ADS 应用层', zone: 'z_app', pos: [4.0, 1.05, -5.2],
      modelType: 'crystal_core', color: '#38bdf8', protocol: '报表数据 · 指标',
      metaphor: '直接给业务用的成品',
      role: 'ADS（Application Data Store）面向具体应用与报表，按业务需求产出高度汇总的结果数据，直接供 BI、大屏、推荐、接口使用。',
      params: '报表宽表 · 指标 · 高度汇总',
      pitfalls: 'ADS 要口径统一（避免数出多门）；需求变更时上层改动小，下层复用性高。',
      voiceText: 'ADS层产出面向应用的指标数据，直接供报表和大屏使用。',
    },
    {
      id: 'bi', name: 'BI 与数据服务', zone: 'z_app', pos: [8.6, 1.0, -5.2],
      modelType: 'holo_screen', color: '#0ea5e9', protocol: '报表 / 大屏 / API',
      metaphor: '把成品摆上货架',
      role: 'BI 工具与大屏读取 ADS 数据做可视化，数据服务通过 API 把指标提供给业务系统。数据价值在应用层体现。',
      params: 'BI 报表 · 可视化 · 指标 API',
      pitfalls: '指标口径不一致是常见问题，需统一指标体系与元数据管理。',
      voiceText: 'BI和大屏读取ADS数据做可视化，数据服务提供指标API。',
    },
    {
      id: 'factdim', name: '维度建模', zone: 'z_gov', pos: [-6.0, 1.0, 6.3],
      modelType: 'crystal_core', color: '#a855f7', protocol: '星型模型 / 雪花模型',
      metaphor: '从事实和角度两个维度看业务',
      role: '维度建模由事实表（度量业务事件）和维度表（描述角度，如时间、用户、商品）组成。星型模型维度表直接关联事实表，查询快；雪花模型维度表规范化但 join 多。',
      params: '事实表 · 维度表 · 星型/雪花 · 缓慢变化维',
      pitfalls: '事实表存度量与外键，维度表存属性；缓慢变化维（SCD）处理维度属性随时间变化。',
      voiceText: '维度建模用事实表加维度表，星型模型查询快。',
      subModules: [
        { id: 'fd-scd', name: '缓慢变化维 SCD', role: '维度历史', detail: 'SCD1 覆盖、SCD2 拉链表保留历史、SCD3 增加列，按是否要追溯历史选择。', params: 'SCD Type 1/2/3', color: '#c084fc', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'etl', name: 'ETL 调度', zone: 'z_gov', pos: [-1.5, 1.0, 6.3],
      modelType: 'turbine_ring', color: '#c084fc', protocol: '抽取 / 转换 / 加载',
      metaphor: '数据的流水线运输带',
      role: 'ETL 负责把数据从源抽取、按规则转换、加载到目标层。调度系统按依赖编排任务，支持增量/全量、重跑与补数。',
      params: '增量同步 · 任务依赖 · 补数 · 幂等',
      pitfalls: '任务要幂等（重跑不重复写）；依赖错配会导致数据不完整；补数要覆盖所有下游。',
      voiceText: 'ETL负责抽取转换加载，调度按依赖编排任务。',
    },
    {
      id: 'quality', name: '数据质量与治理', zone: 'z_gov', pos: [4.5, 1.0, 6.3],
      modelType: 'chip_router', color: '#818cf8', protocol: '完整性 / 准确性 / 一致性',
      metaphor: '出厂前的质检关卡',
      role: '数据治理保障数据质量：完整性、准确性、一致性、及时性。包含血缘追踪、元数据管理、口径统一、权限与合规。',
      params: '数据校验 · 血缘 · 元数据 · 口径',
      pitfalls: '没有血缘难以定位问题源头；指标口径不统一会导致「数出多门」，需指标体系治理。',
      voiceText: '数据治理保障质量，血缘和口径统一是关键。',
    },
  ],
  edges: [
    ['source', 'ods', '#14b8a6'],
    ['ods', 'dwd', '#22c55e'],
    ['dwd', 'dws', '#16a34a'],
    ['dws', 'dwt', '#4ade80'],
    ['dwt', 'ads', '#38bdf8'],
    ['ads', 'bi', '#0ea5e9'],
    ['dwd', 'factdim', '#a855f7'],
    ['factdim', 'etl', '#c084fc'],
    ['etl', 'quality', '#818cf8'],
    ['quality', 'ads', '#38bdf8'],
  ],
  scenarios: [
    {
      id: 'dwh-v1', name: 'v1.0 一条数据的分层流转',
      aiSummary: '演示一笔订单数据从业务库经 ODS→DWD→DWS→DWT→ADS 逐层加工，最终进入报表的完整旅程。',
      steps: [
        { from: 'source', to: 'ods', badge: '① 贴源', title: '1. 同步到 ODS', desc: '通过 CDC 把业务库变更原样同步到 ODS，按日期分区保留历史。', voice: '数据原样同步到ODS贴源层。' },
        { from: 'ods', to: 'dwd', badge: '② 明细', title: '2. 清洗成 DWD 明细', desc: '清洗去重、维度退化，形成最细粒度的事实明细。', voice: '清洗加工成标准明细。' },
        { from: 'dwd', to: 'dws', badge: '③ 汇总', title: '3. 轻度汇总到 DWS', desc: '按主题域和维度预聚合，形成用户/商品粒度的汇总宽表。', voice: '按主题做轻度汇总。' },
        { from: 'dws', to: 'ads', badge: '④ 应用', title: '4. 产出 ADS 指标', desc: '按业务需求高度汇总成报表宽表，供 BI 与大屏直接查询。', voice: '产出应用层指标数据。' },
      ],
    },
    {
      id: 'dwh-v2', name: 'v2.0 维度建模落地',
      aiSummary: '演示如何用事实表和维度表组织数据，以及缓慢变化维的处理。',
      steps: [
        { from: 'dwd', to: 'factdim', badge: '① 建模', title: '1. 事实表 + 维度表', desc: '事实表存订单度量与维度外键，维度表存时间/用户/商品属性。', voice: '用事实表和维度表建模。' },
        { from: 'factdim', to: 'factdim', badge: '② 星型', title: '2. 星型模型加速查询', desc: '维度表直接关联事实表，减少 join 层级，提升查询性能。', voice: '星型模型减少join提升性能。' },
        { from: 'factdim', to: 'quality', badge: '③ 变化', title: '3. 处理缓慢变化维', desc: '用拉链表（SCD2）保留维度属性历史，支持按历史口径分析。', voice: '用SCD处理维度历史变化。' },
      ],
    },
    {
      id: 'dwh-v3', name: 'v3.0 ETL 调度与数据质量',
      aiSummary: '演示 ETL 任务如何被调度编排，以及数据质量校验如何保障各层数据可靠。',
      steps: [
        { from: 'ods', to: 'etl', badge: '① 编排', title: '1. 任务依赖编排', desc: '调度系统按 ODS→DWD→DWS 依赖顺序触发任务，失败重试。', voice: '按依赖编排ETL任务。' },
        { from: 'etl', to: 'quality', badge: '② 质检', title: '2. 数据质量校验', desc: '检查完整性、准确性、一致性，血缘追踪定位问题源。', voice: '校验数据质量和血缘。' },
        { from: 'quality', to: 'ads', badge: '③ 交付', title: '3. 口径统一交付', desc: '统一指标口径后再交付应用层，避免数出多门。', voice: '统一口径后交付应用。' },
      ],
    },
  ],
  cheatsheet: [
    { title: '数仓分层职责', headers: ['层', '含义', '特点'], rows: [
      ['ODS', '贴源层', '原始数据、基本不加工'],
      ['DWD', '明细层', '最细粒度事实明细'],
      ['DWS', '汇总层', '按主题轻度汇总宽表'],
      ['DWT', '主题层', '面向主题大宽表'],
      ['ADS', '应用层', '面向报表的高度汇总'],
    ] },
    { title: '维度建模', headers: ['概念', '说明'], rows: [
      ['事实表', '度量事件 + 维度外键'],
      ['维度表', '描述分析角度的属性'],
      ['星型模型', '维度直连事实，查询快'],
      ['SCD', '处理维度属性随时间变化'],
    ] },
    { title: '易混概念', text: 'ODS 保留原始性不过度清洗。DWD 是最细粒度明细，是数仓底座。事实表存度量，维度表存属性。星型模型维度直连事实表，雪花模型维度会再规范化。ETL 任务必须幂等，重跑不重复写。' },
  ],
  quizzes: [
    { q: '1. 哪一层保存最细粒度的事实明细？', opts: ['ODS', 'DWD'], ans: 1, highlightNodeId: 'dwd', exp: 'DWD 是最细粒度的事实明细层，是数仓的核心底座。' },
    { q: '2. 星型模型相比雪花模型的优势是？', opts: ['更省存储', '维度直连事实，join 少查询快'], ans: 1, highlightNodeId: 'factdim', exp: '星型模型维度表直接关联事实表，减少 join 层级，查询更快。' },
    { q: '3. ETL 任务为什么要幂等？', opts: ['提升速度', '重跑补数不重复写入'], ans: 1, highlightNodeId: 'etl', exp: '任务失败重跑或补数时，幂等保证结果一致不重复。' },
    { q: '4. 处理维度属性历史变化用？', opts: ['事实表', '缓慢变化维 SCD（如拉链表）'], ans: 1, highlightNodeId: 'factdim', exp: 'SCD2 拉链表保留维度属性历史，支持按历史口径分析。' },
  ],
}

export default DWH_SCENE
