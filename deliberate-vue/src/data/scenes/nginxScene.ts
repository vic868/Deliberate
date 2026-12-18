/**
 * Nginx 3D 知识沙盘场景
 * 组织主线：一个 HTTP 请求的处理之旅 —— 监听 epoll → HTTP 解析 → rewrite → location 匹配 → 反向代理/静态 → 响应，附带负载均衡
 * 数据来源：11-高并发高可用/2-单机被打爆后我才读懂 Nginx、9-k8s/网关相关 等笔记
 */
export const NGINX_SCENE = {
  meta: {
    id: 'nginx-core',
    title: 'Nginx 一个请求的处理之旅',
    subtitle: 'epoll 事件驱动 / HTTP 解析 / rewrite / location / 反向代理 / 负载均衡 / 缓存',
  },
  zones: [
    { id: 'z_conn', name: '① 连接与事件层', x: -15.0, z: -2.4, w: 4.6, d: 8.4, color: '#009639' },
    { id: 'z_http', name: '② HTTP 处理阶段', x: -5.8, z: -3.0, w: 10.4, d: 9.2, color: '#22c55e' },
    { id: 'z_route', name: '③ 路由与代理层', x: 5.8, z: -3.0, w: 9.4, d: 9.2, color: '#10b981' },
    { id: 'z_upstream', name: '④ 上游与增强层', x: 0.0, z: 6.3, w: 18.0, d: 5.6, color: '#a855f7' },
  ],
  nodes: [
    {
      id: 'client', name: 'Client 客户端', zone: 'z_conn', pos: [-15.0, 1.0, -2.4],
      modelType: 'holo_screen', color: '#009639', protocol: 'HTTP/HTTPS / TCP',
      metaphor: '上门的客人',
      role: '客户端发起 HTTP 请求到 Nginx 监听的端口。Nginx 支持 HTTP/1.1、HTTP/2 与 TLS 终止，在接入层承接海量连接。',
      params: 'listen 80/443 · keepalive · TLS',
      pitfalls: 'HTTPS 需在 Nginx 终止 TLS 并配置证书；keepalive 复用连接减少握手。',
      voiceText: '客户端把请求发到Nginx监听端口，可在此终止TLS。',
    },
    {
      id: 'epoll', name: '事件驱动 epoll', zone: 'z_conn', pos: [-12.0, 1.0, -5.2],
      modelType: 'turbine_ring', color: '#16a34a', protocol: 'master/worker + epoll',
      metaphor: '少数服务员照看所有餐桌',
      role: 'Nginx 采用 master-worker 架构，每个 worker 是单线程，用 epoll 异步非阻塞处理海量并发连接。一个 worker 能处理数万连接，内存占用低。',
      params: 'worker_processes · worker_connections · epoll',
      pitfalls: 'worker_processes 通常设为 CPU 核数；worker_connections 受文件描述符上限限制，需调 ulimit。',
      voiceText: 'Nginx用master-worker加epoll，单worker就能处理海量连接。',
      subModules: [
        { id: 'e-master', name: 'Master 进程', role: '管理 worker', detail: 'master 读取配置、管理 worker、平滑重载，worker 真正处理请求。', params: 'nginx -s reload', color: '#86efac', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'parse', name: 'HTTP 解析', zone: 'z_http', pos: [-8.0, 1.05, -5.2],
      modelType: 'chip_router', color: '#22c55e', protocol: '请求行/头/体解析',
      metaphor: '读懂来信的内容',
      role: 'Nginx 解析请求行、请求头和请求体，构造内部 request 结构，提取方法、URI、Host、Cookie 等，供后续阶段使用。',
      params: 'request line · headers · client_header_buffer_size',
      pitfalls: '请求头过大会报 400；client_header_buffer_size/large_client_header_buffers 需按需调整。',
      voiceText: 'Nginx解析请求行和请求头，构造请求对象。',
    },
    {
      id: 'rewrite', name: 'Rewrite 重写', zone: 'z_http', pos: [-4.0, 1.0, -5.2],
      modelType: 'glass_pod', color: '#4ade80', protocol: 'ngx_http_rewrite_module',
      metaphor: '改写收件地址',
      role: 'server rewrite 阶段按 rewrite 规则改写 URI，可做跳转、伪静态、域名规范化。rewrite 后可 break 或用 last 重新进入 location 查找。',
      params: 'rewrite · return · if · break/last',
      pitfalls: '过多 if 与 rewrite 易踩坑（if is evil）；能用 return 就不用 rewrite 做简单跳转。',
      voiceText: 'Rewrite阶段按规则改写URI，可做跳转和伪静态。',
    },
    {
      id: 'location', name: 'Location 匹配', zone: 'z_http', pos: [-5.8, 1.0, -0.6],
      modelType: 'crystal_core', color: '#059669', protocol: 'location 匹配优先级',
      metaphor: '按规则分拣到不同窗口',
      role: 'Nginx 根据 URI 匹配 location 块，决定请求如何处理。匹配有优先级：精确 = 最高，其次前缀 ^~、正则 ~、普通前缀。',
      params: '= · ^~ · ~ / ~* · /',
      pitfalls: '^~ 命中前缀后停止正则匹配；location 顺序与正则匹配顺序有关，规则要理清优先级。',
      voiceText: 'Location按优先级匹配URI，决定请求交给哪个处理逻辑。',
      subModules: [
        { id: 'l-match', name: '匹配优先级', role: '精确优先', detail: '= 精确 > ^~ 前缀 > 正则 ~ > 普通前缀；正则按配置文件顺序匹配。', params: 'location = /api', color: '#6ee7b7', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'access', name: '访问控制与限流', zone: 'z_route', pos: [4.0, 1.05, -5.2],
      modelType: 'chip_router', color: '#f59e0b', protocol: 'allow/deny · limit_req · limit_conn',
      metaphor: '门口的安保与限流闸机',
      role: 'preaccess/access 阶段做连接数限制、请求限流、IP 黑白名单与鉴权。limit_req 用令牌桶限速，保护后端不被打爆。',
      params: 'limit_req_zone · limit_conn · auth_request',
      pitfalls: '限流返回 503/429，需配 limit_req_status；burst 与 nodelay 配合控制突发流量。',
      voiceText: '访问阶段做限流和鉴权，用令牌桶保护后端服务。',
      subModules: [
        { id: 'a-token', name: '令牌桶限流', role: '平滑限流', detail: 'limit_req 基于令牌桶，rate 定速率，burst 允许突发，nodelay 立即处理突发。', params: 'limit_req zone=one burst=5', color: '#fbbf24', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'proxy', name: '反向代理', zone: 'z_route', pos: [8.6, 1.0, -5.2],
      modelType: 'glass_pod_sidecar', color: '#0ea5e9', protocol: 'proxy_pass · 头部透传',
      metaphor: '替后端接待客人前台',
      role: 'Nginx 作为反向代理把请求转发给后端服务，隐藏后端拓扑，统一入口。可改写 Host、X-Real-IP、X-Forwarded-For 等头部。',
      params: 'proxy_pass · proxy_set_header · proxy_timeout',
      pitfalls: 'proxy_pass 结尾有无 / 会影响 URI 拼接；超时与缓冲参数要按业务调优。',
      voiceText: '反向代理把请求转发给后端，隐藏拓扑统一入口。',
    },
    {
      id: 'static', name: '静态资源服务', zone: 'z_route', pos: [6.2, 1.0, -0.6],
      modelType: 'disk_stack', color: '#22c55e', protocol: 'sendfile · 缓存 · gzip',
      metaphor: '直接发货的自营仓库',
      role: '对静态文件（图片、JS、CSS）Nginx 可直接高效返回，用 sendfile 零拷贝、open_file_cache 缓存元数据、gzip 压缩、expires 设浏览器缓存。',
      params: 'root / alias · sendfile · gzip · expires',
      pitfalls: 'root 与 alias 的路径拼接规则不同；大文件下载要限制速率避免占满带宽。',
      voiceText: '静态资源用sendfile零拷贝和缓存，高效直接返回。',
    },
    {
      id: 'upstream', name: 'Upstream 负载均衡', zone: 'z_upstream', pos: [-6.0, 1.0, 6.3],
      modelType: 'crystal_core', color: '#a855f7', protocol: 'round_robin / ip_hash / least_conn',
      metaphor: '把客人分流到多个窗口',
      role: 'upstream 定义后端服务器组，按策略分发请求：轮询、加权轮询、ip_hash（会话保持）、least_conn。配合健康检查剔除故障节点。',
      params: 'upstream · weight · ip_hash · max_fails',
      pitfalls: 'ip_hash 在特定 nginx 版本有缺口需注意；后端有状态服务要会话保持或把状态外置。',
      voiceText: 'Upstream按策略把请求分发到多个后端节点。',
      subModules: [
        { id: 'u-lb', name: '负载均衡策略', role: '分流算法', detail: 'round_robin 默认轮询，ip_hash 按客户端 IP 固定，least_conn 选连接最少。', params: 'upstream backend', color: '#c084fc', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'cache', name: '缓存与压缩', zone: 'z_upstream', pos: [-1.5, 1.0, 6.3],
      modelType: 'disk_stack', color: '#c084fc', protocol: 'proxy_cache · gzip · brotli',
      metaphor: '把常取的东西放门口',
      role: 'Nginx 可缓存后端响应减少回源，用 proxy_cache 配置缓存区与键；gzip/brotli 压缩响应体节省带宽。',
      params: 'proxy_cache_path · proxy_cache_key · gzip on',
      pitfalls: '缓存键设计要考虑多变参数避免命中率低；动态内容慎缓存防止数据不一致。',
      voiceText: 'Nginx缓存后端响应并压缩，减少回源节省带宽。',
    },
    {
      id: 'log', name: '日志与监控', zone: 'z_upstream', pos: [4.5, 1.0, 6.3],
      modelType: 'holo_screen', color: '#818cf8', protocol: 'access_log / error_log',
      metaphor: '记录每笔交易的账本',
      role: 'log 阶段记录访问日志与错误日志，可自定义 format 包含响应码、耗时、upstream 时间，对接监控系统做可观测性分析。',
      params: 'log_format · access_log · $request_time',
      pitfalls: '高 QPS 下访问日志 IO 开销大，可异步缓冲或采样；注意日志脱敏。',
      voiceText: '日志阶段记录访问与错误日志，支撑监控排障。',
    },
  ],
  edges: [
    ['client', 'epoll', '#009639'],
    ['epoll', 'parse', '#22c55e'],
    ['parse', 'rewrite', '#4ade80'],
    ['rewrite', 'location', '#059669'],
    ['location', 'access', '#f59e0b'],
    ['access', 'proxy', '#0ea5e9'],
    ['location', 'static', '#22c55e'],
    ['proxy', 'upstream', '#a855f7'],
    ['proxy', 'cache', '#c084fc'],
    ['upstream', 'log', '#818cf8'],
  ],
  scenarios: [
    {
      id: 'nginx-v1', name: 'v1.0 一个 HTTP 请求的完整链路',
      aiSummary: '演示请求从连接建立、事件分发、HTTP 解析、rewrite、location 匹配、限流，到反向代理与日志记录的完整旅程。',
      steps: [
        { from: 'client', to: 'epoll', badge: '① 建连', title: '1. 事件驱动接收连接', desc: 'worker 用 epoll 异步接收请求，单 worker 承数万连接。', voice: 'epoll异步接收海量连接。' },
        { from: 'epoll', to: 'parse', badge: '② 解析', title: '2. 解析 HTTP 请求', desc: '解析请求行、头、体，提取 URI、Host 等信息构造请求对象。', voice: '解析HTTP请求内容。' },
        { from: 'parse', to: 'location', badge: '③ 路由', title: '3. rewrite 与 location 匹配', desc: '先做 rewrite 改写，再按优先级匹配 location 决定处理方式。', voice: '改写URI并匹配location。' },
        { from: 'location', to: 'access', badge: '④ 限流鉴权', title: '4. 访问控制与限流', desc: 'limit_req 令牌桶限速，IP 黑白名单与鉴权保护后端。', voice: '做限流和访问控制。' },
        { from: 'access', to: 'proxy', badge: '⑤ 代理', title: '5. 反向代理到后端', desc: 'proxy_pass 转发请求，透传头部，由 upstream 负载均衡选节点。', voice: '反向代理转发到后端。' },
        { from: 'proxy', to: 'log', badge: '⑥ 记录', title: '6. 记录访问日志', desc: '响应返回客户端，同时记录含耗时与状态码的访问日志。', voice: '记录访问日志完成闭环。' },
      ],
    },
    {
      id: 'nginx-v2', name: 'v2.0 静态资源与缓存加速',
      aiSummary: '演示静态文件如何零拷贝返回，以及动态响应如何被缓存减少回源。',
      steps: [
        { from: 'location', to: 'static', badge: '① 匹配静态', title: '1. 命中静态 location', desc: '静态资源 location 用 sendfile 零拷贝、gzip 压缩、expires 缓存直接返回。', voice: '静态资源零拷贝直接返回。' },
        { from: 'access', to: 'cache', badge: '② 缓存动态', title: '2. 缓存后端响应', desc: 'proxy_cache 按 key 缓存响应，命中直接返回，减少回源压力。', voice: '缓存后端响应减少回源。' },
      ],
    },
    {
      id: 'nginx-v3', name: 'v3.0 限流抗流量洪峰',
      aiSummary: '演示 Nginx 如何在接入层用限流和缓存抵挡突发流量，保护后端服务。',
      steps: [
        { from: 'epoll', to: 'access', badge: '① 承接', title: '1. 高并发承接', desc: 'epoll 模型轻松承接海量连接，不至于被连接数打垮。', voice: '事件模型承接高并发连接。' },
        { from: 'access', to: 'access', badge: '② 限流', title: '2. 令牌桶限速', desc: 'limit_req 按 rate 放行，burst 吸收突发，超出返回 503。', voice: '令牌桶限制请求速率。' },
        { from: 'access', to: 'upstream', badge: '③ 分流', title: '3. 负载均衡分散', desc: 'upstream 把流量分散到多个后端，配合健康检查隔离故障节点。', voice: '负载均衡把流量分散到后端。' },
      ],
    },
  ],
  cheatsheet: [
    { title: 'location 匹配优先级', headers: ['符号', '含义', '优先级'], rows: [
      ['=', '精确匹配', '最高'],
      ['^~', '前缀匹配后停止正则', '次高'],
      ['~ / ~*', '正则（区分/不区分大小写）', '中'],
      ['/', '通用前缀', '最低'],
    ] },
    { title: '常见用途', headers: ['功能', '指令'], rows: [
      ['反向代理', 'proxy_pass'],
      ['负载均衡', 'upstream + proxy_pass'],
      ['限流', 'limit_req_zone / limit_req'],
      ['静态缓存', 'sendfile / expires / gzip'],
      ['重写跳转', 'rewrite / return'],
    ] },
    { title: '易混概念', text: 'root 把完整 URI 拼到路径后，alias 替换 location 路径。proxy_pass 结尾带不带 / 影响 URI 拼接。Nginx 是异步非阻塞事件驱动，一个 worker 单线程处理多连接。' },
  ],
  quizzes: [
    { q: '1. Nginx 高并发的核心机制是？', opts: ['多线程每连接一线程', 'master-worker + epoll 异步非阻塞'], ans: 1, highlightNodeId: 'epoll', exp: 'worker 单线程配合 epoll 多路复用，用极少资源承接海量连接。' },
    { q: '2. location 中优先级最高的是？', opts: ['通用前缀 /', '精确匹配 ='], ans: 1, highlightNodeId: 'location', exp: '= 精确匹配优先级最高，^~ 次之，然后是正则。' },
    { q: '3. limit_req 用什么算法限流？', opts: ['漏桶', '令牌桶'], ans: 1, highlightNodeId: 'access', exp: 'limit_req 基于令牌桶，rate 定速率、burst 允许突发。' },
    { q: '4. 反向代理中 proxy_pass 的作用是？', opts: ['返回静态文件', '把请求转发给后端服务'], ans: 1, highlightNodeId: 'proxy', exp: 'proxy_pass 把请求转发到上游后端，隐藏后端拓扑。' },
  ],
}

export default NGINX_SCENE
