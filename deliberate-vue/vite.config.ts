import { fileURLToPath, URL } from 'node:url'
import fs from 'node:fs'

import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import vueDevTools from 'vite-plugin-vue-devtools'
import KAFKA_SCENE from './src/data/kafkaScene'
import LANGCHAIN_SCENE from './src/data/langchainScene'
import { REGISTERED_SCENES } from './src/data/sceneRegistry'

/** 原始 K8s 3D 沙盘源文件（保持内容与效果 100% 不变） */
const K8S_SANDBOX_SOURCE = fileURLToPath(
  new URL('../9-k8s/kubernetes_3d.html', import.meta.url),
)

/** 通用 3D 知识引擎源文件（3d (1).html，作为 Kafka / LangChain 沙盘底座） */
const UNIVERSAL_ENGINE_SOURCE = fileURLToPath(
  new URL('../3-mq/2-Kafka/3d (1).html', import.meta.url),
)

/** 自包含的 LangChain 全景 API 浏览器（Miller Columns，无外部依赖） */
const LANGCHAIN_API_SOURCE = fileURLToPath(
  new URL('./html/langchain_miller_columns (1).html', import.meta.url),
)

/** 自包含的 LangChain 课程实战全景（20–28 章，代码 + 讲义重点，无外部依赖） */
const LANGCHAIN_COURSE_SOURCE = fileURLToPath(
  new URL('./html/langchain-course-atlas.html', import.meta.url),
)

const SANDBOX_ROUTE = '/k8s-sandbox.html'
const KAFKA_ROUTE = '/kafka-sandbox.html'
const LANGCHAIN_ROUTE = '/langchain-sandbox.html'
const LANGCHAIN_API_ROUTE = '/langchain-api.html'
const LANGCHAIN_COURSE_ROUTE = '/langchain-course.html'

/**
 * 读取沙盘 HTML，并在不改动磁盘源文件的前提下注入通信脚本：
 * 1) 点击 3D 组件时，把节点数据 + 组件在屏幕上的投影坐标发给父页面，
 *    由 Vue 层在该坐标旁渲染带箭头的浮动介绍卡片；
 * 2) 点击空白处时通知父页面关闭卡片。
 * 原页面自身的效果与内容全部保留。
 */
function readSandboxHtml(): string {
  let html = fs.readFileSync(K8S_SANDBOX_SOURCE, 'utf-8')

  const anchor = 'function focusAndSelectNode(n) {'
  const bridge =
    anchor +
    '\n      try {' +
    '\n        var __p = new THREE.Vector3(n.pos[0], n.pos[1], n.pos[2]);' +
    '\n        __p.project(camera);' +
    '\n        var __r = renderer.domElement.getBoundingClientRect();' +
    '\n        window.parent.postMessage({ __k8sKb: true, type: \'K8S_NODE_SELECT\', node: n,' +
    ' x: (__p.x * 0.5 + 0.5) * __r.width + __r.left,' +
    ' y: (-__p.y * 0.5 + 0.5) * __r.height + __r.top }, \'*\');' +
    '\n      } catch (e) {}'

  if (html.includes(anchor)) {
    html = html.replace(anchor, bridge)
  }

  const deselectAnchor = 'if (hits.length > 0) focusAndSelectNode(hits[0].object.userData.nodeData);'
  const deselectBridge =
    deselectAnchor +
    "\n      else { try { window.parent.postMessage({ __k8sKb: true, type: 'K8S_NODE_DESELECT' }, '*'); } catch (e) {} }"

  if (html.includes(deselectAnchor)) {
    html = html.replace(deselectAnchor, deselectBridge)
  }

  return html
}

/**
 * 读取通用 3D 引擎 HTML，在不改动磁盘源文件的前提下注入 Kafka 场景：
 * 在 `const loadedThemes = [...BUILTIN_SCENES];` 之后把 Kafka 场景 unshift 到首位，
 * 引擎启动时 loadScene(loadedThemes[0]) 即默认渲染 Kafka，主题下拉框仍可切回 K8s/RAG。
 * 引擎自带的 3D/数据流/语音/详情/测验全部保留。
 */
function readKafkaHtml(): string {
  let html = fs.readFileSync(UNIVERSAL_ENGINE_SOURCE, 'utf-8')

  const anchor = 'const loadedThemes = [...BUILTIN_SCENES];'
  const sceneJson = JSON.stringify(KAFKA_SCENE)
  const injection =
    anchor +
    '\n    // === 知识库注入：Kafka 场景设为默认主题 ===' +
    '\n    try { loadedThemes.unshift(' + sceneJson + '); } catch (e) { console.warn("Kafka 场景注入失败", e); }'

  if (html.includes(anchor)) {
    html = html.replace(anchor, injection)
  } else {
    console.warn('[kafka-sandbox] 未找到注入锚点，将加载引擎默认场景')
  }
  return html
}

/**
 * 读取通用 3D 引擎 HTML，在不改动磁盘源文件的前提下注入 LangChain 场景：
 * 在 `const loadedThemes = [...BUILTIN_SCENES];` 之后把 LangChain 场景 unshift 到首位，
 * 引擎启动时 loadScene(loadedThemes[0]) 即默认渲染 LangChain，主题下拉框仍可切回 K8s/RAG/Kafka。
 * 庖丁解牛式场景：一条请求穿过入口 → LCEL 链 → Agent 循环 → 记忆可观测的完整旅程。
 */
function readLangchainHtml(): string {
  let html = fs.readFileSync(UNIVERSAL_ENGINE_SOURCE, 'utf-8')

  const anchor = 'const loadedThemes = [...BUILTIN_SCENES];'
  const sceneJson = JSON.stringify(LANGCHAIN_SCENE)
  const injection =
    anchor +
    '\n    // === 知识库注入：LangChain 庖丁解牛场景设为默认主题 ===' +
    '\n    try { loadedThemes.unshift(' + sceneJson + '); } catch (e) { console.warn("LangChain 场景注入失败", e); }'

  if (html.includes(anchor)) {
    html = html.replace(anchor, injection)
  } else {
    console.warn('[langchain-sandbox] 未找到注入锚点，将加载引擎默认场景')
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

/**
 * Vite 插件：把通用 3D 引擎（含注入的 Kafka 场景）挂载到知识库。
 * - dev / preview：中间件读盘返回注入后的 HTML
 * - build：emitFile 注入到 dist 产物
 */
function kafkaSandboxPlugin(): Plugin {
  return {
    name: 'kafka-sandbox',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if ((req.url || '').split('?')[0] !== KAFKA_ROUTE) return next()
        try {
          res.statusCode = 200
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(readKafkaHtml())
        } catch {
          res.statusCode = 500
          res.setHeader('Content-Type', 'text/plain; charset=utf-8')
          res.end('[kafka-sandbox] 无法读取源文件：' + UNIVERSAL_ENGINE_SOURCE)
        }
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if ((req.url || '').split('?')[0] !== KAFKA_ROUTE) return next()
        try {
          res.statusCode = 200
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(readKafkaHtml())
        } catch {
          res.statusCode = 500
          res.end('[kafka-sandbox] 无法读取源文件')
        }
      })
    },
    generateBundle() {
      try {
        this.emitFile({
          type: 'asset',
          fileName: 'kafka-sandbox.html',
          source: readKafkaHtml(),
        })
      } catch {
        console.warn('[kafka-sandbox] 构建时未找到源文件，已跳过注入。')
      }
    },
  }
}

/**
 * Vite 插件：把通用 3D 引擎（含注入的 LangChain 场景）挂载到知识库。
 * - dev / preview：中间件读盘返回注入后的 HTML
 * - build：emitFile 注入到 dist 产物
 */
function langchainSandboxPlugin(): Plugin {
  return {
    name: 'langchain-sandbox',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if ((req.url || '').split('?')[0] !== LANGCHAIN_ROUTE) return next()
        try {
          res.statusCode = 200
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(readLangchainHtml())
        } catch {
          res.statusCode = 500
          res.setHeader('Content-Type', 'text/plain; charset=utf-8')
          res.end('[langchain-sandbox] 无法读取源文件：' + UNIVERSAL_ENGINE_SOURCE)
        }
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if ((req.url || '').split('?')[0] !== LANGCHAIN_ROUTE) return next()
        try {
          res.statusCode = 200
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(readLangchainHtml())
        } catch {
          res.statusCode = 500
          res.end('[langchain-sandbox] 无法读取源文件')
        }
      })
    },
    generateBundle() {
      try {
        this.emitFile({
          type: 'asset',
          fileName: 'langchain-sandbox.html',
          source: readLangchainHtml(),
        })
      } catch {
        console.warn('[langchain-sandbox] 构建时未找到源文件，已跳过注入。')
      }
    },
  }
}

/**
 * Vite 插件：把自包含的 LangChain 全景 API 浏览器挂载到知识库。
 * 该文件无外部依赖、无需注入，只是原样提供。
 * - dev / preview：中间件读盘返回
 * - build：emitFile 注入到 dist 产物
 */
function langchainApiPlugin(): Plugin {
  return {
    name: 'langchain-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if ((req.url || '').split('?')[0] !== LANGCHAIN_API_ROUTE) return next()
        try {
          res.statusCode = 200
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(fs.readFileSync(LANGCHAIN_API_SOURCE))
        } catch {
          res.statusCode = 500
          res.setHeader('Content-Type', 'text/plain; charset=utf-8')
          res.end('[langchain-api] 无法读取源文件：' + LANGCHAIN_API_SOURCE)
        }
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if ((req.url || '').split('?')[0] !== LANGCHAIN_API_ROUTE) return next()
        try {
          res.statusCode = 200
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(fs.readFileSync(LANGCHAIN_API_SOURCE))
        } catch {
          res.statusCode = 500
          res.end('[langchain-api] 无法读取源文件')
        }
      })
    },
    generateBundle() {
      try {
        this.emitFile({
          type: 'asset',
          fileName: 'langchain-api.html',
          source: fs.readFileSync(LANGCHAIN_API_SOURCE),
        })
      } catch {
        console.warn('[langchain-api] 构建时未找到源文件，已跳过。')
      }
    },
  }
}

/**
 * Vite 插件：把自包含的 LangChain 课程实战全景挂载到知识库。
 * 该文件无外部依赖、无需注入，只是原样提供。
 */
function langchainCoursePlugin(): Plugin {
  return {
    name: 'langchain-course',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if ((req.url || '').split('?')[0] !== LANGCHAIN_COURSE_ROUTE) return next()
        try {
          res.statusCode = 200
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(fs.readFileSync(LANGCHAIN_COURSE_SOURCE))
        } catch {
          res.statusCode = 500
          res.setHeader('Content-Type', 'text/plain; charset=utf-8')
          res.end('[langchain-course] 无法读取源文件：' + LANGCHAIN_COURSE_SOURCE)
        }
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if ((req.url || '').split('?')[0] !== LANGCHAIN_COURSE_ROUTE) return next()
        try {
          res.statusCode = 200
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(fs.readFileSync(LANGCHAIN_COURSE_SOURCE))
        } catch {
          res.statusCode = 500
          res.end('[langchain-course] 无法读取源文件')
        }
      })
    },
    generateBundle() {
      try {
        this.emitFile({
          type: 'asset',
          fileName: 'langchain-course.html',
          source: fs.readFileSync(LANGCHAIN_COURSE_SOURCE),
        })
      } catch {
        console.warn('[langchain-course] 构建时未找到源文件，已跳过。')
      }
    },
  }
}

/**
 * 通用 3D 沙盘：把注册表里的每个场景注入通用引擎，生成 /{id}-sandbox.html。
 * 新增主题只需在 sceneRegistry.ts 加一行，无需改动本文件。
 */
function sceneSandboxHtml(scene: unknown): string {
  const html = fs.readFileSync(UNIVERSAL_ENGINE_SOURCE, 'utf-8')
  const anchor = 'const loadedThemes = [...BUILTIN_SCENES];'
  const injection =
    anchor +
    '\n    // === 知识库注入：通用主题场景设为默认 ===' +
    '\n    try { loadedThemes.unshift(' + JSON.stringify(scene) + '); } catch (e) { console.warn("场景注入失败", e); }'
  if (html.includes(anchor)) return html.replace(anchor, injection)
  console.warn('[scene-sandbox] 未找到注入锚点，将加载引擎默认场景')
  return html
}

function knowledgeSandboxPlugin(): Plugin {
  // 预生成每个主题路由 → HTML（读盘一次，dev/preview/build 复用）
  const cache = new Map<string, string>()
  for (const { id, scene } of REGISTERED_SCENES) {
    cache.set('/' + id + '-sandbox.html', sceneSandboxHtml(scene))
  }
  const send = (res: any, path: string) => {
    const body = cache.get(path)
    if (body === undefined) return false
    res.statusCode = 200
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.end(body)
    return true
  }
  return {
    name: 'knowledge-sandbox',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url || '').split('?')[0]
        if (send(res, path)) return
        next()
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url || '').split('?')[0]
        if (send(res, path)) return
        next()
      })
    },
    generateBundle() {
      for (const [path, body] of cache) {
        this.emitFile({ type: 'asset', fileName: path.replace(/^\//, ''), source: body })
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueJsx(),
    vueDevTools(),
    k8sSandboxPlugin(),
    kafkaSandboxPlugin(),
    langchainSandboxPlugin(),
    langchainApiPlugin(),
    langchainCoursePlugin(),
    knowledgeSandboxPlugin(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
