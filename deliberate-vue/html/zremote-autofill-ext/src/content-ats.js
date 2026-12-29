/**
 * 运行在 Greenhouse / Lever / Recruitee / Ashby / Workable / Workday 投递页：
 * 提供非侵入式「真远程一键填表助手」浮窗，1 秒回填标准字段 + 自动注入默认 PDF 简历，
 * 坚持 Human-in-the-Loop（不碰验证码、不自动点 Submit），核对提交后一键同步「已投递」状态回真远程。
 */
;(function initZRemoteAtsHelper() {
  if (window.__ZREMOTE_ATS_LOADED__) return
  window.__ZREMOTE_ATS_LOADED__ = true

  function detectAts() {
    const h = window.location.hostname.toLowerCase()
    if (h.includes('greenhouse.io')) return 'Greenhouse'
    if (h.includes('lever.co')) return 'Lever'
    if (h.includes('recruitee.com')) return 'Recruitee'
    if (h.includes('ashbyhq.com')) return 'Ashby'
    if (h.includes('workable.com')) return 'Workable'
    if (h.includes('myworkdayjobs.com')) return 'Workday'
    if (h.includes('linkedin.com')) return 'LinkedIn'
    if (h.includes('wellfound.com')) return 'Wellfound'
    return 'ATS 表单'
  }

  function isLoginWallPage() {
    const u = window.location.href.toLowerCase()
    if (/(\/login|\/signin|\/sign-in|uas\/login|authwall|\/checkpoint)/.test(u)) {
      return true
    }
    const pwdInputs = Array.from(document.querySelectorAll('input[type="password"]'))
    return pwdInputs.some((el) => {
      const st = window.getComputedStyle(el)
      return st.display !== 'none' && st.visibility !== 'hidden' && el.offsetParent !== null
    })
  }

  const ATS_NAME = detectAts()

  function setNativeValue(el, value) {
    if (!el || value === undefined || value === null || value === '') return false
    const proto = el.tagName === 'TEXTAREA'
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
    if (setter) {
      setter.call(el, value)
    } else {
      el.value = value
    }
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
    el.dispatchEvent(new Event('blur', { bubbles: true }))
    el.classList.add('zremote-filled-flash')
    setTimeout(() => el.classList.remove('zremote-filled-flash'), 1800)
    return true
  }

  function getFieldLabelText(el) {
    const pieces = []
    if (el.name) pieces.push(el.name)
    if (el.id) pieces.push(el.id)
    if (el.placeholder) pieces.push(el.placeholder)
    if (el.getAttribute('aria-label')) pieces.push(el.getAttribute('aria-label'))
    if (el.getAttribute('autocomplete')) pieces.push(el.getAttribute('autocomplete'))
    if (el.id) {
      try {
        const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`)
        if (lbl) pieces.push(lbl.innerText || lbl.textContent || '')
      } catch {
        // 忽略无效选择器
      }
    }
    const parentLabel = el.closest('label')
    if (parentLabel) pieces.push(parentLabel.innerText || parentLabel.textContent || '')
    const fieldWrap = el.closest('.field, .application-question, .form-group, [class*="field"], [class*="Field"]')
    if (fieldWrap) {
      const lbl = fieldWrap.querySelector('label, .application-label, [class*="label"]')
      if (lbl) pieces.push(lbl.innerText || lbl.textContent || '')
    }
    return pieces.join(' ').toLowerCase().replace(/\s+/g, ' ').trim()
  }

  function isVisibleEditable(el) {
    if (!el || el.disabled || el.readOnly) return false
    const type = (el.type || '').toLowerCase()
    if (['hidden', 'submit', 'button', 'checkbox', 'radio', 'file', 'image', 'reset'].includes(type)) {
      return false
    }
    const style = window.getComputedStyle(el)
    if (style.display === 'none' || style.visibility === 'hidden') return false
    return true
  }

  function matchFieldValue(sig, el, p) {
    const type = (el.type || '').toLowerCase()
    const tag = el.tagName

    // 1. 邮箱
    if (type === 'email' || /\b(e-?mail)\b/.test(sig)) {
      return p.email
    }
    // 2. 电话
    if (type === 'tel' || /\b(phone|mobile|telephone|contact number)\b/.test(sig)) {
      return p.phone
    }
    // 3. First / Last / Full Name
    if (/\b(first[\s_-]?name|given[\s_-]?name|fname)\b/.test(sig)) {
      return p.firstName || (p.fullName ? p.fullName.split(/\s+/)[0] : '')
    }
    if (/\b(last[\s_-]?name|family[\s_-]?name|surname|lname)\b/.test(sig)) {
      if (p.lastName) return p.lastName
      const parts = (p.fullName || '').trim().split(/\s+/)
      return parts.length > 1 ? parts.slice(1).join(' ') : ''
    }
    if (/\b(full[\s_-]?name|your name|candidate name)\b/.test(sig) || sig === 'name' || /^name\b/.test(sig)) {
      return p.fullName || `${p.firstName || ''} ${p.lastName || ''}`.trim()
    }
    // 4. 社交与作品集链接
    if (sig.includes('linkedin')) return p.linkedinUrl
    if (sig.includes('github') || sig.includes('gitlab')) return p.githubUrl
    if (/\b(portfolio|website|personal site|blog|other website|urls?\[other\])\b/.test(sig)) {
      return p.portfolioUrl || p.githubUrl
    }
    // 5. 当前公司 & 所在地（跳过 Country 国家下拉搜索框，避免误填城市名）
    if (/\b(current company|org|organization|employer)\b/.test(sig)) {
      return p.currentCompany
    }
    if (/\b(location|city|where are you based|address)\b/.test(sig) && !/\bcountry\b/.test(sig) && tag === 'INPUT') {
      return p.location
    }
    // 6. 英文自荐 / Cover Letter / Additional Information
    if (tag === 'TEXTAREA' && /\b(cover letter|additional information|about yourself|summary|comments|why|note|introduce)\b/.test(sig)) {
      return p.englishIntro
    }
    return ''
  }

  function base64ToFile(base64, fileName, mimeType) {
    const binStr = atob(base64)
    const len = binStr.length
    const bytes = new Uint8Array(len)
    for (let i = 0; i < len; i++) {
      bytes[i] = binStr.charCodeAt(i)
    }
    return new File([bytes], fileName, { type: mimeType || 'application/pdf', lastModified: Date.now() })
  }

  function attachResumeToFileInputs(fileObj) {
    const inputs = Array.from(document.querySelectorAll('input[type="file"]'))
    if (!inputs.length) return false
    // 优先选择简历上传框（避免误注入到 Cover Letter 文件框）
    let target = inputs.find((inp) => {
      const sig = getFieldLabelText(inp)
      return sig.includes('resume') || sig.includes('cv') || sig.includes('attach')
    }) || inputs[0]
    try {
      const dt = new DataTransfer()
      dt.items.add(fileObj)
      target.files = dt.files
      target.dispatchEvent(new Event('input', { bubbles: true }))
      target.dispatchEvent(new Event('change', { bubbles: true }))
      return true
    } catch {
      return false
    }
  }

  async function runAutofill(statusEl) {
    statusEl.textContent = '正在同步真远程网申档案...'
    const profileRes = await chrome.runtime.sendMessage({ type: 'FETCH_APPLY_PROFILE' })
    if (!profileRes || !profileRes.ok) {
      statusEl.textContent = (profileRes && profileRes.error) || '请先在 zremote.cn 登录并填写网申档案'
      return { filled: 0, attached: false }
    }

    const { profile, defaultResume } = profileRes.data || {}
    const p = profile || {}
    const fields = Array.from(document.querySelectorAll('input, textarea'))
    let filled = 0

    for (const el of fields) {
      if (!isVisibleEditable(el)) continue
      const sig = getFieldLabelText(el)
      const val = matchFieldValue(sig, el, p)
      if (val && setNativeValue(el, val)) {
        filled++
      }
    }

    let attached = false
    if (defaultResume && defaultResume.hasFile && defaultResume.id) {
      statusEl.textContent = `已填 ${filled} 项，正在自动挂载 ${defaultResume.fileName}...`
      const fileRes = await chrome.runtime.sendMessage({
        type: 'FETCH_RESUME_FILE',
        resumeId: defaultResume.id,
        fileName: defaultResume.fileName
      })
      if (fileRes && fileRes.ok && fileRes.data && fileRes.data.base64) {
        const fileObj = base64ToFile(fileRes.data.base64, fileRes.data.fileName, fileRes.data.mimeType)
        attached = attachResumeToFileInputs(fileObj)
      }
    }

    if (filled === 0 && !attached) {
      statusEl.textContent = '未检测到可填字段（请先点开页面上的 Apply 表单再试）'
    } else {
      const resumeText = attached ? ` · 已挂载 ${defaultResume.fileName}` : ''
      statusEl.textContent = `✓ 已填充 ${filled} 项${resumeText}，请核对后手动提交`
    }
    return { filled, attached }
  }

  async function markApplied(statusEl) {
    statusEl.textContent = '正在同步已投递状态到真远程...'
    const res = await chrome.runtime.sendMessage({
      type: 'MARK_APPLIED',
      url: window.location.href
    })
    if (res && res.ok && res.data && res.data.matched) {
      statusEl.textContent = `✓ 已同步「${res.data.company}」为已投递！`
    } else {
      statusEl.textContent = (res && (res.data?.message || res.error)) || '同步完成'
    }
  }

  function isBasicProfileField(sig) {
    return /\b(e-?mail|phone|mobile|telephone|first[\s_-]?name|last[\s_-]?name|full[\s_-]?name|your name|linkedin|github|gitlab|portfolio|website|current company|location|city)\b/.test(sig)
  }

  function collectCustomQuestionFields() {
    const fields = Array.from(document.querySelectorAll('textarea, input[type="text"], input:not([type])'))
    const items = []
    for (const el of fields) {
      if (!isVisibleEditable(el)) continue
      if ((el.value || '').trim().length > 0) continue
      const sig = getFieldLabelText(el)
      if (!sig || sig.length < 4) continue
      if (el.tagName === 'INPUT' && isBasicProfileField(sig)) continue
      if (el.tagName === 'INPUT' && !/\b(why|salary|compensation|expect|timezone|time zone|overlap|visa|sponsor|authorized|notice|start date|years|experience|hear about|remote|location|relocate)\b|薪资|时区|经验|为什么|到岗/.test(sig)) {
        continue
      }
      items.push({ id: `q_${items.length}`, el, label: sig.slice(0, 240) })
      if (items.length >= 8) break
    }
    return items
  }

  async function runAiAnswerQuestions(statusEl, currentQueueItem) {
    const targets = collectCustomQuestionFields()
    if (!targets.length) {
      statusEl.textContent = '未检测到待填写的开放式问答题（已有内容不会被覆盖）'
      return 0
    }
    statusEl.textContent = `正在为 ${targets.length} 道开放题生成精准回答...`
    const jdText = (document.body?.innerText || '').replace(/\s+/g, ' ').slice(0, 1500)
    const res = await chrome.runtime.sendMessage({
      type: 'ANSWER_CUSTOM_QUESTIONS',
      payload: {
        company: (currentQueueItem && currentQueueItem.company) || '',
        title: (currentQueueItem && currentQueueItem.title) || document.title || '',
        jobDescription: jdText,
        questions: targets.map((t) => ({ id: t.id, label: t.label }))
      }
    })
    if (!res || !res.ok) {
      statusEl.textContent = (res && res.error) || 'AI 代答失败，请确认已在 zremote.cn 登录'
      return 0
    }
    const answers = (res.data && res.data.answers) || {}
    let filled = 0
    for (const t of targets) {
      const ans = answers[t.id]
      if (ans && setNativeValue(t.el, ans)) {
        filled++
      }
    }
    const modeLabel = res.data?.mode === 'LLM' ? 'AI' : '档案规则'
    statusEl.textContent = `✓ 已通过${modeLabel}代答 ${filled} 道开放题，请核对后手动提交`
    return filled
  }

  function mountWidget() {
    if (document.getElementById('zremote-ats-root')) return
    const root = document.createElement('div')
    root.id = 'zremote-ats-root'
    root.innerHTML = `
      <div class="zr-panel" id="zr-panel" style="display:none;">
        <div class="zr-head">
          <div class="zr-brand">
            <span class="zr-logo">Z</span>
            <div class="zr-brand-text">
              <div class="zr-title">真远程一键填表 v1.2</div>
              <div class="zr-sub">已识别：${ATS_NAME}</div>
            </div>
          </div>
          <button type="button" class="zr-close" id="zr-close" aria-label="收起">✕</button>
        </div>
        <div class="zr-queue-bar" id="zr-queue-bar" style="display:none;">
          <div class="zr-queue-meta" id="zr-queue-meta">连投队列</div>
          <div class="zr-queue-actions">
            <button type="button" class="zr-qbtn zr-qbtn-next" id="zr-q-next">✅ 已提交，投下一个 →</button>
            <button type="button" class="zr-qbtn zr-qbtn-skip" id="zr-q-skip">⏭ 跳过</button>
            <button type="button" class="zr-qbtn zr-qbtn-stop" id="zr-q-stop">结束</button>
          </div>
        </div>
        <div class="zr-login-tip" id="zr-login-tip" style="display:none;">
          🔐 当前站点需要登录：请直接在本浏览器登录你的账号，登录后点下方回填即可（密码仅留本机，绝不上传真远程）
        </div>
        <div class="zr-body">
          <button type="button" class="zr-btn zr-btn-primary" id="zr-fill-btn">⚡ 一键填充信息 + 挂载简历</button>
          <button type="button" class="zr-btn zr-btn-ai" id="zr-ai-btn">✨ AI 代答开放式问答题</button>
          <button type="button" class="zr-btn zr-btn-ghost" id="zr-applied-btn">✓ 标记已在真远程投递</button>
          <div class="zr-status" id="zr-status">安全模式：仅自动回填，绝不代点提交</div>
        </div>
      </div>
      <button type="button" class="zr-fab" id="zr-fab">
        <span class="zr-fab-logo">Z</span>
        <span id="zr-fab-text">一键填表</span>
      </button>
    `
    document.body.appendChild(root)

    const panel = root.querySelector('#zr-panel')
    const fab = root.querySelector('#zr-fab')
    const fabText = root.querySelector('#zr-fab-text')
    const closeBtn = root.querySelector('#zr-close')
    const fillBtn = root.querySelector('#zr-fill-btn')
    const aiBtn = root.querySelector('#zr-ai-btn')
    const appliedBtn = root.querySelector('#zr-applied-btn')
    const statusEl = root.querySelector('#zr-status')
    const queueBar = root.querySelector('#zr-queue-bar')
    const queueMeta = root.querySelector('#zr-queue-meta')
    const qNextBtn = root.querySelector('#zr-q-next')
    const qSkipBtn = root.querySelector('#zr-q-skip')
    const qStopBtn = root.querySelector('#zr-q-stop')
    const loginTipEl = root.querySelector('#zr-login-tip')

    let activeQueue = null

    function refreshLoginTip() {
      if (isLoginWallPage()) {
        loginTipEl.style.display = 'block'
        panel.style.display = 'block'
      } else {
        loginTipEl.style.display = 'none'
      }
    }

    async function loadQueueState() {
      try {
        const res = await chrome.runtime.sendMessage({ type: 'GET_APPLY_QUEUE' })
        if (res && res.ok && res.queue && res.queue.items && res.queue.items.length) {
          activeQueue = res.queue
          const idx = activeQueue.index || 0
          const total = activeQueue.items.length
          const cur = activeQueue.items[idx] || {}
          queueBar.style.display = 'block'
          queueMeta.textContent = `🚀 连投队列 ${idx + 1}/${total} · ${cur.company || cur.title || '当前岗位'}`
          fabText.textContent = `连投 ${idx + 1}/${total}`
          if (idx + 1 >= total) {
            qNextBtn.textContent = '✅ 已提交，完成本轮连投'
          }
          panel.style.display = 'block'
        } else {
          activeQueue = null
          queueBar.style.display = 'none'
          fabText.textContent = '一键填表'
        }
      } catch {
        // 忽略
      }
    }

    fab.addEventListener('click', () => {
      const open = panel.style.display !== 'none'
      panel.style.display = open ? 'none' : 'block'
    })
    closeBtn.addEventListener('click', () => {
      panel.style.display = 'none'
    })
    fillBtn.addEventListener('click', async () => {
      fillBtn.disabled = true
      try {
        await runAutofill(statusEl)
      } finally {
        fillBtn.disabled = false
      }
    })
    aiBtn.addEventListener('click', async () => {
      aiBtn.disabled = true
      try {
        const cur = activeQueue && activeQueue.items ? activeQueue.items[activeQueue.index || 0] : null
        await runAiAnswerQuestions(statusEl, cur)
      } finally {
        aiBtn.disabled = false
      }
    })
    appliedBtn.addEventListener('click', async () => {
      appliedBtn.disabled = true
      try {
        await markApplied(statusEl)
      } finally {
        appliedBtn.disabled = false
      }
    })

    qNextBtn.addEventListener('click', async () => {
      qNextBtn.disabled = true
      statusEl.textContent = '正在标记已投递并打开下一个岗位...'
      try {
        const res = await chrome.runtime.sendMessage({
          type: 'NEXT_APPLY_QUEUE',
          markApplied: true,
          url: window.location.href
        })
        if (res && res.done) {
          queueBar.style.display = 'none'
          fabText.textContent = '一键填表'
          statusEl.textContent = '🎉 本轮连投队列已全部完成！'
        }
      } finally {
        qNextBtn.disabled = false
      }
    })
    qSkipBtn.addEventListener('click', async () => {
      qSkipBtn.disabled = true
      try {
        const res = await chrome.runtime.sendMessage({ type: 'NEXT_APPLY_QUEUE', markApplied: false })
        if (res && res.done) {
          queueBar.style.display = 'none'
          fabText.textContent = '一键填表'
          statusEl.textContent = '已跳过最后一个岗位，队列结束'
        }
      } finally {
        qSkipBtn.disabled = false
      }
    })
    qStopBtn.addEventListener('click', async () => {
      await chrome.runtime.sendMessage({ type: 'CLEAR_APPLY_QUEUE' })
      activeQueue = null
      queueBar.style.display = 'none'
      fabText.textContent = '一键填表'
      statusEl.textContent = '已结束连投队列'
    })

    refreshLoginTip()
    loadQueueState()

    // 接收来自 popup 的快捷填表指令
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg && msg.type === 'TRIGGER_AUTOFILL') {
        panel.style.display = 'block'
        runAutofill(statusEl).then((r) => sendResponse({ ok: true, ...r }))
        return true
      }
    })
  }

  if (document.body) {
    mountWidget()
  } else {
    window.addEventListener('DOMContentLoaded', mountWidget)
  }
})()
