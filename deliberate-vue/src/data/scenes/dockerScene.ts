/**
 * Docker 3D 知识沙盘场景
 * 组织主线：一个容器从镜像到运行的旅程 —— Dockerfile → 分层镜像 → 容器运行时 → namespace/cgroup 隔离 → 网络/存储 → Registry
 * 数据来源：9-k8s/Docker编排到底难在哪、7-分布式 等笔记
 */
export const DOCKER_SCENE = {
  meta: {
    id: 'docker-core',
    title: 'Docker 镜像与容器运行时',
    subtitle: 'Dockerfile / 分层镜像 / UnionFS / namespace·cgroup / 网络 / Volume',
  },
  zones: [
    { id: 'z_build', name: '① 构建层', x: -15.0, z: -2.4, w: 4.6, d: 8.4, color: '#2496ed' },
    { id: 'z_image', name: '② 镜像层', x: -5.8, z: -3.0, w: 10.4, d: 9.2, color: '#0ea5e9' },
    { id: 'z_runtime', name: '③ 容器运行时层', x: 5.8, z: -3.0, w: 9.4, d: 9.2, color: '#22c55e' },
    { id: 'z_edge', name: '④ 网络存储与分发层', x: 0.0, z: 6.3, w: 18.0, d: 5.6, color: '#a855f7' },
  ],
  nodes: [
    {
      id: 'dockerfile', name: 'Dockerfile', zone: 'z_build', pos: [-15.0, 1.0, -2.4],
      modelType: 'holo_screen', color: '#2496ed', protocol: 'docker build',
      metaphor: '造房子的施工说明书',
      role: 'Dockerfile 用一条条指令（FROM、RUN、COPY、CMD）描述如何构建镜像。每条指令生成一个只读层，构建按层缓存，变化层之后的缓存会失效。',
      params: 'FROM · RUN · COPY · CMD/ENTRYPOINT · 多阶段构建',
      pitfalls: '把常变的步骤放前面会让缓存频繁失效；多阶段构建可显著减小最终镜像体积。',
      voiceText: 'Dockerfile描述如何构建镜像，每条指令生成一个分层。',
      subModules: [
        { id: 'd-multi', name: '多阶段构建', role: '瘦身镜像', detail: '用多个 FROM，把编译产物 COPY 到精简的运行阶段，丢弃构建工具链。', params: 'FROM ... as builder', color: '#7dd3fc', offset: [-1.5, 2.2, -0.8] },
      ],
    },
    {
      id: 'image', name: '分层镜像', zone: 'z_image', pos: [-8.0, 1.05, -5.2],
      modelType: 'disk_stack', color: '#0ea5e9', protocol: 'UnionFS 联合文件系统',
      metaphor: '一摞透明胶片叠成的只读层',
      role: '镜像是只读层的堆叠，用 UnionFS 把多层挂载成一个文件系统。层可复用共享，不同镜像共用基础层节省空间与加速分发。',
      params: 'overlay2 · layer · 内容寻址 digest',
      pitfalls: '镜像层只增不减，删除文件只是上层加白障标记，镜像不会变小；层数过多影响性能。',
      voiceText: '镜像是只读层的堆叠，用联合文件系统叠加成一个整体。',
      subModules: [
        { id: 'i-union', name: 'overlay2', role: '联合挂载', detail: 'lowerdir 只读层 + upperdir 可写层合并视图，容器写入落在 upperdir。', params: 'lower/upper/merged', color: '#7dd3fc', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'containerd', name: 'containerd / runc', zone: 'z_image', pos: [-4.0, 1.0, -5.2],
      modelType: 'chip_router', color: '#38bdf8', protocol: 'OCI 标准',
      metaphor: '真正动手造容器的工头',
      role: 'Docker Daemon 把镜像交给 containerd，containerd 调用 runc 按 OCI 标准创建容器。runc 负责设置 namespace、cgroup、根文件系统并启动进程。',
      params: 'runc · OCI runtime spec · shim',
      pitfalls: 'containerd 是守护进程，runc 是真正创建容器的运行时；容器本质是受隔离的进程。',
      voiceText: 'containerd调用runc按OCI标准创建容器，容器本质是隔离的进程。',
    },
    {
      id: 'namespace', name: 'Namespace 隔离', zone: 'z_runtime', pos: [4.0, 1.05, -5.2],
      modelType: 'crystal_core', color: '#22c55e', protocol: 'pid/net/mnt/ipc/uts/user',
      metaphor: '给进程戴上互不看见的眼镜',
      role: 'Namespace 实现资源隔离：pid 隔离进程号、net 隔离网络栈、mnt 隔离挂载点、ipc 隔离进程通信、user 隔离用户。让容器看起来像独立机器。',
      params: 'unshare · clone(CLONE_NEW*)',
      pitfalls: 'Namespace 隔离的是「看到的」，不是资源上限；隔离不等于安全，仍需 seccomp/AppArmor 加固。',
      voiceText: 'Namespace让容器只能看到自己的一套资源，实现视图隔离。',
      subModules: [
        { id: 'n-pid', name: 'PID Namespace', role: '进程号隔离', detail: '容器内进程从 1 号开始编号，看不到宿主机其他进程。', params: 'CLONE_NEWPID', color: '#86efac', offset: [-1.5, 2.3, -0.8] },
        { id: 'n-net', name: 'Network Namespace', role: '网络栈隔离', detail: '每个 net namespace 有独立的网卡、IP、路由表和端口空间。', params: 'CLONE_NEWNET', color: '#4ade80', offset: [1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'cgroup', name: 'Cgroups 资源限制', zone: 'z_runtime', pos: [8.6, 1.0, -5.2],
      modelType: 'disk_stack', color: '#16a34a', protocol: 'cpu/memory/io 限额',
      metaphor: '给进程规定吃多少用多少的配额',
      role: 'Cgroups 限制和核算容器的资源使用：CPU 份额、内存上限、磁盘 IO 等。与 Namespace 互补——Namespace 管隔离，Cgroups 管限额。',
      params: '--memory · --cpus · cpu.shares',
      pitfalls: '内存超限会被 OOM Killer 杀掉；CPU 是份额而非独占，需理解 cfs quota/period。',
      voiceText: 'Cgroups限制容器能用多少CPU和内存，与Namespace互补。',
    },
    {
      id: 'network', name: '容器网络', zone: 'z_edge', pos: [-6.0, 1.0, 6.3],
      modelType: 'chip_router', color: '#a855f7', protocol: 'veth pair / bridge / CNI',
      metaphor: '连接小屋与外界的管道',
      role: '容器通过 veth pair 连到宿主机网桥，实现容器间和对外通信。Kubernetes 用 CNI 插件标准化网络，支持 Overlay、路由等方案。',
      params: 'docker0 bridge · veth · CNI · iptables NAT',
      pitfalls: '端口映射依赖 iptables DNAT；跨主机网络需 Overlay 或路由方案，网络排障较复杂。',
      voiceText: '容器通过虚拟网卡连接网桥实现通信，K8s用CNI标准化网络。',
    },
    {
      id: 'volume', name: '数据卷 Volume', zone: 'z_edge', pos: [-1.5, 1.0, 6.3],
      modelType: 'glass_pod', color: '#c084fc', protocol: 'bind mount / named volume',
      metaphor: '挂在外面的独立硬盘',
      role: '容器文件系统是临时的，Volume 提供持久化存储。绑定挂载把宿主机目录挂进容器，命名卷由 Docker 管理，生命周期独立于容器。',
      params: '-v / --mount · volume driver',
      pitfalls: '容器删除后未挂载的数据会丢失；生产数据库不要用容器可写层存数据。',
      voiceText: '数据卷把宿主机目录挂进容器，实现数据持久化。',
    },
    {
      id: 'registry', name: '镜像仓库 Registry', zone: 'z_edge', pos: [4.5, 1.0, 6.3],
      modelType: 'disk_stack', color: '#818cf8', protocol: 'docker push / pull · OCI',
      metaphor: '镜像的中央仓库',
      role: 'Registry 存储和分发镜像，用 tag 或 digest 标识版本。push/pull 按层传输，已存在的层不重复下载，加速分发。',
      params: 'Docker Hub · Harbor · tag / digest',
      pitfalls: 'latest 标签不稳定，生产应固定版本或 digest；私有仓库需配置认证。',
      voiceText: '镜像仓库按层分发镜像，生产应固定版本而非用latest。',
    },
    {
      id: 'compose', name: 'Docker Compose', zone: 'z_edge', pos: [9.0, 1.0, 6.3],
      modelType: 'holo_screen', color: '#e879f9', protocol: 'YAML 编排多容器',
      metaphor: '一次启动一整套服务的总开关',
      role: 'Compose 用 YAML 定义多容器应用的服务、网络、卷，一条命令编排启动。适合本地开发与单机多服务编排。',
      params: 'docker-compose.yml · depends_on · scale',
      pitfalls: 'depends_on 只保证启动顺序不保证就绪；生产大规模编排用 Kubernetes。',
      voiceText: 'Compose用一份YAML编排多个容器服务，适合本地开发。',
    },
  ],
  edges: [
    ['dockerfile', 'image', '#2496ed'],
    ['image', 'containerd', '#0ea5e9'],
    ['containerd', 'namespace', '#22c55e'],
    ['containerd', 'cgroup', '#16a34a'],
    ['namespace', 'network', '#a855f7'],
    ['namespace', 'volume', '#c084fc'],
    ['image', 'registry', '#818cf8'],
    ['registry', 'compose', '#e879f9'],
  ],
  scenarios: [
    {
      id: 'docker-v1', name: 'v1.0 从 Dockerfile 到运行容器',
      aiSummary: '演示镜像分层构建、containerd/runc 创建容器、namespace 与 cgroup 完成隔离与限额的完整链路。',
      steps: [
        { from: 'dockerfile', to: 'image', badge: '① 分层构建', title: '1. build 生成分层镜像', desc: '每条指令生成只读层，UnionFS 叠加，层可缓存复用。', voice: '构建镜像时每条指令生成一个层。' },
        { from: 'image', to: 'containerd', badge: '② 交给运行时', title: '2. containerd 调用 runc', desc: '镜像交给 containerd，runc 按 OCI 标准创建容器进程。', voice: '运行时创建容器进程。' },
        { from: 'containerd', to: 'namespace', badge: '③ 视图隔离', title: '3. 设置 Namespace 隔离', desc: '创建 pid/net/mnt 等 namespace，让容器看到独立环境。', voice: '用Namespace隔离容器的视图。' },
        { from: 'containerd', to: 'cgroup', badge: '④ 资源限额', title: '4. 设置 Cgroups 限额', desc: '限制 CPU、内存、IO 使用量，防止容器耗尽宿主资源。', voice: '用Cgroups限制资源使用。' },
      ],
    },
    {
      id: 'docker-v2', name: 'v2.0 数据持久化与网络访问',
      aiSummary: '演示容器如何通过 veth/bridge 对外通信，以及 Volume 如何实现数据持久化。',
      steps: [
        { from: 'namespace', to: 'network', badge: '① 网络', title: '1. veth 连接网桥', desc: '容器的虚拟网卡通过 veth pair 连到宿主机网桥，端口映射靠 iptables。', voice: '容器网卡通过veth连接网桥。' },
        { from: 'namespace', to: 'volume', badge: '② 存储', title: '2. 挂载 Volume', desc: '把宿主机目录或命名卷挂进容器，数据独立于容器生命周期。', voice: '挂载数据卷实现持久化。' },
      ],
    },
    {
      id: 'docker-v3', name: 'v3.0 镜像分发与编排',
      aiSummary: '演示镜像推送拉取的按层传输，以及 Compose 如何一键编排多容器。',
      steps: [
        { from: 'image', to: 'registry', badge: '① 分发', title: '1. push/pull 按层传输', desc: '镜像推到仓库，拉取时已有层不重复下载，加速分发。', voice: '镜像按层分发到仓库。' },
        { from: 'registry', to: 'compose', badge: '② 编排', title: '2. Compose 编排启动', desc: 'Compose 读取 YAML 拉取镜像并按依赖启动多个服务。', voice: 'Compose按配置编排多个服务。' },
      ],
    },
  ],
  cheatsheet: [
    { title: '核心概念', headers: ['概念', '作用'], rows: [
      ['镜像 Image', '只读层堆叠的静态模板'],
      ['容器 Container', '镜像的运行实例，可写层'],
      ['Namespace', '资源视图隔离'],
      ['Cgroups', '资源使用限额'],
      ['Volume', '持久化存储'],
    ] },
    { title: '隔离 vs 限额', headers: ['机制', '管什么'], rows: [
      ['Namespace', '能看到什么（隔离）'],
      ['Cgroups', '能用多少（限额）'],
      ['seccomp/AppArmor', '能做什么（安全）'],
    ] },
    { title: '易混概念', text: '容器不是轻量虚拟机，本质是受 namespace/cgroup 隔离限制的进程。镜像层只读、容器可写层在上。Namespace 管隔离、Cgroups 管限额。latest 标签不稳定，生产要固定版本。' },
  ],
  quizzes: [
    { q: '1. 容器的本质是？', opts: ['轻量虚拟机', '受隔离和限额的进程'], ans: 1, highlightNodeId: 'namespace', exp: '容器共享宿主机内核，本质是被 namespace/cgroup 约束的进程。' },
    { q: '2. Namespace 和 Cgroups 分工是？', opts: ['都做隔离', 'Namespace 隔离视图，Cgroups 限制资源'], ans: 1, highlightNodeId: 'cgroup', exp: 'Namespace 管隔离，Cgroups 管资源限额，二者互补。' },
    { q: '3. 镜像分层的主要好处是？', opts: ['更安全', '层复用，节省空间加速分发'], ans: 1, highlightNodeId: 'image', exp: '只读层可共享复用，push/pull 只传变化的层。' },
    { q: '4. 生产环境为何不建议用 latest 标签？', opts: ['体积大', '指向会变化，版本不可控'], ans: 1, highlightNodeId: 'registry', exp: 'latest 会随新镜像移动，应固定 tag 或 digest 保证可复现。' },
  ],
}

export default DOCKER_SCENE
