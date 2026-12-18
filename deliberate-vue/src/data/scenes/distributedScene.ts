/**
 * 分布式 3D 知识沙盘场景
 * 组织主线：一次跨服务请求的旅程 —— 注册发现 → 负载均衡 → RPC → 分布式事务 → 一致性 → 分布式锁/ID → 容错
 * 数据来源：7-分布式、11-高并发高可用 目录笔记
 */
export const DISTRIBUTED_SCENE = {
  meta: {
    id: 'distributed-core',
    title: '分布式系统核心机制',
    subtitle: '注册发现 / RPC / CAP / Raft / 分布式事务 / 分布式锁 / 分布式ID',
  },
  zones: [
    { id: 'z_access', name: '① 接入与调用层', x: -15.0, z: -2.4, w: 4.6, d: 8.4, color: '#38bdf8' },
    { id: 'z_coord', name: '② 协调与治理层', x: -5.8, z: -3.0, w: 10.4, d: 9.2, color: '#10b981' },
    { id: 'z_consensus', name: '③ 一致性与事务层', x: 5.8, z: -3.0, w: 9.4, d: 9.2, color: '#22c55e' },
    { id: 'z_fault', name: '④ 容错与基础设施层', x: 0.0, z: 6.3, w: 18.0, d: 5.6, color: '#a855f7' },
  ],
  nodes: [
    {
      id: 'client', name: '调用方 Client', zone: 'z_access', pos: [-15.0, 1.0, -2.4],
      modelType: 'holo_screen', color: '#38bdf8', protocol: '服务调用发起方',
      metaphor: '发起请求的客户',
      role: '客户端或上游服务发起一次跨服务调用，需要先知道目标服务有哪些实例、地址是什么，这依赖服务注册发现机制。',
      params: '服务名 · 负载均衡策略 · 超时重试',
      pitfalls: '硬编码地址无法弹性扩缩容；调用要设超时与重试，避免故障扩散。',
      voiceText: '调用方发起跨服务请求，需要先发现目标服务的实例。',
    },
    {
      id: 'registry', name: '注册中心', zone: 'z_access', pos: [-12.0, 1.0, -5.2],
      modelType: 'crystal_core', color: '#0ea5e9', protocol: 'Nacos / Eureka / Consul',
      metaphor: '服务的电话簿',
      role: '服务实例启动后向注册中心注册地址，客户端从注册中心拉取可用实例列表。心跳机制剔除下线实例，实现服务发现与健康检查。',
      params: '服务注册 · 心跳 · CP/AP · 健康检查',
      pitfalls: '注册中心自身要高可用；AP 保证可用可能读到脏实例，CP 保证一致可能在故障时不可写。',
      voiceText: '注册中心记录服务实例地址，客户端从中发现可用节点。',
      subModules: [
        { id: 'r-hb', name: '心跳与健康检查', role: '剔除坏实例', detail: '实例定期发心跳，超时未续约则被摘除，避免流量打到故障节点。', params: 'heartbeat / TTL', color: '#7dd3fc', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'lb', name: '负载均衡', zone: 'z_access', pos: [-8.0, 1.05, -5.2],
      modelType: 'turbine_ring', color: '#0284c7', protocol: '客户端/服务端 LB',
      metaphor: '把请求分配到多个窗口',
      role: '负载均衡把请求分散到多个服务实例，策略有轮询、随机、加权、最小连接、一致性哈希。客户端 LB（如 Ribbon）或服务端 LB（如 Nginx）均可。',
      params: 'round_robin · consistent_hash · 权重',
      pitfalls: '一致性哈希减少扩缩容时的缓存失效；要结合实例性能设权重。',
      voiceText: '负载均衡把请求分散到多个实例，提升吞吐和可用性。',
    },
    {
      id: 'rpc', name: 'RPC 调用', zone: 'z_coord', pos: [-4.0, 1.0, -5.2],
      modelType: 'chip_router', color: '#10b981', protocol: 'Dubbo / gRPC / Feign',
      metaphor: '远程打电话办事',
      role: 'RPC 让调用远程服务像调用本地方法。它处理序列化、网络传输、服务寻址。序列化协议（JSON/Hessian/Protobuf）影响性能与兼容性。',
      params: '序列化 · 协议 · 注册发现 · 超时',
      pitfalls: '网络调用必然失败，要处理超时、重试、幂等；Protobuf 比 JSON 更快更小。',
      voiceText: 'RPC把远程调用伪装成本地方法，处理序列化和网络传输。',
    },
    {
      id: 'cap', name: 'CAP 定理', zone: 'z_coord', pos: [-5.8, 1.0, -0.6],
      modelType: 'glass_pod', color: '#f59e0b', protocol: '一致性 / 可用性 / 分区容错',
      metaphor: '分布式系统的三选二难题',
      role: 'CAP 指出分布式系统在分区容错（P）前提下，只能在一致性（C）和可用性（A）间取舍。CP 系统保证强一致但可能拒绝服务，AP 系统保证可用但可能读到旧数据。',
      params: 'CP vs AP · 分区容错是前提',
      pitfalls: 'CAP 中的 C 是强一致，不是最终一致；不要说「三选二」而忽略 P 是分布式必备。',
      voiceText: 'CAP说分区容错前提下，一致性和可用性只能取一个。',
    },
    {
      id: 'raft', name: 'Raft 共识', zone: 'z_consensus', pos: [4.0, 1.05, -5.2],
      modelType: 'crystal_core', color: '#22c55e', protocol: 'Leader 选举 / 日志复制',
      metaphor: '大家选一个代表说了算',
      role: 'Raft 通过 Leader 选举和日志复制保证多节点状态一致。Leader 接收写请求复制到多数派后提交，用任期 term 和心跳维持权威。',
      params: 'Leader/Follower · term · 多数派 · 日志复制',
      pitfalls: '写入需多数派确认才提交；网络分区时少数派不可写，保证一致性。',
      voiceText: 'Raft选主后由Leader复制日志到多数派保证一致。',
      subModules: [
        { id: 'ra-elect', name: 'Leader 选举', role: '投票选主', detail: 'Follower 超时未收到心跳则发起选举，获得多数票者成为 Leader。', params: 'term / vote', color: '#86efac', offset: [-1.5, 2.3, -0.8] },
        { id: 'ra-log', name: '日志复制', role: '多数派提交', detail: 'Leader 把日志复制到多数节点后提交，保证已提交日志不丢失。', params: 'replicated log', color: '#4ade80', offset: [1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'tx', name: '分布式事务', zone: 'z_consensus', pos: [8.6, 1.0, -5.2],
      modelType: 'glass_pod', color: '#16a34a', protocol: '2PC / TCC / Saga / 本地消息表',
      metaphor: '多个银行间的转账对账',
      role: '跨服务/跨库事务保证数据最终一致。2PC 强一致但阻塞，TCC 用 Try/Confirm/Cancel 补偿，Saga 用长事务+补偿，本地消息表保证可靠最终一致。',
      params: '2PC · TCC · Saga · MQ 事务消息',
      pitfalls: '2PC 有单点与阻塞问题；TCC/Saga 要实现幂等与补偿；多数场景用最终一致即可。',
      voiceText: '分布式事务用2PC/TCC/Saga保证跨服务数据一致。',
    },
    {
      id: 'lock', name: '分布式锁', zone: 'z_consensus', pos: [6.2, 1.0, -0.6],
      modelType: 'chip_router', color: '#f97316', protocol: 'Redis / Zookeeper / etcd',
      metaphor: '所有人抢同一把钥匙',
      role: '分布式锁保证多进程互斥访问共享资源。Redis setnx + 过期时间最简单，Redlock 解决单点；ZK 用临时顺序节点，etcd 用 lease + revision。',
      params: 'SETNX · TTL · Redlock · 看门狗',
      pitfalls: '必须设过期时间防死锁；释放要校验 owner 防误删；业务超时要用看门狗续期。',
      voiceText: '分布式锁用Redis或ZK实现多进程互斥访问。',
    },
    {
      id: 'idgen', name: '分布式 ID', zone: 'z_fault', pos: [-6.0, 1.0, 6.3],
      modelType: 'disk_stack', color: '#a855f7', protocol: 'Snowflake / 号段 / UUID',
      metaphor: '全局唯一的流水号',
      role: '分布式 ID 要求全局唯一、趋势递增、高可用。Snowflake 用时间戳+机器位+序列号，号段模式批量预分配，UUID 简单但无序、索引性能差。',
      params: 'Snowflake · 号段 · 时钟回拨',
      pitfalls: 'Snowflake 要处理时钟回拨；UUID 无序会导致 B+ 树频繁页分裂，写性能差。',
      voiceText: '分布式ID用Snowflake等方案保证全局唯一和趋势递增。',
    },
    {
      id: 'config', name: '配置中心', zone: 'z_fault', pos: [-1.5, 1.0, 6.3],
      modelType: 'holo_screen', color: '#c084fc', protocol: 'Nacos / Apollo / etcd',
      metaphor: '所有服务共享的控制面板',
      role: '配置中心集中管理配置并支持动态推送，改配置无需重启服务。支持命名空间隔离、灰度发布、配置版本回滚。',
      params: '配置推送 · 监听 · 灰度 · 命名空间',
      pitfalls: '配置变更要能回滚；监听回调要做容错，避免配置中心故障影响服务。',
      voiceText: '配置中心集中管理配置并动态推送，无需重启。',
    },
    {
      id: 'fault', name: '容错三板斧', zone: 'z_fault', pos: [4.5, 1.0, 6.3],
      modelType: 'glass_pod_sidecar', color: '#818cf8', protocol: '限流 / 熔断 / 降级',
      metaphor: '电路保险丝与应急预案',
      role: '分布式系统必须处理故障：限流控制流量、熔断快速失败防止雪崩、降级返回兜底结果、超时避免无限等待，共同保护系统稳定。',
      params: 'Sentinel · Hystrix · 超时 · 重试',
      pitfalls: '熔断要有恢复探测（半开状态）；降级要准备兜底数据；重试要配合幂等和退避。',
      voiceText: '限流熔断降级是分布式容错的三板斧。',
      subModules: [
        { id: 'f-breaker', name: '熔断器', role: '防雪崩', detail: '错误率超阈值后熔断，直接快速失败，一段时间后半开探测恢复。', params: 'circuit breaker', color: '#a5b4fc', offset: [-1.5, 2.3, -0.8] },
      ],
    },
  ],
  edges: [
    ['client', 'registry', '#38bdf8'],
    ['registry', 'lb', '#0ea5e9'],
    ['lb', 'rpc', '#10b981'],
    ['rpc', 'cap', '#f59e0b'],
    ['cap', 'raft', '#22c55e'],
    ['raft', 'tx', '#16a34a'],
    ['tx', 'lock', '#f97316'],
    ['client', 'idgen', '#a855f7'],
    ['config', 'rpc', '#c084fc'],
    ['fault', 'rpc', '#818cf8'],
  ],
  scenarios: [
    {
      id: 'dist-v1', name: 'v1.0 一次跨服务调用链路',
      aiSummary: '演示从服务发现、负载均衡、RPC 调用到容错保护的完整链路。',
      steps: [
        { from: 'client', to: 'registry', badge: '① 发现', title: '1. 发现服务实例', desc: '从注册中心拉取目标服务的健康实例列表。', voice: '从注册中心发现服务实例。' },
        { from: 'registry', to: 'lb', badge: '② 选址', title: '2. 负载均衡选节点', desc: '按策略选一个实例，一致性哈希减少缓存失效。', voice: '负载均衡选择一个节点。' },
        { from: 'lb', to: 'rpc', badge: '③ 调用', title: '3. 发起 RPC 调用', desc: '序列化参数、网络传输、反序列化结果，处理超时重试。', voice: '发起RPC远程调用。' },
        { from: 'rpc', to: 'fault', badge: '④ 容错', title: '4. 容错保护', desc: '限流熔断降级生效时快速失败或返回兜底，防止雪崩。', voice: '容错机制保护调用链。' },
      ],
    },
    {
      id: 'dist-v2', name: 'v2.0 分布式一致性达成',
      aiSummary: '演示 CAP 约束下 Raft 如何选主并复制日志，保证多节点一致。',
      steps: [
        { from: 'cap', to: 'raft', badge: '① 取舍', title: '1. 在 CAP 间取舍', desc: 'CP 系统选一致性，分区时宁可拒绝服务也不返回旧数据。', voice: '按CAP约束选择一致性。' },
        { from: 'raft', to: 'raft', badge: '② 选主', title: '2. 选举 Leader', desc: 'Follower 超时发起选举，多数派投票产生 Leader。', voice: '选举出Leader节点。' },
        { from: 'raft', to: 'raft', badge: '③ 复制', title: '3. 日志复制到多数派', desc: 'Leader 把写操作复制到多数节点后提交，保证一致性。', voice: '日志复制到多数派后提交。' },
      ],
    },
    {
      id: 'dist-v3', name: 'v3.0 分布式事务与锁',
      aiSummary: '演示跨服务数据一致性如何用分布式事务和分布式锁保障。',
      steps: [
        { from: 'tx', to: 'tx', badge: '① 事务', title: '1. 选择事务方案', desc: '强一致用 2PC/TCC，最终一致用 Saga/本地消息表。', voice: '按场景选分布式事务方案。' },
        { from: 'tx', to: 'lock', badge: '② 互斥', title: '2. 分布式锁防并发', desc: '抢锁后操作共享资源，设过期时间与 owner 校验防死锁误删。', voice: '用分布式锁保证互斥。' },
        { from: 'lock', to: 'idgen', badge: '③ 标识', title: '3. 生成全局 ID', desc: '用 Snowflake/号段生成全局唯一订单号，支撑事务记录。', voice: '生成全局唯一ID。' },
      ],
    },
  ],
  cheatsheet: [
    { title: 'CAP 与一致性', headers: ['概念', '含义'], rows: [
      ['C 一致性', '所有节点看到相同数据（强一致）'],
      ['A 可用性', '每次请求都能得到响应'],
      ['P 分区容错', '网络分区时系统仍能运行（必备）'],
      ['BASE', '基本可用、软状态、最终一致'],
    ] },
    { title: '分布式事务方案', headers: ['方案', '特点'], rows: [
      ['2PC', '强一致、阻塞、单点问题'],
      ['TCC', '补偿型、需实现三阶段'],
      ['Saga', '长事务、补偿、最终一致'],
      ['本地消息表', '可靠最终一致、简单'],
    ] },
    { title: '易混概念', text: 'CAP 的 P 是分布式必备，实际是在 C 和 A 间取舍。Raft 写入要多数派确认。分布式锁必须设过期时间并校验 owner。最终一致不等于不一致，是在一定时间后达到一致。' },
  ],
  quizzes: [
    { q: '1. CAP 定理中 P 的含义是？', opts: ['性能', '分区容错，是分布式系统必备'], ans: 1, highlightNodeId: 'cap', exp: 'P 指分区容错，分布式系统必然面对网络分区，实际是在 C 与 A 间取舍。' },
    { q: '2. Raft 写操作何时算提交？', opts: ['Leader 收到即可', '复制到多数派节点后'], ans: 1, highlightNodeId: 'raft', exp: '日志复制到多数派后才提交，保证已提交数据不丢失。' },
    { q: '3. 分布式锁为什么必须设过期时间？', opts: ['提升性能', '防止持有者崩溃导致死锁'], ans: 1, highlightNodeId: 'lock', exp: '不设 TTL，持锁进程崩溃后锁永不释放，造成死锁。' },
    { q: '4. Snowflake ID 要解决的特殊问题是？', opts: ['ID 太长', '时钟回拨'], ans: 1, highlightNodeId: 'idgen', exp: 'Snowflake 依赖时间戳，时钟回拨可能导致 ID 重复，需特殊处理。' },
  ],
}

export default DISTRIBUTED_SCENE
