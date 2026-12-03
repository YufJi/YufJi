import type { Advantage, Bullet, Education, Experience, ExperienceGroup, KeywordGroup, Profile } from '../types.ts'
import { ContentError, splitFrontmatter, tokenize } from './text.ts'

function fail(file: string, message: string): never {
  throw new ContentError(file, message)
}

function requiredString(data: Record<string, unknown>, key: string, file: string): string {
  const value = data[key]
  if (typeof value !== 'string' || value.trim() === '') fail(file, `frontmatter 缺少字符串字段 ${key}`)
  return value.trim()
}

function stringArray(value: unknown, key: string, file: string): string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    fail(file, `frontmatter 字段 ${key} 必须是字符串数组`)
  }
  return value.map((item) => (item as string).trim()).filter(Boolean)
}

function toBullet(text: string): Bullet {
  const labeled = text.match(/^\*\*(.+?)\*\*[：:]\s*(.*)$/s)
  if (labeled) return { label: labeled[1].trim(), text: labeled[2].trim() }
  return { text: text.trim() }
}

const PERIOD = /(\d{4})\.(\d{2})\s*[-–—]\s*(至今|\d{4}\.\d{2})/

function toIsoMonth(year: string, month: string) {
  return `${year}-${month}`
}

/** 把「2019.08 - 2020.08」这类展示文本转成 en dash 的展示格式 */
function toDisplayPeriod(text: string) {
  return text.replace(/\s*[-–—]\s*/g, ' – ')
}

function parseExperienceHeading(text: string, file: string): { company: string; role: string; start: string; end: string | null } {
  const parts = text.split(/[｜|]/).map((part) => part.trim())
  if (parts.length < 3) fail(file, `工作经历标题需要「公司 ｜ 角色 ｜ 起止」三段：「${text}」`)

  const [company, role, period] = parts
  const match = period.match(PERIOD)
  if (!match) fail(file, `无法解析工作经历时间「${period}」`)

  const start = toIsoMonth(match[1], match[2])
  const end = match[3] === '至今' ? null : toIsoMonth(match[3].slice(0, 4), match[3].slice(5, 7))
  return { company, role, start, end }
}

function parseKeywordGroups(value: unknown, file: string): KeywordGroup[] {
  if (!Array.isArray(value) || value.length === 0) fail(file, 'frontmatter 字段 keywordGroups 必须是非空数组')
  return value.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) fail(file, `keywordGroups[${index}] 必须是对象`)
    const group = item as Record<string, unknown>
    if (typeof group.title !== 'string') fail(file, `keywordGroups[${index}] 缺少 title`)
    const items = stringArray(group.items, `keywordGroups[${index}].items`, file)
    return { title: group.title.trim(), items }
  })
}

function parseAdvantageTags(value: unknown, file: string): Map<string, string[]> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    fail(file, 'frontmatter 字段 advantageTags 必须是「标题 -> 标签数组」对象')
  }
  const tags = new Map<string, string[]>()
  for (const [key, items] of Object.entries(value as Record<string, unknown>)) {
    tags.set(key.replace(/\s+/g, ''), stringArray(items, `advantageTags.${key}`, file))
  }
  return tags
}

function parseEducation(table: { header: string[]; rows: string[][] }, file: string): Education {
  const row = table.rows[0]
  if (!row) fail(file, '教育经历表格缺少数据行')
  const index = (name: string) => table.header.findIndex((cell) => cell.includes(name))
  const pick = (name: string, fallback: number) => row[index(name) >= 0 ? index(name) : fallback]?.trim() ?? ''

  const education = {
    school: pick('学校', 0),
    degree: pick('学历', 1),
    major: pick('专业', 2),
    period: toDisplayPeriod(pick('时间', 3)),
  }
  if (!education.school) fail(file, '教育经历缺少学校')
  return education
}

/**
 * 把 简历/index.md 编译成站点 Profile。
 * 正文负责「个人优势 / 工作经历 / 教育经历」，frontmatter 负责身份、hero、标签与关键词分组。
 */
export function parseProfile(raw: string, file: string, projectIds: string[]): Profile {
  const { data, body } = splitFrontmatter(raw, file)

  const alias = requiredString(data, 'alias', file)
  const role = requiredString(data, 'role', file)
  const headline = requiredString(data, 'headline', file)
  const github = requiredString(data, 'github', file)
  const openTo = requiredString(data, 'openTo', file)
  const summary = requiredString(data, 'summary', file)
  const since = Number(data.since)
  if (!Number.isInteger(since)) fail(file, 'frontmatter 字段 since 必须是整数年份')

  const focus = stringArray(data.focus, 'focus', file)
  const advantageTags = parseAdvantageTags(data.advantageTags, file)
  const keywordGroups = parseKeywordGroups(data.keywordGroups, file)

  const advantages: Advantage[] = []
  const experience: Experience[] = []
  let education: Education | null = null

  let section: string | null = null
  let entry: Experience | null = null
  let group: ExperienceGroup | null = null
  let groupTitlePending = false
  let name = ''
  let email = ''
  let wechat: string | undefined

  const warn = (message: string) => console.warn(`[resume] ${file}: ${message}`)

  const finishEntry = () => {
    if (!entry) return
    if (group && !group.title) group.title = ''
    if (!entry.scope) entry.scope = ''
    experience.push(entry)
    entry = null
    group = null
    groupTitlePending = false
  }

  for (const token of tokenize(body)) {
    if (token.type === 'heading') {
      if (token.depth === 1) continue
      if (token.depth === 2) {
        finishEntry()
        section = token.text
        continue
      }
      if (token.depth === 3 && section === '工作经历') {
        finishEntry()
        const parsed = parseExperienceHeading(token.text, file)
        entry = { ...parsed, scope: '' }
        continue
      }
      continue
    }

    if (section === '基本信息' && token.type === 'bullets') {
      for (const item of token.items) {
        const match = item.match(/^(.+?)[：:]\s*(.+)$/)
        if (!match) continue
        const [, key, value] = match
        if (key === '姓名') name = value.trim()
        else if (key === '邮箱') email = value.trim()
        else if (key === '微信') wechat = value.trim()
      }
      continue
    }

    if (section === '个人优势' && token.type === 'bullets') {
      for (const item of token.items) {
        const bullet = toBullet(item)
        const title = bullet.label
        if (!title) fail(file, `个人优势条目需要加粗标题：「${item}」`)
        const tags = advantageTags.get(title.replace(/\s+/g, '')) ?? []
        if (tags.length === 0) warn(`个人优势「${title}」没有配置 advantageTags，标签为空`)
        advantages.push({ id: `adv-${advantages.length + 1}`, title, text: bullet.text, tags })
      }
      continue
    }

    if (section === '工作经历' && entry) {
      if (token.type === 'comment') {
        const projectId = token.text.match(/^project:\s*([\w-]+)$/)?.[1]
        if (projectId) {
          if (projectIds.length > 0 && !projectIds.includes(projectId)) {
            fail(file, `<!-- project: ${projectId} --> 对应的项目不存在`)
          }
          entry.projectId = projectId
        }
        continue
      }

      if (token.type === 'paragraph') {
        const boldOnly = token.text.match(/^\*\*(.+?)\*\*$/)
        if (token.text.startsWith('技术栈：')) {
          entry.stack = token.text.replace(/^技术栈：\s*/, '').trim()
          continue
        }
        if (boldOnly) {
          group = { period: toDisplayPeriod(boldOnly[1].trim()), title: '', bullets: [] }
          entry.groups = entry.groups ?? []
          entry.groups.push(group)
          groupTitlePending = true
          continue
        }
        if (groupTitlePending && group) {
          group.title = token.text
          groupTitlePending = false
          continue
        }
        if (!entry.scope) {
          entry.scope = token.text
          continue
        }
        warn(`工作经历「${entry.company}」中有一段未识别的正文，已忽略`)
        continue
      }

      if (token.type === 'bullets') {
        const bullets = token.items.map(toBullet)
        if (group) group.bullets.push(...bullets)
        else entry.bullets = [...(entry.bullets ?? []), ...bullets]
        continue
      }
    }

    if (section === '教育经历' && token.type === 'table') {
      education = parseEducation(token, file)
      continue
    }
  }

  finishEntry()

  if (!name) fail(file, '「## 基本信息」缺少姓名')
  if (!email) fail(file, '「## 基本信息」缺少邮箱')
  if (advantages.length === 0) fail(file, '缺少「## 个人优势」条目')
  if (experience.length === 0) fail(file, '缺少「## 工作经历」条目')
  if (!education) fail(file, '缺少「## 教育经历」表格')

  return {
    name,
    alias,
    role,
    headline,
    email,
    ...(wechat ? { wechat } : {}),
    github,
    openTo,
    summary,
    since,
    focus,
    advantages,
    experience,
    education,
    keywordGroups,
  }
}
