import { fileURLToPath, URL } from 'node:url'
import fs from 'node:fs'

import { defineConfig, type Plugin, type Connect } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import vueDevTools from 'vite-plugin-vue-devtools'

/** 原始 K8s 3D 沙盘源文件（保持内容与效果 100% 不变） */
const K8S_SANDBOX_SOURCE = fileURLToPath(
  new URL('../9-k8s/kubernetes_3d.html', import.meta.url),
)

const SANDBOX_ROUTE = '/k8s-sandbox.html'

/**
 * Vite 插件：把外部目录里的 kubernetes_3d.html 挂载到知识库中。
 * - dev / preview：中间件直接读取磁盘文件返回
 * - build：emitFile 注入到 dist，产物可独立部署
 */
function k8sSandboxPlugin(): Plugin {
  const middleware: Connect.NextHandleFunction = (req, res, next) => {
    const pathname = (req.url || '').split('?')[0]
    if (pathname !== SANDBOX_ROUTE) return next()

    try {
      const html = fs.readFileSync(K8S_SANDBOX_SOURCE)
      res.statusCode = 200
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.setHeader('Cache-Control', 'no-store')
      res.end(html)
    } catch {
      res.statusCode = 500
      res.setHeader('Content-Type', 'text/plain; charset=utf-8')
      res.end('[k8s-sandbox] 无法读取源文件：' + K8S_SANDBOX_SOURCE)
    }
  }

  return {
    name: 'k8s-sandbox',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
    generateBundle() {
      try {
        this.emitFile({
          type: 'asset',
          fileName: 'k8s-sandbox.html',
          source: fs.readFileSync(K8S_SANDBOX_SOURCE),
        })
      } catch {
        console.warn('[k8s-sandbox] 构建时未找到源文件，已跳过注入。')
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueJsx(), vueDevTools(), k8sSandboxPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
