<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { allTechItems } from '../data/knowledge'

const route = useRoute()

/** 根据当前路由 name 找到对应技术领域 */
const item = computed(() => allTechItems.find((t) => t.id === route.name))

/** 占位内容：用技术名生成一些示意条目 */
const placeholders = computed(() => {
  const n = item.value?.name ?? '该领域'
  return [
    { tag: 'FUNDAMENTAL', title: `${n} 核心概念与原理`, desc: `系统梳理 ${n} 的底层原理、核心概念与知识体系。` },
    { tag: 'PRACTICE', title: `${n} 实战与最佳实践`, desc: `来自真实项目的经验总结、踩坑记录与优化方案。` },
    { tag: 'ADVANCED', title: `${n} 进阶与源码剖析`, desc: `深入源码与高级特性，理解设计思想与实现细节。` },
    { tag: 'INTERVIEW', title: `${n} 高频面试考点`, desc: `精选高频面试题，配有原理讲解与答题思路。` },
  ]
})
</script>

<template>
  <div class="category" v-if="item" :style="{ '--accent': item.color }">
    <!-- 面包屑 -->
    <div class="breadcrumb mono">
      <RouterLink to="/">KB</RouterLink>
      <span>/</span>
      <span>{{ item.en }}</span>
    </div>

    <!-- 头部 -->
    <header class="cat-head">
      <div class="cat-icon">{{ item.icon }}</div>
      <div class="cat-title-wrap">
        <div class="cat-eyebrow mono">// DOMAIN :: {{ item.en }}</div>
        <h1 class="cat-title">{{ item.name }}</h1>
        <p class="cat-desc">{{ item.desc }}</p>
      </div>
      <div class="cat-meta mono">
        <div><span class="meta-num">{{ item.count }}</span> NOTES</div>
        <div class="meta-status"><i class="dot"></i> ARCHIVE READY</div>
      </div>
    </header>

    <!-- 内容占位 -->
    <div class="section-head">
      <h2 class="section-title">// 内容索引</h2>
      <div class="section-line"></div>
      <span class="section-note mono">笔记接入中 · 当前为预览</span>
    </div>

    <div class="note-grid">
      <article v-for="(p, i) in placeholders" :key="p.tag" class="note-card">
        <div class="note-top">
          <span class="note-tag mono">{{ p.tag }}</span>
          <span class="note-idx mono">0{{ i + 1 }}</span>
        </div>
        <h3 class="note-title">{{ p.title }}</h3>
        <p class="note-desc">{{ p.desc }}</p>
        <div class="note-foot mono">
          <span>{{ item.en }} // {{ p.tag }}</span>
          <span>↗</span>
        </div>
      </article>
    </div>

    <!-- 提示 -->
    <div class="info-bar mono">
      <span class="info-ico">ⓘ</span>
      该领域笔记正在从 Obsidian 知识库迁移。当前页面为结构预览，完整内容即将上线。
    </div>
  </div>
</template>

<style scoped>
.category {
  max-width: 1200px;
  margin: 0 auto;
  animation: cat-in 0.5s ease;
}

@keyframes cat-in {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

.breadcrumb {
  display: flex;
  gap: 10px;
  align-items: center;
  font-size: 11px;
  color: var(--text-dim);
  letter-spacing: 0.1em;
  margin-bottom: 22px;
}

.breadcrumb a { color: var(--neon-cyan); }
.breadcrumb a:hover { text-shadow: 0 0 8px var(--neon-cyan); }

.cat-head {
  position: relative;
  display: flex;
  align-items: center;
  gap: 26px;
  padding: 30px 34px;
  margin-bottom: 40px;
  border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent);
  background: linear-gradient(110deg, color-mix(in srgb, var(--accent) 10%, transparent), transparent 60%), var(--bg-panel);
  clip-path: polygon(0 0, calc(100% - 24px) 0, 100% 24px, 100% 100%, 24px 100%, 0 calc(100% - 24px));
}

.cat-icon {
  width: 92px;
  height: 92px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  font-size: 46px;
  color: var(--accent);
  border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent);
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
  filter: drop-shadow(0 0 10px color-mix(in srgb, var(--accent) 35%, transparent));
}

.cat-title-wrap { flex: 1; }

.cat-eyebrow {
  font-size: 11px;
  letter-spacing: 0.16em;
  color: var(--accent);
}

.cat-title {
  font-size: 40px;
  font-weight: 700;
  line-height: 1.1;
  margin: 6px 0 8px;
  color: #fff;
  text-shadow: 0 0 20px color-mix(in srgb, var(--accent) 40%, transparent);
}

.cat-desc {
  color: var(--text-secondary);
  font-size: 14px;
}

.cat-meta {
  text-align: right;
  font-size: 11px;
  color: var(--text-dim);
  letter-spacing: 0.1em;
  line-height: 1.9;
}

.meta-num {
  font-size: 30px;
  font-weight: 700;
  color: var(--accent);
  margin-right: 6px;
}

.meta-status { color: #39ff14; }
.dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #39ff14;
  box-shadow: 0 0 8px #39ff14;
  margin-right: 4px;
}

.section-head {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-bottom: 22px;
}

.section-title {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: #fff;
  white-space: nowrap;
}

.section-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, var(--accent), transparent);
  opacity: 0.5;
}

.section-note {
  font-size: 10px;
  color: var(--text-dim);
  white-space: nowrap;
}

.note-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 18px;
  margin-bottom: 26px;
}

.note-card {
  position: relative;
  padding: 20px 22px 16px;
  border: 1px solid var(--line);
  background: var(--bg-panel);
  clip-path: polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 0 100%);
  transition: all 0.25s;
}

.note-card::before {
  content: '';
  position: absolute;
  top: 0; left: 0;
  width: 3px;
  height: 100%;
  background: var(--accent);
  opacity: 0.5;
  transition: opacity 0.25s;
}

.note-card:hover {
  transform: translateY(-5px);
  border-color: color-mix(in srgb, var(--accent) 50%, transparent);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.4);
}

.note-card:hover::before { opacity: 1; }

.note-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.note-tag {
  font-size: 9px;
  letter-spacing: 0.12em;
  padding: 3px 8px;
  color: var(--accent);
  border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
  border-radius: 2px;
}

.note-idx { font-size: 11px; color: var(--text-dim); }

.note-title {
  font-size: 16px;
  font-weight: 600;
  color: #fff;
  margin-bottom: 8px;
  line-height: 1.35;
}

.note-desc {
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.6;
  min-height: 38px;
}

.note-foot {
  display: flex;
  justify-content: space-between;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
  font-size: 9px;
  color: var(--text-dim);
  letter-spacing: 0.08em;
}

.note-foot span:last-child { color: var(--accent); }

.info-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 18px;
  font-size: 11px;
  color: var(--text-secondary);
  letter-spacing: 0.04em;
  border: 1px dashed var(--line-strong);
  background: rgba(0, 229, 255, 0.04);
}

.info-ico { color: var(--neon-cyan); font-size: 16px; }

@media (max-width: 640px) {
  .cat-head { flex-wrap: wrap; padding: 22px; gap: 16px; }
  .cat-meta { text-align: left; }
  .cat-title { font-size: 30px; }
}
</style>
