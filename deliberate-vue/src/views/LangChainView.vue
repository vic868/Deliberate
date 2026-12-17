<script setup lang="ts">
import { ref, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { langchainMeta, langchainSections, type CalloutTone } from '../data/langchain'

const meta = langchainMeta
const sections = langchainSections
const activeId = ref(sections[0]?.id ?? '')

/** callout 的图标与配色类名 */
const toneIcon: Record<CalloutTone, string> = {
  tldr: '◆', info: 'ⓘ', tip: '✦', important: '!', warning: '▲', danger: '✕',
}
const toneLabel: Record<CalloutTone, string> = {
  tldr: 'TL;DR', info: 'INFO', tip: 'TIP', important: 'KEY', warning: 'CAUTION', danger: 'DANGER',
}

/** 代码块复制 */
const copiedIdx = ref<number | null>(null)
async function copyCode(code: string, idx: number) {
  try {
    await navigator.clipboard.writeText(code)
    copiedIdx.value = idx
    window.setTimeout(() => (copiedIdx.value = null), 1500)
  } catch {
    copiedIdx.value = null
  }
}

/** 表格单元格里的 \n 转成两行 */
function cellLines(s: string): string[] {
  return s.split('\n')
}

/** HTML 转义（高亮器先转义每段文本，避免注入） */
function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

const PY_KEYWORDS = new Set([
  'from', 'import', 'as', 'def', 'class', 'return', 'if', 'elif', 'else',
  'for', 'in', 'not', 'and', 'or', 'is', 'None', 'True', 'False',
  'await', 'async', 'pass', 'with', 'try', 'except', 'finally', 'while',
  'lambda', 'yield', 'raise', 'assert', 'del', 'global', 'nonlocal',
  'break', 'continue',
])
const PY_BUILTINS = new Set([
  'print', 'len', 'str', 'int', 'float', 'list', 'dict', 'set', 'tuple',
  'range', 'isinstance', 'super', 'self', 'type', 'bool',
])

/**
 * 轻量 Python 语法高亮：单遍 token 化，每段文本都先转义，安全零依赖。
 * 顺序：注释 → 字符串 → 装饰器 → 数字 → 标识符（关键字/内置/函数名）。
 */
function highlightPython(code: string): string {
  const re = /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(@[A-Za-z_]\w*)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)/g
  const wrap = (cls: string, txt: string) => `<span class="tok-${cls}">${esc(txt)}</span>`
  let out = ''
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(code)) !== null) {
    out += esc(code.slice(last, m.index))
    const t = m[0]
    if (m[1]) out += wrap('comment', t)
    else if (m[2]) out += wrap('string', t)
    else if (m[3]) out += wrap('decorator', t)
    else if (m[4]) out += wrap('number', t)
    else if (m[5]) {
      if (PY_KEYWORDS.has(t)) out += wrap('keyword', t)
      else if (PY_BUILTINS.has(t)) out += wrap('builtin', t)
      else if (code[re.lastIndex] === '(') out += wrap('func', t)
      else out += esc(t)
    }
    last = re.lastIndex
  }
  out += esc(code.slice(last))
  return out
}

/** 按语言分派高亮；未知语言纯转义 */
function highlightCode(code: string, lang?: string): string {
  const l = (lang || '').toLowerCase()
  if (l === 'python' || l === 'py') return highlightPython(code)
  return esc(code)
}

/** 从类名推断 import 的标识符（处理「Message 家族」「Runnable（统一接口）」等展示名） */
function importSymbol(name: string): string {
  return name.replace(/\s.*$/, '').replace(/（.*$/, '').replace(/@/, '')
}

/** 滚动到章节并高亮导航 */
function goSection(id: string) {
  activeId.value = id
  const el = document.getElementById(`sec-${id}`)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const totalBlocks = computed(() => sections.reduce((n, s) => n + s.blocks.length, 0))
</script>

<template>
  <div class="langchain" :style="{ '--accent': '#10b981' }">
    <!-- ===== HERO ===== -->
    <section class="lc-hero">
      <div class="hero-grid" aria-hidden="true"></div>
      <div class="hero-corner tl" aria-hidden="true"></div>
      <div class="hero-corner br" aria-hidden="true"></div>

      <div class="breadcrumb mono">
        <RouterLink to="/">KB</RouterLink>
        <span>/</span>
        <span>{{ meta.eyebrow.replace('// DOMAIN :: ', '') }}</span>
      </div>

      <div class="hero-main">
        <div class="hero-copy">
          <div class="eyebrow mono"><span class="blink">▌</span> {{ meta.eyebrow }}</div>
          <h1 class="hero-title glitch" data-text="LangChain">{{ meta.title }}</h1>
          <p class="hero-desc">{{ meta.desc }}</p>
          <div class="hero-tags mono">
            <span class="htag">MIDDLEWARE</span>
            <span class="htag">LANGGRAPH</span>
            <span class="htag">DEEP AGENTS</span>
            <span class="htag">RAG</span>
          </div>
        </div>
        <div class="hero-core" aria-hidden="true">
          <div class="core-ring r1"></div>
          <div class="core-ring r2"></div>
          <div class="core-ring r3"></div>
          <div class="core-glyph">⛓</div>
        </div>
      </div>

      <div class="hero-meta mono">
        <div><span class="meta-num">{{ meta.noteCount }}</span> NOTES</div>
        <div><span class="meta-num">{{ sections.length }}</span> SECTIONS</div>
        <div><span class="meta-num">{{ totalBlocks }}</span> BLOCKS</div>
        <div class="ver">{{ meta.version }}</div>
      </div>
    </section>

    <div class="lc-body">
      <!-- ===== 侧边章节导航 ===== -->
      <aside class="toc">
        <div class="toc-title mono">// 章节索引</div>
        <nav>
          <button
            v-for="s in sections"
            :key="s.id"
            class="toc-item mono"
            :class="{ active: activeId === s.id }"
            @click="goSection(s.id)"
          >
            <span class="toc-num">{{ s.num }}</span>
            <span class="toc-name">{{ s.title }}</span>
          </button>
        </nav>
        <div class="toc-foot mono">
          SRC // {{ meta.sourceNote }}
        </div>
      </aside>

      <!-- ===== 章节内容 ===== -->
      <main class="lc-content">
        <section
          v-for="s in sections"
          :key="s.id"
          class="lc-section"
          :id="`sec-${s.id}`"
        >
          <header class="sec-head">
            <div class="sec-num mono">{{ s.num }}</div>
            <div class="sec-head-copy">
              <div class="sec-tag mono">// {{ s.tag }}</div>
              <h2 class="sec-title">{{ s.title }}</h2>
              <p class="sec-desc">{{ s.desc }}</p>
            </div>
          </header>

          <div class="sec-blocks">
            <template v-for="(block, bi) in s.blocks" :key="bi">
              <!-- CALLOUT -->
              <div
                v-if="block.type === 'callout'"
                class="callout"
                :class="`tone-${block.tone || 'info'}`"
              >
                <div class="callout-mark">
                  <span class="callout-ico">{{ toneIcon[block.tone || 'info'] }}</span>
                  <span class="callout-label mono">{{ toneLabel[block.tone || 'info'] }}</span>
                </div>
                <div class="callout-body">
                  <div class="callout-title" v-if="block.title">{{ block.title }}</div>
                  <p class="callout-text" v-if="block.text">{{ block.text }}</p>
                </div>
              </div>

              <!-- PARAGRAPH -->
              <p v-else-if="block.type === 'paragraph'" class="paragraph">{{ block.text }}</p>

              <!-- TABLE -->
              <div v-else-if="block.type === 'table'" class="table-wrap">
                <table class="lc-table">
                  <thead>
                    <tr>
                      <th v-for="(h, hi) in block.head" :key="hi" class="mono">{{ h }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, ri) in block.rows" :key="ri">
                      <td v-for="(cell, ci) in row" :key="ci">
                        <template v-for="(line, li) in cellLines(cell)" :key="li">
                          <span class="cell-line">{{ line }}</span><br v-if="li < cellLines(cell).length - 1" />
                        </template>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <!-- CODE -->
              <div v-else-if="block.type === 'code'" class="code-block">
                <div class="code-head mono">
                  <span class="code-lang">{{ block.lang || 'text' }}</span>
                  <button class="copy-btn" @click="copyCode(block.code || '', bi)">
                    {{ copiedIdx === bi ? '✓ COPIED' : '⧉ COPY' }}
                  </button>
                </div>
                <pre><code v-html="highlightCode(block.code || '', block.lang)"></code></pre>
              </div>

              <!-- CARDS -->
              <div v-else-if="block.type === 'cards'" class="cards">
                <article v-for="(c, ci) in block.items" :key="ci" class="info-card">
                  <div class="card-tag mono">{{ c.tag }}</div>
                  <h3 class="card-title">{{ c.title }}</h3>
                  <p class="card-desc">{{ c.desc }}</p>
                </article>
              </div>

              <!-- STEPS -->
              <div v-else-if="block.type === 'steps'" class="steps">
                <div v-for="(st, si) in block.items" :key="si" class="step">
                  <div class="step-n mono">{{ st.n }}</div>
                  <div class="step-copy">
                    <div class="step-title">{{ st.title }}</div>
                    <div class="step-desc">{{ st.desc }}</div>
                  </div>
                  <div v-if="si < (block.items?.length ?? 0) - 1" class="step-arrow">→</div>
                </div>
              </div>

              <!-- PILLS -->
              <div v-else-if="block.type === 'pills'" class="pills">
                <div v-for="(p, pi) in block.items" :key="pi" class="pill">
                  <span class="pill-label mono">{{ p.label }}</span>
                  <span class="pill-text">{{ p.text }}</span>
                </div>
              </div>

              <!-- API 类文档 -->
              <div v-else-if="block.type === 'api'" class="api-group">
                <div v-if="block.title" class="api-group-title mono">// {{ block.title }}</div>
                <article v-for="(cls, ci) in block.classes" :key="ci" class="api-class">
                  <header class="api-class-head">
                    <div class="api-class-name">
                      <span class="api-bracket mono">&lt;</span>
                      <span class="mono">{{ cls.name }}</span>
                      <span class="api-bracket mono">&gt;</span>
                    </div>
                    <div class="api-import mono">from {{ cls.importPath }} import {{ cls.symbol || importSymbol(cls.name) }}</div>
                  </header>
                  <p class="api-role">{{ cls.role }}</p>
                  <div class="api-methods">
                    <div v-for="(meth, mi) in cls.methods" :key="mi" class="api-method">
                      <div class="api-sig mono">{{ meth.sig }}</div>
                      <div class="api-method-body">
                        <span class="api-desc">{{ meth.desc }}</span>
                        <span v-if="meth.note" class="api-note">↳ {{ meth.note }}</span>
                      </div>
                    </div>
                  </div>
                  <div v-if="cls.note" class="api-class-note mono">! {{ cls.note }}</div>
                </article>
              </div>
            </template>
          </div>
        </section>

        <footer class="lc-footer mono">
          <span>END // {{ meta.eyebrow }}</span>
          <RouterLink to="/">← 返回知识库总览</RouterLink>
        </footer>
      </main>
    </div>
  </div>
</template>

<style scoped>
.langchain {
  --c: var(--accent);
  animation: lc-in 0.5s ease;
}
@keyframes lc-in {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

/* ============ HERO ============ */
.lc-hero {
  position: relative;
  overflow: hidden;
  padding: 30px 36px 26px;
  margin-bottom: 28px;
  border: 1px solid color-mix(in srgb, var(--c) 35%, transparent);
  background:
    radial-gradient(ellipse at 80% 20%, color-mix(in srgb, var(--c) 12%, transparent), transparent 55%),
    linear-gradient(120deg, color-mix(in srgb, var(--c) 8%, transparent), transparent 60%),
    var(--bg-panel);
  clip-path: polygon(0 0, calc(100% - 28px) 0, 100% 28px, 100% 100%, 28px 100%, 0 calc(100% - 28px));
}
.hero-grid {
  position: absolute; inset: 0; pointer-events: none;
  background-image:
    linear-gradient(color-mix(in srgb, var(--c) 12%, transparent) 1px, transparent 1px),
    linear-gradient(90deg, color-mix(in srgb, var(--c) 12%, transparent) 1px, transparent 1px);
  background-size: 32px 32px;
  mask-image: radial-gradient(ellipse at 75% 30%, #000, transparent 70%);
  -webkit-mask-image: radial-gradient(ellipse at 75% 30%, #000, transparent 70%);
  opacity: 0.6;
}
.hero-corner { position: absolute; width: 22px; height: 22px; border-color: var(--c); pointer-events: none; }
.hero-corner.tl { top: 10px; left: 10px; border-top: 2px solid; border-left: 2px solid; }
.hero-corner.br { bottom: 10px; right: 10px; border-bottom: 2px solid; border-right: 2px solid; }

.breadcrumb {
  position: relative;
  display: flex; gap: 10px; align-items: center;
  font-size: 11px; color: var(--text-dim); letter-spacing: 0.1em;
  margin-bottom: 26px;
}
.breadcrumb a { color: var(--neon-cyan); }
.breadcrumb a:hover { text-shadow: 0 0 8px var(--neon-cyan); }

.hero-main { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 30px; }
.hero-copy { flex: 1; }
.eyebrow { font-size: 11px; letter-spacing: 0.16em; color: var(--c); }
.blink { color: var(--neon-magenta); animation: blink 1.1s steps(2) infinite; }
@keyframes blink { 50% { opacity: 0; } }

.hero-title {
  position: relative;
  font-size: 54px; font-weight: 700; line-height: 1.05;
  margin: 10px 0 12px; color: #fff;
  letter-spacing: 0.02em;
  text-shadow: 0 0 26px color-mix(in srgb, var(--c) 45%, transparent);
}
.glitch::before, .glitch::after {
  content: attr(data-text); position: absolute; left: 0; top: 0; width: 100%;
  overflow: hidden; opacity: 0.7;
}
.glitch::before { color: var(--neon-cyan); animation: ga 3s infinite linear alternate-reverse; }
.glitch::after { color: var(--neon-magenta); animation: gb 2.6s infinite linear alternate-reverse; }
@keyframes ga { 0%,92%{clip-path:inset(0 0 100% 0);transform:translate(0)} 94%{clip-path:inset(10% 0 60% 0);transform:translate(-2px,-1px)} 96%{clip-path:inset(40% 0 30% 0);transform:translate(2px,1px)} 100%{clip-path:inset(0 0 100% 0)} }
@keyframes gb { 0%,90%{clip-path:inset(0 0 100% 0);transform:translate(0)} 92%{clip-path:inset(60% 0 10% 0);transform:translate(2px,1px)} 95%{clip-path:inset(25% 0 50% 0);transform:translate(-2px,1px)} 100%{clip-path:inset(0 0 100% 0)} }

.hero-desc { font-size: 15px; color: var(--text-secondary); max-width: 560px; line-height: 1.6; }
.hero-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px; }
.htag {
  font-size: 10px; letter-spacing: 0.1em; padding: 5px 11px;
  color: var(--c); border: 1px solid color-mix(in srgb, var(--c) 40%, transparent);
  background: color-mix(in srgb, var(--c) 8%, transparent);
  clip-path: polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px);
}

.hero-core { position: relative; width: 150px; height: 150px; flex-shrink: 0; display: grid; place-items: center; }
.core-ring { position: absolute; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--c) 50%, transparent); }
.core-ring.r1 { inset: 0; animation: spin 14s linear infinite; border-style: dashed; }
.core-ring.r2 { inset: 18px; animation: spin 9s linear reverse infinite; border-color: var(--neon-cyan); opacity: 0.6; }
.core-ring.r3 { inset: 38px; animation: spin 6s linear infinite; border-color: var(--neon-magenta); opacity: 0.5; }
.core-glyph { font-size: 42px; color: var(--c); text-shadow: 0 0 20px var(--c); animation: pulse 3s ease-in-out infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes pulse { 50% { transform: scale(1.12); opacity: 0.8; } }

.hero-meta {
  position: relative;
  display: flex; flex-wrap: wrap; gap: 30px; align-items: center;
  margin-top: 26px; padding-top: 20px;
  border-top: 1px solid color-mix(in srgb, var(--c) 25%, transparent);
  font-size: 11px; color: var(--text-dim); letter-spacing: 0.08em;
}
.meta-num { font-size: 22px; font-weight: 700; color: var(--c); margin-right: 6px; }
.hero-meta .ver { margin-left: auto; color: var(--text-dim); }

/* ============ BODY LAYOUT ============ */
.lc-body { display: grid; grid-template-columns: 220px 1fr; gap: 28px; align-items: start; }

/* TOC */
.toc {
  position: sticky; top: 16px;
  padding: 18px 14px;
  border: 1px solid var(--line);
  background: var(--bg-panel);
  clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 0 100%);
}
.toc-title { font-size: 11px; color: var(--c); letter-spacing: 0.1em; margin-bottom: 14px; }
.toc nav { display: flex; flex-direction: column; gap: 4px; }
.toc-item {
  display: flex; align-items: center; gap: 10px;
  width: 100%; padding: 9px 10px; text-align: left;
  font-size: 11px; color: var(--text-secondary);
  background: transparent; border: 1px solid transparent; border-radius: 3px;
  cursor: pointer; transition: all 0.2s;
}
.toc-item:hover { background: rgba(255,255,255,0.04); color: #fff; }
.toc-item.active {
  color: var(--c); border-color: color-mix(in srgb, var(--c) 40%, transparent);
  background: color-mix(in srgb, var(--c) 10%, transparent);
}
.toc-num { color: var(--text-dim); font-size: 10px; }
.toc-item.active .toc-num { color: var(--c); }
.toc-name { line-height: 1.3; }
.toc-foot {
  margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--line);
  font-size: 9px; color: var(--text-dim); line-height: 1.5; word-break: break-all;
}

/* ============ SECTION ============ */
.lc-content { min-width: 0; }
.lc-section {
  scroll-margin-top: 16px;
  margin-bottom: 34px;
  padding: 26px 30px;
  border: 1px solid var(--line);
  background: linear-gradient(115deg, color-mix(in srgb, var(--c) 5%, transparent), transparent 40%), var(--bg-panel);
  clip-path: polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 18px 100%, 0 calc(100% - 18px));
}
.sec-head { display: flex; gap: 18px; align-items: flex-start; padding-bottom: 18px; margin-bottom: 20px; border-bottom: 1px solid var(--line); }
.sec-num {
  font-size: 28px; font-weight: 700; line-height: 1;
  color: color-mix(in srgb, var(--c) 75%, transparent);
  padding-top: 4px;
}
.sec-tag { font-size: 10px; letter-spacing: 0.14em; color: var(--c); margin-bottom: 6px; }
.sec-title { font-size: 22px; font-weight: 700; color: #fff; margin-bottom: 6px; }
.sec-desc { font-size: 13px; color: var(--text-secondary); line-height: 1.6; }
.sec-blocks { display: flex; flex-direction: column; gap: 16px; }

/* CALLOUT */
.callout {
  display: flex; gap: 14px; padding: 14px 16px;
  border: 1px solid var(--line); border-left-width: 3px;
  background: rgba(255,255,255,0.02);
}
.callout-mark { display: flex; flex-direction: column; align-items: center; gap: 4px; flex-shrink: 0; width: 34px; }
.callout-ico { font-size: 18px; line-height: 1; }
.callout-label { font-size: 8px; letter-spacing: 0.08em; }
.callout-body { flex: 1; min-width: 0; }
.callout-title { font-size: 13px; font-weight: 700; color: #fff; margin-bottom: 5px; }
.callout-text { font-size: 12.5px; line-height: 1.75; color: #dbe6ff; }
.callout.tone-tldr   { border-left-color: var(--neon-cyan); }
.callout.tone-tldr   .callout-ico, .callout.tone-tldr   .callout-label { color: var(--neon-cyan); }
.callout.tone-info   { border-left-color: #38bdf8; }
.callout.tone-info   .callout-ico, .callout.tone-info   .callout-label { color: #38bdf8; }
.callout.tone-tip    { border-left-color: var(--c); background: color-mix(in srgb, var(--c) 5%, transparent); }
.callout.tone-tip    .callout-ico, .callout.tone-tip    .callout-label { color: var(--c); }
.callout.tone-important { border-left-color: var(--neon-purple); }
.callout.tone-important .callout-ico, .callout.tone-important .callout-label { color: var(--neon-purple); }
.callout.tone-warning { border-left-color: #f59e0b; background: rgba(245,158,11,0.04); }
.callout.tone-warning .callout-ico, .callout.tone-warning .callout-label { color: #f59e0b; }
.callout.tone-danger { border-left-color: #ef4444; }
.callout.tone-danger .callout-ico, .callout.tone-danger .callout-label { color: #ef4444; }

/* PARAGRAPH */
.paragraph { font-size: 13px; line-height: 1.8; color: var(--text-secondary); }

/* TABLE */
.table-wrap { overflow-x: auto; border: 1px solid var(--line); }
.lc-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.lc-table th {
  text-align: left; padding: 11px 14px; font-size: 10px; letter-spacing: 0.1em;
  color: var(--c); background: color-mix(in srgb, var(--c) 8%, transparent);
  border-bottom: 1px solid color-mix(in srgb, var(--c) 30%, transparent);
  white-space: nowrap;
}
.lc-table td { padding: 10px 14px; color: #d5e0f7; line-height: 1.6; border-bottom: 1px solid var(--line); vertical-align: top; }
.lc-table tbody tr:last-child td { border-bottom: none; }
.lc-table tbody tr:hover td { background: rgba(255,255,255,0.025); }
.cell-line { display: inline; }

/* CODE */
.code-block { border: 1px solid var(--line); background: #070b14; }
.code-head {
  display: flex; justify-content: space-between; align-items: center;
  padding: 8px 14px; border-bottom: 1px solid var(--line);
  background: rgba(255,255,255,0.02);
}
.code-lang { font-size: 10px; color: var(--c); letter-spacing: 0.1em; }
.copy-btn {
  font-family: var(--font-mono); font-size: 10px; color: var(--text-secondary);
  background: transparent; border: 1px solid var(--line); border-radius: 3px;
  padding: 4px 9px; cursor: pointer; transition: all 0.2s;
}
.copy-btn:hover { color: var(--c); border-color: var(--c); }
.code-block pre { margin: 0; padding: 16px 18px; overflow-x: auto; }
.code-block code { font-family: var(--font-mono); font-size: 12px; line-height: 1.7; color: #b9d4ff; white-space: pre; }
/* 语法高亮 token（v-html 注入，需 :deep） */
.code-block :deep(.tok-keyword)   { color: #ff7edb; font-weight: 600; }
.code-block :deep(.tok-string)    { color: #9ae88a; }
.code-block :deep(.tok-comment)   { color: #6b7b9c; font-style: italic; }
.code-block :deep(.tok-number)    { color: #f5b971; }
.code-block :deep(.tok-decorator) { color: #7ee0ff; }
.code-block :deep(.tok-func)      { color: #7fd1ff; }
.code-block :deep(.tok-builtin)   { color: #c9a7ff; }

/* CARDS */
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
.info-card {
  position: relative; padding: 16px 18px;
  border: 1px solid var(--line); background: var(--bg-panel);
  clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%);
  transition: all 0.25s;
}
.info-card::before { content: ''; position: absolute; top: 0; left: 0; width: 3px; height: 100%; background: var(--c); opacity: 0.5; }
.info-card:hover { transform: translateY(-3px); border-color: color-mix(in srgb, var(--c) 45%, transparent); }
.info-card:hover::before { opacity: 1; }
.card-tag { font-size: 9px; letter-spacing: 0.12em; color: var(--c); margin-bottom: 8px; }
.card-title { font-size: 15px; font-weight: 600; color: #fff; margin-bottom: 7px; }
.card-desc { font-size: 12px; line-height: 1.65; color: var(--text-secondary); }

/* STEPS */
.steps { display: flex; flex-wrap: wrap; align-items: stretch; gap: 8px; }
.step {
  position: relative; flex: 1 1 150px; display: flex; gap: 10px; align-items: flex-start;
  padding: 14px; border: 1px solid var(--line); background: rgba(255,255,255,0.02);
}
.step-n {
  width: 26px; height: 26px; flex-shrink: 0; display: grid; place-items: center;
  font-size: 12px; color: #04120c; font-weight: 700;
  background: var(--c); border-radius: 50%; box-shadow: 0 0 12px color-mix(in srgb, var(--c) 50%, transparent);
}
.step-copy { min-width: 0; }
.step-title { font-size: 13px; font-weight: 600; color: #fff; margin-bottom: 4px; }
.step-desc { font-size: 11px; line-height: 1.5; color: var(--text-secondary); }
.step-arrow { position: absolute; right: -10px; top: 50%; transform: translateY(-50%); color: var(--c); font-size: 14px; z-index: 2; }

/* PILLS */
.pills { display: flex; flex-wrap: wrap; gap: 10px; }
.pill { display: flex; align-items: center; gap: 9px; padding: 8px 12px; border: 1px solid var(--line); background: rgba(255,255,255,0.02); }
.pill-label { font-size: 9px; color: var(--c); padding: 2px 7px; border: 1px solid color-mix(in srgb, var(--c) 40%, transparent); }
.pill-text { font-size: 12px; color: #d5e0f7; }

/* API 类文档 */
.api-group { display: flex; flex-direction: column; gap: 14px; }
.api-group-title { font-size: 11px; letter-spacing: 0.12em; color: var(--c); padding-bottom: 4px; }
.api-class {
  border: 1px solid var(--line);
  background: linear-gradient(115deg, color-mix(in srgb, var(--c) 4%, transparent), transparent 35%), var(--bg-panel);
  padding: 16px 18px;
  clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%);
  transition: border-color 0.2s;
}
.api-class:hover { border-color: color-mix(in srgb, var(--c) 40%, transparent); }
.api-class-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 10px 18px; margin-bottom: 8px; }
.api-class-name { display: flex; align-items: center; gap: 3px; font-size: 17px; font-weight: 700; color: #fff; text-shadow: 0 0 12px color-mix(in srgb, var(--c) 40%, transparent); }
.api-bracket { color: var(--c); font-size: 14px; }
.api-import { font-size: 10px; color: var(--text-dim); word-break: break-all; }
.api-import::first-line { color: var(--c); }
.api-role { font-size: 12px; line-height: 1.6; color: var(--text-secondary); margin-bottom: 14px; }
.api-methods { display: flex; flex-direction: column; border-top: 1px solid var(--line); }
.api-method { display: grid; grid-template-columns: minmax(180px, 40%) 1fr; gap: 14px; padding: 9px 0; border-bottom: 1px solid var(--line); align-items: start; }
.api-method:last-child { border-bottom: none; }
.api-sig { font-size: 11px; color: #7fd1ff; line-height: 1.5; word-break: break-word; }
.api-method-body { display: flex; flex-direction: column; gap: 3px; }
.api-desc { font-size: 11.5px; color: #d5e0f7; line-height: 1.55; }
.api-note { font-size: 10.5px; color: #f5b971; line-height: 1.5; }
.api-class-note { margin-top: 12px; padding: 8px 11px; font-size: 10.5px; line-height: 1.6; color: #f5b971; border-left: 2px solid #f59e0b; background: rgba(245,158,11,0.06); }
@media (max-width: 640px) {
  .api-method { grid-template-columns: 1fr; gap: 4px; }
}

/* FOOTER */
.lc-footer {
  display: flex; justify-content: space-between; gap: 16px;
  padding: 18px 4px 6px; font-size: 10px; color: var(--text-dim); letter-spacing: 0.08em;
}
.lc-footer a { color: var(--c); }
.lc-footer a:hover { text-shadow: 0 0 8px var(--c); }

@media (max-width: 980px) {
  .lc-body { grid-template-columns: 1fr; }
  .toc { position: static; }
  .toc nav { flex-direction: row; flex-wrap: wrap; }
  .toc-item { width: auto; }
  .hero-title { font-size: 40px; }
  .hero-core { width: 110px; height: 110px; }
}
@media (max-width: 640px) {
  .lc-hero { padding: 22px; }
  .lc-section { padding: 20px; }
  .hero-title { font-size: 32px; }
}
</style>
