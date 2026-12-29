const DEFAULT_API_BASE = 'https://zremote.cn'
const STORAGE_KEY = 'zremote_ext_session'
const QUEUE_KEY = 'zremote_apply_queue'

async function getQueue() {
  const res = await chrome.storage.local.get(QUEUE_KEY)
  const q = res[QUEUE_KEY]
  if (!q || !Array.isArray(q.items) || q.items.length === 0) {
    return null
  }
  return q
}

async function saveQueue(queue) {
  if (!queue || !Array.isArray(queue.items) || queue.items.length === 0) {
    await chrome.storage.local.remove(QUEUE_KEY)
    return null
  }
  await chrome.storage.local.set({ [QUEUE_KEY]: queue })
  return queue
}

async function getSession() {
  const res = await chrome.storage.local.get(STORAGE_KEY)
  return res[STORAGE_KEY] || { token: '', apiBase: DEFAULT_API_BASE }
}

async function saveSession(patch) {
  const prev = await getSession()
  const next = {
    token: patch.token !== undefined ? patch.token : prev.token,
    apiBase: (patch.apiBase || prev.apiBase || DEFAULT_API_BASE).replace(/\/+$/, ''),
    syncedAt: Date.now()
  }
  await chrome.storage.local.set({ [STORAGE_KEY]: next })
  return next
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize)
    binary += String.fromCharCode.apply(null, slice)
  }
  return btoa(binary)
}

async function apiJson(path, options = {}) {
  const session = await getSession()
  if (!session.token) {
    throw new Error('尚未同步真远程登录态，请先打开 zremote.cn 登录一次')
  }
  const url = `${session.apiBase}${path}`
  const resp = await fetch(url, {
    method: options.method || 'GET',
    headers: {
      Authorization: `Bearer ${session.token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  })
  const data = await resp.json().catch(() => ({}))
  if (!resp.ok) {
    if (resp.status === 401) {
      await saveSession({ token: '' })
      throw new Error('登录态已过期，请重新打开 zremote.cn 登录')
    }
    throw new Error(data.message || `请求失败（${resp.status}）`)
  }
  return data
}

async function fetchResumeBinary(resumeId, fallbackName) {
  const session = await getSession()
  if (!session.token) {
    throw new Error('尚未登录真远程账号')
  }
  const url = `${session.apiBase}/api/me/resumes/${resumeId}/file`
  const resp = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${session.token}`
    }
  })
  if (!resp.ok) {
    throw new Error(`下载默认简历失败（${resp.status}）`)
  }
  const contentType = resp.headers.get('content-type') || 'application/pdf'
  const buf = await resp.arrayBuffer()
  return {
    base64: arrayBufferToBase64(buf),
    mimeType: contentType.split(';')[0].trim(),
    fileName: fallbackName || 'resume.pdf'
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  ;(async () => {
    try {
      if (msg.type === 'SYNC_TOKEN') {
        const saved = await saveSession({ token: msg.token || '', apiBase: msg.apiBase })
        sendResponse({ ok: true, hasToken: !!saved.token, apiBase: saved.apiBase })
        return
      }
      if (msg.type === 'GET_SESSION') {
        const s = await getSession()
        sendResponse({ ok: true, hasToken: !!s.token, apiBase: s.apiBase })
        return
      }
      if (msg.type === 'FETCH_APPLY_PROFILE') {
        const data = await apiJson('/api/me/apply-profile')
        sendResponse({ ok: true, data })
        return
      }
      if (msg.type === 'FETCH_RESUME_FILE') {
        const fileData = await fetchResumeBinary(msg.resumeId, msg.fileName)
        sendResponse({ ok: true, data: fileData })
        return
      }
      if (msg.type === 'MARK_APPLIED') {
        const data = await apiJson('/api/me/matches/mark-applied-by-url', {
          method: 'POST',
          body: { url: msg.url }
        })
        sendResponse({ ok: true, data })
        return
      }
      if (msg.type === 'CLIP_EXTERNAL_JOB') {
        const data = await apiJson('/api/me/matches/clip', {
          method: 'POST',
          body: msg.payload || {}
        })
        sendResponse({ ok: true, data })
        return
      }
      if (msg.type === 'ANSWER_CUSTOM_QUESTIONS') {
        const data = await apiJson('/api/me/apply-profile/answer-questions', {
          method: 'POST',
          body: msg.payload || {}
        })
        sendResponse({ ok: true, data })
        return
      }
      if (msg.type === 'START_APPLY_QUEUE') {
        const items = (msg.items || []).filter((it) => it && it.url).slice(0, 15)
        if (!items.length) {
          sendResponse({ ok: false, error: '队列中没有可打开的岗位链接' })
          return
        }
        const queue = await saveQueue({ items, index: 0, startedAt: Date.now() })
        await chrome.tabs.create({ url: items[0].url, active: true })
        sendResponse({ ok: true, queue })
        return
      }
      if (msg.type === 'GET_APPLY_QUEUE') {
        const queue = await getQueue()
        sendResponse({ ok: true, queue })
        return
      }
      if (msg.type === 'NEXT_APPLY_QUEUE') {
        const queue = await getQueue()
        if (!queue) {
          sendResponse({ ok: true, done: true, queue: null })
          return
        }
        if (msg.markApplied && msg.url) {
          try {
            await apiJson('/api/me/matches/mark-applied-by-url', {
              method: 'POST',
              body: { url: msg.url }
            })
          } catch {
            // 忽略未匹配的外部链接
          }
        }
        const nextIndex = (queue.index || 0) + 1
        if (nextIndex >= queue.items.length) {
          await saveQueue(null)
          sendResponse({ ok: true, done: true, queue: null })
          return
        }
        const nextQueue = await saveQueue({ ...queue, index: nextIndex })
        await chrome.tabs.create({ url: nextQueue.items[nextIndex].url, active: true })
        sendResponse({ ok: true, done: false, queue: nextQueue })
        return
      }
      if (msg.type === 'CLEAR_APPLY_QUEUE') {
        await saveQueue(null)
        sendResponse({ ok: true })
        return
      }
      sendResponse({ ok: false, error: '未知消息类型' })
    } catch (e) {
      sendResponse({ ok: false, error: e.message || '执行失败' })
    }
  })()
  return true
})
