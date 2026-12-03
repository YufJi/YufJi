import { projects } from 'resume-data'

/** 内容来自 简历/项目经历/*.md，构建期按 frontmatter order 排序 */
export { projects }

export const projectById = (id: string) => projects.find((project) => project.id === id)
