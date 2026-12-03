import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'
import type { Plugin } from 'vite'

const VIRTUAL_ID = 'virtual:mermaid-svg'
const RESOLVED_ID = '\0' + VIRTUAL_ID
const require = createRequire(import.meta.url)

/** 与站点暗色主题对齐的 mermaid 变量 */
const SCREEN_THEME = {
  background: 'transparent',
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, "PingFang SC", sans-serif',
  fontSize: '13px',
  primaryColor: '#0c1117',
  primaryTextColor: '#e9eef4',
  primaryBorderColor: 'rgba(232, 237, 243, 0.22)',
  secondaryColor: '#111821',
  tertiaryColor: '#0a0e13',
  mainBkg: '#0c1117',
  nodeBorder: 'rgba(232, 237, 243, 0.22)',
  lineColor: 'rgba(232, 237, 243, 0.4)',
  textColor: '#9aa7b4',
  clusterBkg: 'rgba(69, 224, 160, 0.06)',
  clusterBorder: 'rgba(69, 224, 160, 0.25)',
  edgeLabelBackground: '#0a0e13',
  titleColor: '#e9eef4',
}

/** 打印版：白底、深字、灰线 */
const PRINT_THEME = {
  background: '#ffffff',
  fontFamily: '"PingFang SC", "Microsoft YaHei", -apple-system, sans-serif',
  fontSize: '13px',
  primaryColor: '#ffffff',
  primaryTextColor: '#101418',
  primaryBorderColor: '#c9d1d9',
  secondaryColor: '#f5f7f8',
  tertiaryColor: '#fbfcfd',
  mainBkg: '#ffffff',
  nodeBorder: '#c9d1d9',
  lineColor: '#8a97a5',
  textColor: '#33404a',
  clusterBkg: '#f7faf8',
  clusterBorder: '#a9bdb4',
  edgeLabelBackground: '#ffffff',
  titleColor: '#000000',
}

interface RenderedDiagram {
  screen: string
  print: string
}

interface DiagramManifest {
  screen: string
  print: string
}

function findChrome(): string {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean) as string[]

  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate
  }

  // 兜底：Playwright 缓存的 headless shell
  const cacheDir = join(homedir(), 'Library/Caches/ms-playwright')
  if (existsSync(cacheDir)) {
    for (const name of readdirSync(cacheDir)) {
      if (!name.startsWith('chromium_headless_shell')) continue
      const archDir = readdirSync(join(cacheDir, name)).find((dir) => dir.startsWith('chrome-headless-shell'))
      if (!archDir) continue
      const binary = join(cacheDir, name, archDir, 'chrome-headless-shell')
      if (existsSync(binary)) return binary
    }
  }

  throw new Error(
    '找不到 Chrome/Chromium。请设置 CHROME_PATH 指向可执行文件，或在 CI 中安装 Chrome 后再构建。',
  )
}

/** 从 简历 下的 Markdown 中收集 site:figure 注释紧跟的 mermaid 代码 */
function collectDiagrams(root: string): Map<string, string> {
  const resumeDir = join(root, '简历')
  const files = [join(resumeDir, 'index.md')]

  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.md')) files.push(full)
    }
  }
  walk(join(resumeDir, '项目经历'))

  const diagrams = new Map<string, string>()

  for (const file of files) {
    const lines = readFileSync(file, 'utf8').split('\n')
    for (let i = 0; i < lines.length; i++) {
      const match = (lines[i] ?? '').match(/<!--\s*site:figure\s+([\w-]+)\s*-->/)
      if (!match) continue
      const kind = match[1]

      let j = i + 1
      while (j < lines.length && (lines[j] ?? '').trim() === '') j++
      if (!(lines[j] ?? '').trim().startsWith('```mermaid')) {
        throw new Error(`${basename(file)}: site:figure ${kind} 后面没有紧跟 mermaid 代码块`)
      }

      const code: string[] = []
      j++
      while (j < lines.length && !(lines[j] ?? '').trim().startsWith('```')) {
        code.push(lines[j] ?? '')
        j++
      }
      i = j

      const source = code.join('\n').trim()
      const existing = diagrams.get(kind)
      if (existing && existing !== source) {
        throw new Error(`图表 kind「${kind}」在多处出现且内容不同，无法确定渲染哪一份`)
      }
      diagrams.set(kind, source)
    }
  }

  return diagrams
}

function createRenderer(root: string) {
  const cacheDir = join(root, 'node_modules/.cache/mermaid-svg')
  let browserPromise: Promise<import('puppeteer-core').Browser> | undefined
  let mermaidPath: string | undefined

  const getBrowser = async () => {
    if (!browserPromise) {
      const puppeteer = (await import('puppeteer-core')).default
      const executablePath = findChrome()
      browserPromise = puppeteer.launch({
        executablePath,
        headless: executablePath.includes('headless-shell') ? 'shell' : true,
        args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'],
      })
    }
    return browserPromise
  }

  const getMermaidPath = () => {
    if (!mermaidPath) {
      mermaidPath = createRequire(join(root, 'package.json')).resolve('mermaid/dist/mermaid.min.js')
    }
    return mermaidPath
  }

  const render = async (code: string, themeName: 'screen' | 'print'): Promise<string> => {
    const themeVariables = themeName === 'screen' ? SCREEN_THEME : PRINT_THEME
    const config = {
      startOnLoad: false,
      securityLevel: 'strict',
      htmlLabels: false,
      theme: 'base',
      themeVariables,
      flowchart: { htmlLabels: false, curve: 'basis', useMaxWidth: true },
      fontFamily: themeVariables.fontFamily,
      fontSize: themeVariables.fontSize,
    }

    const hash = createHash('sha1')
      .update(code)
      .update(themeName)
      .update(JSON.stringify(config))
      .digest('hex')
      .slice(0, 16)
    const cacheFile = join(cacheDir, `${hash}.svg`)
    if (existsSync(cacheFile)) return readFileSync(cacheFile, 'utf8')

    const browser = await getBrowser()
    const page = await browser.newPage()
    try {
      await page.setContent('<!doctype html><html><body style="margin:0;background:transparent"></body></html>')
      await page.addScriptTag({ path: getMermaidPath() })
      const svg = await page.evaluate(
        async ({ code, config }) => {
          // @ts-expect-error 浏览器里注入的全局 mermaid
          window.mermaid.initialize(config)
          // @ts-expect-error 浏览器里注入的全局 mermaid
          const result = await window.mermaid.render(`m-${Math.random().toString(36).slice(2)}`, code)
          return result.svg as string
        },
        { code, config },
      )
      mkdirSync(cacheDir, { recursive: true })
      writeFileSync(cacheFile, svg)
      return svg
    } finally {
      await page.close()
    }
  }

  return {
    async renderAll(
      diagrams: Map<string, string>,
    ): Promise<Record<string, RenderedDiagram>> {
      const result: Record<string, RenderedDiagram> = {}
      for (const [kind, code] of diagrams) {
        result[kind] = {
          screen: await render(code, 'screen'),
          print: await render(code, 'print'),
        }
      }
      return result
    },
    async close() {
      if (browserPromise) {
        const browser = await browserPromise
        await browser.close()
        browserPromise = undefined
      }
    },
  }
}

/**
 * 构建期把 Markdown 里的 mermaid 渲染成 SVG：
 * - md 是图的唯一来源，站点不再手写图组件
 * - 生成 screen / print 两套主题，前端直接引用 data URI
 * - 结果按内容 hash 缓存在 node_modules/.cache/mermaid-svg
 */
export function mermaidPlugin(): Plugin {
  let root = process.cwd()
  let resumeDir = ''
  let isBuild = false
  let renderer: ReturnType<typeof createRenderer> | null = null
  const getRenderer = () => {
    renderer = renderer ?? createRenderer(root)
    return renderer
  }

  return {
    name: 'yufji-mermaid-svg',
    configResolved(config) {
      root = config.root
      resumeDir = join(root, '简历')
      isBuild = config.command === 'build'
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null
    },
    async load(id) {
      if (id !== RESOLVED_ID) return null
      const diagrams = collectDiagrams(root)
      const rendered = await getRenderer().renderAll(diagrams)

      // 产物落到 public/diagrams，前端按 URL 引用，避免把 SVG 内联进 JS
      const outDir = join(root, 'public/diagrams')
      mkdirSync(outDir, { recursive: true })
      const manifest: Record<string, DiagramManifest> = {}
      for (const [kind, svgPair] of Object.entries(rendered)) {
        const entry: DiagramManifest = { screen: '', print: '' }
        for (const theme of ['screen', 'print'] as const) {
          const svg = svgPair[theme]
          const hash = createHash('sha1').update(svg).digest('hex').slice(0, 8)
          const file = `${kind}.${theme}.${hash}.svg`
          const target = join(outDir, file)
          if (!existsSync(target)) writeFileSync(target, svg)
          entry[theme] = `diagrams/${file}`
        }
        manifest[kind] = entry
      }
      return `export const diagrams = ${JSON.stringify(manifest)}`
    },
    handleHotUpdate({ file, server }) {
      if (!file.startsWith(resumeDir)) return
      const module = server.moduleGraph.getModuleById(RESOLVED_ID)
      if (module) server.moduleGraph.invalidateModule(module)
      // 整页刷新由 resume-plugin 负责，这里只失效图表模块
    },
    buildStart() {
      if (isBuild) rmSync(join(root, 'public/diagrams'), { recursive: true, force: true })
    },
    async buildEnd() {
      if (renderer) await renderer.close()
    },
    configureServer(server) {
      server.httpServer?.once('close', () => {
        if (renderer) void renderer.close()
      })
    },
  }
}
