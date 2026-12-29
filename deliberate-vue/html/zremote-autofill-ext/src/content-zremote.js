/**
 * 运行在 zremote.cn / localhost 页面：
 * 自动将用户在网页端登录后的 JWT Token（zremote_jwt_token）同步给插件，实现 0 额外登录步骤。
 */
;(function syncZRemoteSession() {
  const TOKEN_KEY = 'zremote_jwt_token'

  // 向网页端注入已安装标识，便于真远程网页端免打扰跳过插件安装提示
  try {
    const ver = (chrome.runtime && chrome.runtime.getManifest && chrome.runtime.getManifest().version) || '1.1.0'
    document.documentElement.dataset.zremoteExtVersion = ver
  } catch {
    document.documentElement.dataset.zremoteExtVersion = '1.1.0'
  }

  function pushToken() {
    try {
      const token = window.localStorage.getItem(TOKEN_KEY) || ''
      const origin = window.location.origin
      // 本地开发 Vite 代理场景仍使用同源 /api
      chrome.runtime.sendMessage({
        type: 'SYNC_TOKEN',
        token,
        apiBase: origin
      })
    } catch {
      // 忽略扩展上下文失效
    }
  }

  pushToken()
  window.addEventListener('storage', (e) => {
    if (e.key === TOKEN_KEY) {
      pushToken()
    }
  })
  // 登录后同页 localStorage 变更不触发 storage 事件，低频轮询补齐一次
  let lastToken = window.localStorage.getItem(TOKEN_KEY) || ''
  setInterval(() => {
    const current = window.localStorage.getItem(TOKEN_KEY) || ''
    if (current !== lastToken) {
      lastToken = current
      pushToken()
    }
  }, 2500)

  // 接收 zremote.cn 网页端发起的多岗连投队列指令，转发给扩展后台逐个打开
  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data || event.data.type !== 'ZREMOTE_START_APPLY_QUEUE') {
      return
    }
    const items = Array.isArray(event.data.items) ? event.data.items : []
    try {
      chrome.runtime.sendMessage({ type: 'START_APPLY_QUEUE', items }, (res) => {
        window.postMessage(
          {
            type: 'ZREMOTE_APPLY_QUEUE_ACK',
            ok: !!(res && res.ok),
            count: items.length,
            error: (res && res.error) || ''
          },
          window.location.origin
        )
      })
    } catch {
      // 忽略扩展上下文失效
    }
  })
})()
