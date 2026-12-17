<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { RouterLink } from 'vue-router'

/**
 * K8s 3D 沙盘：iframe 全屏嵌入原始 kubernetes_3d.html。
 * 原页面包含 Three.js 3D 拓扑、数据流播放、中文语音讲解、组件详情与 8 题测验，
 * 通过 iframe 完整保留其全部内容与交互效果。
 */
const src = `${import.meta.env.BASE_URL}k8s-sandbox.html`
const loaded = ref(false)
const showTip = ref(true)
let tipTimer: number | undefined

onMounted(() => {
  tipTimer = window.setTimeout(() => (showTip.value = false), 4500)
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
      <div v-if="showTip && loaded" class="sandbox-tip mono">
        <span class="tip-dot"></span>
        左键旋转 · 滚轮缩放 · 点击组件查看详情 · 顶部切换 5 大场景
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

@keyframes ring-spin {
  to { transform: rotate(360deg); }
}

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

@media (max-width: 640px) {
  .back-label { display: none; }
  .sandbox-tip { font-size: 9px; white-space: normal; text-align: center; width: 82%; }
}
</style>
