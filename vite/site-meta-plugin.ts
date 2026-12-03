import type { HtmlTagDescriptor, Plugin } from 'vite'
import { loadResume } from '../src/content/parse/index.ts'
import type { Profile } from '../src/content/types.ts'
import { buildSiteMeta } from '../src/content/site.ts'

/** 无 JavaScript 时的兜底内容：身份信息统一取自 profile，避免和页面正文脱节 */
function renderNoscript(profile: Profile): string {
  const githubLabel = profile.github.replace(/^https?:\/\//, '')

  return `
        <div style="max-width: 720px; margin: 64px auto; padding: 0 24px; color: #e9eef4; font-family: -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif; line-height: 1.8">
          <h1 style="font-size: 32px; margin: 0 0 8px">${profile.name} · ${profile.alias}</h1>
          <p style="color: #9aa7b4; margin: 0 0 16px">${profile.role}</p>
          <p style="margin: 0 0 8px">本页依赖 JavaScript 展示完整简历。请启用 JavaScript，或直接联系：</p>
          <p style="margin: 0 0 8px">
            邮箱：<a style="color: #45e0a0" href="mailto:${profile.email}">${profile.email}</a>
          </p>
          <p style="margin: 0">
            GitHub：<a style="color: #45e0a0" href="${profile.github}">${githubLabel}</a>
          </p>
        </div>`
}

/**
 * 把站点元数据注入 index.html。
 * 视图层（index.html）只保留 charset / viewport / favicon 这类静态骨架，
 * title、description、keywords、OG 全部由 src/content/site.ts 提供。
 */
export function siteMetaPlugin(): Plugin {
  let root = process.cwd()

  return {
    name: 'yufji-site-meta',
    configResolved(config) {
      root = config.root
    },
    transformIndexHtml(html) {
      const { profile } = loadResume(root)
      const siteMeta = buildSiteMeta(profile)

      const tags: HtmlTagDescriptor[] = [
        { tag: 'title', children: siteMeta.title, injectTo: 'head' },
        {
          tag: 'meta',
          attrs: { name: 'description', content: siteMeta.description },
          injectTo: 'head',
        },
        {
          tag: 'meta',
          attrs: { name: 'keywords', content: siteMeta.keywords.join(',') },
          injectTo: 'head',
        },
        {
          tag: 'meta',
          attrs: { name: 'author', content: siteMeta.author },
          injectTo: 'head',
        },
        {
          tag: 'meta',
          attrs: { name: 'theme-color', content: siteMeta.themeColor },
          injectTo: 'head',
        },
        {
          tag: 'meta',
          attrs: { name: 'color-scheme', content: siteMeta.colorScheme },
          injectTo: 'head',
        },
        {
          tag: 'meta',
          attrs: { property: 'og:type', content: siteMeta.ogType },
          injectTo: 'head',
        },
        {
          tag: 'meta',
          attrs: { property: 'og:title', content: siteMeta.title },
          injectTo: 'head',
        },
        {
          tag: 'meta',
          attrs: { property: 'og:description', content: siteMeta.description },
          injectTo: 'head',
        },
        { tag: 'noscript', children: renderNoscript(profile), injectTo: 'body-prepend' },
      ]

      return {
        html: html.replace(/<html lang="[^"]*">/, `<html lang="${siteMeta.lang}">`),
        tags,
      }
    },
  }
}
