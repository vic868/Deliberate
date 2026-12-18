/**
 * 通用 3D 沙盘主题 id 清单（纯数据，无任何场景依赖）
 * ------------------------------------------------------------------
 * 路由与通用视图只依赖这份清单，不会把庞大的场景 JSON 打进前端 bundle。
 *
 * 【如何新增一个 3D 沙盘主题】三步：
 *   1. 在 src/data/scenes/ 下新建 xxxScene.ts，导出符合 SCENE_SCHEMA 的对象
 *   2. 在 src/data/sceneRegistry.ts 里 import 并加一行注册
 *   3. 在本数组里加上菜单 id（与 menu.yaml 的 id 一致）
 * 菜单项会自动从占位页切换为 3D 沙盘页，无需改路由文件。
 */
export const SCENE_IDS = [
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
  'spring',
  'nginx',
] as const

export type SceneId = (typeof SCENE_IDS)[number]
