/**
 * 通用 3D 沙盘场景注册表
 * ------------------------------------------------------------------
 * 这是「场景对象」的唯一数据源：vite.config.ts 的 knowledgeSandboxPlugin
 * 遍历本表，把每个场景注入通用 3D 引擎，生成 /{id}-sandbox.html。
 *
 * 后端 id 与 sceneIds.ts / menu.yaml 中的 id 必须一致。
 * 新增主题：写一个场景文件 → 在此 import + 加一行 → 在 sceneIds.ts 加 id。
 */

import JAVA_SCENE from './scenes/javaScene'
import PYTHON_SCENE from './scenes/pythonScene'
import DATABASE_SCENE from './scenes/databaseScene'
import REDIS_SCENE from './scenes/redisScene'
import POSTGRES_SCENE from './scenes/postgresScene'
import DISTRIBUTED_SCENE from './scenes/distributedScene'
import HA_SCENE from './scenes/haScene'
import DOCKER_SCENE from './scenes/dockerScene'
import MQ_SCENE from './scenes/mqScene'
import BIGDATA_SCENE from './scenes/bigdataScene'
import DWH_SCENE from './scenes/dwhScene'
import AI_AGENT_SCENE from './scenes/aiAgentScene'
import SPRING_SCENE from './scenes/springScene'
import NGINX_SCENE from './scenes/nginxScene'

export interface RegisteredScene {
  /** 与菜单 id / 路由 id 一致 */
  id: string
  /** 沙盘标题（引擎内显示） */
  title: string
  /** 场景对象（SCENE_SCHEMA） */
  scene: unknown
}

export const REGISTERED_SCENES: RegisteredScene[] = [
  { id: 'java', title: 'Java 虚拟机与并发体系', scene: JAVA_SCENE },
  { id: 'python', title: 'Python 运行机制与数据科学', scene: PYTHON_SCENE },
  { id: 'database', title: 'MySQL 一条 SQL 的执行之旅', scene: DATABASE_SCENE },
  { id: 'redis', title: 'Redis 核心机制与数据流', scene: REDIS_SCENE },
  { id: 'postgres', title: 'PostgreSQL 与 pgvector 检索', scene: POSTGRES_SCENE },
  { id: 'distributed', title: '分布式系统核心机制', scene: DISTRIBUTED_SCENE },
  { id: 'ha', title: '高并发高可用三高架构', scene: HA_SCENE },
  { id: 'docker', title: 'Docker 镜像与容器运行时', scene: DOCKER_SCENE },
  { id: 'mq', title: '消息队列三剑客对比', scene: MQ_SCENE },
  { id: 'bigdata', title: '大数据计算引擎全景', scene: BIGDATA_SCENE },
  { id: 'dwh', title: '数据仓库分层与维度建模', scene: DWH_SCENE },
  { id: 'ai-agent', title: 'AI Agent 自主决策循环', scene: AI_AGENT_SCENE },
  { id: 'spring', title: 'Spring 一个 Bean 的诞生', scene: SPRING_SCENE },
  { id: 'nginx', title: 'Nginx 一个请求的处理之旅', scene: NGINX_SCENE },
]

export default REGISTERED_SCENES
