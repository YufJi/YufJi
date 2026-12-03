import { parse as parseYaml } from 'yaml'

/** 内容解析错误：构建期直接失败，带文件名，避免静默漏字段 */
export class ContentError extends Error {
  readonly file: string

  constructor(file: string, message: string) {
    super(`${file}: ${message}`)
    this.name = 'ContentError'
    this.file = file
  }
}

export interface ParsedDocument {
  data: Record<string, unknown>
  body: string
}

export function splitFrontmatter(raw: string, file: string): ParsedDocument {
  const text = raw.replace(/\r\n/g, '\n')
  if (!text.startsWith('---\n')) return { data: {}, body: text }

  const end = text.indexOf('\n---\n', 4)
  if (end === -1) throw new ContentError(file, 'frontmatter 缺少结束的 ---')

  let data: unknown
  try {
    data = parseYaml(text.slice(4, end))
  } catch (error) {
    throw new ContentError(file, `frontmatter YAML 解析失败：${(error as Error).message}`)
  }
  if (data !== null && (typeof data !== 'object' || Array.isArray(data))) {
    throw new ContentError(file, 'frontmatter 必须是 key-value 对象')
  }

  return { data: (data as Record<string, unknown> | null) ?? {}, body: text.slice(end + 5) }
}

export type Token =
  | { type: 'heading'; depth: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'bullets'; items: string[] }
  | { type: 'quote'; text: string }
  | { type: 'code'; lang: string; text: string }
  | { type: 'table'; header: string[]; rows: string[][] }
  | { type: 'figure'; kind: string }
  | { type: 'comment'; text: string }

const HEADING = /^(#{1,6})\s+(.+)$/
const BULLET = /^[-*]\s+/
const QUOTE = /^>\s?/
const COMMENT = /^<!--(.*)-->$/
const FIGURE = /^:::\s*figure\s*(?:\{\s*kind\s*=\s*["']?([\w-]+)["']?\s*\}|([\w-]+))\s*$/

function splitRow(line: string) {
  return line
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim())
}

const SEPARATOR_CELL = /^:?-{2,}:?$/

/**
 * 把正文切成块级 token。只支持简历用到的语法子集：
 * 标题、列表、引用、段落、表格、代码块、:::figure 指令、HTML 注释。
 */
export function tokenize(body: string): Token[] {
  const lines = body.split('\n')
  const tokens: Token[] = []
  let paragraph: string[] = []
  let i = 0

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      tokens.push({ type: 'paragraph', text: paragraph.join('').trim() })
      paragraph = []
    }
  }

  while (i < lines.length) {
    const line = lines[i] ?? ''
    const trimmed = line.trim()

    if (trimmed === '') {
      flushParagraph()
      i += 1
      continue
    }

    const heading = trimmed.match(HEADING)
    if (heading) {
      flushParagraph()
      tokens.push({ type: 'heading', depth: heading[1].length, text: heading[2].trim() })
      i += 1
      continue
    }

    if (trimmed.startsWith('```')) {
      flushParagraph()
      const lang = trimmed.slice(3).trim()
      const code: string[] = []
      i += 1
      while (i < lines.length && !(lines[i] ?? '').trim().startsWith('```')) {
        code.push(lines[i] ?? '')
        i += 1
      }
      i += 1
      tokens.push({ type: 'code', lang, text: code.join('\n') })
      continue
    }

    const figure = trimmed.match(FIGURE)
    if (figure) {
      flushParagraph()
      i += 1
      while (i < lines.length && (lines[i] ?? '').trim() !== ':::') i += 1
      i += 1
      tokens.push({ type: 'figure', kind: figure[1] ?? figure[2] ?? '' })
      continue
    }

    if (trimmed.startsWith('|')) {
      flushParagraph()
      const rows: string[][] = []
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('|')) {
        rows.push(splitRow((lines[i] ?? '').trim()))
        i += 1
      }
      const separator = rows.findIndex((row) => row.length > 0 && row.every((cell) => SEPARATOR_CELL.test(cell)))
      const header = rows[0] ?? []
      const dataRows = rows
        .slice(1)
        .filter((_, index) => index + 1 !== separator)
        .filter((row) => row.some((cell) => cell !== ''))
      tokens.push({ type: 'table', header, rows: dataRows })
      continue
    }

    if (QUOTE.test(trimmed)) {
      flushParagraph()
      const quote: string[] = []
      while (i < lines.length && QUOTE.test((lines[i] ?? '').trim())) {
        quote.push((lines[i] ?? '').trim().replace(QUOTE, ''))
        i += 1
      }
      tokens.push({ type: 'quote', text: quote.join('').trim() })
      continue
    }

    const comment = trimmed.match(COMMENT)
    if (comment) {
      const body = (comment[1] ?? '').trim()
      // 站点暂不渲染、但 GitHub 仍需展示的段落（例如 mermaid 图）
      if (body === 'site:ignore:start') {
        flushParagraph()
        i += 1
        while (i < lines.length && !/^<!--\s*site:ignore:end\s*-->$/.test((lines[i] ?? '').trim())) i += 1
        i += 1
        continue
      }
      flushParagraph()
      tokens.push({ type: 'comment', text: body })
      i += 1
      continue
    }

    if (BULLET.test(trimmed)) {
      flushParagraph()
      const items: string[] = []
      while (i < lines.length && BULLET.test((lines[i] ?? '').trim())) {
        items.push((lines[i] ?? '').trim().replace(BULLET, '').trim())
        i += 1
      }
      tokens.push({ type: 'bullets', items })
      continue
    }

    paragraph.push(trimmed)
    i += 1
  }

  flushParagraph()
  return tokens
}
