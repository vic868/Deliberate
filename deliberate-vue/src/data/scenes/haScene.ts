/**
 * 高并发高可用（三高）3D 知识沙盘场景
 * 组织主线：一个请求的三高之旅 —— DNS/GSLB → CDN → 负载均衡 → 网关 → 服务集群 → 缓存 → MQ削峰 → DB分库分表
 * 数据来源：11-高并发高可用 目录笔记（0-系统设计、1-1-接入层、三高架构设计）
 */
export const HA_SCENE = {
  meta: {
    id: 'ha-core',
    title: '高并发高可用三高架构',
    subtitle: 'DNS/GSLB / CDN / 负载均衡 / 网关限流 / 缓存 / MQ削峰 / 分库分表',
  },
  zones: [
    { id: 'z_access', name: '① 接入调度层', x: -15.0, z: -2.4, w: 4.6, d: 8.4, color: '#38bdf8' },
    { id: 'z_gateway', name: '② 网关流量层', x: -5.8, z: -3.0, w: 10.4, d: 9.2, color: '#0ea5e9' },
    { id: 'z_service', name: '③ 服务与缓存层', x: 5.8, z: -3.0, w: 9.4, d: 9.2, color: '#22c55e' },
    { id: 'z_data', name: '④ 数据与韧性层', x: 0.0, z: 6.3, w: 18.0, d: 5.6, color: '#a855f7' },
  ],
  nodes: [
    {
      id: 'dns', name: 'DNS / GSLB', zone: 'z_access', pos: [-15.0, 1.0, -2.4],
      modelType: 'holo_screen', color: '#38bdf8', protocol: 'DNS 调度 / 全局负载均衡',
      metaphor: '给用户指路的全球导航',
      role: '用户访问域名时，DNS/GSLB 根据用户位置、运营商、节点健康返回最优 IP，实现就近接入与异地多活流量调度。',
      params: 'GSLB · 智能 DNS · 健康探测 · TTL',
      pitfalls: 'DNS 有缓存，切换生效有延迟；TTL 设置影响故障切换速度。',
      voiceText: 'DNS和GSLB根据用户位置返回最优节点IP，实现就近接入。',
    },
    {
      id: 'cdn', name: 'CDN 边缘缓存', zone: 'z_access', pos: [-12.0, 1.0, -5.2],
      modelType: 'turbine_ring', color: '#7dd3fc', protocol: '边缘节点缓存',
      metaphor: '开在用户家门口的前置仓',
      role: 'CDN 把静态资源与部分动态内容缓存到离用户最近的边缘节点，减少回源与网络延迟，同时吸收大量流量攻击。',
      params: '边缘缓存 · 回源 · 缓存命中率 · 静态加速',
      pitfalls: '动态内容缓存要谨慎；缓存刷新与版本号管理要做好，避免用户拿到旧内容。',
      voiceText: 'CDN把内容缓存到边缘节点，减少回源降低延迟。',
    },
    {
      id: 'slb', name: '四层负载均衡', zone: 'z_access', pos: [-8.0, 1.05, -5.2],
      modelType: 'crystal_core', color: '#0ea5e9', protocol: 'LVS / 四层转发',
      metaphor: '流量总闸',
      role: 'LVS 等四层负载均衡基于 IP+端口 转发流量，性能极高，可承接百万级并发连接，把流量分摊到多台网关或 Nginx。',
      params: 'LVS · DR/NAT · 连接数 · VIP',
      pitfalls: '四层看不到 HTTP 内容，无法按 URL 路由；DR 模式要求 RealServer 配 VIP。',
      voiceText: '四层负载均衡基于IP端口转发，承接海量连接。',
    },
    {
      id: 'nginx', name: '七层网关 Nginx', zone: 'z_gateway', pos: [-4.0, 1.0, -5.2],
      modelType: 'chip_router', color: '#22c55e', protocol: 'Nginx / 反向代理',
      metaphor: '智能分流台',
      role: '七层网关基于 HTTP 内容（URL、Header、Host）做路由、反向代理、SSL 终止、静态资源服务与限流，是流量进入服务前的统一入口。',
      params: 'location · proxy_pass · gzip · 限流',
      pitfalls: '网关是单点，需主备或多实例；epoll 模型支撑高并发，但要调 worker 与连接数参数。',
      voiceText: '七层网关按HTTP内容路由，做代理和SSL终止。',
    },
    {
      id: 'gateway', name: 'API 网关限流', zone: 'z_gateway', pos: [-5.8, 1.0, -0.6],
      modelType: 'turbine_ring', color: '#f59e0b', protocol: '认证 / 限流 / 熔断',
      metaphor: '带门禁和限流闸机的入口',
      role: 'API 网关负责统一鉴权、限流、熔断、灰度路由和日志。限流常用令牌桶/漏桶，保护后端不被突发流量打垮。',
      params: '令牌桶 · 限流 · 熔断 · 鉴权 · 灰度',
      pitfalls: '网关不能成为瓶颈，本身要可水平扩展；限流阈值要靠压测得出，过低误伤正常流量。',
      voiceText: 'API网关做鉴权限流熔断，保护后端服务。',
      subModules: [
        { id: 'g-limit', name: '令牌桶限流', role: '平滑流量', detail: '按固定速率产生令牌，请求需拿令牌才能通过，burst 允许一定突发。', params: 'rate / burst', color: '#fbbf24', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'service', name: '服务集群', zone: 'z_service', pos: [4.0, 1.05, -5.2],
      modelType: 'glass_pod', color: '#16a34a', protocol: '微服务 / 无状态 / 弹性伸缩',
      metaphor: '可随时增减工位的大车间',
      role: '业务服务无状态化部署多实例，配合服务发现与负载均衡，可水平扩容应对高并发。无状态是弹性伸缩的前提。',
      params: '无状态 · 水平扩展 · 服务发现 · HPA',
      pitfalls: 'Session 要外置到 Redis 才能无状态；扩容要有容量评估，避免无限扩导致成本失控。',
      voiceText: '服务无状态多实例部署，可水平扩容应对高并发。',
      subModules: [
        { id: 's-stateless', name: '无状态化', role: '弹性前提', detail: '把 Session、文件等状态外置到 Redis/对象存储，服务实例可随时增删。', params: 'Session 外置', color: '#86efac', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'cache', name: '多级缓存', zone: 'z_service', pos: [8.6, 1.0, -5.2],
      modelType: 'crystal_core', color: '#22d3ee', protocol: '本地缓存 + Redis',
      metaphor: '放在手边的常用货',
      role: '多级缓存（本地缓存 Caffeine + 分布式 Redis）挡住大部分读请求，大幅降低数据库压力。缓存命中率是高并发系统的关键指标。',
      params: 'Caffeine · Redis · 命中率 · TTL',
      pitfalls: '缓存三大问题：穿透（查不存在）、击穿（热点过期）、雪崩（大批过期），需布隆过滤器、互斥锁、随机 TTL 防护。',
      voiceText: '多级缓存挡住读请求，要注意穿透击穿雪崩。',
      subModules: [
        { id: 'c-problem', name: '缓存三兄弟', role: '风险防护', detail: '穿透用布隆过滤器，击穿用互斥锁/逻辑过期，雪崩用随机 TTL + 多级缓存。', params: 'Bloom / 随机TTL', color: '#67e8f9', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'degrade', name: '限流熔断降级', zone: 'z_service', pos: [6.2, 1.0, -0.6],
      modelType: 'chip_router', color: '#f59e0b', protocol: 'Sentinel / Hystrix',
      metaphor: '系统的保险丝与应急预案',
      role: '面对超出容量的流量，限流控制入口速率、熔断隔离故障依赖、降级返回兜底结果，牺牲局部保全整体，防止雪崩。',
      params: '限流规则 · 熔断策略 · 降级兜底 · 隔离',
      pitfalls: '限流阈值要通过压测确定；熔断要有半开探测恢复；降级要准备兜底数据。',
      voiceText: '限流熔断降级牺牲局部保全整体，防止系统雪崩。',
    },
    {
      id: 'mq', name: 'MQ 异步削峰', zone: 'z_data', pos: [-6.0, 1.0, 6.3],
      modelType: 'turbine_ring', color: '#a855f7', protocol: '消息队列削峰填谷',
      metaphor: '把洪峰存进水库慢慢放',
      role: '秒杀等突发写流量先写入 MQ，后端按自身能力消费，把瞬时洪峰削平成平稳流量。异步化还能缩短主链路响应时间。',
      params: '削峰填谷 · 异步解耦 · 消费速率',
      pitfalls: '削峰后要防消息积压；消费端要幂等；用户需要异步结果通知机制。',
      voiceText: 'MQ把瞬时洪峰削平成平稳流量，保护后端。',
    },
    {
      id: 'db', name: '分库分表', zone: 'z_data', pos: [-1.5, 1.0, 6.3],
      modelType: 'disk_stack', color: '#c084fc', protocol: '读写分离 / 分库分表',
      metaphor: '把大仓库拆成多个小仓库',
      role: '单库容量与连接有限，通过读写分离分担读压力，分库分表（垂直/水平）突破单机存储与写入瓶颈，配合分布式 ID。',
      params: '读写分离 · 水平/垂直拆分 · Sharding',
      pitfalls: '分片键选错会导致数据倾斜；跨片 join 与分页复杂；拆分后事务与聚合查询难度上升。',
      voiceText: '读写分离加分库分表突破单机数据库瓶颈。',
      subModules: [
        { id: 'db-split', name: '分片键选择', role: '数据分布', detail: '选高区分度、查询常用的字段做分片键，避免热点与跨片查询。', params: 'sharding key', color: '#e9d5ff', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'ha', name: '高可用设计', zone: 'z_data', pos: [4.5, 1.0, 6.3],
      modelType: 'glass_pod_sidecar', color: '#818cf8', protocol: '冗余 / 故障转移 / 异地多活',
      metaphor: '处处有备份，坏了马上切换',
      role: '高可用通过消除单点：集群化部署、主从切换、健康检查、异地多活，配合监控告警与自动化运维，把故障影响降到最低。',
      params: '冗余 · 主从切换 · 异地多活 · SLA',
      pitfalls: '假高可用（伪集群、无故障演练）很常见；要定期演练故障转移，验证真实可用性。',
      voiceText: '高可用靠冗余和故障转移消除单点，需定期演练。',
    },
  ],
  edges: [
    ['dns', 'cdn', '#38bdf8'],
    ['cdn', 'slb', '#7dd3fc'],
    ['slb', 'nginx', '#0ea5e9'],
    ['nginx', 'gateway', '#22c55e'],
    ['gateway', 'service', '#f59e0b'],
    ['service', 'cache', '#22d3ee'],
    ['gateway', 'degrade', '#f59e0b'],
    ['service', 'mq', '#a855f7'],
    ['mq', 'db', '#c084fc'],
    ['cache', 'db', '#22d3ee'],
    ['db', 'ha', '#818cf8'],
  ],
  scenarios: [
    {
      id: 'ha-v1', name: 'v1.0 一个请求的高并发之旅',
      aiSummary: '演示请求经 DNS 调度、CDN、四层/七层负载均衡、网关限流、服务集群与缓存，最终到达数据库的完整链路。',
      steps: [
        { from: 'dns', to: 'cdn', badge: '① 调度', title: '1. DNS/GSLB 就近调度', desc: '按位置与健康返回最优 IP，用户接入最近节点。', voice: 'DNS调度到最近节点。' },
        { from: 'cdn', to: 'slb', badge: '② 抗流量', title: '2. CDN + 四层负载均衡', desc: 'CDN 挡在边缘，LVS 承接海量连接分发到网关。', voice: 'CDN和LVS承接流量。' },
        { from: 'slb', to: 'gateway', badge: '③ 分流', title: '3. 七层网关与限流', desc: 'Nginx 按内容路由，API 网关鉴权限流，拦住异常流量。', voice: '网关路由并限流。' },
        { from: 'gateway', to: 'service', badge: '④ 处理', title: '4. 服务集群处理', desc: '无状态服务多实例水平扩容，多级缓存挡住大部分读请求。', voice: '服务集群处理业务请求。' },
        { from: 'service', to: 'db', badge: '⑤ 落库', title: '5. 数据库读写分离', desc: '读走从库、写走主库，分库分表突破单机瓶颈。', voice: '数据库读写分离落库。' },
      ],
    },
    {
      id: 'ha-v2', name: 'v2.0 秒杀削峰填谷',
      aiSummary: '演示突发秒杀流量如何用限流、MQ 异步和缓存保护系统，把洪峰削平。',
      steps: [
        { from: 'gateway', to: 'degrade', badge: '① 限流', title: '1. 入口限流挡洪峰', desc: '令牌桶控制进入系统的速率，超出部分快速失败或排队。', voice: '入口限流挡住洪峰。' },
        { from: 'gateway', to: 'mq', badge: '② 异步', title: '2. 请求写入 MQ', desc: '秒杀请求入队即返回「处理中」，后端按能力消费，削平洪峰。', voice: '请求入MQ异步削峰。' },
        { from: 'mq', to: 'cache', badge: '③ 扣减', title: '3. Redis 预扣库存', desc: '用 Redis 原子操作预扣库存，避免数据库成为热点瓶颈。', voice: 'Redis原子预扣库存。' },
        { from: 'mq', to: 'db', badge: '④ 落单', title: '4. 异步落库与幂等', desc: '消费消息异步创建订单，保证幂等，失败可重试或补偿。', voice: '异步落库保证幂等。' },
      ],
    },
    {
      id: 'ha-v3', name: 'v3.0 高可用故障转移',
      aiSummary: '演示单点故障时如何通过冗余与故障转移保持服务可用。',
      steps: [
        { from: 'ha', to: 'dns', badge: '① 感知', title: '1. 健康检查发现问题', desc: '监控探测节点故障，DNS/负载均衡摘除不健康实例。', voice: '健康检查发现故障节点。' },
        { from: 'ha', to: 'db', badge: '② 切换', title: '2. 主从切换', desc: '数据库主库故障时从库提升为新主，服务连接到新主继续写入。', voice: '主从切换保证写入不中断。' },
        { from: 'ha', to: 'service', badge: '③ 恢复', title: '3. 弹性扩容与演练', desc: '自动扩容补位，定期故障演练验证切换真实有效。', voice: '弹性扩容并定期演练。' },
      ],
    },
  ],
  cheatsheet: [
    { title: '三高目标与手段', headers: ['目标', '核心手段'], rows: [
      ['高并发', '负载均衡 · 缓存 · 异步削峰 · 水平扩展'],
      ['高可用', '冗余 · 故障转移 · 异地多活 · 监控告警'],
      ['高性能', '缓存 · 异步 · 池化 · JVM/系统调优'],
    ] },
    { title: '缓存三大问题', headers: ['问题', '含义', '对策'], rows: [
      ['穿透', '查不存在的数据', '布隆过滤器 / 缓存空值'],
      ['击穿', '热点 key 过期', '互斥锁 / 逻辑过期'],
      ['雪崩', '大批 key 同时过期', '随机 TTL / 多级缓存'],
    ] },
    { title: '易混概念', text: '高并发关注「同时扛多少请求」，高可用关注「多久能恢复服务」。限流是控制速率，熔断是隔离故障依赖，降级是返回兜底。MQ 削峰是异步化而非提升处理能力。高可用不是买双机就算，要定期演练。' },
  ],
  quizzes: [
    { q: '1. 缓存穿透指的是？', opts: ['热点key过期', '查询根本不存在的数据，缓存和库都没命中'], ans: 1, highlightNodeId: 'cache', exp: '穿透是查不存在的数据，用布隆过滤器或缓存空值防护。' },
    { q: '2. MQ 削峰的本质是？', opts: ['提升数据库处理能力', '异步化把瞬时洪峰削平成平稳流量'], ans: 1, highlightNodeId: 'mq', exp: '削峰是把请求排队异步消费，并非提升后端处理能力。' },
    { q: '3. 限流和熔断的区别是？', opts: ['都一样', '限流控速率，熔断隔离故障依赖快速失败'], ans: 1, highlightNodeId: 'degrade', exp: '限流控制入口流量速率，熔断在依赖故障时快速失败防止雪崩。' },
    { q: '4. 服务能水平扩容的前提是？', opts: ['服务无状态', '用更大机器'], ans: 0, highlightNodeId: 'service', exp: '无状态（Session 外置）才能随时增减实例实现弹性伸缩。' },
  ],
}

export default HA_SCENE
