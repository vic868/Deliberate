<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { menuGroups, stats } from './data/knowledge'

const route = useRoute()
const sidebarCollapsed = ref(false)
/** 沙盘沉浸模式下的抽屉菜单开关（右上角「菜单」按钮呼出） */
const sandboxNavOpen = ref(false)
const clock = ref('')
let timer: number | undefined

/** 各菜单分组的展开状态，默认全部展开 */
const openGroups = ref<Record<string, boolean>>(
  Object.fromEntries(menuGroups.map((g) => [g.en, true])),
)

function toggleGroup(en: string) {
  openGroups.value[en] = !openGroups.value[en]
}

/** 沙盘页（K8s iframe 版 / K8s Vue 组件版 / Kafka 版）：主内容区铺满，无内边距 */
const isSandbox = computed(
  () => route.name === 'k8s' || route.name === 'k8s-3d' || route.name === 'kafka',
)

/** 切换沙盘抽屉菜单；点击菜单项导航后自动收起 */
function toggleSandboxNav() {
  sandboxNavOpen.value = !sandboxNavOpen.value
}
function closeSandboxNav() {
  sandboxNavOpen.value = false
}
// 路由变化（含点击菜单项跳转）时收起抽屉，避免菜单残留遮挡
watch(() => route.fullPath, closeSandboxNav)

function updateClock() {
  const now = new Date()
  clock.value = now.toLocaleTimeString('zh-CN', { hour12: false })
}

onMounted(() => {
  updateClock()
  timer = window.setInterval(updateClock, 1000)
})

onUnmounted(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<template>
  <div class="cyber-shell" :class="{ 'sandbox-mode': isSandbox }">
    <!-- 背景装饰层 -->
    <div class="bg-grid" aria-hidden="true"></div>
    <div class="bg-glow" aria-hidden="true"></div>
    <div class="scanline" aria-hidden="true"></div>

    <!-- 顶部状态栏 -->
    <header class="topbar">
      <div class="topbar-left">
        <button
          class="hamburger"
          :aria-label="sidebarCollapsed ? '展开菜单' : '收起菜单'"
          @click="sidebarCollapsed = !sidebarCollapsed"
        >
          <span></span><span></span><span></span>
        </button>
        <RouterLink to="/" class="brand">
          <span class="brand-mark">◈</span>
          <span class="brand-name glitch" data-text="DELIBERATE">DELIBERATE</span>
          <span class="brand-sub">// KNOWLEDGE_BASE</span>
        </RouterLink>
      </div>

      <div class="topbar-center">
        <span class="status-chip"><i class="dot"></i> SYSTEM ONLINE</span>
        <span class="status-chip dim">NODES {{ stats.categories }}</span>
        <span class="status-chip dim">NOTES {{ stats.totalNotes }}</span>
      </div>

      <div class="topbar-right mono">
        <span class="coord">SYS://LOCAL</span>
        <span class="clock">{{ clock }}</span>
      </div>
    </header>

    <!-- 沙盘模式：呼出菜单的悬浮按钮（顶栏被隐藏时的唯一入口） -->
    <button
      v-if="isSandbox"
      class="sandbox-nav-trigger mono"
      :class="{ open: sandboxNavOpen }"
      :aria-label="sandboxNavOpen ? '收起菜单' : '展开菜单'"
      @click="toggleSandboxNav"
    >
      <span class="snt-bars"><i></i><i></i><i></i></span>
      <span class="snt-label">{{ sandboxNavOpen ? 'CLOSE' : 'MENU' }}</span>
    </button>

    <!-- 沙盘抽屉遮罩：点击关闭 -->
    <div
      v-if="isSandbox && sandboxNavOpen"
      class="sandbox-nav-backdrop"
      @click="closeSandboxNav"
    ></div>

    <!-- 侧边栏 -->
    <aside
      class="sidebar"
      :class="{ collapsed: sidebarCollapsed, 'sandbox-drawer': isSandbox, 'drawer-open': sandboxNavOpen }"
    >
      <nav class="nav-scroll">
        <RouterLink to="/" class="nav-overview" :class="{ active: route.name === 'home' }" @click="closeSandboxNav">
          <span class="nav-ico">⌂</span>
          <span class="nav-text">知识库总览</span>
          <span class="nav-count mono">00</span>
        </RouterLink>

        <div v-for="group in menuGroups" :key="group.en" class="nav-group">
          <button
            class="group-title"
            :class="{ folded: !openGroups[group.en] }"
            :aria-expanded="openGroups[group.en]"
            @click="toggleGroup(group.en)"
          >
            <span class="group-ico">{{ group.icon }}</span>
            <span>{{ group.label }}</span>
            <span class="group-en mono">{{ group.en }}</span>
            <span class="group-chevron mono">{{ openGroups[group.en] ? '▾' : '▸' }}</span>
          </button>
          <transition name="fold">
            <div v-show="openGroups[group.en]" class="group-items">
              <RouterLink
                v-for="item in group.items"
                :key="item.id"
                :to="item.path"
                class="nav-item"
                :class="{ active: route.name === item.id }"
                :style="{ '--item-color': item.color }"
                @click="closeSandboxNav"
              >
                <span class="nav-ico">{{ item.icon }}</span>
                <span class="item-main">
                  <span class="item-name">{{ item.name }}</span>
                  <span class="item-en mono">{{ item.en }}</span>
                </span>
                <span class="nav-count mono">{{ item.count }}</span>
              </RouterLink>
            </div>
          </transition>
        </div>
      </nav>

      <div class="sidebar-footer mono">
        <div><span class="dot"></span> CONNECTED</div>
        <div class="dim">v1.0.0 // DELIBERATE</div>
      </div>
    </aside>

    <!-- 主内容区 -->
    <main class="content" :class="{ sandbox: isSandbox, 'sidebar-closed': sidebarCollapsed }">
      <RouterView v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </RouterView>
    </main>
  </div>
</template>

<style scoped>
.cyber-shell {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: radial-gradient(ellipse at 70% -10%, #16123a 0%, transparent 55%),
    radial-gradient(ellipse at 0% 100%, #06202b 0%, transparent 50%),
    var(--bg-abyss);
}

/* ---------- 背景装饰 ---------- */
.bg-grid {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background-image: linear-gradient(var(--line) 1px, transparent 1px),
    linear-gradient(90deg, var(--line) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: radial-gradient(ellipse at center, #000 30%, transparent 85%);
  -webkit-mask-image: radial-gradient(ellipse at center, #000 30%, transparent 85%);
  opacity: 0.5;
}

.bg-glow {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background: radial-gradient(circle at 62% 45%, rgba(168, 85, 247, 0.1), transparent 42%),
    radial-gradient(circle at 30% 70%, rgba(0, 229, 255, 0.08), transparent 45%);
  animation: pulse-glow 8s ease-in-out infinite;
}

.scanline {
  position: fixed;
  left: 0;
  right: 0;
  height: 120px;
  pointer-events: none;
  z-index: 50;
  background: linear-gradient(180deg, transparent, rgba(0, 229, 255, 0.045), transparent);
  animation: scanline-move 9s linear infinite;
}

/* ---------- 顶部栏 ---------- */
.topbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: var(--header-h);
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 22px;
  background: linear-gradient(180deg, rgba(8, 10, 22, 0.96), rgba(8, 10, 22, 0.72));
  border-bottom: 1px solid var(--line-strong);
  backdrop-filter: blur(12px);
}

.topbar::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  width: 34%;
  height: 1px;
  background: linear-gradient(90deg, var(--neon-cyan), transparent);
  box-shadow: 0 0 10px var(--neon-cyan);
}

.topbar-left,
.topbar-right,
.topbar-center {
  display: flex;
  align-items: center;
}

.hamburger {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 30px;
  margin-right: 16px;
  padding: 6px 4px;
  background: transparent;
  border: 1px solid var(--line);
  border-radius: 4px;
  transition: border-color 0.2s;
}

.hamburger:hover {
  border-color: var(--neon-cyan);
}

.hamburger span {
  display: block;
  height: 2px;
  background: var(--neon-cyan);
  box-shadow: 0 0 6px rgba(0, 229, 255, 0.6);
}

.hamburger span:nth-child(2) { width: 70%; }
.hamburger span:nth-child(3) { width: 85%; }

.brand {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.brand-mark {
  font-size: 22px;
  color: var(--neon-cyan);
  text-shadow: 0 0 12px rgba(0, 229, 255, 0.8);
  animation: pulse-glow 3s ease-in-out infinite;
}

.brand-name {
  position: relative;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #fff;
}

.brand-sub {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.15em;
  color: var(--neon-magenta);
}

/* Glitch 标题 */
.glitch::before,
.glitch::after {
  content: attr(data-text);
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  overflow: hidden;
  opacity: 0.8;
}

.glitch::before {
  color: var(--neon-cyan);
  animation: glitch-a 3s infinite linear alternate-reverse;
}

.glitch::after {
  color: var(--neon-magenta);
  animation: glitch-b 2.6s infinite linear alternate-reverse;
}

@keyframes glitch-a {
  0%, 92% { clip-path: inset(0 0 100% 0); transform: translate(0); }
  94% { clip-path: inset(10% 0 60% 0); transform: translate(-2px, -1px); }
  96% { clip-path: inset(40% 0 30% 0); transform: translate(2px, 1px); }
  100% { clip-path: inset(0 0 100% 0); transform: translate(0); }
}

@keyframes glitch-b {
  0%, 90% { clip-path: inset(0 0 100% 0); transform: translate(0); }
  92% { clip-path: inset(60% 0 10% 0); transform: translate(2px, 1px); }
  95% { clip-path: inset(25% 0 50% 0); transform: translate(-2px, -1px); }
  100% { clip-path: inset(0 0 100% 0); transform: translate(0); }
}

.topbar-center {
  gap: 10px;
}

.status-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 12px;
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--neon-cyan);
  border: 1px solid var(--line-strong);
  border-radius: 3px;
  background: rgba(0, 229, 255, 0.06);
  clip-path: polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px);
}

.status-chip.dim {
  color: var(--text-dim);
  border-color: rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.02);
}

.dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #39ff14;
  box-shadow: 0 0 8px #39ff14;
  animation: pulse-glow 2s ease-in-out infinite;
}

.topbar-right {
  gap: 16px;
  font-size: 11px;
}

.coord { color: var(--text-dim); }
.clock { color: var(--neon-cyan); font-size: 13px; min-width: 74px; text-align: right; }

/* ---------- 侧边栏 ---------- */
.sidebar {
  position: fixed;
  top: var(--header-h);
  left: 0;
  bottom: 0;
  width: var(--sidebar-w);
  z-index: 30;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, rgba(10, 13, 28, 0.92), rgba(7, 9, 20, 0.96));
  border-right: 1px solid var(--line);
  backdrop-filter: blur(10px);
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.sidebar.collapsed {
  transform: translateX(calc(-1 * var(--sidebar-w) + 14px));
}

.nav-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 16px 12px 24px;
}

/* 侧边栏边缘装饰 */
.sidebar::after {
  content: '';
  position: absolute;
  top: 0;
  right: -1px;
  width: 1px;
  height: 120px;
  background: linear-gradient(var(--neon-cyan), transparent);
  box-shadow: 0 0 10px var(--neon-cyan);
}

.nav-overview,
.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 12px;
  color: var(--text-secondary);
  border: 1px solid transparent;
  border-radius: 4px;
  transition: all 0.2s;
}

.nav-overview {
  margin-bottom: 10px;
  color: var(--neon-cyan);
  border-color: var(--line);
  background: rgba(0, 229, 255, 0.04);
}

.nav-group { margin-bottom: 16px; }

.group-title {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 4px 10px 8px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--text-primary);
  text-transform: uppercase;
  text-align: left;
  background: transparent;
  border: 0;
  border-left: 2px solid transparent;
  border-radius: 2px;
  transition: color 0.2s, border-color 0.2s, background 0.2s;
}

.group-title:hover {
  color: var(--neon-cyan);
  border-left-color: var(--neon-cyan);
  background: rgba(0, 229, 255, 0.05);
}

.group-title.folded {
  color: var(--text-dim);
}

.group-ico {
  color: var(--neon-purple);
  font-size: 14px;
  transition: transform 0.2s;
}

.group-title.folded .group-ico {
  transform: rotate(-90deg);
}

.group-en {
  margin-left: auto;
  font-size: 8px;
  color: var(--text-dim);
  letter-spacing: 0.05em;
}

.group-chevron {
  font-size: 11px;
  color: var(--neon-cyan);
  width: 12px;
  text-align: center;
}

/* 分组折叠动画 */
.fold-enter-active,
.fold-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
  transform-origin: top;
}

.fold-enter-from,
.fold-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.nav-item {
  margin-bottom: 3px;
  padding-left: 16px;
}

.nav-ico {
  width: 22px;
  font-size: 16px;
  text-align: center;
  flex-shrink: 0;
  transition: transform 0.2s;
}

.item-main {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
  overflow: hidden;
}

.item-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
}

.item-en {
  font-size: 8px;
  letter-spacing: 0.08em;
  color: var(--text-dim);
}

.nav-count {
  margin-left: auto;
  font-size: 10px;
  padding: 2px 6px;
  color: var(--text-dim);
  background: rgba(255, 255, 255, 0.04);
  border-radius: 3px;
}

.nav-overview.active,
.nav-item.active {
  border-color: color-mix(in srgb, var(--item-color, var(--neon-cyan)) 50%, transparent);
  background: linear-gradient(90deg, color-mix(in srgb, var(--item-color, var(--neon-cyan)) 16%, transparent), transparent);
}

.nav-item.active {
  --item-color: var(--neon-cyan);
}

.nav-item:not(.active):hover,
.nav-overview:not(.active):hover {
  background: rgba(255, 255, 255, 0.05);
  border-color: var(--line);
  transform: translateX(3px);
}

.nav-item:hover .nav-ico,
.nav-item.active .nav-ico {
  transform: scale(1.2);
}

.nav-overview.active .nav-ico,
.nav-item.active .nav-ico {
  filter: drop-shadow(0 0 6px currentColor);
}

.nav-item.active::before {
  content: '';
  position: absolute;
  left: -12px;
  top: 20%;
  bottom: 20%;
  width: 3px;
  border-radius: 2px;
  background: var(--item-color);
  box-shadow: 0 0 10px var(--item-color);
}

.nav-overview.active {
  --item-color: var(--neon-cyan);
}

.sidebar-footer {
  padding: 14px 20px;
  border-top: 1px solid var(--line);
  font-size: 10px;
  color: var(--neon-cyan);
  letter-spacing: 0.08em;
}

.sidebar-footer .dim { color: var(--text-dim); margin-top: 4px; }

/* ---------- 主内容 ---------- */
.content {
  position: fixed;
  top: var(--header-h);
  left: var(--sidebar-w);
  right: 0;
  bottom: 0;
  z-index: 10;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 34px 40px 60px;
  transition: left 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.content.sidebar-closed {
  left: 14px;
}

/* ===== K8s 沙盘：全屏沉浸模式（1:1 还原原始 3D 页面） ===== */
/* 进入沙盘时隐藏顶栏与装饰层，让 3D 主体独占整个视口。
   侧栏不再彻底删除，而是变成可用右上角按钮呼出的抽屉。 */
.sandbox-mode .topbar,
.sandbox-mode .bg-grid,
.sandbox-mode .bg-glow,
.sandbox-mode .scanline {
  display: none;
}

.cyber-shell.sandbox-mode .content,
.content.sandbox {
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 0;
  overflow: hidden;
  z-index: 100;
}

/* 沙盘模式下的侧边栏抽屉：默认完全移出屏幕，点击「MENU」滑入 */
.sandbox-mode .sidebar.sandbox-drawer {
  top: 0;
  z-index: 320;
  transform: translateX(-100%);
  box-shadow: 6px 0 40px rgba(0, 0, 0, 0.6);
}
.sandbox-mode .sidebar.sandbox-drawer.drawer-open {
  transform: translateX(0);
}

/* 抽屉遮罩：盖住 3D 主体但允许点击关闭 */
.sandbox-nav-backdrop {
  position: fixed;
  inset: 0;
  z-index: 310;
  background: rgba(4, 7, 18, 0.55);
  backdrop-filter: blur(2px);
}

/* 右上角「MENU」呼出按钮：沙盘模式下常驻，层级高于 3D 主体 */
.sandbox-nav-trigger {
  position: fixed;
  top: 16px;
  left: 16px;
  z-index: 330;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 9px 14px;
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--neon-cyan);
  background: linear-gradient(135deg, rgba(0, 229, 255, 0.12), rgba(8, 11, 24, 0.92));
  border: 1px solid var(--neon-cyan);
  border-radius: 4px;
  cursor: pointer;
  box-shadow: 0 0 14px rgba(0, 229, 255, 0.25), inset 0 0 10px rgba(0, 229, 255, 0.08);
  transition: color 0.2s, background 0.2s, box-shadow 0.2s;
}
.sandbox-nav-trigger:hover {
  color: #fff;
  box-shadow: 0 0 22px rgba(0, 229, 255, 0.5), inset 0 0 12px rgba(0, 229, 255, 0.16);
}
.sandbox-nav-trigger.open {
  color: var(--neon-magenta);
  border-color: var(--neon-magenta);
  background: rgba(20, 8, 24, 0.94);
}
.snt-bars {
  display: flex;
  flex-direction: column;
  gap: 3px;
  width: 15px;
}
.snt-bars i {
  display: block;
  height: 2px;
  background: currentColor;
  box-shadow: 0 0 6px currentColor;
}
.snt-bars i:nth-child(2) { width: 70%; }
.snt-bars i:nth-child(3) { width: 85%; }

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.fade-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (max-width: 860px) {
  .topbar-center { display: none; }
  .content { padding: 24px 18px 50px; }
  .brand-sub { display: none; }
}
</style>
