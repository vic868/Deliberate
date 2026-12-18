<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { allTechItems } from '../data/knowledge'

/**
 * 通用 3D 沙盘视图
 * ------------------------------------------------------------------
 * 14 个知识主题共用本组件。根据当前路由 name（= 菜单 id）加载
 * 由 Vite 插件注入对应场景的 /{id}-sandbox.html。
 * 新增主题只需在 sceneIds.ts + sceneRegistry.ts 注册，无需新建视图文件。
 */
const route = useRoute()
const sceneId = computed(() => String(route.name || ''))
const src = computed(() => `${import.meta.env.BASE_URL}${sceneId.value}-sandbox.html`)
const meta = computed(() => allTechItems.find((i) => i.id === sceneId.value))
const title = computed(() => meta.value?.name || sceneId.value)
const color = computed(() => meta.value?.color || '#38bdf8')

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
      :title="`${title} 3D 交互沙盘`"
      allow="autoplay; fullscreen"
      @load="loaded = true"
    ></iframe>

    <div v-if="!loaded" class="sandbox-loading mono">
      <div class="loader-ring" :style="{ borderTopColor: color }"></div>
      <div class="loader-text">DISSECTING {{ sceneId.toUpperCase() }} SYSTEM...</div>
    </div>

    <RouterLink to="/" class="back-btn mono" title="返回知识库首页">
      <span class="back-ico">◀</span>
      <span class="back-label">知识库</span>
    </RouterLink>

    <transition name="tip">
      <div v-if="showTip && loaded" class="sandbox-tip mono" @click="hideTip">
        <span class="tip-dot" :style="{ background: color, boxShadow: `0 0 8px ${color}` }"></span>
        {{ title }} · 顶部切换场景 · 点击 3D 组件看它在系统中的位置 · 左键旋转 · 滚轮缩放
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
  border-radius: 50%;
  animation: spin 0.9s linear infinite;
  box-shadow: 0 0 18px rgba(56, 189, 248, 0.35);
}
.loader-text { font-size: 11px; letter-spacing: 0.16em; color: #7dd3fc; }
@keyframes spin { to { transform: rotate(360deg); } }
.back-btn {
  position: absolute;
  top: 16px;
  left: 16px;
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
  max-width: 72vw;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tip-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
  animation: pulse 2s ease-in-out infinite;
}
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
.tip-enter-active, .tip-leave-active { transition: opacity 0.4s ease, transform 0.4s ease; }
.tip-enter-from, .tip-leave-to { opacity: 0; transform: translate(-50%, -8px); }
@media (max-width: 860px) { .back-label { display: none; } .sandbox-tip { display: none; } }
</style>
