import { join } from 'node:path'
import type { Plugin } from 'vite'
import { loadResume } from '../src/content/parse/index.ts'
import type { ResumeData } from '../src/content/parse/index.ts'

const VIRTUAL_ID = 'resume-data'
const RESOLVED_ID = '\0' + VIRTUAL_ID

/**
 * 把 简历/*.md 编译成 virtual:resume：
 * - 构建期解析，客户端不打包 markdown 解析器
 * - 修改 md 触发整页刷新（内容影响卡片/抽屉/打印，不做局部 HMR）
 */
export function resumePlugin(): Plugin {
  let root = process.cwd()
  let resumeDir = ''

  return {
    name: 'yufji-resume',
    configResolved(config) {
      root = config.root
      resumeDir = join(root, '简历')
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null
    },
    load(id) {
      if (id !== RESOLVED_ID) return null
      const data: ResumeData = loadResume(root)
      return [
        `export const profile = ${JSON.stringify(data.profile)}`,
        `export const projects = ${JSON.stringify(data.projects)}`,
      ].join('\n')
    },
    handleHotUpdate({ file, server }) {
      if (!file.startsWith(resumeDir)) return
      const module = server.moduleGraph.getModuleById(RESOLVED_ID)
      if (module) server.moduleGraph.invalidateModule(module)
      server.ws.send({ type: 'full-reload' })
      return []
    },
  }
}
