<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { RouterLink } from 'vue-router'

/**
 * K8s 3D 沙盘：iframe 全屏嵌入原始 kubernetes_3d.html。
 * 原页面包含 Three.js 3D 拓扑、数据流播放、中文语音讲解、组件详情与测验，
 * 通过 iframe 完整保留其全部内容与交互效果。
 *
 * 点击 3D 组件时，沙盘通过 postMessage 传来节点数据与屏幕坐标，
 * 这里在「组件旁边」渲染一个带箭头指向它的浮动介绍卡片（不遮挡 3D 主体）。
 * 内容来自沙盘 NODES_DATA，原始出处为 Flashcat《10 张图，说透 Kubernetes 架构和数据流》。
 */
interface K8sNode {
  id: string
  name: string
  layer: string
  group: string
  protocol?: string
  resp?: string[]
  details?: string[]
  voice?: string
  color?: string
}

const src = `${import.meta.env.BASE_URL}k8s-sandbox.html`
const loaded = ref(false)
const showTip = ref(true)
const activeNode = ref<K8sNode | null>(null)
const speaking = ref(false)
const anchor = reactive({ x: 0, y: 0 })
const viewport = reactive({ w: 1280, h: 800 })
const sandboxRef = ref<HTMLElement | null>(null)
let tipTimer: number | undefined

const CARD_W = 384
const CARD_MAX_H = 520
const GAP = 30

/** 卡片放在组件左侧还是右侧（靠右边界时翻到左边） */
const placeRight = computed(() => anchor.x + GAP + CARD_W < viewport.w - 16)

/** 卡片定位样式 + 箭头位置 */
const cardStyle = computed(() => {
  const left = placeRight.value
    ? anchor.x + GAP
    : anchor.x - GAP - CARD_W
  const safeLeft = Math.max(12, Math.min(left, viewport.w - CARD_W - 12))

  const maxTop = Math.max(12, viewport.h - CARD_MAX_H - 40)
  const top = Math.max(60, Math.min(anchor.y - 70, maxTop))

  // 箭头相对卡片顶部的垂直偏移，指向组件中心
  const arrowTop = Math.max(18, Math.min(anchor.y - top, CARD_MAX_H - 28))

  return {
    left: `${safeLeft}px`,
    top: `${top}px`,
    maxHeight: `${Math.min(CARD_MAX_H, viewport.h - 80)}px`,
    '--arrow-top': `${arrowTop}px`,
    '--accent': activeNode.value?.color || '#00e5ff',
  }
})

function measure() {
  if (!sandboxRef.value) return
  viewport.w = sandboxRef.value.clientWidth
  viewport.h = sandboxRef.value.clientHeight
}

function onMessage(event: MessageEvent) {
  const data = event.data
  if (!data || data.__k8sKb !== true) return

  if (data.type === 'K8S_NODE_SELECT' && data.node) {
    measure()
    anchor.x = typeof data.x === 'number' ? data.x : viewport.w / 2
    anchor.y = typeof data.y === 'number' ? data.y : viewport.h / 2
    activeNode.value = data.node as K8sNode
    speaking.value = false
  } else if (data.type === 'K8S_NODE_DESELECT') {
    closeCard()
  }
}

function closeCard() {
  activeNode.value = null
  window.speechSynthesis?.cancel()
  speaking.value = false
}

function toggleSpeak() {
  if (!activeNode.value?.voice) return
  if (speaking.value) {
    window.speechSynthesis?.cancel()
    speaking.value = false
    return
  }
  const utterance = new SpeechSynthesisUtterance(activeNode.value.voice)
  utterance.lang = 'zh-CN'
  utterance.rate = 1
  utterance.onend = () => (speaking.value = false)
  utterance.onerror = () => (speaking.value = false)
  window.speechSynthesis?.speak(utterance)
  speaking.value = true
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && activeNode.value) closeCard()
}

onMounted(() => {
  tipTimer = window.setTimeout(() => (showTip.value = false), 4500)
  measure()
  window.addEventListener('message', onMessage)
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', measure)
})

onUnmounted(() => {
  if (tipTimer) window.clearTimeout(tipTimer)
  window.removeEventListener('message', onMessage)
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', measure)
  window.speechSynthesis?.cancel()
})
</script>

<template>
  <div ref="sandboxRef" class="sandbox">
    <iframe
      :src="src"
      class="sandbox-frame"
      :class="{ loaded }"
      title="Kubernetes 3D 架构与数据流交互沙盘"
      allow="autoplay; fullscreen"
      @load="loaded = true"
    ></iframe>

    <!-- 加载遮罩 -->
    <div v-if="!loaded" class="sandbox-loading mono">
      <div class="loader-ring"></div>
      <div class="loader-text">INITIALIZING K8S 3D SANDBOX...</div>
    </div>

    <!-- 返回知识库悬浮按钮 -->
    <RouterLink to="/" class="back-btn mono" title="返回知识库首页">
      <span class="back-ico">◀</span>
      <span class="back-label">知识库</span>
    </RouterLink>

    <!-- 首次进入提示 -->
    <transition name="tip">
      <div v-if="showTip && loaded && !activeNode" class="sandbox-tip mono">
        <span class="tip-dot"></span>
        点击 3D 组件查看模块详解 · 左键旋转 · 滚轮缩放 · 顶部切换 5 大场景
      </div>
    </transition>

    <!-- ===== 组件旁的浮动介绍卡片（带箭头指向组件，不遮挡主体） ===== -->
    <transition name="card">
      <div
        v-if="activeNode"
        class="module-card"
        :class="placeRight ? 'at-right' : 'at-left'"
        :style="cardStyle"
      >
        <!-- 指向组件的箭头 -->
        <span class="card-arrow" aria-hidden="true"></span>

        <header class="card-head">
          <div>
            <span class="card-tag mono">{{ activeNode.layer }}</span>
            <h2 class="card-title">{{ activeNode.name }}</h2>
            <span class="card-id mono">MODULE_ID :: {{ activeNode.id }}</span>
          </div>
          <button class="card-close" aria-label="关闭" @click="closeCard">✕</button>
        </header>

        <div class="card-body">
          <div v-if="activeNode.protocol" class="protocol-box">
            <span class="protocol-label mono">// 通信协议</span>
            <span class="protocol-value mono">{{ activeNode.protocol }}</span>
          </div>

          <section v-if="activeNode.resp?.length" class="card-section">
            <h3 class="section-label mono"><span class="hash">#</span> 核心职责</h3>
            <ul class="resp-list">
              <li v-for="(r, i) in activeNode.resp" :key="i">
                <span class="bullet mono">{{ String(i + 1).padStart(2, '0') }}</span>
                <span>{{ r }}</span>
              </li>
            </ul>
          </section>

          <section v-if="activeNode.details?.length" class="card-section">
            <h3 class="section-label mono"><span class="hash">#</span> 关键细节</h3>
            <div class="detail-list">
              <div v-for="(d, i) in activeNode.details" :key="i" class="detail-card">
                <span class="detail-idx mono">{{ String(i + 1).padStart(2, '0') }}</span>
                <span>{{ d }}</span>
              </div>
            </div>
          </section>

          <section v-if="activeNode.voice" class="card-section voice-section">
            <h3 class="section-label mono"><span class="hash">#</span> 语音讲解</h3>
            <p class="voice-text">{{ activeNode.voice }}</p>
            <button class="speak-btn mono" @click="toggleSpeak">
              <span>{{ speaking ? '■ 停止播放' : '▶ 播放讲解' }}</span>
            </button>
          </section>
        </div>

        <footer class="card-footer mono">
          <span class="source">来源：Flashcat《10 张图说透 Kubernetes 架构和数据流》</span>
        </footer>
      </div>
    </transition>

    <!-- 组件位置指示光环 -->
    <span
      v-if="activeNode"
      class="anchor-ring"
      :style="{ left: `${anchor.x}px`, top: `${anchor.y}px`, '--accent': activeNode.color || '#00e5ff' }"
      aria-hidden="true"
    ></span>
  </div>
</template>

<style scoped>
.sandbox {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #070b14;
}

.sandbox-frame {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  opacity: 0;
  transition: opacity 0.5s ease;
}

.sandbox-frame.loaded { opacity: 1; }

/* 加载遮罩 */
.sandbox-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  background: radial-gradient(circle at 50% 40%, #111c36, #070b14);
  color: var(--neon-cyan);
  font-size: 12px;
  letter-spacing: 0.18em;
}

.loader-ring {
  width: 48px;
  height: 48px;
  border: 2px solid rgba(0, 229, 255, 0.2);
  border-top-color: var(--neon-cyan);
  border-radius: 50%;
  animation: ring-spin 0.9s linear infinite;
  box-shadow: 0 0 16px rgba(0, 229, 255, 0.4);
}

@keyframes ring-spin { to { transform: rotate(360deg); } }
.loader-text { animation: pulse-glow 1.6s ease-in-out infinite; }

/* 返回按钮：紧邻左上角 MENU 按钮右侧，避免重叠 */
.back-btn {
  position: absolute;
  top: 16px;
  left: 116px;
  z-index: 10;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--neon-cyan);
  background: rgba(10, 14, 30, 0.9);
  border: 1px solid var(--line-strong);
  border-radius: 4px;
  backdrop-filter: blur(8px);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.5);
  transition: all 0.2s;
}

.back-btn:hover {
  color: #fff;
  border-color: var(--neon-cyan);
  box-shadow: 0 0 16px rgba(0, 229, 255, 0.5);
  transform: translateX(-2px);
}

.back-ico { font-size: 9px; }

/* 首次提示 */
.sandbox-tip {
  position: absolute;
  bottom: 92px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 18px;
  font-size: 11px;
  letter-spacing: 0.06em;
  color: var(--text-primary);
  background: rgba(10, 14, 30, 0.9);
  border: 1px solid var(--line-strong);
  border-radius: 6px;
  backdrop-filter: blur(8px);
  white-space: nowrap;
  pointer-events: none;
}

.tip-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--neon-cyan);
  box-shadow: 0 0 8px var(--neon-cyan);
  animation: pulse-glow 1.5s ease-in-out infinite;
}

.tip-enter-active, .tip-leave-active { transition: opacity 0.4s, transform 0.4s; }
.tip-enter-from, .tip-leave-to { opacity: 0; transform: translate(-50%, 10px); }

/* 组件位置光环 */
.anchor-ring {
  position: absolute;
  z-index: 15;
  width: 16px;
  height: 16px;
  margin: -8px 0 0 -8px;
  border: 2px solid var(--accent);
  border-radius: 50%;
  box-shadow: 0 0 12px var(--accent);
  pointer-events: none;
  animation: ring-pulse 1.6s ease-out infinite;
}

@keyframes ring-pulse {
  0% { transform: scale(0.7); opacity: 1; }
  100% { transform: scale(2.6); opacity: 0; }
}

/* ===== 浮动介绍卡片 ===== */
.module-card {
  /* 弹窗字体亮化：仅在本卡片作用域内覆盖，不影响全局主题 */
  --text-secondary: #dbe6ff;
  --text-dim: #b6c7ea;
  position: absolute;
  z-index: 20;
  width: 384px;
  max-width: calc(100% - 24px);
  display: flex;
  flex-direction: column;
  color: var(--text-primary);
  background: linear-gradient(160deg, rgba(13, 19, 38, 0.97), rgba(8, 11, 24, 0.97));
  border: 1px solid color-mix(in srgb, var(--accent) 55%, transparent);
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.7), 0 0 28px color-mix(in srgb, var(--accent) 16%, transparent);
  clip-path: polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 18px 100%, 0 calc(100% - 18px));
}

/* 指向组件的箭头（CSS 三角 + 描边） */
.card-arrow {
  position: absolute;
  top: var(--arrow-top);
  width: 0;
  height: 0;
  border-top: 9px solid transparent;
  border-bottom: 9px solid transparent;
}

.module-card.at-right .card-arrow {
  left: -10px;
  border-right: 10px solid color-mix(in srgb, var(--accent) 70%, #0d1326);
}

.module-card.at-left .card-arrow {
  right: -10px;
  border-left: 10px solid color-mix(in srgb, var(--accent) 70%, #0d1326);
}

.card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
  padding: 16px 20px 14px;
  border-bottom: 1px solid var(--line);
  background: color-mix(in srgb, var(--accent) 6%, transparent);
}

.card-tag {
  display: inline-block;
  padding: 2px 8px;
  font-size: 9px;
  letter-spacing: 0.1em;
  color: var(--accent);
  border: 1px solid color-mix(in srgb, var(--accent) 50%, transparent);
  border-radius: 2px;
  background: color-mix(in srgb, var(--accent) 10%, transparent);
}

.card-title {
  margin: 8px 0 4px;
  font-size: 23px;
  font-weight: 700;
  line-height: 1.1;
  color: #fff;
  text-shadow: 0 0 14px color-mix(in srgb, var(--accent) 40%, transparent);
}

.card-id {
  font-size: 9px;
  letter-spacing: 0.08em;
  color: var(--text-dim);
}

.card-close {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  font-size: 13px;
  color: var(--text-secondary);
  background: transparent;
  border: 1px solid var(--line-strong);
  border-radius: 3px;
  transition: all 0.2s;
}

.card-close:hover {
  color: #fff;
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 15%, transparent);
}

.card-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px;
}

.protocol-box {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 9px 12px;
  margin-bottom: 18px;
  border: 1px solid var(--line);
  border-left: 3px solid var(--accent);
  background: rgba(0, 0, 0, 0.25);
}

.protocol-label { font-size: 9px; color: var(--text-dim); }
.protocol-value { font-size: 11px; color: var(--accent); font-weight: 500; }

.card-section { margin-bottom: 20px; }

.section-label {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 10px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: #fff;
}

.section-label .hash { color: var(--accent); font-weight: 700; }

.resp-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.resp-list li {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--text-secondary);
  text-shadow: 0 0 8px rgba(219, 230, 255, 0.18);
}

.bullet { flex-shrink: 0; font-size: 9px; color: var(--accent); padding-top: 2px; }

.detail-list { display: flex; flex-direction: column; gap: 7px; }

.detail-card {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 11px;
  font-size: 11px;
  line-height: 1.55;
  color: var(--text-secondary);
  text-shadow: 0 0 8px rgba(219, 230, 255, 0.16);
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--line);
  border-radius: 3px;
}

.detail-idx { color: var(--accent); font-size: 9px; flex-shrink: 0; padding-top: 2px; }

.voice-text {
  font-size: 12px;
  line-height: 1.7;
  color: var(--text-secondary);
  text-shadow: 0 0 8px rgba(219, 230, 255, 0.18);
  padding: 11px 13px;
  background: rgba(0, 229, 255, 0.04);
  border-left: 2px solid var(--accent);
}

.speak-btn {
  margin-top: 10px;
  padding: 6px 14px;
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--bg-abyss);
  background: var(--accent);
  border: 0;
  clip-path: polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px);
  transition: filter 0.2s;
}

.speak-btn:hover { filter: brightness(1.2); }

.card-footer {
  flex-shrink: 0;
  padding: 9px 20px;
  font-size: 8px;
  color: var(--text-dim);
  border-top: 1px solid var(--line);
}

/* 卡片进出动画 */
.card-enter-active, .card-leave-active { transition: opacity 0.22s ease, transform 0.22s ease; }
.card-enter-from, .card-leave-to { opacity: 0; transform: scale(0.96); }

@media (max-width: 640px) {
  .module-card { width: calc(100% - 24px); }
  .back-label { display: none; }
  .sandbox-tip { font-size: 9px; white-space: normal; text-align: center; width: 82%; }
}
</style>
