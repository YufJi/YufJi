import { readFileSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { Profile, Project } from '../types.ts'
import { ContentError } from './text.ts'
import { parseProject } from './project.ts'
import { parseProfile } from './profile.ts'

export interface ResumeData {
  profile: Profile
  projects: Project[]
}

interface ProjectEntry {
  file: string
  name: string
  role: string
  order: number
}

const ENTRY = /^(\d+)\.\s*\[(.+?)\]\(<(.+?)>\)\s*[｜|]\s*(.+?)\s*[｜|]\s*(.+?)\s*$/

/** `简历/项目经历.md` 是项目的 manifest：顺序、角色、周期以它为准 */
function parseProjectIndex(raw: string, file: string): Map<string, ProjectEntry> {
  const entries = new Map<string, ProjectEntry>()
  for (const line of raw.split('\n')) {
    const match = line.trim().match(ENTRY)
    if (!match) continue
    const [, orderText, name, href, role] = match
    const order = Number(orderText)
    const target = basename(href)
    if (entries.has(target)) throw new ContentError(file, `项目出现多次：${target}`)
    entries.set(target, { file: target, name: name.trim(), role: role.trim(), order })
  }
  if (entries.size === 0) throw new ContentError(file, '没有解析到任何项目条目')
  return entries
}

/** 读取 简历/ 下的全部 Markdown，编译成站点数据；任何结构问题都在构建期报错 */
export function loadResume(root: string): ResumeData {
  const resumeDir = join(root, '简历')
  const projectDir = join(resumeDir, '项目经历')

  const entries = parseProjectIndex(
    readFileSync(join(resumeDir, '项目经历.md'), 'utf8'),
    '简历/项目经历.md',
  )

  const files = readdirSync(projectDir)
    .filter((file) => file.endsWith('.md'))
    .sort()

  const parsed = files.map((file) => {
    const item = parseProject(readFileSync(join(projectDir, file), 'utf8'), file)
    const entry = entries.get(file)
    if (!entry) throw new ContentError(file, '没有出现在 简历/项目经历.md 的项目列表里')

    // manifest 是顺序与角色的唯一来源；frontmatter 里的同名字段只作兜底
    const project = { ...item.project, role: entry.role || item.project.role }
    if (!project.role) throw new ContentError(file, '项目角色为空')

    return { order: entry.order, project }
  })

  const ids = new Set<string>()
  const orders = new Set<number>()
  for (const item of parsed) {
    if (ids.has(item.project.id)) throw new ContentError(item.project.fileName, `项目 id「${item.project.id}」重复`)
    ids.add(item.project.id)
    if (orders.has(item.order)) throw new ContentError(item.project.fileName, `项目 order「${item.order}」重复`)
    orders.add(item.order)
  }

  parsed.sort((a, b) => a.order - b.order)
  const projects = parsed.map((item) => item.project)

  for (const entry of entries.values()) {
    if (!files.includes(entry.file)) {
      throw new ContentError('简历/项目经历.md', `引用了不存在的文件：${entry.file}`)
    }
  }

  const profile = parseProfile(
    readFileSync(join(resumeDir, 'index.md'), 'utf8'),
    '简历/index.md',
    projects.map((project) => project.id),
  )

  return { profile, projects }
}
