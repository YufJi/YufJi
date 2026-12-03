/**
 * 简历站点的内容模型。
 * 所有文案均来自仓库 `简历/` 下的 Markdown 文档，不新增事实、不夸大数字。
 */

/** 一段带可选小标题的条目，对应 Markdown 里的 `- **标题**：正文` */
export interface Bullet {
  label?: string
  text: string
}

/** 图表 kind：由 Markdown 里的 `<!-- site:figure kind -->` 定义，构建期渲染成 SVG */
export type FigureKind = string

export type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; text: string }
  | { type: 'bullets'; items: Bullet[] }
  | { type: 'figure'; kind: FigureKind }

export interface ProjectSection {
  title: string
  /** 章节摘要，可选，用于强调一句话结论 */
  lead?: string
  blocks: Block[]
}

export interface Stat {
  value: string
  /** 首屏指标的小号单位（如 %、年） */
  unit?: string
  label: string
  note?: string
}

export interface ExperienceGroup {
  period: string
  title: string
  bullets: Bullet[]
}

export interface Experience {
  company: string
  role: string
  start: string
  /** null 表示「至今」 */
  end: string | null
  scope: string
  bullets?: Bullet[]
  groups?: ExperienceGroup[]
  /** 补充技术栈说明（原文末行） */
  stack?: string
  /** 关联的项目抽屉 id */
  projectId?: string
}

export interface Advantage {
  id: string
  title: string
  text: string
  tags: string[]
}

export interface KeywordGroup {
  title: string
  items: string[]
}

export interface Education {
  school: string
  degree: string
  major: string
  period: string
}

/** 首页与经历区使用的内容模型，全部由 简历/index.md 解析而来 */
export interface Profile {
  name: string
  alias: string
  role: string
  headline: string
  email: string
  wechat?: string
  github: string
  openTo: string
  summary: string
  since: number
  focus: string[]
  advantages: Advantage[]
  experience: Experience[]
  education: Education
  keywordGroups: KeywordGroup[]
}

export interface Project {
  id: string
  /** 卡片上展示的「文件名」，呼应 Markdown 源文档 */
  fileName: string
  name: string
  role?: string
  start: string
  end: string | null
  tagline: string
  summary: string
  stats: Stat[]
  highlights: string[]
  sections: ProjectSection[]
  keywords: string[]
  links?: { label: string; href: string }[]
}