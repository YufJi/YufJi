import type { Profile } from './types.ts'

/** 站点元数据里与内容无关的静态部分 */
const SITE = {
  lang: 'zh-CN',
  themeColor: '#07090c',
  colorScheme: 'dark',
  ogType: 'website',
  keywords: [
    '御风',
    'YufJi',
    '跨端/全栈开发工程师',
    'Agent',
    'SDD',
    'Language Server',
    '小程序引擎',
    '跨端',
    'Hybrid',
  ],
} as const

/**
 * 从简历内容派生 title / description / OG。
 * 所有字段都来自 简历/index.md，改文案只改 md；不要在视图层另写一份。
 */
export function buildSiteMeta(profile: Profile) {
  const title = `${profile.name} ${profile.alias} · ${profile.role}`
  const description = `${profile.name}（${profile.alias}）：${profile.summary}`

  return {
    ...SITE,
    title,
    description,
    author: profile.name,
    printTitle: `${profile.name}-${profile.role}-简历`,
  } as const
}
