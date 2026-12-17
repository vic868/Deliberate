import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import CategoryView from '../views/CategoryView.vue'

/** 所有分类菜单 id，与 knowledge.ts 中的 TechItem.id 对应 */
const categoryIds = [
  'java',
  'python',
  'database',
  'redis',
  'postgres',
  'distributed',
  'ha',
  'docker',
  'mq',
  'bigdata',
  'dwh',
  'ai-agent',
  'langchain',
  'spring',
  'nginx',
]

const categoryRoutes = categoryIds.map((id) => ({
  path: `/${id}`,
  name: id,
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
    /**
     * K8s 3D 沙盘：独立路由，懒加载专用视图。
     * 保持原 kubernetes_3d.html 的全部内容与交互效果。
     */
    {
      path: '/k8s',
      name: 'k8s',
      component: () => import('../views/K8sView.vue'),
    },
    /**
     * K8s 3D 沙盘（Vue 组件版）：纯 Three.js 实现的交互式架构沙盘，
     * 不依赖外网 CDN，支持组件钻取、数据流演练、YAML 视图。
     */
    {
      path: '/k8s-3d',
      name: 'k8s-3d',
      component: () => import('../components/K8sSandbox3D.vue'),
    },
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
