/**
 * PostgreSQL 与 pgvector 3D 知识沙盘场景
 * 组织主线：一条查询的旅程 —— 连接 → 解析 → 计划 → 执行 → 表/索引 → 向量检索(HNSW/IVFFlat) → WAL
 * 数据来源：19-PostgreSQL 与 pgvector 目录笔记
 */
export const POSTGRES_SCENE = {
  meta: {
    id: 'postgres-core',
    title: 'PostgreSQL 与 pgvector 检索',
    subtitle: '进程模型 / 解析计划执行 / MVCC / 索引 / pgvector HNSW·IVFFlat / WAL',
  },
  zones: [
    { id: 'z_conn', name: '① 连接与解析层', x: -15.0, z: -2.4, w: 4.6, d: 8.4, color: '#7dd3fc' },
    { id: 'z_plan', name: '② 计划与执行层', x: -5.8, z: -3.0, w: 10.4, d: 9.2, color: '#38bdf8' },
    { id: 'z_store', name: '③ 存储与索引层', x: 5.8, z: -3.0, w: 9.4, d: 9.2, color: '#22c55e' },
    { id: 'z_vec', name: '④ 向量与可靠性层', x: 0.0, z: 6.3, w: 18.0, d: 5.6, color: '#a855f7' },
  ],
  nodes: [
    {
      id: 'client', name: 'Client 客户端', zone: 'z_conn', pos: [-15.0, 1.0, -2.4],
      modelType: 'holo_screen', color: '#7dd3fc', protocol: 'PostgreSQL 协议 / TCP',
      metaphor: '来提问的人',
      role: '客户端通过 PG 协议连接。Postmaster 主进程接收连接后 fork 一个 backend 进程专门服务该连接，进程模型提供强隔离。',
      params: 'libpq · psycopg · max_connections',
      pitfalls: '每连接一进程成本较高，高并发要用连接池（PgBouncer）避免连接数打满。',
      voiceText: '客户端连接后Postmaster为每个连接fork一个后台进程。',
      subModules: [
        { id: 'c-pool', name: '连接池', role: '复用连接', detail: 'PgBouncer 等连接池中间件复用后端连接，降低进程创建开销。', params: 'PgBouncer', color: '#bae6fd', offset: [-1.5, 2.2, -0.8] },
      ],
    },
    {
      id: 'parser', name: '解析器 Parser', zone: 'z_conn', pos: [-12.0, 1.0, -5.2],
      modelType: 'chip_router', color: '#38bdf8', protocol: '词法/语法分析 → 语义分析',
      metaphor: '把问题拆解成结构',
      role: '解析器把 SQL 文本转成语法树，语义分析检查表、字段、类型与权限是否合法。PG 的解析阶段输出 parse tree。',
      params: 'parse tree · 语义分析 · catalog',
      pitfalls: 'PG 扩展类型与函数丰富，语义分析要查系统目录 catalog；SQL 写错在此报错。',
      voiceText: '解析器把SQL转成语法树并做语义检查。',
    },
    {
      id: 'planner', name: '计划器 Planner', zone: 'z_plan', pos: [-8.0, 1.05, -5.2],
      modelType: 'crystal_core', color: '#0ea5e9', protocol: '基于成本 CBO',
      metaphor: '挑选最优执行路线的导航',
      role: '计划器基于统计信息估算多种执行路径的成本（顺序扫描、索引扫描、join 方式），生成代价最低的执行计划。用 EXPLAIN ANALYZE 查看。',
      params: 'EXPLAIN ANALYZE · cost · JOIN 策略 · statistics',
      pitfalls: '统计信息过期会选错计划，需 ANALYZE 更新；enable_seqscan 可临时验证索引收益。',
      voiceText: '计划器基于成本估算选择最优执行计划。',
      subModules: [
        { id: 'p-stat', name: '统计信息', role: '成本估算依据', detail: 'pg_statistic 记录数据分布，ANALYZE 收集更新，决定成本估算准确性。', params: 'ANALYZE', color: '#7dd3fc', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'executor', name: '执行器 Executor', zone: 'z_plan', pos: [-4.0, 1.0, -5.2],
      modelType: 'turbine_ring', color: '#0284c7', protocol: ' volcano 模型 / 算子树',
      metaphor: '按计划一步步干活的工人',
      role: '执行器按计划树自底向上执行算子（Seq Scan、Index Scan、Hash Join、Sort），逐行处理数据并返回结果。',
      params: '算子树 · tuple · EXPLAIN actual',
      pitfalls: '执行 time 集中在某个算子通常是瓶颈点；并行查询会引入 Gather 节点。',
      voiceText: '执行器按算子树逐行处理数据并返回结果。',
    },
    {
      id: 'mvcc', name: 'MVCC 与可见性', zone: 'z_plan', pos: [-5.8, 1.0, -0.6],
      modelType: 'glass_pod', color: '#f59e0b', protocol: 'xmin/xmax / snapshot',
      metaphor: '每行记录带上生死时间戳',
      role: 'PG 用 MVCC：每行有 xmin/xmax 系统列标记创建与删除事务，配合快照判断可见性。读不阻塞写、写不阻塞读，VACUUM 清理死元组。',
      params: 'xmin / xmax · snapshot · VACUUM',
      pitfalls: '长事务阻止 VACUUM 清理死元组，导致表膨胀；需监控事务年龄避免回卷。',
      voiceText: 'PG用MVCC让每行带事务标记，读写互不阻塞。',
      subModules: [
        { id: 'm-vacuum', name: 'VACUUM', role: '清理死元组', detail: '回收被删除/更新留下的死元组空间，防止表膨胀，也更新统计信息。', params: 'VACUUM FULL / AUTOVACUUM', color: '#fbbf24', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'heap', name: '表堆 Heap', zone: 'z_store', pos: [4.0, 1.05, -5.2],
      modelType: 'disk_stack', color: '#22c55e', protocol: '堆表 / page (8KB)',
      metaphor: '按页存放数据的书架',
      role: 'PG 的表是堆结构，数据存固定大小（默认 8KB）的 page 中。行按插入顺序存放，通过 ctid（页号+偏移）定位。',
      params: 'block/page 8KB · ctid · TOAST',
      pitfalls: '大字段走 TOAST 外溢存储；HOT 更新可减少索引更新开销。',
      voiceText: '表数据按8KB的页存放，用ctid定位行。',
    },
    {
      id: 'index', name: '索引 Index', zone: 'z_store', pos: [8.6, 1.0, -5.2],
      modelType: 'disk_stack', color: '#16a34a', protocol: 'B-tree / GIN / GiST / BRIN',
      metaphor: '不同用途的目录',
      role: 'PG 支持多种索引：B-tree 适合等值范围，GIN 适合数组/全文/JSONB，GiST 适合几何与全文，BRIN 适合有序大表，partial 索引只索引部分行。',
      params: 'btree · gin · gist · brin · 部分索引',
      pitfalls: '索引并非越多越好，写操作要维护所有索引；GIN 建索引可用 FASTUPDATE 提升写入。',
      voiceText: 'PG支持多种索引，按数据特性和查询类型选择。',
    },
    {
      id: 'vector', name: 'pgvector 向量类型', zone: 'z_vec', pos: [-6.0, 1.0, 6.3],
      modelType: 'crystal_core', color: '#a855f7', protocol: 'vector 类型 / 距离算子',
      metaphor: '给每行加一个语义坐标',
      role: 'pgvector 扩展增加 vector 类型，可把 embedding 存进普通表，和其他业务数据一起用 SQL 查询。支持 L2、余弦、内积距离。',
      params: 'vector(1536) · <-> · <=> · <#>',
      pitfalls: '向量维度要与 embedding 模型一致；距离算子对应关系（<-> 是 L2，<=> 是余弦距离）。',
      voiceText: 'pgvector把向量存进表，用SQL就能做相似度查询。',
      subModules: [
        { id: 'v-dist', name: '距离算子', role: '相似度度量', detail: '<-> L2 距离，<=> 余弦距离，<#> 负内积；需与业务相似度定义匹配。', params: 'ORDER BY embedding <=> $1', color: '#c084fc', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'hnsw', name: 'HNSW / IVFFlat 索引', zone: 'z_vec', pos: [-1.5, 1.0, 6.3],
      modelType: 'turbine_ring', color: '#c084fc', protocol: '近似最近邻 ANN',
      metaphor: '向量的高速导航地图',
      role: 'pgvector 提供 HNSW（图结构，查询快、构建慢）与 IVFFlat（聚类倒排，构建快、需调 probes）两种 ANN 索引，加速大规模向量检索。',
      params: 'vector_cosine_ops · m · ef_construction · lists/probes',
      pitfalls: 'HNSW 内存占用大；IVFFlat 的 lists 与查询 probes 要调参；ANN 是近似，召回率需评估。',
      voiceText: 'HNSW和IVFFlat是向量索引，加速大规模相似度检索。',
      subModules: [
        { id: 'h-param', name: '关键参数', role: '召回与性能', detail: 'HNSW 调 m、ef_construction、ef_search；IVFFlat 调 lists 与 probes，平衡速度与召回。', params: 'hnsw.ef_search', color: '#e9d5ff', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'rag', name: 'RAG 检索链', zone: 'z_vec', pos: [4.5, 1.0, 6.3],
      modelType: 'glass_pod_sidecar', color: '#818cf8', protocol: '向量 + 元数据过滤',
      metaphor: '既找相似又按条件筛',
      role: 'RAG 场景中用一条 SQL 完成向量相似度排序 + 元数据过滤（如 tenant_id、权限），把相关文档片段喂给大模型，实现带权限的知识检索。',
      params: 'WHERE tenant_id=... ORDER BY embedding <=> $1 LIMIT k',
      pitfalls: '先过滤再排序与先排序再过滤结果不同；混合检索（向量+关键词）常效果更好。',
      voiceText: 'RAG用SQL同时做向量检索和元数据过滤，带权限查知识。',
    },
    {
      id: 'wal', name: 'WAL 日志', zone: 'z_vec', pos: [9.0, 1.0, 6.3],
      modelType: 'disk_stack', color: '#e879f9', protocol: '预写日志 / checkpoint',
      metaphor: '先记账再改账本',
      role: 'PG 用 WAL 保证崩溃安全：修改先写日志，checkpoint 时把脏页刷盘。WAL 也用于流复制和时间点恢复（PITR）。',
      params: 'wal_level · checkpoint_timeout · streaming replication',
      pitfalls: 'WAL 暴涨通常是长事务或未完成的复制槽；archive_command 失败会堆积 WAL。',
      voiceText: 'WAL先写日志后刷盘，保证崩溃安全并支撑流复制。',
    },
  ],
  edges: [
    ['client', 'parser', '#7dd3fc'],
    ['parser', 'planner', '#38bdf8'],
    ['planner', 'executor', '#0284c7'],
    ['executor', 'mvcc', '#f59e0b'],
    ['executor', 'heap', '#22c55e'],
    ['heap', 'index', '#16a34a'],
    ['client', 'vector', '#a855f7'],
    ['vector', 'hnsw', '#c084fc'],
    ['hnsw', 'rag', '#818cf8'],
    ['rag', 'wal', '#e879f9'],
  ],
  scenarios: [
    {
      id: 'pg-v1', name: 'v1.0 一条 SQL 查询链路',
      aiSummary: '演示连接、解析、计划、执行，到引擎按 MVCC 可见性访问堆表和索引返回结果。',
      steps: [
        { from: 'client', to: 'parser', badge: '① 连接', title: '1. 建立连接与解析', desc: 'backend 进程接收 SQL，解析成语法树并做语义检查。', voice: '建立连接并解析SQL。' },
        { from: 'parser', to: 'planner', badge: '② 计划', title: '2. 计划器选最优路径', desc: '基于统计信息估算成本，选择顺序扫描或索引扫描等方案。', voice: '计划器选择最优执行路径。' },
        { from: 'planner', to: 'executor', badge: '③ 执行', title: '3. 执行算子树', desc: '执行器逐行执行算子，配合 MVCC 判断行可见性。', voice: '执行器逐行处理数据。' },
        { from: 'executor', to: 'index', badge: '④ 取数', title: '4. 访问堆表与索引', desc: '走索引定位后回堆表取行，应用过滤条件返回结果。', voice: '访问索引和堆表取数据。' },
      ],
    },
    {
      id: 'pg-v2', name: 'v2.0 一次向量相似度检索（RAG）',
      aiSummary: '演示 embedding 入库、HNSW 索引加速检索、带元数据过滤的 RAG 查询。',
      steps: [
        { from: 'client', to: 'vector', badge: '① 存向量', title: '1. 存入向量与元数据', desc: '把文本 embedding 存入 vector 列，同时保存 tenant_id、来源等元数据。', voice: '把向量和元数据存入表。' },
        { from: 'vector', to: 'hnsw', badge: '② 建索引', title: '2. 建立 HNSW 索引', desc: '在向量列上建 HNSW/IVFFlat 索引，加速近似最近邻检索。', voice: '建向量索引加速检索。' },
        { from: 'hnsw', to: 'rag', badge: '③ 检索', title: '3. 带过滤的相似度查询', desc: '一条 SQL 按余弦距离排序并加权限过滤，取 Top K 相关片段。', voice: '按相似度排序并过滤取TopK。' },
        { from: 'rag', to: 'wal', badge: '④ 记录', title: '4. 写入 WAL', desc: '相关写入先记录 WAL，checkpoint 时刷盘，保证数据安全。', voice: '写入先记录WAL保证安全。' },
      ],
    },
    {
      id: 'pg-v3', name: 'v3.0 MVCC 与 VACUUM',
      aiSummary: '演示 MVCC 如何让读写不冲突，以及 VACUUM 如何回收死元组。',
      steps: [
        { from: 'executor', to: 'mvcc', badge: '① 快照', title: '1. 快照读判断可见性', desc: '根据 xmin/xmax 与事务快照判断哪些行对当前查询可见。', voice: '用MVCC快照判断行可见性。' },
        { from: 'mvcc', to: 'heap', badge: '② 死元组', title: '2. 更新留下旧版本', desc: 'UPDATE 会生成新行，旧行成为死元组，长事务会阻碍清理。', voice: '更新会留下旧版本行。' },
        { from: 'mvcc', to: 'mvcc', badge: '③ 清理', title: '3. VACUUM 回收空间', desc: 'VACUUM 回收死元组空间并更新统计，防止表膨胀。', voice: 'VACUUM回收死元组空间。' },
      ],
    },
  ],
  cheatsheet: [
    { title: '向量距离算子', headers: ['算子', '含义'], rows: [
      ['<->', 'L2 欧氏距离'],
      ['<=>', '余弦距离'],
      ['<#>', '负内积'],
    ] },
    { title: 'HNSW vs IVFFlat', headers: ['维度', 'HNSW', 'IVFFlat'], rows: [
      ['构建', '慢、内存大', '快、内存小'],
      ['查询', '更快、召回高', '需调 probes'],
      ['参数', 'm / ef_construction', 'lists / probes'],
    ] },
    { title: '易混概念', text: 'PG 是每连接一进程（不是线程），高并发用连接池。MVCC 用 xmin/xmax 标记行版本，靠 VACUUM 回收死元组。<-> 是 L2、<=> 是余弦距离，别混用。ANN 索引是近似的，召回率要评估。' },
  ],
  quizzes: [
    { q: '1. pgvector 中余弦距离用哪个算子？', opts: ['<->', '<=>'], ans: 1, highlightNodeId: 'vector', exp: '<-> 是 L2 距离，<=> 是余弦距离，<#> 是负内积。' },
    { q: '2. HNSW 索引的特点是？', opts: ['构建快但召回低', '查询快召回高但内存占用大'], ans: 1, highlightNodeId: 'hnsw', exp: 'HNSW 图索引查询快、召回高，但构建慢、内存占用大。' },
    { q: '3. 长事务会导致什么问题？', opts: ['查询变快', '阻止 VACUUM 清理，表膨胀'], ans: 1, highlightNodeId: 'mvcc', exp: '长事务持有旧快照，VACUUM 无法回收死元组，导致表膨胀。' },
    { q: '4. PostgreSQL 的连接模型是？', opts: ['每连接一线程', '每连接 fork 一个进程'], ans: 1, highlightNodeId: 'client', exp: 'Postmaster 为每个连接 fork 一个 backend 进程，强隔离但成本高。' },
  ],
}

export default POSTGRES_SCENE
