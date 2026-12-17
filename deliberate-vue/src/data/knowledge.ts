/**
 * 知识库全局配置读取层
 * ------------------------------------------------------------
 * 菜单/卡片的唯一数据源是同目录下的 menu.yaml，本文件只负责：
 *   1. 解析 YAML（yaml 包）
 *   2. 导出类型与派生数据（扁平列表、统计）
 *
 * 想增删菜单，请直接编辑 menu.yaml，不要改这个文件。
 */

import { parse as parseYaml } from 'yaml'
import menuYaml from './menu.yaml?raw'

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

interface MenuConfig {
  groups: MenuGroup[]
}

/** 解析 menu.yaml；解析失败时给出明确报错，避免静默变空菜单 */
let parsed: MenuConfig
try {
  parsed = parseYaml(menuYaml) as MenuConfig
  if (!parsed || !Array.isArray(parsed.groups)) {
    throw new Error('menu.yaml 缺少 groups 数组')
  }
} catch (err) {
  console.error('[knowledge] 解析 src/data/menu.yaml 失败：', err)
  parsed = { groups: [] }
}

export const menuGroups: MenuGroup[] = parsed.groups

/** 扁平化的所有技术项，供首页 3D 卡片 / 分类页使用 */
export const allTechItems: TechItem[] = menuGroups.flatMap((g) => g.items ?? [])

/** 知识库总览统计 */
export const stats = {
  totalNotes: allTechItems.reduce((sum, item) => sum + (Number(item.count) || 0), 0),
  categories: allTechItems.length,
  groups: menuGroups.length,
}
