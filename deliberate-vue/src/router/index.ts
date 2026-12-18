import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import CategoryView from '../views/CategoryView.vue'
import { allTechItems } from '../data/knowledge'
import { SCENE_IDS } from '../data/sceneIds'

/**
 * 专属组件路由：这些菜单项由独立 Vue 组件实现，需在此显式注册。
 * 想接入新的自定义页面，在此添加，并把 menu.yaml 中该项的 ready 设为 true。
 */
const specialComponentRoutes = [
  {
    path: '/k8s',
    name: 'k8s',
    component: () => import('../views/K8sView.vue'),
  },
  {
    path: '/k8s-3d',
    name: 'k8s-3d',
    component: () => import('../components/K8sSandbox3D.vue'),
  },
  {
    path: '/kafka',
    name: 'kafka',
    component: () => import('../views/KafkaView.vue'),
  },
  {
    path: '/langchain',
    name: 'langchain',
    component: () => import('../views/LangChainSceneView.vue'),
  },
  {
    path: '/langchain-api',
    name: 'langchain-api',
    component: () => import('../views/LangChainApiView.vue'),
  },
  {
    path: '/langchain-course',
    name: 'langchain-course',
    component: () => import('../views/LangChainCourseView.vue'),
  },
]

/**
 * 通用 3D 沙盘路由：sceneIds.ts 里每个主题都由同一个 SceneSandboxView 承载。
 * 新增主题只需在 sceneIds.ts + sceneRegistry.ts 注册，无需改本文件。
 */
const sceneSandboxRoutes = SCENE_IDS.map((id) => ({
  path: '/' + id,
  name: id,
  component: () => import('../views/SceneSandboxView.vue'),
}))

/** 已由专属组件 / 通用沙盘接管的 id，不再生成通用分类页，避免路由重复 */
const specialIds = new Set<string>([
  ...specialComponentRoutes.map((r) => r.name),
  ...SCENE_IDS,
])

/**
 * 通用分类路由：从 menu.yaml 数据自动生成。
 * 在 menu.yaml 里新增一个普通分类菜单项后，这里会自动拥有对应路由，
 * 无需改本文件。
 */
const categoryRoutes = allTechItems
  .filter((item) => !specialIds.has(item.id))
  .map((item) => ({
    path: item.path || `/${item.id}`,
    name: item.id,
    component: CategoryView,
  }))

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    ...specialComponentRoutes,
    ...sceneSandboxRoutes,
    ...categoryRoutes,
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

export default router
