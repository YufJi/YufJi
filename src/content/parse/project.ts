import type { Bullet, Project, ProjectSection, Stat } from '../types.ts'
import { ContentError, splitFrontmatter, tokenize } from './text.ts'

function fail(file: string, message: string): never {
  throw new ContentError(file, message)
}

function requiredString(data: Record<string, unknown>, key: string, file: string): string {
  const value = data[key]
  if (typeof value !== 'string' || value.trim() === '') fail(file, `frontmatter 缺少字符串字段 ${key}`)
  return value.trim()
}

function optionalString(data: Record<string, unknown>, key: string, file: string): string | undefined {
  const value = data[key]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') fail(file, `frontmatter 字段 ${key} 必须是字符串`)
  return value.trim()
}

function stringArray(value: unknown, key: string, file: string): string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    fail(file, `frontmatter 字段 ${key} 必须是字符串数组`)
  }
  return value.map((item) => (item as string).trim()).filter(Boolean)
}

function parseStats(value: unknown, file: string): Stat[] {
  if (!Array.isArray(value) || value.length === 0) fail(file, 'frontmatter 字段 stats 必须是非空数组')
  return value.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) fail(file, `stats[${index}] 必须是对象`)
    const stat = item as Record<string, unknown>
    if (typeof stat.value !== 'string' || typeof stat.label !== 'string') {
      fail(file, `stats[${index}] 需要 value / label 字符串`)
    }
    return {
      value: stat.value.trim(),
      label: stat.label.trim(),
      ...(typeof stat.note === 'string' && stat.note.trim() ? { note: stat.note.trim() } : {}),
      ...(typeof stat.unit === 'string' && stat.unit.trim() ? { unit: stat.unit.trim() } : {}),
    }
  })
}

function parseLinks(value: unknown, file: string): { label: string; href: string }[] | undefined {
  if (value === undefined || value === null) return undefined
  if (!Array.isArray(value)) fail(file, 'frontmatter 字段 links 必须是数组')
  return value.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) fail(file, `links[${index}] 必须是对象`)
    const link = item as Record<string, unknown>
    if (typeof link.label !== 'string' || typeof link.href !== 'string') {
      fail(file, `links[${index}] 需要 label / href 字符串`)
    }
    return { label: link.label.trim(), href: link.href.trim() }
  })
}

function toBullet(text: string): Bullet {
  const labeled = text.match(/^\*\*(.+?)\*\*[：:]\s*(.*)$/s)
  if (labeled) return { label: labeled[1].trim(), text: labeled[2].trim() }
  return { text: text.trim() }
}

export interface ParsedProject {
  order: number
  project: Project
}

/** 把一个项目 Markdown 编译成站点使用的 Project */
export function parseProject(raw: string, fileName: string): ParsedProject {
  const { data, body } = splitFrontmatter(raw, fileName)

  const id = requiredString(data, 'id', fileName)
  const name = requiredString(data, 'name', fileName)
  const role = optionalString(data, 'role', fileName)
  const start = requiredString(data, 'start', fileName)
  const tagline = requiredString(data, 'tagline', fileName)
  const order = data.order === undefined ? 0 : Number(data.order)
  if (order !== 0 && (!Number.isInteger(order) || order <= 0)) fail(fileName, 'frontmatter 字段 order 必须是正整数')

  const end = data.end === undefined || data.end === null ? null : String(data.end)
  const stats = parseStats(data.stats, fileName)
  const highlights = stringArray(data.highlights, 'highlights', fileName)
  const links = parseLinks(data.links, fileName)

  const sections: ProjectSection[] = []
  const summaryParts: string[] = []
  let current: ProjectSection | null = null
  let keywords: string[] | null = null
  let inKeywords = false
  let sawTitle = false

  const warn = (message: string) => console.warn(`[resume] ${fileName}: ${message}`)

  for (const token of tokenize(body)) {
    if (token.type === 'heading') {
      if (token.depth === 1) {
        sawTitle = true
        if (token.text !== name) warn(`H1「${token.text}」与 frontmatter name「${name}」不一致，以 frontmatter 为准`)
        continue
      }
      if (token.depth === 2) {
        if (token.text === '技术关键词') {
          inKeywords = true
          current = null
          continue
        }
        inKeywords = false
        current = { title: token.text, blocks: [] }
        sections.push(current)
        continue
      }
      if (inKeywords) continue
      if (!current) fail(fileName, `二级标题「${token.text}」之前没有 H2 章节`)
      current.blocks.push({ type: 'h', text: token.text })
      continue
    }

    if (token.type === 'paragraph') {
      if (inKeywords) {
        keywords = token.text
          .split('、')
          .map((item) => item.trim())
          .filter(Boolean)
        continue
      }
      if (!current) {
        summaryParts.push(token.text)
      } else {
        current.blocks.push({ type: 'p', text: token.text })
      }
      continue
    }

    if (token.type === 'bullets') {
      if (!current || inKeywords) fail(fileName, '列表必须出现在某个 H2 章节内')
      current.blocks.push({ type: 'bullets', items: token.items.map(toBullet) })
      continue
    }

    if (token.type === 'quote') {
      if (!current || inKeywords) fail(fileName, '引用必须出现在某个 H2 章节内')
      if (!current.lead) current.lead = token.text
      else current.blocks.push({ type: 'p', text: token.text })
      continue
    }

    if (token.type === 'figure') {
      if (!current || inKeywords) fail(fileName, ':::figure 必须出现在某个 H2 章节内')
      current.blocks.push({ type: 'figure', kind: token.kind })
      continue
    }

    if (token.type === 'code') {
      // mermaid 是给 GitHub 看的源；站点渲染由前一行 <!-- site:figure kind --> 决定
      if (token.lang === 'mermaid') continue
      warn(`跳过 ${token.lang || '未标注语言'} 代码块`)
      continue
    }

    if (token.type === 'table') {
      warn('项目正文中的表格暂不渲染，已跳过')
      continue
    }

    if (token.type === 'comment') {
      // <!-- site:figure codewave-arch --> 让站点用组件渲染，后面的 mermaid 仅用于 GitHub
      const match = token.text.match(/^site:figure\s+([\w-]+)$/)
      if (match) {
        if (!current || inKeywords) fail(fileName, '<!-- site:figure --> 必须出现在某个 H2 章节内')
        current.blocks.push({ type: 'figure', kind: match[1] })
      }
      continue
    }
  }

  if (!sawTitle) warn('缺少 H1 标题')
  if (keywords === null) fail(fileName, '缺少「## 技术关键词」段落')

  const summary = optionalString(data, 'summary', fileName) ?? summaryParts.join('')
  if (!summary) fail(fileName, '缺少项目简介（H2 之前的段落）')

  const filled = sections.filter((section) => section.blocks.length > 0 || section.lead)
  if (filled.length !== sections.length) {
    warn(`忽略了 ${sections.length - filled.length} 个空章节`)
  }

  return {
    order,
    project: {
      id,
      fileName,
      name,
      ...(role ? { role } : {}),
      start,
      end,
      tagline,
      summary,
      stats,
      highlights,
      sections: filled,
      keywords,
      ...(links ? { links } : {}),
    },
  }
}
