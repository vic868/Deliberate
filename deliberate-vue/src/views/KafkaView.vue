<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { RouterLink } from 'vue-router'

/**
 * Kafka 3D 知识沙盘：iframe 全屏嵌入通用 3D 引擎（3d (1).html）。
 * 引擎由 Vite 插件注入 Kafka 场景并设为默认主题，
 * 完整保留 Three.js 3D 拓扑、数据流播放、中文语音讲解、组件详情、速查表与测验。
 */
const src = `${import.meta.env.BASE_URL}kafka-sandbox.html`
const loaded = ref(false)
const showTip = ref(true)
let tipTimer: number | undefined

function hideTip() {
  showTip.value = false
}

onMounted(() => {
  tipTimer = window.setTimeout(hideTip, 7000)
})

onUnmounted(() => {
  if (tipTimer) window.clearTimeout(tipTimer)
})
</script>

<template>
  <div class="sandbox">
    <iframe
      :src="src"
      class="sandbox-frame"
      :class="{ loaded }"
      title="Kafka 3D 架构与消息数据流交互沙盘"
      allow="autoplay; fullscreen"
      @load="loaded = true"
    ></iframe>

    <!-- 加载遮罩 -->
    <div v-if="!loaded" class="sandbox-loading mono">
      <div class="loader-ring"></div>
      <div class="loader-text">INITIALIZING KAFKA 3D SANDBOX...</div>
    </div>

    <!-- 返回知识库：紧邻左上角 MENU 按钮右侧 -->
    <RouterLink to="/" class="back-btn mono" title="返回知识库首页">
      <span class="back-ico">◀</span>
      <span class="back-label">知识库</span>
    </RouterLink>

    <!-- 首次进入提示 -->
    <transition name="tip">
      <div v-if="showTip && loaded" class="sandbox-tip mono" @click="hideTip">
        <span class="tip-dot"></span>
        顶部切换 Kafka 主题 / 三大数据流场景 · 点击 3D 组件看详情 · 左键旋转 · 滚轮缩放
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
  background: radial-gradient(circle at 50% 42%, #101b33 0%, #070b14 100%);
}

.sandbox-frame {
  position: absolute;
  inset: 0;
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
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  background: #070b14;
}
.loader-ring {
  width: 48px;
  height: 48px;
  border: 2px solid rgba(56, 189, 248, 0.18);
  border-top-color: #38bdf8;
  border-radius: 50%;
  animation: spin 0.9s linear infinite;
  box-shadow: 0 0 18px rgba(56, 189, 248, 0.35);
}
.loader-text {
  font-size: 11px;
  letter-spacing: 0.16em;
  color: #7dd3fc;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* 返回按钮：紧邻左上角 MENU 按钮右侧，避免重叠 */
.back-btn {
  position: absolute;
  top: 16px;
  left: 116px;
  z-index: 10;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 14px;
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--neon-cyan);
  background: rgba(8, 11, 24, 0.9);
  border: 1px solid var(--line-strong);
  border-radius: 4px;
  backdrop-filter: blur(8px);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.5);
  text-decoration: none;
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
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 9px 16px;
  font-size: 11px;
  color: #bae6fd;
  background: rgba(8, 11, 24, 0.88);
  border: 1px solid rgba(56, 189, 248, 0.35);
  border-radius: 6px;
  backdrop-filter: blur(8px);
  cursor: pointer;
  white-space: nowrap;
}
.tip-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #38bdf8;
  box-shadow: 0 0 8px #38bdf8;
  animation: pulse 2s ease-in-out infinite;
}
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}

.tip-enter-active, .tip-leave-active { transition: opacity 0.4s ease, transform 0.4s ease; }
.tip-enter-from, .tip-leave-to { opacity: 0; transform: translate(-50%, -8px); }

@media (max-width: 860px) {
  .back-label { display: none; }
  .sandbox-tip { display: none; }
}
</style>
