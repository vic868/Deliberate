/**
 * 知识库全局配置读取层
 * ------------------------------------------------------------
 * 菜单/卡片的唯一数据源是同目录下的 menu.yaml，本文件只负责：
 *   1. 解析 menu.yaml（内置轻量解析器，零第三方依赖）
 *   2. 导出类型与派生数据（扁平列表、统计）
 *
 * 想增删菜单，请直接编辑 menu.yaml，不要改这个文件。
 */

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

const ITEM_FIELDS = ['name', 'en', 'icon', 'color', 'path', 'count', 'desc', 'ready'] as const
const GROUP_FIELDS = ['en', 'icon'] as const

/** 去掉引号（支持单/双引号），并忽略引号后的行内注释 */
function parseScalar(raw: string): string | number | boolean {
  const v = raw.trim()
  const quote = v[0]
  if (quote === "'" || quote === '"') {
    const end = v.indexOf(quote, 1)
    return end > 0 ? v.slice(1, end) : v.slice(1)
  }
  const noComment = (v.split(/\s+#/)[0] ?? '').trim()
  if (noComment === 'true') return true
  if (noComment === 'false') return false
  if (/^-?\d+$/.test(noComment)) return Number(noComment)
  return noComment
}

/**
 * 针对 menu.yaml 固定结构的轻量解析器（无需 yaml 包）：
 *   groups:
 *     - label: '分组'      ← 新分组
 *       en: '...'
 *       items:
 *         - id: 'xxx'      ← 新菜单项
 *           name: '...'
 */
function parseMenu(text: string): MenuConfig {
  const groups: MenuGroup[] = []
  let group: MenuGroup | null = null
  let item: TechItem | null = null

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+$/, '')
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue

    // 新分组：以 "- label:" 开头
    const groupMatch = line.match(/^\s*-\s*label:\s*(.*)$/)
    if (groupMatch) {
      group = { label: String(parseScalar(groupMatch[1] ?? '')), en: '', icon: '', items: [] }
      groups.push(group)
      item = null
      continue
    }

    // 新菜单项：以 "- id:" 开头
    const itemMatch = line.match(/^\s*-\s*id:\s*(.*)$/)
    if (itemMatch && group) {
      item = {
        id: String(parseScalar(itemMatch[1] ?? '')),
        name: '', en: '', icon: '', color: '', path: '', count: 0, desc: '',
      }
      group.items.push(item)
      continue
    }

    // 普通字段：key: value（要求有前导空白，排除顶层 groups:）
    const fieldMatch = line.match(/^\s+([A-Za-z]+):\s*(.*)$/)
    if (!fieldMatch) continue
    const key = fieldMatch[1] ?? ''
    const value = parseScalar(fieldMatch[2] ?? '')

    if (item && (ITEM_FIELDS as readonly string[]).includes(key)) {
      ;(item as unknown as Record<string, unknown>)[key] = value
    } else if (group && !item && (GROUP_FIELDS as readonly string[]).includes(key)) {
      ;(group as unknown as Record<string, unknown>)[key] = value
    }
  }

  return { groups }
}

/** 解析 menu.yaml；解析失败时给出明确报错，避免静默变空菜单 */
let parsed: MenuConfig
try {
  parsed = parseMenu(menuYaml)
  if (!parsed.groups.length) throw new Error('menu.yaml 未解析出任何分组，请检查缩进格式')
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
