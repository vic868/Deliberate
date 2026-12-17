<template>
  <div class="sandbox-root">
    <!-- 3D 渲染画布 -->
    <div ref="canvasContainer" class="canvas-container"></div>

    <!-- 返回知识库悬浮按钮 -->
    <RouterLink to="/" class="back-to-kb" title="返回知识库首页">
      <span>◀</span> 知识库
    </RouterLink>

    <!-- 顶部双层导航栏 -->
    <header class="hud-header glass-panel">
      <div class="header-top">
        <div class="brand">
          <span class="brand-dot"></span>
          <strong>Kubernetes 3D Interactive Architecture &amp; Observability Sandbox</strong>
        </div>
        <div class="version-pill">
          <button
            v-for="v in versions"
            :key="v"
            :class="{ active: currentVersion === v }"
            @click="currentVersion = v"
          >
            {{ v }}
          </button>
        </div>
      </div>
      <nav class="header-tabs">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          :class="{ active: activeTab === tab.id }"
          @click="activeTab = tab.id"
        >
          {{ tab.label }}
        </button>
      </nav>
    </header>

    <!-- 左侧：AI Agent 与组件健康状态 -->
    <aside class="hud-left glass-panel">
      <div class="panel-title">AI Agent &amp; Component Health</div>
      <div class="ai-card">
        <div class="ai-card-head">
          <span class="ai-badge">AI</span>
          <span>智能诊断助手</span>
        </div>
        <p>{{ aiSummary }}</p>
      </div>

      <div class="health-group">
        <div class="group-label">Control Plane</div>
        <div
          v-for="item in controlHealth"
          :key="item.id"
          class="health-item"
          :class="{ selected: selectedNodeId === item.id }"
          @click="focusNode(item.id)"
        >
          <span class="status-dot ok"></span>
          <span>{{ item.label }}</span>
        </div>
      </div>

      <div class="health-group">
        <div class="group-label">Worker Node</div>
        <div
          v-for="item in workerHealth"
          :key="item.id"
          class="health-item"
          :class="{ selected: selectedNodeId === item.id }"
          @click="focusNode(item.id)"
        >
          <span class="status-dot ok"></span>
          <span>{{ item.label }}</span>
        </div>
      </div>
    </aside>

    <!-- 右侧：交互学习与演练面板 -->
    <aside class="hud-right glass-panel">
      <div class="panel-title">交互学习与演练 (Interactive Practice)</div>

      <div class="info-block">
        <div class="block-label">当前选中 / 数据流节点</div>
        <div class="node-title">{{ selectedNode.name }}</div>
        <p class="node-desc">{{ selectedNode.desc }}</p>
      </div>

      <div class="info-block">
        <div class="block-label">排障测试</div>
        <p class="quiz-text">Pod 处于 Pending 状态，应该优先检查哪个组件的事件？</p>
      </div>

      <div class="action-list">
        <button class="btn-primary" @click="togglePlay">
          {{ isPlaying ? '暂停数据流演示' : '开始数据流演练' }}
        </button>
        <button class="btn-secondary" @click="stepForward">
          单步调试 Data Flow ({{ currentStepIndex + 1 }}/{{ flowSteps.length }})
        </button>
        <button class="btn-secondary" @click="resetCamera">重置等轴测视角</button>
      </div>

      <div v-if="viewMode === 'yaml'" class="yaml-preview">
        <pre>{{ selectedNode.yaml }}</pre>
      </div>
    </aside>

    <!-- 底部居中：数据流播放控制条 -->
    <footer class="hud-bottom glass-panel">
      <button class="icon-btn" @click="togglePlay" title="播放/暂停">
        {{ isPlaying ? '⏸' : '▶' }}
      </button>
      <button class="icon-btn" @click="stepForward" title="下一步">⏭</button>
      <div class="progress-wrap">
        <div class="progress-bar" :style="{ width: progressPercent + '%' }"></div>
      </div>
      <span class="step-label">{{ flowSteps[currentStepIndex]?.label }}</span>
      <button class="icon-btn" @click="resetCamera" title="重置视角">↺</button>
    </footer>

    <!-- 右下角：视图模式切换胶囊 -->
    <div class="hud-view-modes glass-panel">
      <button
        v-for="mode in viewModes"
        :key="mode.id"
        :class="{ active: viewMode === mode.id }"
        @click="viewMode = mode.id"
      >
        {{ mode.label }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { RouterLink } from 'vue-router'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

const canvasContainer = ref(null)

// UI 状态
const versions = ['v1.30', 'v1.28', 'Diff View']
const currentVersion = ref('v1.30')
const tabs = [
  { id: 'topology', label: 'Cluster Topology' },
  { id: 'trace', label: 'Data Flow Trace' },
  { id: 'quiz', label: '故障排障闯关 (Quiz Mode)' }
]
const activeTab = ref('topology')
const viewModes = [
  { id: '3d', label: '3D View' },
  { id: 'drilldown', label: 'Component Drilldown' },
  { id: 'yaml', label: 'YAML View' }
]
const viewMode = ref('3d')
const isPlaying = ref(true)
const currentStepIndex = ref(0)
const selectedNodeId = ref('apiserver')

// 节点元数据
const nodeMetaMap = {
  kubectl: {
    name: 'kubectl / CI-CD',
    desc: '外部系统入口，通过 HTTPS REST API 向 kube-apiserver 提交声明式 YAML。',
    yaml: 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: nginx-app'
  },
  apiserver: {
    name: 'kube-apiserver (API Hub)',
    desc: '集群唯一入口，负责认证、鉴权、准入校验，也是唯一直接读写 etcd 的组件。',
    yaml: 'kind: Pod\nmetadata:\n  name: kube-apiserver\nspec:\n  hostNetwork: true'
  },
  etcd: {
    name: 'etcd (Cluster Brain)',
    desc: '强一致性分布式 KV 数据库（Raft），保存集群所有对象配置与期望状态。',
    yaml: '# 数据存储路径示例\n/registry/pods/default/nginx-app'
  },
  scheduler: {
    name: 'kube-scheduler',
    desc: '按 Filter → Score → Bind 三步为未调度的 Pod 挑选最优工作节点。',
    yaml: 'spec:\n  nodeName: worker-node-1\n  priorityClassName: high-priority'
  },
  controller: {
    name: 'kube-controller-manager',
    desc: '后台运行无限控制循环，持续对比期望状态与实际状态并自动修正偏差。',
    yaml: 'spec:\n  replicas: 3\nstatus:\n  availableReplicas: 3'
  },
  kubelet: {
    name: 'kubelet',
    desc: '节点守护进程，Watch PodSpec 并通过 CRI 调用容器运行时启停容器、执行探针。',
    yaml: 'livenessProbe:\n  httpGet:\n    path: /healthz\n    port: 8080'
  },
  kubeproxy: {
    name: 'kube-proxy',
    desc: '监听 Service 与 Endpoints 变更，在节点上维护 iptables / IPVS 转发规则。',
    yaml: 'mode: "ipvs" # 或 "iptables"'
  },
  service: {
    name: 'Service (ClusterIP)',
    desc: '逻辑层稳定虚拟地址，依靠 label selector 匹配后端 Pod 列表并负载均衡。',
    yaml: 'kind: Service\nspec:\n  type: ClusterIP\n  selector:\n    app: nginx'
  },
  pod: {
    name: 'Pod (Nginx / App)',
    desc: 'K8s 最小调度单位，内部容器共享 network namespace 与存储卷。',
    yaml: 'kind: Pod\nmetadata:\n  labels:\n    app: nginx\nstatus:\n  phase: Running'
  },
  cni: {
    name: 'CNI Plugin / Overlay',
    desc: '负责为 Pod 分配 IP 并打通跨节点叠加网络（如 Flannel / Calico / Cilium）。',
    yaml: 'podCIDR: 10.244.0.0/24\nmtu: 1450'
  }
}

const controlHealth = [
  { id: 'apiserver', label: 'kube-apiserver (TLS)' },
  { id: 'etcd', label: 'etcd (延迟 1.2ms)' },
  { id: 'scheduler', label: 'kube-scheduler' },
  { id: 'controller', label: 'controller-manager' }
]
const workerHealth = [
  { id: 'kubelet', label: 'kubelet (Ready)' },
  { id: 'kubeproxy', label: 'kube-proxy (iptables)' },
  { id: 'service', label: 'Service / ClusterIP' },
  { id: 'pod', label: 'Pod (Running)' },
  { id: 'cni', label: 'CNI Overlay Network' }
]

const flowSteps = [
  { from: 'kubectl', to: 'apiserver', color: 0x38bdf8, label: '1. Pod Create Request' },
  { from: 'apiserver', to: 'etcd', color: 0xfbbf24, label: '2. Save State to etcd' },
  { from: 'apiserver', to: 'scheduler', color: 0xf97316, label: '3. Scheduler Filters & Scores' },
  { from: 'apiserver', to: 'controller', color: 0xf43f5e, label: '4. Controller Watch & Loop' },
  { from: 'apiserver', to: 'kubelet', color: 0x34d399, label: '5. Kubelet Watches PodSpec' },
  { from: 'kubelet', to: 'pod', color: 0x22d3ee, label: '6. Start Container (CRI)' },
  { from: 'kubeproxy', to: 'service', color: 0xc084fc, label: '7. Route Rules Sync' },
  { from: 'service', to: 'pod', color: 0xe879f9, label: '8. Forward to Pod' }
]

const selectedNode = computed(() => nodeMetaMap[selectedNodeId.value] || nodeMetaMap.apiserver)
const progressPercent = computed(() => ((currentStepIndex.value + 1) / flowSteps.length) * 100)
const aiSummary = computed(() => {
  const step = flowSteps[currentStepIndex.value]
  return `当前 Pod 调度链路畅通，正在演示：${step?.label || '集群拓扑巡检'}。etcd 延迟 1.2ms。`
})

// Three.js 变量
let scene, camera, renderer, controls, animId
const nodeMeshes = new Map()
const animatedPulses = []
const rotatingRings = []
const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()

// 工具：创建圆角斜切玻璃底座
function createBeveledPlatform(width, depth, colorHex, glowHex) {
  const group = new THREE.Group()
  const r = 0.7
  const w = width / 2
  const d = depth / 2
  const shape = new THREE.Shape()
  shape.moveTo(-w + r, -d)
  shape.lineTo(w - r, -d)
  shape.quadraticCurveTo(w, -d, w, -d + r)
  shape.lineTo(w, d - r)
  shape.quadraticCurveTo(w, d, w - r, d)
  shape.lineTo(-w + r, d)
  shape.quadraticCurveTo(-w, d, -w, d - r)
  shape.lineTo(-w, -d + r)
  shape.quadraticCurveTo(-w, -d, -w + r, -d)

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.45,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.12,
    bevelThickness: 0.12
  })
  geo.rotateX(-Math.PI / 2)

  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.25,
    metalness: 0.65,
    transparent: true,
    opacity: 0.78,
    clearcoat: 0.6
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.position.y = -0.45
  group.add(mesh)

  const edges = new THREE.EdgesGeometry(geo, 24)
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: glowHex, transparent: true, opacity: 0.7 })
  )
  line.position.copy(mesh.position)
  group.add(line)

  return group
}

// 工具：生成悬浮文字标签 Sprite
function createLabelSprite(text, color = '#e2e8f0') {
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'rgba(10, 18, 36, 0.78)'
  ctx.roundRect(8, 10, 304, 44, 12)
  ctx.fill()
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif'
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 160, 32)

  const texture = new THREE.CanvasTexture(canvas)
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }))
  sprite.scale.set(3.2, 0.64, 1)
  return sprite
}

// 构建多部件雕塑节点
function buildNodeSculpture(id, label, position, buildFn, labelY = 2.2) {
  const group = new THREE.Group()
  group.position.set(position[0], position[1], position[2])
  group.userData = { nodeId: id }

  buildFn(group)

  // 递归标记 userData 以便点击任意子部件都能选中节点
  group.traverse((child) => {
    if (child.isMesh) {
      child.userData.nodeId = id
    }
  })

  const sprite = createLabelSprite(label)
  sprite.position.set(0, labelY, 0)
  group.add(sprite)

  scene.add(group)
  nodeMeshes.set(id, group)
}

function initScene() {
  const container = canvasContainer.value
  scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x090f1d, 0.018)

  camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.1, 150)
  camera.position.set(13, 12.5, 16.5)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(container.clientWidth, container.clientHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  container.appendChild(renderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.06
  controls.maxPolarAngle = Math.PI / 2.15
  controls.target.set(0, 0.5, 0)

  // 灯光组合
  scene.add(new THREE.AmbientLight(0x94a3b8, 0.7))
  const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.4)
  keyLight.position.set(12, 22, 14)
  scene.add(keyLight)

  const rimCyan = new THREE.PointLight(0x22d3ee, 2.2, 25)
  rimCyan.position.set(-6, 5, 4)
  scene.add(rimCyan)

  const rimAmber = new THREE.PointLight(0xf59e0b, 1.8, 22)
  rimAmber.position.set(-5, 3.5, -5)
  scene.add(rimAmber)

  const rimPurple = new THREE.PointLight(0xc084fc, 1.8, 22)
  rimPurple.position.set(7, 4, 3)
  scene.add(rimPurple)

  // 底部微弱网格
  const grid = new THREE.GridHelper(60, 48, 0x1e293b, 0x131c31)
  grid.position.y = -0.65
  scene.add(grid)

  // === 1. 三大斜切金属玻璃底座 ===
  const cpPlatform = createBeveledPlatform(9.6, 8.2, 0x172033, 0x38bdf8)
  cpPlatform.position.set(-3.2, 0, -0.8)
  scene.add(cpPlatform)

  const workerPlatform = createBeveledPlatform(9.4, 8.6, 0x172033, 0x34d399)
  workerPlatform.position.set(6.4, 0, 1.2)
  scene.add(workerPlatform)

  // === 2. 构建多部件雕塑节点 ===
  // 外部 kubectl
  buildNodeSculpture('kubectl', 'kubectl / CI-CD', [-10.8, 0.6, -2.5], (g) => {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.9, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
    )
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.6, 0.1),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    )
    screen.position.set(0, 0.08, 0.66)
    g.add(base, screen)
  }, 1.5)

  // kube-apiserver (发光水晶核心盒)
  buildNodeSculpture('apiserver', 'kube-apiserver', [-2.6, 0.9, -0.4], (g) => {
    const outer = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.6, 1.9),
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        metalness: 0.25,
        roughness: 0.12,
        transmission: 0.45,
        transparent: true,
        opacity: 0.92,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.5,
        clearcoat: 1
      })
    )
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.6, 0),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, wireframe: true })
    )
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.4, 0.045, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    )
    ring.rotation.x = Math.PI / 2
    rotatingRings.push(ring)
    g.add(outer, core, ring)
  }, 2.15)

  // etcd：强一致 KV 存储（圆柱 + 盘片）
  buildNodeSculpture('etcd', 'etcd (Cluster Brain)', [-5.6, 0.85, 1.7], (g) => {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 1.5, 24),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.65, roughness: 0.3, emissive: 0x92400e, emissiveIntensity: 0.35 })
    )
    const disk = new THREE.Mesh(
      new THREE.TorusGeometry(0.9, 0.09, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0xfde68a })
    )
    disk.rotation.x = Math.PI / 2
    g.add(body, disk)
  }, 2.0)

  // scheduler：调度漏斗
  buildNodeSculpture('scheduler', 'kube-scheduler', [0.4, 0.85, -2.7], (g) => {
    const funnel = new THREE.Mesh(
      new THREE.ConeGeometry(0.95, 1.5, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide, emissive: 0x7c2d12, emissiveIntensity: 0.4 })
    )
    funnel.rotation.x = Math.PI
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfdba74 })
    )
    ball.position.y = -0.9
    g.add(funnel, ball)
  }, 1.95)

  // controller-manager：双环控制循环
  buildNodeSculpture('controller', 'controller-manager', [0.5, 0.85, 2.4], (g) => {
    const ringA = new THREE.Mesh(
      new THREE.TorusGeometry(0.8, 0.13, 12, 40),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, metalness: 0.55, roughness: 0.3, emissive: 0x9f1239, emissiveIntensity: 0.5 })
    )
    const ringB = ringA.clone()
    ringB.rotation.y = Math.PI / 2
    rotatingRings.push(ringA, ringB)
    g.add(ringA, ringB)
  }, 1.9)

  // kubelet：节点守护进程
  buildNodeSculpture('kubelet', 'kubelet', [4.0, 0.85, -0.6], (g) => {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.2, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x34d399, metalness: 0.6, roughness: 0.3, emissive: 0x065f46, emissiveIntensity: 0.45 })
    )
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x6ee7b7 })
    )
    head.position.y = 0.95
    g.add(base, head)
  }, 2.0)

  // kube-proxy：流量路由
  buildNodeSculpture('kubeproxy', 'kube-proxy', [8.8, 0.85, -1.3], (g) => {
    for (let i = -1; i <= 1; i++) {
      const arrow = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 0.9, 4),
        new THREE.MeshStandardMaterial({ color: 0xc084fc, metalness: 0.5, roughness: 0.3 })
      )
      arrow.position.set(i * 0.55, i * 0.12, 0)
      arrow.rotation.z = -Math.PI / 2
      g.add(arrow)
    }
  }, 1.75)

  // Service：稳定虚拟 IP
  buildNodeSculpture('service', 'Service / ClusterIP', [4.2, 0.85, 3.5], (g) => {
    const shield = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshPhysicalMaterial({ color: 0x22d3ee, metalness: 0.4, roughness: 0.2, transparent: true, opacity: 0.85, emissive: 0x0e7490, emissiveIntensity: 0.4 })
    )
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.06, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0x67e8f9 })
    )
    ring.rotation.x = Math.PI / 2
    g.add(shield, ring)
  }, 1.95)

  // Pod：最小调度单元（堆叠容器）
  buildNodeSculpture('pod', 'Pod (Nginx / App)', [8.9, 0.85, 3.6], (g) => {
    const c1 = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.8, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, metalness: 0.5, roughness: 0.3 })
    )
    const c2 = c1.clone()
    c2.position.y = 0.9
    c2.material = c1.material.clone()
    c2.material.color.setHex(0xe879f9)
    g.add(c1, c2)
  }, 2.15)

  // CNI：跨节点叠加网络
  buildNodeSculpture('cni', 'CNI Overlay Network', [6.5, 0.85, 1.5], (g) => {
    const net = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.82, 1),
      new THREE.MeshBasicMaterial({ color: 0x818cf8, wireframe: true, transparent: true, opacity: 0.85 })
    )
    g.add(net)
  }, 1.8)

  // === 3. 数据流连线 + 流动光点 ===
  function addFlowLine(fromId, toId, color) {
    const a = nodeMeshes.get(fromId)
    const b = nodeMeshes.get(toId)
    if (!a || !b) return
    const start = a.position.clone().add(new THREE.Vector3(0, 0.75, 0))
    const end = b.position.clone().add(new THREE.Vector3(0, 0.75, 0))
    const mid = start.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 1.5, 0))
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end)
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.4 })
    )
    scene.add(line)
    const pulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 12, 12),
      new THREE.MeshBasicMaterial({ color })
    )
    scene.add(pulse)
    animatedPulses.push({ mesh: pulse, curve, offset: animatedPulses.length * 0.12 })
  }

  flowSteps.forEach((s) => addFlowLine(s.from, s.to, s.color))
}

/** 相机聚焦到指定节点 */
function focusNode(id) {
  if (!nodeMetaMap[id] || !nodeMeshes.has(id)) return
  selectedNodeId.value = id
  const p = nodeMeshes.get(id).position
  controls.target.set(p.x, p.y + 0.6, p.z)
  camera.position.set(p.x + 7.5, p.y + 7.5, p.z + 9.5)
  controls.update()
}

/** 点击 3D 节点选中 */
function onClick(e) {
  const rect = renderer.domElement.getBoundingClientRect()
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(pointer, camera)
  const hits = raycaster.intersectObjects([...nodeMeshes.values()], true)
  if (!hits.length) return
  let obj = hits[0].object
  while (obj && !obj.userData.nodeId) obj = obj.parent
  if (obj && obj.userData.nodeId) focusNode(obj.userData.nodeId)
}

function togglePlay() {
  isPlaying.value = !isPlaying.value
}

function stepForward() {
  currentStepIndex.value = (currentStepIndex.value + 1) % flowSteps.length
}

function resetCamera() {
  camera.position.set(13, 12.5, 16.5)
  controls.target.set(0, 0.5, 0)
  controls.update()
}

function onResize() {
  if (!renderer || !canvasContainer.value) return
  const c = canvasContainer.value
  camera.aspect = c.clientWidth / c.clientHeight
  camera.updateProjectionMatrix()
  renderer.setSize(c.clientWidth, c.clientHeight)
}

function animate() {
  animId = requestAnimationFrame(animate)
  controls.update()
  rotatingRings.forEach((r, i) => { r.rotation.z += 0.005 + i * 0.001 })
  animatedPulses.forEach(({ mesh, curve, offset }) => {
    const t = (performance.now() * 0.00016 + offset) % 1
    mesh.position.copy(curve.getPoint(t))
    mesh.visible = isPlaying.value
  })
  renderer.render(scene, camera)
}

onMounted(() => {
  initScene()
  renderer.domElement.addEventListener('click', onClick)
  window.addEventListener('resize', onResize)
  animate()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(animId)
  window.removeEventListener('resize', onResize)
  if (renderer) {
    renderer.domElement.removeEventListener('click', onClick)
    renderer.domElement.remove()
    renderer.dispose()
  }
})
</script>

<style scoped>
.sandbox-root {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: radial-gradient(circle at 50% 40%, #111c36 0%, #070b14 100%);
  font-family: 'Inter', system-ui, -apple-system, 'PingFang SC', sans-serif;
  color: #e2e8f0;
}

.canvas-container { position: absolute; inset: 0; z-index: 1; }

.glass-panel {
  background: rgba(12, 19, 34, 0.84);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(148, 163, 184, 0.2);
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.55);
  border-radius: 10px;
}

.hud-header { position: absolute; top: 14px; left: 14px; right: 14px; z-index: 10; padding: 10px 16px; }
.header-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.brand { display: flex; align-items: center; gap: 9px; font-size: 13px; letter-spacing: 0.02em; }
.brand strong { font-weight: 600; }
.brand-dot { width: 9px; height: 9px; border-radius: 50%; background: #38bdf8; box-shadow: 0 0 12px #38bdf8; }

.version-pill, .header-tabs, .hud-view-modes { display: flex; gap: 4px; }
.version-pill button, .header-tabs button, .hud-view-modes button {
  padding: 5px 11px; font-size: 11px; color: #94a3b8; background: transparent;
  border: 1px solid transparent; border-radius: 5px; cursor: pointer; transition: all 0.2s;
}
.version-pill button:hover, .header-tabs button:hover, .hud-view-modes button:hover { color: #e2e8f0; }
.version-pill button.active, .header-tabs button.active, .hud-view-modes button.active {
  color: #7dd3fc; border-color: rgba(56, 189, 248, 0.4); background: rgba(56, 189, 248, 0.12);
}
.header-tabs { margin-top: 8px; border-top: 1px solid rgba(148, 163, 184, 0.14); padding-top: 8px; }

.hud-left, .hud-right { position: absolute; top: 108px; bottom: 84px; width: 250px; z-index: 10; padding: 14px; overflow-y: auto; }
.hud-left { left: 14px; }
.hud-right { right: 14px; width: 268px; }
.panel-title { font-size: 12px; font-weight: 600; color: #7dd3fc; margin-bottom: 12px; letter-spacing: 0.03em; }

.ai-card { padding: 10px; border-radius: 7px; background: rgba(56, 189, 248, 0.08); border: 1px solid rgba(56, 189, 248, 0.22); margin-bottom: 14px; }
.ai-card-head { display: flex; align-items: center; gap: 7px; font-size: 11px; color: #e2e8f0; }
.ai-badge { padding: 1px 5px; font-size: 9px; border-radius: 3px; background: #38bdf8; color: #06121f; font-weight: 700; }
.ai-card p { margin: 7px 0 0; font-size: 10.5px; line-height: 1.55; color: #cbd5e1; }

.health-group { margin-bottom: 14px; }
.group-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #64748b; margin-bottom: 6px; }
.health-item { display: flex; align-items: center; gap: 8px; padding: 6px 8px; font-size: 11px; border-radius: 4px; cursor: pointer; transition: background 0.2s; }
.health-item:hover, .health-item.selected { background: rgba(148, 163, 184, 0.12); }
.status-dot { width: 6px; height: 6px; border-radius: 50%; }
.status-dot.ok { background: #34d399; box-shadow: 0 0 6px #34d399; }

.info-block { margin-bottom: 14px; }
.block-label { font-size: 10px; color: #64748b; margin-bottom: 5px; }
.node-title { font-size: 13px; font-weight: 600; color: #f1f5f9; }
.node-desc, .quiz-text { margin: 6px 0 0; font-size: 11px; line-height: 1.6; color: #cbd5e1; }

.action-list { display: flex; flex-direction: column; gap: 7px; }
.btn-primary, .btn-secondary { padding: 8px 10px; font-size: 11px; border-radius: 5px; cursor: pointer; transition: filter 0.2s; }
.btn-primary { background: #38bdf8; color: #06121f; border: 0; font-weight: 600; }
.btn-secondary { background: rgba(148, 163, 184, 0.1); color: #cbd5e1; border: 1px solid rgba(148, 163, 184, 0.2); }
.btn-primary:hover, .btn-secondary:hover { filter: brightness(1.15); }

.yaml-preview { margin-top: 12px; padding: 9px; font-size: 10px; line-height: 1.5; background: rgba(0, 0, 0, 0.3); border-radius: 5px; color: #a5b4fc; overflow-x: auto; }
.yaml-preview pre { margin: 0; white-space: pre-wrap; }

.hud-bottom {
  position: absolute; bottom: 16px; left: 50%; transform: translateX(-50%); z-index: 10;
  display: flex; align-items: center; gap: 10px; padding: 8px 14px; min-width: 420px;
}
.icon-btn { width: 26px; height: 26px; font-size: 12px; color: #cbd5e1; background: rgba(148, 163, 184, 0.1); border: 1px solid rgba(148, 163, 184, 0.2); border-radius: 4px; cursor: pointer; }
.icon-btn:hover { color: #fff; }
.progress-wrap { flex: 1; height: 5px; border-radius: 3px; background: rgba(148, 163, 184, 0.2); overflow: hidden; }
.progress-bar { height: 100%; background: linear-gradient(90deg, #38bdf8, #a855f7); transition: width 0.3s; }
.step-label { font-size: 10.5px; color: #cbd5e1; white-space: nowrap; }
.hud-view-modes { position: absolute; right: 14px; bottom: 72px; z-index: 10; padding: 5px; }

.back-to-kb {
  position: absolute;
  bottom: 16px;
  left: 16px;
  z-index: 20;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  font-size: 11px;
  color: #7dd3fc;
  text-decoration: none;
  background: rgba(10, 14, 30, 0.9);
  border: 1px solid rgba(56, 189, 248, 0.4);
  border-radius: 5px;
  transition: all 0.2s;
}
.back-to-kb:hover { color: #fff; box-shadow: 0 0 14px rgba(56, 189, 248, 0.5); }

@media (max-width: 900px) {
  .hud-left { display: none; }
  .hud-right { width: 210px; }
  .hud-bottom { min-width: 300px; }
}
</style>