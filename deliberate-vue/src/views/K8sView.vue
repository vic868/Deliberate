<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { RouterLink } from 'vue-router'

/**
 * K8s 3D 沙盘：iframe 全屏嵌入原始 kubernetes_3d.html。
 * 原页面包含 Three.js 3D 拓扑、数据流播放、中文语音讲解、组件详情与测验，
 * 通过 iframe 完整保留其全部内容与交互效果。
 *
 * 新增：点击 3D 组件时，沙盘通过 postMessage 把节点数据发来，
 * 这里弹出独立的「模块介绍」弹窗。内容来自沙盘 NODES_DATA，
 * 其原始出处为快猫星云 Flashcat《10 张图，说透 Kubernetes 架构和数据流》。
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
let tipTimer: number | undefined

function onMessage(event: MessageEvent) {
  const data = event.data
  if (data && data.__k8sKb === true && data.type === 'K8S_NODE_SELECT' && data.node) {
    activeNode.value = data.node as K8sNode
    speaking.value = false
  }
}

function closeModal() {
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
  if (e.key === 'Escape' && activeNode.value) closeModal()
}

onMounted(() => {
  tipTimer = window.setTimeout(() => (showTip.value = false), 4500)
  window.addEventListener('message', onMessage)
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  if (tipTimer) window.clearTimeout(tipTimer)
  window.removeEventListener('message', onMessage)
  window.removeEventListener('keydown', onKeydown)
  window.speechSynthesis?.cancel()
})
</script>

<template>
  <div class="sandbox">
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

    <!-- ===== 组件介绍弹窗 ===== -->
    <transition name="modal">
      <div v-if="activeNode" class="modal-backdrop" @click.self="closeModal">
        <div class="module-modal" :style="{ '--accent': activeNode.color || '#00e5ff' }">
          <div class="modal-topline"></div>

          <header class="modal-head">
            <div class="modal-head-left">
              <span class="modal-tag mono">{{ activeNode.layer }}</span>
              <h2 class="modal-title">{{ activeNode.name }}</h2>
              <span class="modal-id mono">MODULE_ID :: {{ activeNode.id }}</span>
            </div>
            <button class="modal-close" aria-label="关闭" @click="closeModal">✕</button>
          </header>

          <div class="modal-body">
            <div v-if="activeNode.protocol" class="protocol-box">
              <span class="protocol-label mono">// 通信协议与接口</span>
              <span class="protocol-value mono">{{ activeNode.protocol }}</span>
            </div>

            <section v-if="activeNode.resp?.length" class="modal-section">
              <h3 class="section-label mono"><span class="hash">#</span> 核心职责</h3>
              <ul class="resp-list">
                <li v-for="(r, i) in activeNode.resp" :key="i">
                  <span class="bullet mono">{{ String(i + 1).padStart(2, '0') }}</span>
                  <span>{{ r }}</span>
                </li>
              </ul>
            </section>

            <section v-if="activeNode.details?.length" class="modal-section">
              <h3 class="section-label mono"><span class="hash">#</span> 关键参数与底层细节</h3>
              <div class="detail-grid">
                <div v-for="(d, i) in activeNode.details" :key="i" class="detail-card">
                  <span class="detail-idx mono">{{ String(i + 1).padStart(2, '0') }}</span>
                  <span>{{ d }}</span>
                </div>
              </div>
            </section>

            <section v-if="activeNode.voice" class="modal-section voice-section">
              <h3 class="section-label mono"><span class="hash">#</span> 语音讲解</h3>
              <p class="voice-text">{{ activeNode.voice }}</p>
              <button class="speak-btn mono" @click="toggleSpeak">
                <span>{{ speaking ? '■ 停止播放' : '▶ 播放讲解' }}</span>
              </button>
            </section>
          </div>

          <footer class="modal-footer mono">
            <span class="source">来源：《10 张图说透 Kubernetes 架构和数据流》· 快猫星云 Flashcat</span>
            <span class="hint">ESC 关闭</span>
          </footer>
        </div>
      </div>
    </transition>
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

/* 返回按钮 */
.back-btn {
  position: absolute;
  top: 14px;
  left: 14px;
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

.tip-enter-active,
.tip-leave-active { transition: opacity 0.4s, transform 0.4s; }
.tip-enter-from,
.tip-leave-to { opacity: 0; transform: translate(-50%, 10px); }

/* ===== 模块介绍弹窗 ===== */
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(3, 5, 12, 0.72);
  backdrop-filter: blur(6px);
}

.module-modal {
  position: relative;
  width: min(680px, 100%);
  max-height: min(86vh, 780px);
  display: flex;
  flex-direction: column;
  color: var(--text-primary);
  background: linear-gradient(160deg, rgba(14, 20, 40, 0.98), rgba(8, 11, 24, 0.98));
  border: 1px solid color-mix(in srgb, var(--accent) 55%, transparent);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.7), 0 0 40px color-mix(in srgb, var(--accent) 18%, transparent);
  clip-path: polygon(0 0, calc(100% - 22px) 0, 100% 22px, 100% 100%, 22px 100%, 0 calc(100% - 22px));
  overflow: hidden;
}

.modal-topline {
  height: 3px;
  flex-shrink: 0;
  background: linear-gradient(90deg, var(--accent), transparent 80%);
  box-shadow: 0 0 14px var(--accent);
}

.modal-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 22px 26px 18px;
  border-bottom: 1px solid var(--line);
  background: color-mix(in srgb, var(--accent) 6%, transparent);
}

.modal-tag {
  display: inline-block;
  padding: 3px 10px;
  font-size: 10px;
  letter-spacing: 0.12em;
  color: var(--accent);
  border: 1px solid color-mix(in srgb, var(--accent) 50%, transparent);
  border-radius: 2px;
  background: color-mix(in srgb, var(--accent) 10%, transparent);
}

.modal-title {
  margin: 10px 0 6px;
  font-size: 30px;
  font-weight: 700;
  line-height: 1.1;
  color: #fff;
  text-shadow: 0 0 18px color-mix(in srgb, var(--accent) 45%, transparent);
}

.modal-id {
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--text-dim);
}

.modal-close {
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  font-size: 15px;
  color: var(--text-secondary);
  background: transparent;
  border: 1px solid var(--line-strong);
  border-radius: 4px;
  transition: all 0.2s;
}

.modal-close:hover {
  color: #fff;
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 15%, transparent);
}

.modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 22px 26px;
}

.protocol-box {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  padding: 12px 16px;
  margin-bottom: 24px;
  border: 1px solid var(--line);
  border-left: 3px solid var(--accent);
  background: rgba(0, 0, 0, 0.25);
}

.protocol-label { font-size: 10px; color: var(--text-dim); letter-spacing: 0.08em; }
.protocol-value { font-size: 12px; color: var(--accent); font-weight: 500; }

.modal-section { margin-bottom: 26px; }

.section-label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: #fff;
}

.section-label .hash { color: var(--accent); font-weight: 700; }

.resp-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.resp-list li {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--text-secondary);
}

.bullet {
  flex-shrink: 0;
  font-size: 10px;
  color: var(--accent);
  padding-top: 3px;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 10px;
}

.detail-card {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--text-secondary);
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--line);
  border-radius: 3px;
}

.detail-idx { color: var(--accent); font-size: 10px; flex-shrink: 0; padding-top: 2px; }

.voice-text {
  font-size: 13px;
  line-height: 1.8;
  color: var(--text-secondary);
  padding: 14px 16px;
  background: rgba(0, 229, 255, 0.04);
  border-left: 2px solid var(--accent);
}

.speak-btn {
  margin-top: 12px;
  padding: 8px 18px;
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--bg-abyss);
  background: var(--accent);
  border: 0;
  clip-path: polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px);
  transition: filter 0.2s;
}

.speak-btn:hover { filter: brightness(1.2); }

.modal-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 26px;
  font-size: 9px;
  color: var(--text-dim);
  border-top: 1px solid var(--line);
}

.source { letter-spacing: 0.02em; }
.hint { color: var(--accent); white-space: nowrap; }

/* 弹窗动画 */
.modal-enter-active, .modal-leave-active { transition: opacity 0.25s; }
.modal-enter-active .module-modal, .modal-leave-active .module-modal { transition: transform 0.25s; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
.modal-enter-from .module-modal, .modal-leave-to .module-modal { transform: scale(0.94) translateY(12px); }

@media (max-width: 640px) {
  .modal-head, .modal-body { padding-left: 18px; padding-right: 18px; }
  .modal-title { font-size: 24px; }
  .back-label { display: none; }
  .sandbox-tip { font-size: 9px; white-space: normal; text-align: center; width: 82%; }
  .modal-footer { flex-direction: column; align-items: flex-start; }
}
</style>
