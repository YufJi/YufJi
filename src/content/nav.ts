/** 页面章节：导航、状态栏与命令面板共用同一份定义。 */
export const NAV_SECTIONS = [
  { id: 'capabilities', label: '优势', en: 'CAPABILITIES' },
  { id: 'experience', label: '经历', en: 'EXPERIENCE' },
  { id: 'projects', label: '项目', en: 'PROJECTS' },
  { id: 'keywords', label: '技能', en: 'STACK' },
  { id: 'contact', label: '联系', en: 'CONTACT' },
] as const

export const SECTION_IDS = NAV_SECTIONS.map((section) => section.id) as unknown as string[]

export function sectionLabel(id: string) {
  return NAV_SECTIONS.find((section) => section.id === id)?.label ?? '概览'
}