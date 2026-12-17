/**
 * 知识库全局配置：菜单分组 + 技术领域卡片数据
 * 首页 3D 卡片与侧边栏菜单共用同一份数据源
 */

export interface TechItem {
  /** 路由 id */
  id: string
  /** 中文名 */
  name: string
  /** 英文 / 技术标识 */
  en: string
  /** 单个字符或 emoji 图标 */
  icon: string
  /** 霓虹主题色 */
  color: string
  /** 路由路径 */
  path: string
  /** 笔记数量 */
  count: number
  /** 一句话简介 */
  desc: string
  /** 是否为可用的完整页面（否则为占位页） */
  ready?: boolean
}

export interface MenuGroup {
  /** 分组中文名 */
  label: string
  /** 分组英文名 */
  en: string
  /** 分组图标 */
  icon: string
  items: TechItem[]
}

export const menuGroups: MenuGroup[] = [
  {
    label: '编程语言',
    en: 'LANGUAGE',
    icon: '⌘',
    items: [
      { id: 'java', name: 'Java', en: 'JAVA', icon: '☕', color: '#f8981d', path: '/java', count: 56, desc: 'JVM 生态 · 并发 · 集合 · 虚拟机' },
      { id: 'python', name: 'Python', en: 'PYTHON', icon: '🐍', color: '#4b8bbe', path: '/python', count: 18, desc: '基础语法 · 数据科学 · 自动化' },
    ],
  },
  {
    label: '数据与存储',
    en: 'DATA & STORAGE',
    icon: '▤',
    items: [
      { id: 'database', name: '数据库', en: 'DATABASE', icon: '▦', color: '#38bdf8', path: '/database', count: 15, desc: 'MySQL · 索引 · 事务 · 锁机制' },
      { id: 'redis', name: 'Redis', en: 'REDIS', icon: '◆', color: '#ff4d4f', path: '/redis', count: 5, desc: '缓存 · 数据结构 · 持久化' },
      { id: 'postgres', name: 'PostgreSQL', en: 'PGVECTOR', icon: '◈', color: '#7dd3fc', path: '/postgres', count: 22, desc: 'pgvector · 向量检索 · RAG' },
    ],
  },
  {
    label: '云原生与架构',
    en: 'CLOUD NATIVE',
    icon: '⬡',
    items: [
      { id: 'k8s', name: 'Kubernetes', en: 'KUBERNETES', icon: '⎈', color: '#326ce5', path: '/k8s', count: 18, desc: '3D 架构沙盘 · 控制平面 · 数据流', ready: true },
      { id: 'k8s-3d', name: 'K8s 3D 沙盘', en: 'K8S 3D SANDBOX', icon: '◈', color: '#22d3ee', path: '/k8s-3d', count: 10, desc: 'Vue + Three.js · 组件钻取 · 数据流演练', ready: true },
      { id: 'distributed', name: '分布式', en: 'DISTRIBUTED', icon: '⛓', color: '#a855f7', path: '/distributed', count: 14, desc: 'CAP · 一致性 · 微服务' },
      { id: 'ha', name: '高并发高可用', en: 'HIGH AVAILABILITY', icon: '⚡', color: '#f43f5e', path: '/ha', count: 15, desc: '限流 · 熔断 · 削峰填谷' },
      { id: 'docker', name: 'Docker', en: 'DOCKER', icon: '⬢', color: '#2496ed', path: '/docker', count: 8, desc: '镜像 · 容器 · 网络' },
    ],
  },
  {
    label: '中间件与大数据',
    en: 'MIDDLEWARE',
    icon: '⇄',
    items: [
      { id: 'mq', name: '消息队列', en: 'MESSAGE QUEUE', icon: '≋', color: '#f59e0b', path: '/mq', count: 23, desc: 'Kafka · RabbitMQ · RocketMQ' },
      { id: 'bigdata', name: '大数据', en: 'BIG DATA', icon: '◫', color: '#22c55e', path: '/bigdata', count: 56, desc: 'Flink · Spark · Hadoop' },
      { id: 'dwh', name: '数据仓库', en: 'DATA WAREHOUSE', icon: '▥', color: '#14b8a6', path: '/dwh', count: 8, desc: '维度建模 · OLAP · 分层' },
    ],
  },
  {
    label: 'AI 与框架',
    en: 'AI & FRAMEWORKS',
    icon: '✦',
    items: [
      { id: 'ai-agent', name: 'AI Agent', en: 'AI AGENT', icon: '✧', color: '#c084fc', path: '/ai-agent', count: 40, desc: '智能体 · 工具调用 · RAG' },
      { id: 'langchain', name: 'LangChain', en: 'LANGCHAIN', icon: '🔗', color: '#10b981', path: '/langchain', count: 23, desc: 'Chain · Agent · Memory' },
      { id: 'spring', name: 'Spring', en: 'SPRING', icon: '🍃', color: '#6ee7b7', path: '/spring', count: 14, desc: 'Spring Boot · IOC · AOP' },
      { id: 'nginx', name: 'Nginx', en: 'NGINX', icon: '◉', color: '#009639', path: '/nginx', count: 5, desc: '反向代理 · 负载均衡' },
    ],
  },
]

/** 扁平化的所有技术项，供首页 3D 卡片使用 */
export const allTechItems: TechItem[] = menuGroups.flatMap((g) => g.items)

/** 知识库总览统计 */
export const stats = {
  totalNotes: allTechItems.reduce((sum, item) => sum + item.count, 0),
  categories: allTechItems.length,
  groups: menuGroups.length,
}
