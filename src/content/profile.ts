import { profile as parsed } from 'resume-data'

/**
 * 内容来自 简历/index.md（构建期由 vite/resume-plugin 编译）。
 * 这里只补两个与仓库地址相关的站点常量。
 */
export const profile = {
  ...parsed,
  githubHandle: 'YufJi',
  resumeSource: `https://github.com/YufJi/YufJi/tree/main/${encodeURIComponent('简历')}`,
}
