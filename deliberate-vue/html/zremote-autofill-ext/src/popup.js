const connBadge = document.getElementById('conn-badge')
const loggedOutBox = document.getElementById('logged-out-box')
const loggedInBox = document.getElementById('logged-in-box')
const pctText = document.getElementById('pct-text')
const pctBar = document.getElementById('pct-bar')
const profileSummary = document.getElementById('profile-summary')
const resumeSummary = document.getElementById('resume-summary')
const popupMsg = document.getElementById('popup-msg')

const clipBtn = document.getElementById('clip-current-btn')
const clipResultCard = document.getElementById('clip-result-card')
const clipScoreBadge = document.getElementById('clip-score-badge')
const clipStatusTag = document.getElementById('clip-status-tag')
const clipJobTitle = document.getElementById('clip-job-title')
const clipJobMeta = document.getElementById('clip-job-meta')
const clipReason = document.getElementById('clip-reason')
const openClipMatchBtn = document.getElementById('open-clip-match-btn')

let currentApiBase = 'https://zremote.cn'
let lastClippedMatchId = null

async function initPopup() {
  const sessionRes = await chrome.runtime.sendMessage({ type: 'GET_SESSION' })
  currentApiBase = (sessionRes && sessionRes.apiBase) || 'https://zremote.cn'

  if (!sessionRes || !sessionRes.hasToken) {
    connBadge.textContent = '未同步'
    loggedOutBox.style.display = 'block'
    loggedInBox.style.display = 'none'
    return
  }

  const profileRes = await chrome.runtime.sendMessage({ type: 'FETCH_APPLY_PROFILE' })
  if (!profileRes || !profileRes.ok) {
    connBadge.textContent = '需重登'
    loggedOutBox.style.display = 'block'
    loggedInBox.style.display = 'none'
    return
  }

  connBadge.textContent = '已同步'
  connBadge.classList.add('ok')
  loggedOutBox.style.display = 'none'
  loggedInBox.style.display = 'block'

  const { profile, defaultResume, completenessPercent } = profileRes.data || {}
  const pct = Number(completenessPercent || 0)
  pctText.textContent = `${pct}%`
  pctBar.style.width = `${pct}%`

  const name = (profile && (profile.fullName || profile.email)) || '未填写姓名'
  const loc = (profile && profile.location) || '未填城市/时区'
  profileSummary.textContent = `档案：${name} · ${loc}`
  resumeSummary.textContent = defaultResume && defaultResume.hasFile
    ? `默认简历：✓ ${defaultResume.fileName}（支持自动挂载）`
    : '默认简历：尚未上传 PDF/Word 文件'
}

/**
 * 注入到当前任意招聘网页中执行的轻量抓取器（优先解析 Schema.org JobPosting JSON-LD，次选常见 DOM 与正文）。
 */
function extractJobFromPage() {
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim()
  const metaContent = (selector) => {
    const el = document.querySelector(selector)
    return el ? clean(el.getAttribute('content')) : ''
  }

  let title = ''
  let company = ''
  let location = ''
  let descriptionText = ''

  // 1. 优先读取标准 Schema.org JobPosting JSON-LD（LinkedIn / Greenhouse / Lever / Workday / 大多数官网均支持）
  const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'))
  for (const s of scripts) {
    try {
      const parsed = JSON.parse(s.textContent || '')
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed['@graph'])
          ? parsed['@graph']
          : [parsed]
      const jp = list.find((item) => item && (item['@type'] === 'JobPosting' || (Array.isArray(item['@type']) && item['@type'].includes('JobPosting'))))
      if (jp) {
        if (!title && jp.title) title = clean(jp.title)
        if (!company && jp.hiringOrganization && jp.hiringOrganization.name) {
          company = clean(jp.hiringOrganization.name)
        }
        if (!location && jp.jobLocation) {
          const locObj = Array.isArray(jp.jobLocation) ? jp.jobLocation[0] : jp.jobLocation
          const addr = locObj && locObj.address
          if (typeof addr === 'string') {
            location = clean(addr)
          } else if (addr) {
            location = clean([addr.addressLocality, addr.addressRegion, addr.addressCountry].filter(Boolean).join(', '))
          }
        }
        if (!descriptionText && jp.description) {
          const div = document.createElement('div')
          div.innerHTML = jp.description
          descriptionText = clean(div.innerText || div.textContent)
        }
      }
    } catch {
      // 忽略畸形 JSON-LD
    }
  }

  // 2. DOM 兜底提取标题
  if (!title) {
    const h1 = document.querySelector('h1')
    title = clean(h1 ? h1.innerText : '') || metaContent('meta[property="og:title"]') || clean(document.title)
    if (title.includes(' | ')) title = clean(title.split(' | ')[0])
    if (title.includes(' - ') && title.length > 48) title = clean(title.split(' - ')[0])
  }

  // 3. DOM 兜底提取公司名
  if (!company) {
    const companySel = [
      '.job-details-jobs-unified-top-card__company-name',
      '.topcard__org-name-link',
      '[data-qa="company-name"]',
      '.company-name'
    ]
    for (const sel of companySel) {
      const el = document.querySelector(sel)
      if (el && clean(el.innerText)) {
        company = clean(el.innerText)
        break
      }
    }
  }
  if (!company) {
    const ogSite = metaContent('meta[property="og:site_name"]')
    if (ogSite && !/linkedin|greenhouse|lever|ashby|workable|indeed/i.test(ogSite)) {
      company = ogSite
    }
  }
  if (!company && document.title.includes(' at ')) {
    company = clean(document.title.split(' at ').slice(-1)[0].split(/[|\-–]/)[0])
  }

  // 4. DOM 兜底提取正文 JD（截取前 6000 字符，保护带宽与算分速度）
  if (!descriptionText) {
    const mainEl = document.querySelector(
      '.jobs-description__content, .description__text, [data-qa="job-description"], main, article'
    )
    descriptionText = clean((mainEl || document.body).innerText || '').slice(0, 6000)
  } else {
    descriptionText = descriptionText.slice(0, 6000)
  }

  return {
    url: window.location.href,
    title,
    company,
    location,
    descriptionText
  }
}

clipBtn.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab || !tab.id || !tab.url || !tab.url.startsWith('http')) {
    popupMsg.textContent = '请在具体的海外招聘网页（http/https）点击剪藏'
    return
  }

  clipBtn.disabled = true
  clipBtn.textContent = '⏳ 正在抓取 JD 并计算匹配分...'
  popupMsg.textContent = ''
  try {
    const injected = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractJobFromPage
    })
    const payload = injected && injected[0] && injected[0].result
    if (!payload || !payload.title) {
      throw new Error('未能从当前页面识别到岗位标题')
    }

    const res = await chrome.runtime.sendMessage({
      type: 'CLIP_EXTERNAL_JOB',
      payload
    })
    if (!res || !res.ok) {
      throw new Error((res && res.error) || '剪藏失败')
    }

    const data = res.data || {}
    lastClippedMatchId = data.matchId || data.id || null
    clipScoreBadge.textContent = `${data.finalScore ?? 60} 分`
    clipStatusTag.textContent = data.alreadyExisted ? '✓ 已在看板中（已更新）' : '✓ 已收藏进看板'
    clipJobTitle.textContent = data.titleZh || data.title || payload.title
    clipJobMeta.textContent = `${data.company || payload.company || '外部公司'} · ${data.jobCategoryLabel || '远程岗位'}`
    const firstReason = (data.matchReasons || '').split(/\n|；/).filter(Boolean)[0] || '已归档至真远程「我的匹配」求职看板'
    clipReason.textContent = firstReason
    clipResultCard.style.display = 'block'
    popupMsg.textContent = data.hasResume
      ? '已基于你的默认简历完成即时打分！'
      : '已收藏！上传默认简历后可获得精准 AI 匹配分'
  } catch (e) {
    popupMsg.textContent = `剪藏失败：${e.message || '当前页面不支持脚本读取'}`
  } finally {
    clipBtn.disabled = false
    clipBtn.textContent = '📌 剪藏当前招聘页到真远程并算分'
  }
})

openClipMatchBtn.addEventListener('click', () => {
  const suffix = lastClippedMatchId ? `/matches?open=${lastClippedMatchId}` : '/matches'
  chrome.tabs.create({ url: `${currentApiBase}${suffix}` })
})

document.getElementById('open-site-btn').addEventListener('click', () => {
  chrome.tabs.create({ url: `${currentApiBase}/resumes` })
})

document.getElementById('edit-vault-btn').addEventListener('click', () => {
  chrome.tabs.create({ url: `${currentApiBase}/resumes` })
})

document.getElementById('fill-current-btn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab || !tab.id) return
  try {
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'TRIGGER_AUTOFILL' })
    if (res && res.ok) {
      popupMsg.textContent = `✓ 已填充 ${res.filled || 0} 项${res.attached ? '并挂载简历' : ''}`
    } else {
      popupMsg.textContent = '请先切换到 Greenhouse / Lever / Recruitee 等投递页'
    }
  } catch {
    popupMsg.textContent = '当前页面不是受支持的 ATS 投递表单页'
  }
})

initPopup()
