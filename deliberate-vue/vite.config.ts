import { fileURLToPath, URL } from 'node:url'
import fs from 'node:fs'

import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import vueDevTools from 'vite-plugin-vue-devtools'

/** 原始 K8s 3D 沙盘源文件（保持内容与效果 100% 不变） */
const K8S_SANDBOX_SOURCE = fileURLToPath(
  new URL('../9-k8s/kubernetes_3d.html', import.meta.url),
)

const SANDBOX_ROUTE = '/k8s-sandbox.html'

/**
 * 读取沙盘 HTML，并在不改动磁盘源文件的前提下注入一段通信脚本：
 * 当用户点击 3D 组件（或左侧导航项）时，通过 postMessage 把节点数据发给父页面，
 * 由 Vue 层弹出「模块介绍」弹窗。原页面自身的效果与内容全部保留。
 */
function readSandboxHtml(): string {
  let html = fs.readFileSync(K8S_SANDBOX_SOURCE, 'utf-8')

  const anchor = 'function focusAndSelectNode(n) {'
  const bridge =
    anchor +
    "\n      try { window.parent.postMessage({ __k8sKb: true, type: 'K8S_NODE_SELECT', node: n }, '*'); } catch (e) {}"

  if (html.includes(anchor)) {
    html = html.replace(anchor, bridge)
  }
  return html
}

/**
 * Vite 插件：把外部目录里的 kubernetes_3d.html 挂载到知识库中。
 * - dev / preview：中间件直接读取磁盘文件返回
 * - build：emitFile 注入到 dist，产物可独立部署
 */
function k8sSandboxPlugin(): Plugin {
  return {
    name: 'k8s-sandbox',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if ((req.url || '').split('?')[0] !== SANDBOX_ROUTE) return next()
        try {
          res.statusCode = 200
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(readSandboxHtml())
        } catch {
          res.statusCode = 500
          res.setHeader('Content-Type', 'text/plain; charset=utf-8')
          res.end('[k8s-sandbox] 无法读取源文件：' + K8S_SANDBOX_SOURCE)
        }
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if ((req.url || '').split('?')[0] !== SANDBOX_ROUTE) return next()
        try {
          res.statusCode = 200
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(readSandboxHtml())
        } catch {
          res.statusCode = 500
          res.end('[k8s-sandbox] 无法读取源文件')
        }
      })
    },
    generateBundle() {
      try {
        this.emitFile({
          type: 'asset',
          fileName: 'k8s-sandbox.html',
          source: readSandboxHtml(),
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
