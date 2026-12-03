import type { FigureKind } from '../content/types'
import { diagrams } from 'virtual:mermaid-svg'

const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`

/**
 * 图表块：Markdown 里的 mermaid 在构建期被渲染成 SVG，
 * 这里同时挂 screen / print 两套主题，由 CSS 按媒体切换。
 */
export function Figure({ kind }: { kind: FigureKind }) {
  const diagram = diagrams[kind]

  if (!diagram) {
    return (
      <figure className="figure-svg figure-svg--missing">
        图表「{kind}」未生成：请检查 Markdown 里的 site:figure 注释与 mermaid 代码块。
      </figure>
    )
  }

  return (
    <figure className="figure-svg">
      <img
        className="figure-svg__screen"
        src={asset(diagram.screen)}
        alt={`${kind} 架构图`}
        loading="lazy"
      />
      <img
        className="figure-svg__print"
        src={asset(diagram.print)}
        alt={`${kind} 架构图`}
        loading="lazy"
      />
    </figure>
  )
}
