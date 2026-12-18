/**
 * Redis 3D 知识沙盘场景
 * 遵循通用引擎 SCENE_SCHEMA：meta / zones / nodes / edges / scenarios / cheatsheet / quizzes
 * 组织主线：一条命令穿过系统的旅程 —— 协议解析 → 单线程事件循环 → 数据结构 → 过期删除 → 持久化 → 主从复制
 * 数据来源：2-redis/一次讲透Redis（详细整理版）等笔记
 */
export const REDIS_SCENE = {
  meta: {
    id: 'redis-core',
    title: 'Redis 核心机制与数据流',
    subtitle: 'RESP 协议 / 单线程事件循环 / 数据结构 / 过期删除 / RDB·AOF / 主从复制',
  },
  zones: [
    { id: 'z_client', name: '① 客户端与协议层', x: -15.0, z: -2.4, w: 4.6, d: 8.4, color: '#38bdf8' },
    { id: 'z_core', name: '② 单线程核心执行层', x: -5.8, z: -3.0, w: 10.4, d: 9.2, color: '#10b981' },
    { id: 'z_store', name: '③ 数据结构与内存层', x: 5.8, z: -3.0, w: 9.4, d: 9.2, color: '#22c55e' },
    { id: 'z_persist', name: '④ 持久化与集群层', x: 0.0, z: 6.3, w: 18.0, d: 5.6, color: '#a855f7' },
  ],
  nodes: [
    {
      id: 'client', name: 'Redis Client', zone: 'z_client', pos: [-15.0, 1.0, -2.4],
      modelType: 'holo_screen', color: '#38bdf8', protocol: 'RESP (REdis Serialization Protocol)',
      metaphor: '点菜的顾客',
      role: '客户端把命令按 RESP 协议编码成文本发给服务端，例如 SET k v 会被包装成数组。支持连接池与管道（pipeline）批量发送以减少往返。',
      params: 'redis-cli / Jedis / Lettuce · pipeline · 连接池',
      pitfalls: '大量小命令往返会吃满网络 RTT，用 pipeline 或 Lua 脚本批量处理；pipeline 多条命令不保证原子，Lua 才保证。',
      voiceText: '客户端按 RESP 协议把命令编码发给服务端，可以用管道批量发送减少网络往返。',
      subModules: [
        { id: 'c-pipe', name: 'Pipeline 管道', role: '批量发送降 RTT', detail: '一次往返打包多条命令，服务端按顺序处理并一次性回包，但中途不保证原子。', params: 'pipeline.execute()', color: '#7dd3fc', offset: [-1.5, 2.2, -0.8] },
        { id: 'c-lua', name: 'Lua 脚本', role: '服务端原子执行', detail: '脚本在服务端一次性执行，天然原子，适合秒杀扣库存这类需要多步骤原子的场景。', params: 'EVAL / EVALSHA', color: '#38bdf8', offset: [1.5, 2.2, -0.8] },
      ],
    },
    {
      id: 'eventloop', name: '单线程事件循环', zone: 'z_core', pos: [-6.0, 1.05, -3.2],
      modelType: 'turbine_ring', color: '#10b981', protocol: 'epoll / I/O 多路复用',
      metaphor: '一个人高效处理所有窗口',
      role: 'Redis 6.0 前命令执行是单线程：用 epoll 监听多个 socket，事件就绪后放入队列，逐个执行命令。单线程避免锁竞争，瓶颈在内存和网络而非 CPU。',
      params: '单线程执行命令 · 6.0 起网络 I/O 可多线程',
      pitfalls: '单线程意味着一个慢命令（如 KEYS、大范围 HGETALL）会阻塞所有后续请求；生产禁用 KEYS，用 SCAN 游标分批。',
      voiceText: 'Redis 用单线程加 epoll 处理命令，没有锁竞争，但一个慢命令会阻塞所有人。',
      subModules: [
        { id: 'e-epoll', name: 'I/O 多路复用', role: '监听就绪 socket', detail: 'epoll 把就绪的可读 socket 放进队列，事件循环逐个取命令执行。', params: 'aeMain / aeProcessEvents', color: '#6ee7b7', offset: [-1.5, 2.3, -0.8] },
        { id: 'e-queue', name: '命令执行队列', role: '串行执行命令', detail: '单线程串行执行保证每个命令原子，这也是 Redis 并发安全的根本。', params: 'processCommand', color: '#34d399', offset: [1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'cmdtable', name: '命令分发表', zone: 'z_core', pos: [-2.6, 1.0, -3.2],
      modelType: 'chip_router', color: '#14b8a6', protocol: '命令表 redisCommandTable',
      metaphor: '菜单索引',
      role: '收到命令名后，从命令表查到对应处理函数、参数个数、权限标志，再调用。命令表是 Redis 命令的注册表。',
      params: 'command name → proc / arity / flags',
      pitfalls: '命令有读写标志，只读副本上执行写命令会被拒绝；参数个数不符直接返回错误。',
      voiceText: '命令分发表根据命令名找到处理函数和参数校验规则。',
    },
    {
      id: 'dict', name: '全局哈希表 dict', zone: 'z_store', pos: [4.0, 1.05, -5.2],
      modelType: 'crystal_core', color: '#22c55e', protocol: 'Dict: 数组 + 链表（拉链法）',
      metaphor: '把所有 key 索引起来的大目录',
      role: 'Redis 所有 key 都存在一个全局哈希表里。dict 用两个哈希表实现渐进式 rehash，扩容时不一次性搬迁，避免卡顿。',
      params: '负载因子 · 渐进式 rehash · 两个 ht[2]',
      pitfalls: 'rehash 期间新旧表并存；大 key 扩容搬迁有成本，控制单 key 大小。',
      voiceText: '所有 key 存在全局哈希表，扩容时用渐进式 rehash 避免一次性搬迁卡顿。',
      subModules: [
        { id: 'd-rehash', name: '渐进式 rehash', role: '分批搬迁', detail: '扩容时把迁移分散到每次增删查改操作，避免一次性搬迁阻塞主线程。', params: 'rehashidx', color: '#6ee7b7', offset: [-1.5, 2.3, -0.8] },
        { id: 'd-ht', name: 'ht[0] / ht[1]', role: '新旧双表', detail: 'rehash 期间读会同时查两张表，写只写新表，完成后释放旧表。', params: 'dictEntry', color: '#4ade80', offset: [1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'skiplist', name: '底层数据结构', zone: 'z_store', pos: [8.6, 1.0, -5.2],
      modelType: 'glass_pod', color: '#16a34a', protocol: 'SDS / ziplist / skiplist / intset',
      metaphor: '不同货品用不同货架',
      role: '每种数据类型有不同底层编码：String 用 SDS，List 用 quicklist，Hash 用小对象 ziplist 或 hashtable，ZSet 用 ziplist 或 skiplist。对象系统会按大小自动切换编码。',
      params: 'encoding: raw/embstr/int · ziplist→hashtable 阈值',
      pitfalls: '编码一旦从小对象升级为大对象通常不可逆；理解阈值才能避免内存膨胀。',
      voiceText: '每种数据类型有不同底层编码，对象系统会在满足条件时自动转换编码。',
    },
    {
      id: 'expire', name: '过期删除策略', zone: 'z_store', pos: [6.2, 1.0, -0.6],
      modelType: 'chip_router', color: '#fbbf24', protocol: '惰性删除 + 定期删除',
      metaphor: '定期清理过期食品',
      role: 'Redis 用惰性删除（访问时检查）+ 定期删除（抽样巡检）组合清理过期 key，兼顾 CPU 与内存。过期字典单独记录每个 key 的过期时间。',
      params: 'expire dict · 定期抽样 · maxmemory-policy',
      pitfalls: '只靠惰性删除会浪费内存；内存满时按 maxmemory-policy 淘汰（allkeys-lru / volatile-lru 等）。',
      voiceText: '过期键用惰性删除加定期删除组合清理，内存满时按淘汰策略处理。',
    },
    {
      id: 'rdb', name: 'RDB 快照', zone: 'z_persist', pos: [-6.0, 1.0, 6.3],
      modelType: 'disk_stack', color: '#a855f7', protocol: '二进制快照 · fork + COW',
      metaphor: '某一刻的全家福照片',
      role: 'RDB 在指定时间点把内存数据整体写成二进制快照。bgsave 时 fork 子进程用写时复制生成，恢复快、文件紧凑，但两次快照间的数据可能丢失。',
      params: 'save 900 1 · rdbcompression · fork COW',
      pitfalls: 'fork 大内存实例会有毫秒级阻塞；快照间隔内宕机丢数据，需配合 AOF。',
      voiceText: 'RDB 是某一时刻的内存快照，恢复快但两次快照之间可能丢数据。',
    },
    {
      id: 'aof', name: 'AOF 日志', zone: 'z_persist', pos: [-1.5, 1.0, 6.3],
      modelType: 'disk_stack', color: '#c084fc', protocol: '追加写命令 · appendfsync',
      metaphor: '记账本，每笔都记',
      role: 'AOF 把每条写命令追加到日志，重启时重放恢复。appendfsync 控制刷盘频率，everysec 是效率与安全的折中。AOF 重写压缩文件。',
      params: 'appendfsync everysec/always/no · AOF rewrite',
      pitfalls: 'always 每次刷盘最安全但慢；AOF 文件会增长，靠 bgrewriteaof 重写瘦身。',
      voiceText: 'AOF 把每条写命令记下来，重启时重放，everysec 是安全与性能的折中。',
    },
    {
      id: 'replica', name: '主从复制', zone: 'z_persist', pos: [4.5, 1.0, 6.3],
      modelType: 'glass_pod_sidecar', color: '#818cf8', protocol: '全量同步 + 增量同步',
      metaphor: '师傅带徒弟，先抄全部再跟增量',
      role: '从节点启动或断线重连时先做全量同步（RDB），之后主节点把写命令通过复制缓冲区持续推给从节点做增量同步，用 offset + replid 判断断点。',
      params: 'replid · offset · replication buffer · psync',
      pitfalls: '复制缓冲区太小，从节点落后太多会触发全量同步；主从延迟会导致读到旧数据。',
      voiceText: '主从复制先全量同步RDB，之后靠offset和复制缓冲区做增量同步。',
    },
    {
      id: 'sentinel', name: '哨兵 / Cluster', zone: 'z_persist', pos: [9.0, 1.0, 6.3],
      modelType: 'holo_screen', color: '#e879f9', protocol: 'Sentinel 故障转移 / Cluster 分片',
      metaphor: '监工与分舵',
      role: 'Sentinel 监控主从、主观下线和客观下线后自动选举新主；Cluster 用 16384 个槽分片存储，节点间 Gossip 通信，支持水平扩展与故障转移。',
      params: 'quorum · 选举 · 16384 slots · Gossip',
      pitfalls: '哨兵奇数部署避免选举平票；Cluster 槽未覆盖会导致部分 key 不可用。',
      voiceText: '哨兵负责故障转移，Cluster 用一万六千多个槽做分片，支持水平扩展。',
    },
  ],
  edges: [
    ['client', 'eventloop', '#38bdf8'],
    ['eventloop', 'cmdtable', '#10b981'],
    ['cmdtable', 'dict', '#14b8a6'],
    ['dict', 'skiplist', '#22c55e'],
    ['eventloop', 'expire', '#fbbf24'],
    ['dict', 'rdb', '#a855f7'],
    ['dict', 'aof', '#c084fc'],
    ['rdb', 'replica', '#818cf8'],
    ['aof', 'replica', '#818cf8'],
    ['replica', 'sentinel', '#e879f9'],
  ],
  scenarios: [
    {
      id: 'redis-v1', name: 'v1.0 一条 SET 命令的执行链路',
      aiSummary: '演示一条写命令从客户端编码、事件循环分发、命令表查找到写入全局哈希表，并同步到 AOF 与从节点的完整旅程。',
      steps: [
        { from: 'client', to: 'eventloop', badge: '① 协议编码', title: '1. 客户端按 RESP 发出 SET', desc: '命令被编码成 RESP 数组通过 socket 发出；可用 pipeline 打包多条降低往返。', voice: '第一步，客户端按协议把命令发出。' },
        { from: 'eventloop', to: 'cmdtable', badge: '② 事件分发', title: '2. 单线程事件循环取命令', desc: 'epoll 发现 socket 可读，事件循环取出命令交给命令分发表查找处理函数。', voice: '第二步，单线程事件循环取出命令并分发。' },
        { from: 'cmdtable', to: 'dict', badge: '③ 查表执行', title: '3. 查命令表并写入哈希表', desc: '命令表校验参数与权限后调用 setCommand，把键值写进全局 dict，必要时触发渐进式 rehash。', voice: '第三步，查表后把键值写入全局哈希表。' },
        { from: 'dict', to: 'aof', badge: '④ 记录 AOF', title: '4. 追加写 AOF 日志', desc: '写命令追加到 AOF 缓冲区，按 appendfsync 策略刷盘，保证宕机可重放恢复。', voice: '第四步，写命令被追加到 AOF 日志。' },
        { from: 'aof', to: 'replica', badge: '⑤ 复制到从节点', title: '5. 增量同步到从节点', desc: '主节点把写命令放入复制缓冲区推向从节点，从节点按 offset 续传，保持数据一致。', voice: '第五步，写命令被增量同步到从节点。' },
      ],
    },
    {
      id: 'redis-v2', name: 'v2.0 读缓存与过期判断',
      aiSummary: '演示一次 GET 如何在哈希表中定位，检查过期字典，命中返回或触发删除，未命中回源。',
      steps: [
        { from: 'client', to: 'eventloop', badge: '① 发 GET', title: '1. 客户端发起 GET', desc: '请求到达事件循环，命令分发到查表流程。', voice: '客户端发起一次读取请求。' },
        { from: 'eventloop', to: 'dict', badge: '② 定位 key', title: '2. 哈希表定位 key', desc: 'dict 计算哈希定位到 dictEntry，rehash 期间会同时查新旧两张表。', voice: '在哈希表中定位这个 key。' },
        { from: 'dict', to: 'expire', badge: '③ 查过期', title: '3. 检查是否过期', desc: '查过期字典，若已过期则惰性删除该 key，视配置返回空值。', voice: '检查这个 key 是否已经过期。' },
        { from: 'expire', to: 'skiplist', badge: '④ 命中/回源', title: '4. 命中返回或回源', desc: '命中直接返回值；未命中回源数据库并回填，注意缓存穿透与击穿防护。', voice: '命中就返回，未命中就回源并回填。' },
      ],
    },
    {
      id: 'redis-v3', name: 'v3.0 持久化与故障恢复',
      aiSummary: '演示 RDB 快照与 AOF 日志如何协作，在宕机后恢复数据。',
      steps: [
        { from: 'dict', to: 'rdb', badge: '① fork 快照', title: '1. bgsave fork 子进程写 RDB', desc: '主进程继续服务，子进程用写时复制把某一刻内存写成紧凑快照。', voice: 'fork子进程生成RDB快照。' },
        { from: 'dict', to: 'aof', badge: '② 追加命令', title: '2. 期间写命令进 AOF', desc: '快照之后的新写入持续追加到 AOF，补齐快照之后的数据。', voice: '之后的写命令进入AOF日志。' },
        { from: 'rdb', to: 'replica', badge: '③ 重启恢复', title: '3. 重启先载 RDB 再重放 AOF', desc: '混合持久化下先加载 RDB 快速恢复，再重放增量 AOF 补齐数据。', voice: '重启时先加载快照再重放日志。' },
      ],
    },
    {
      id: 'redis-v4', name: 'v4.0 主从复制与哨兵切换',
      aiSummary: '演示从节点全量同步、增量同步，以及主节点宕机后哨兵如何选举新主。',
      steps: [
        { from: 'replica', to: 'sentinel', badge: '① 监控', title: '1. 哨兵监控主从健康', desc: '哨兵周期性 PING，主观下线与客观下线判定后准备故障转移。', voice: '哨兵持续监控主从节点健康。' },
        { from: 'sentinel', to: 'replica', badge: '② 选主', title: '2. 选举新主', desc: '客观下线后按 quorum 投票选出新主，其余从节点改为复制新主。', voice: '投票选举出新的主节点。' },
        { from: 'aof', to: 'replica', badge: '③ 增量追平', title: '3. 从节点增量追平', desc: '新主从复制缓冲区按 offset 补齐数据，对外继续提供服务。', voice: '从节点按偏移量追平数据。' },
      ],
    },
  ],
  cheatsheet: [
    { title: '五种数据类型与底层编码', headers: ['类型', '底层编码', '典型场景'], rows: [
      ['String', 'SDS / int / embstr', '缓存、计数器、分布式锁'],
      ['List', 'quicklist（ziplist 链表）', '消息队列、时间线'],
      ['Hash', 'ziplist / hashtable', '对象属性存储'],
      ['Set', 'intset / hashtable', '去重、交并差'],
      ['ZSet', 'ziplist / skiplist', '排行榜、延迟队列'],
    ] },
    { title: '持久化对比', headers: ['维度', 'RDB', 'AOF'], rows: [
      ['形式', '二进制快照', '追加写命令日志'],
      ['恢复速度', '快', '较慢（需重放）'],
      ['数据安全', '可能丢快照间隔数据', 'everysec 最多丢 1 秒'],
      ['文件体积', '紧凑', '较大，需 rewrite'],
    ] },
    { title: '易混概念', text: '单线程指的是「命令执行」单线程，6.0 起网络 I/O 可多线程；过期删除是惰性 + 定期组合，不是实时；Pipeline 不保证原子，Lua 脚本才原子； Cluster 用 16384 个槽分片，不是一致性哈希环。' },
  ],
  quizzes: [
    { q: '1. Redis 命令执行为什么快？', opts: ['因为用了多核并行执行命令', '纯内存 + 单线程无锁竞争 + I/O 多路复用 + 高效数据结构'], ans: 1, highlightNodeId: 'eventloop', exp: '瓶颈在内存和网络而非 CPU，单线程避免锁竞争，配合 epoll 和高效数据结构。' },
    { q: '2. 过期 key 一定会被立即删除吗？', opts: ['会，实时删除', '不会，惰性删除 + 定期抽样删除'], ans: 1, highlightNodeId: 'expire', exp: '为了不阻塞主线程，Redis 用惰性删除和定期抽样组合，并非实时。' },
    { q: '3. 想要宕机最多丢 1 秒数据，应选？', opts: ['appendfsync everysec', '关闭 AOF 只用 RDB'], ans: 0, highlightNodeId: 'aof', exp: 'everysec 每秒刷盘一次，是最常见的效率与安全折中。' },
    { q: '4. 主从复制如何判断从节点数据落后？', opts: ['比较 key 数量', '比较 replid 与 offset'], ans: 1, highlightNodeId: 'replica', exp: '用 replication id 和偏移量 offset 判断断线位置，决定增量还是全量同步。' },
  ],
}

export default REDIS_SCENE
