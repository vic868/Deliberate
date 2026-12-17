<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { RouterLink } from 'vue-router'
import { menuGroups, allTechItems, stats } from '../data/knowledge'

const now = ref('')
let timer: number | undefined

onMounted(() => {
  const tick = () => {
    now.value = new Date().toLocaleString('zh-CN', { hour12: false })
  }
  tick()
  timer = window.setInterval(tick, 1000)
})

onUnmounted(() => {
  if (timer) window.clearInterval(timer)
})

/** 鼠标跟随卡片倾斜（3D 视差） */
function onCardMove(e: MouseEvent) {
  const el = e.currentTarget as HTMLElement
  const rect = el.getBoundingClientRect()
  const px = (e.clientX - rect.left) / rect.width - 0.5
  const py = (e.clientY - rect.top) / rect.height - 0.5
  el.style.setProperty('--rx', `${-py * 14}deg`)
  el.style.setProperty('--ry', `${px * 14}deg`)
  el.style.setProperty('--mx', `${(px + 0.5) * 100}%`)
  el.style.setProperty('--my', `${(py + 0.5) * 100}%`)
}

function onCardLeave(e: MouseEvent) {
  const el = e.currentTarget as HTMLElement
  el.style.setProperty('--rx', '0deg')
  el.style.setProperty('--ry', '0deg')
}
</script>

<template>
  <div class="home">
    <!-- HERO -->
    <section class="hero">
      <div class="hero-corner tl"></div>
      <div class="hero-corner br"></div>

      <div class="hero-copy">
        <div class="eyebrow mono">
          <span class="blink">▌</span> SYSTEM://DELIBERATE/KNOWLEDGE_BASE
        </div>
        <h1 class="hero-title">
          <span class="line-1">探索</span>
          <span class="line-2 glitch" data-text="技术宇宙">技术宇宙</span>
        </h1>
        <p class="hero-desc">
          一个持续生长的工程师知识图谱。从底层原理到前沿 AI，
          <br />点击进入任意领域，开启你的探索旅程。
        </p>

        <div class="hero-stats">
          <div class="stat">
            <div class="stat-num mono">{{ stats.totalNotes }}</div>
            <div class="stat-label">技术笔记</div>
          </div>
          <div class="stat">
            <div class="stat-num mono">{{ stats.categories }}</div>
            <div class="stat-label">技术领域</div>
          </div>
          <div class="stat">
            <div class="stat-num mono">{{ stats.groups }}</div>
            <div class="stat-label">知识分组</div>
          </div>
        </div>

        <RouterLink to="/k8s" class="cta-btn">
          <span class="cta-ico">⎈</span>
          <span>进入 K8s 3D 沙盘</span>
          <span class="cta-arrow">→</span>
        </RouterLink>
      </div>

      <!-- 3D 核心装置 -->
      <div class="hero-art" aria-hidden="true">
        <div class="orbit orbit-1"></div>
        <div class="orbit orbit-2"></div>
        <div class="orbit orbit-3"></div>
        <div class="core">
          <div class="core-face front">KB</div>
          <div class="core-face back">◈</div>
          <div class="core-face right">DE</div>
          <div class="core-face left">AI</div>
          <div class="core-face top">⌘</div>
          <div class="core-face bottom">▤</div>
        </div>
        <div class="core-glow"></div>
      </div>
    </section>

    <!-- 技术领域矩阵 -->
    <section class="matrix">
      <div class="section-head">
        <div>
          <h2 class="section-title">// 技术领域矩阵</h2>
          <p class="section-sub mono">SELECT A DOMAIN TO INITIALIZE EXPLORATION</p>
        </div>
        <div class="section-line"></div>
        <div class="section-badge mono">{{ allTechItems.length }} MODULES</div>
      </div>

      <div
        v-for="group in menuGroups"
        :key="group.en"
        class="matrix-group"
      >
        <div class="group-heading">
          <span class="gh-icon">{{ group.icon }}</span>
          <span class="gh-label">{{ group.label }}</span>
          <span class="gh-en mono">{{ group.en }}</span>
          <span class="gh-rule"></span>
        </div>

        <div class="card-grid" style="--pcount: 4">
          <RouterLink
            v-for="(item, idx) in group.items"
            :key="item.id"
            :to="item.path"
            class="tech-card"
            :style="{ '--accent': item.color, '--delay': `${idx * 0.07}s` }"
            @mousemove="onCardMove"
            @mouseleave="onCardLeave"
          >
            <div class="card-3d">
              <div class="card-glare"></div>
              <div class="card-scan"></div>
              <div class="card-top">
                <span class="card-idx mono">0{{ idx + 1 }}</span>
                <span v-if="item.ready" class="card-badge mono">● LIVE</span>
                <span v-else class="card-badge dim mono">ARCHIVE</span>
              </div>
              <div class="card-icon-wrap">
                <div class="card-icon">{{ item.icon }}</div>
              </div>
              <div class="card-body">
                <div class="card-name">{{ item.name }}</div>
                <div class="card-en mono">{{ item.en }}</div>
                <div class="card-desc">{{ item.desc }}</div>
              </div>
              <div class="card-footer">
                <span class="card-count mono">{{ item.count }} NOTES</span>
                <span class="card-enter mono">ENTER →</span>
              </div>
              <span class="card-corner ct"></span>
              <span class="card-corner cb"></span>
            </div>
          </RouterLink>
        </div>
      </div>
    </section>

    <footer class="home-footer mono">
      <span>DELIBERATE KNOWLEDGE BASE // BUILD 2026.12</span>
      <span>{{ now }}</span>
    </footer>
  </div>
</template>

<style scoped>
.home {
  max-width: 1440px;
  margin: 0 auto;
  animation: home-in 0.6s ease;
}

@keyframes home-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* ---------- HERO ---------- */
.hero {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 330px;
  padding: 40px 46px;
  margin-bottom: 44px;
  border: 1px solid var(--line-strong);
  background: linear-gradient(120deg, rgba(0, 229, 255, 0.05), rgba(168, 85, 247, 0.06)),
    var(--bg-panel);
  clip-path: polygon(0 0, calc(100% - 28px) 0, 100% 28px, 100% 100%, 28px 100%, 0 calc(100% - 28px));
  overflow: hidden;
}

.hero::before {
  content: '';
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.02) 0 1px, transparent 1px 3px);
  pointer-events: none;
}

.hero-corner {
  position: absolute;
  width: 60px;
  height: 60px;
  pointer-events: none;
}

.hero-corner.tl {
  top: 10px; left: 10px;
  border-top: 2px solid var(--neon-cyan);
  border-left: 2px solid var(--neon-cyan);
}

.hero-corner.br {
  bottom: 10px; right: 10px;
  border-bottom: 2px solid var(--neon-magenta);
  border-right: 2px solid var(--neon-magenta);
}

.hero-copy { position: relative; z-index: 2; max-width: 620px; }

.eyebrow {
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--neon-cyan);
  margin-bottom: 16px;
}

.blink {
  color: var(--neon-magenta);
  animation: neon-flicker 1.2s infinite;
}

.hero-title {
  font-size: clamp(44px, 6vw, 74px);
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: 0.04em;
}

.hero-title .line-1 {
  display: block;
  color: #fff;
}

.hero-title .line-2 {
  position: relative;
  display: inline-block;
  color: var(--neon-cyan);
  text-shadow: 0 0 18px rgba(0, 229, 255, 0.55), 0 0 40px rgba(0, 229, 255, 0.3);
}

.hero-title .line-2::before,
.hero-title .line-2::after {
  content: attr(data-text);
  position: absolute;
  left: 0; top: 0;
  width: 100%;
}

.hero-title .line-2::before {
  color: var(--neon-magenta);
  animation: glitch-a 3.2s infinite linear alternate-reverse;
}

.hero-title .line-2::after {
  color: var(--neon-purple);
  animation: glitch-b 2.4s infinite linear alternate-reverse;
}

@keyframes glitch-a {
  0%, 90% { clip-path: inset(0 0 100% 0); transform: translate(0); }
  92% { clip-path: inset(12% 0 58% 0); transform: translate(-3px, -2px); }
  95% { clip-path: inset(45% 0 30% 0); transform: translate(3px, 2px); }
  100% { clip-path: inset(0 0 100% 0); transform: translate(0); }
}

@keyframes glitch-b {
  0%, 88% { clip-path: inset(0 0 100% 0); transform: translate(0); }
  90% { clip-path: inset(62% 0 8% 0); transform: translate(3px, 2px); }
  93% { clip-path: inset(28% 0 52% 0); transform: translate(-3px, -2px); }
  100% { clip-path: inset(0 0 100% 0); transform: translate(0); }
}

.hero-desc {
  margin-top: 20px;
  color: var(--text-secondary);
  font-size: 15px;
  line-height: 1.85;
}

.hero-stats {
  display: flex;
  gap: 38px;
  margin: 26px 0;
}

.stat { position: relative; padding-left: 16px; }
.stat::before {
  content: '';
  position: absolute;
  left: 0; top: 4px; bottom: 4px;
  width: 2px;
  background: var(--neon-cyan);
  box-shadow: 0 0 8px var(--neon-cyan);
}

.stat-num {
  font-size: 30px;
  font-weight: 700;
  color: #fff;
  line-height: 1;
}

.stat-label {
  font-size: 11px;
  color: var(--text-dim);
  letter-spacing: 0.14em;
  margin-top: 6px;
}

.cta-btn {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 12px 24px;
  font-weight: 600;
  letter-spacing: 0.05em;
  color: var(--bg-abyss);
  background: var(--neon-cyan);
  clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);
  box-shadow: 0 0 24px rgba(0, 229, 255, 0.4);
  transition: all 0.25s;
}

.cta-btn:hover {
  background: #fff;
  box-shadow: 0 0 34px rgba(0, 229, 255, 0.7);
  transform: translateY(-2px);
}

.cta-ico { font-size: 18px; }
.cta-arrow { transition: transform 0.25s; }
.cta-btn:hover .cta-arrow { transform: translateX(5px); }

/* 3D 核心装置 */
.hero-art {
  position: relative;
  width: 300px;
  height: 300px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  perspective: 800px;
}

.core-glow {
  position: absolute;
  width: 200px;
  height: 200px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(0, 229, 255, 0.35), transparent 70%);
  filter: blur(20px);
  animation: pulse-glow 4s ease-in-out infinite;
}

.core {
  position: relative;
  width: 120px;
  height: 120px;
  transform-style: preserve-3d;
  animation: core-spin 18s linear infinite;
}

@keyframes core-spin {
  0% { transform: rotateX(-20deg) rotateY(0deg); }
  100% { transform: rotateX(-20deg) rotateY(360deg); }
}

.core-face {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-family: var(--font-mono);
  font-size: 26px;
  font-weight: 700;
  color: var(--neon-cyan);
  border: 1px solid var(--neon-cyan);
  background: rgba(0, 229, 255, 0.08);
  box-shadow: inset 0 0 20px rgba(0, 229, 255, 0.25), 0 0 16px rgba(0, 229, 255, 0.2);
  backface-visibility: visible;
}

.core-face.front  { transform: translateZ(60px); }
.core-face.back   { transform: rotateY(180deg) translateZ(60px); color: var(--neon-magenta); border-color: var(--neon-magenta); }
.core-face.right  { transform: rotateY(90deg) translateZ(60px); }
.core-face.left   { transform: rotateY(-90deg) translateZ(60px); color: var(--neon-purple); border-color: var(--neon-purple); }
.core-face.top    { transform: rotateX(90deg) translateZ(60px); }
.core-face.bottom { transform: rotateX(-90deg) translateZ(60px); color: var(--neon-yellow); border-color: var(--neon-yellow); }

.orbit {
  position: absolute;
  border: 1px solid rgba(0, 229, 255, 0.25);
  border-radius: 50%;
}

.orbit-1 {
  width: 260px; height: 260px;
  border-top-color: var(--neon-cyan);
  animation: spin 12s linear infinite;
}

.orbit-2 {
  width: 210px; height: 210px;
  border-bottom-color: var(--neon-magenta);
  border-right-color: transparent;
  animation: spin 9s linear infinite reverse;
}

.orbit-3 {
  width: 160px; height: 160px;
  border-left-color: var(--neon-purple);
  border-top-color: transparent;
  animation: spin 7s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* ---------- 矩阵 ---------- */
.section-head {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 30px;
}

.section-title {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #fff;
  white-space: nowrap;
}

.section-sub {
  font-size: 10px;
  color: var(--text-dim);
  letter-spacing: 0.12em;
  margin-top: 3px;
}

.section-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, var(--line-strong), transparent);
}

.section-badge {
  padding: 5px 12px;
  font-size: 10px;
  letter-spacing: 0.12em;
  color: var(--neon-cyan);
  border: 1px solid var(--line-strong);
  border-radius: 3px;
  white-space: nowrap;
}

.matrix-group { margin-bottom: 38px; }

.group-heading {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.gh-icon { font-size: 18px; color: var(--neon-purple); }
.gh-label { font-size: 15px; font-weight: 700; letter-spacing: 0.06em; }
.gh-en { font-size: 10px; color: var(--text-dim); letter-spacing: 0.12em; }
.gh-rule { flex: 1; height: 1px; background: var(--line); }

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 20px;
  perspective: 1400px;
}

/* 3D 技术卡片 */
.tech-card {
  --rx: 0deg;
  --ry: 0deg;
  --mx: 50%;
  --my: 50%;
  display: block;
  height: 220px;
  transform-style: preserve-3d;
  animation: card-rise 0.5s ease both;
  animation-delay: var(--delay);
}

@keyframes card-rise {
  from { opacity: 0; transform: translateY(24px); }
  to { opacity: 1; transform: translateY(0); }
}

.card-3d {
  position: relative;
  width: 100%;
  height: 100%;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  transform: rotateX(var(--rx)) rotateY(var(--ry)) translateZ(0);
  transform-style: preserve-3d;
  transition: transform 0.18s ease-out, box-shadow 0.3s;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: var(--bg-panel);
  backdrop-filter: blur(8px);
  overflow: hidden;
  clip-path: polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%, 0 calc(100% - 16px));
}

.tech-card:hover .card-3d {
  transform: rotateX(var(--rx)) rotateY(var(--ry)) translateZ(26px);
  border-color: var(--accent);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.55), 0 0 22px color-mix(in srgb, var(--accent) 45%, transparent);
}

/* 鼠标跟随高光 */
.card-glare {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(circle at var(--mx) var(--my), color-mix(in srgb, var(--accent) 22%, transparent), transparent 55%);
  opacity: 0;
  transition: opacity 0.3s;
}

.tech-card:hover .card-glare { opacity: 1; }

.card-scan {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.025) 0 1px, transparent 1px 4px);
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  transform: translateZ(20px);
}

.card-idx {
  font-size: 11px;
  color: var(--text-dim);
}

.card-badge {
  font-size: 9px;
  letter-spacing: 0.1em;
  padding: 3px 8px;
  color: #39ff14;
  border: 1px solid rgba(57, 255, 20, 0.4);
  border-radius: 2px;
  background: rgba(57, 255, 20, 0.08);
}

.card-badge.dim {
  color: var(--text-dim);
  border-color: rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.03);
}

.card-icon-wrap {
  position: absolute;
  top: 52px;
  right: 20px;
  transform: translateZ(48px);
}

.card-icon {
  width: 74px;
  height: 74px;
  display: grid;
  place-items: center;
  font-size: 38px;
  color: var(--accent);
  border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
  filter: drop-shadow(0 0 8px color-mix(in srgb, var(--accent) 40%, transparent));
  transition: transform 0.4s;
}

.tech-card:hover .card-icon {
  transform: rotate(-12deg) scale(1.12);
}

.card-body {
  margin-top: auto;
  transform: translateZ(30px);
  max-width: 62%;
}

.card-name {
  font-size: 21px;
  font-weight: 700;
  color: #fff;
  letter-spacing: 0.03em;
}

.card-en {
  font-size: 10px;
  letter-spacing: 0.14em;
  color: var(--accent);
  margin: 2px 0 10px;
}

.card-desc {
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.5;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
  transform: translateZ(20px);
}

.card-count { font-size: 10px; color: var(--text-dim); letter-spacing: 0.08em; }

.card-enter {
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--accent);
  opacity: 0.6;
  transition: opacity 0.2s, transform 0.2s;
}

.tech-card:hover .card-enter {
  opacity: 1;
  transform: translateX(3px);
}

.card-corner {
  position: absolute;
  width: 14px;
  height: 14px;
  pointer-events: none;
}

.card-corner.ct { top: 6px; right: 6px; border-top: 1px solid var(--accent); border-right: 1px solid var(--accent); }
.card-corner.cb { bottom: 6px; left: 6px; border-bottom: 1px solid var(--accent); border-left: 1px solid var(--accent); opacity: 0.5; }

/* ---------- Footer ---------- */
.home-footer {
  display: flex;
  justify-content: space-between;
  padding-top: 20px;
  border-top: 1px solid var(--line);
  font-size: 10px;
  color: var(--text-dim);
  letter-spacing: 0.1em;
}

@media (max-width: 1100px) {
  .hero-art { display: none; }
}

@media (max-width: 640px) {
  .hero { padding: 28px 22px; }
  .hero-stats { gap: 20px; }
  .card-body { max-width: 100%; margin-top: 16px; }
  .card-icon-wrap { position: static; transform: none; margin-top: 10px; }
  .card-icon { width: 56px; height: 56px; font-size: 28px; }
}
</style>
