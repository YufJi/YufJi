/**
 * 简历站点的内容模型。
 * 所有文案均来自仓库 `简历/` 下的 Markdown 文档，不新增事实、不夸大数字。
 */

/** 一段带可选小标题的条目，对应 Markdown 里的 `- **标题**：正文` */
export interface Bullet {
  label?: string
  text: string
}

export type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; text: string }
  | { type: 'bullets'; items: Bullet[] }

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

export interface Project {
  id: string
  /** 卡片上展示的「文件名」，呼应 Markdown 源文档 */
  fileName: string
  name: string
  role: string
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