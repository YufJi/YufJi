import { projects } from '../content/projects'
import { durationLabel, periodLabel } from '../lib/dates'
import { Bullets } from './Bullets'
import { Figure } from './Figure'
import { RichText } from './RichText'

/**
 * 只在打印 / 导出 PDF 时出现的项目详情。
 * 屏幕上的详情放在抽屉里，而打印只能输出 DOM 中真实存在的内容，
 * 所以这里用同一份数据渲染一份「打印版」，保证 PDF 包含完整项目经历。
 */
export function PrintProjects() {
  return (
    <div className="print-only print-projects" aria-hidden="true">
      <p className="print-projects__note">{projects.length} 个项目 · 完整详情</p>

      {projects.map((project, index) => (
        <article className="print-project" key={project.id}>
          <header className="print-project__head">
            <p className="print-project__kicker">
              PROJECT {String(index + 1).padStart(2, '0')} / {periodLabel(project.start, project.end)} /{' '}
              {durationLabel(project.start, project.end)}
            </p>
            <h3 className="print-project__title">{project.name}</h3>
            <p className="print-project__role">{project.role}</p>
            <p className="print-project__summary">{project.summary}</p>

            <ul className="print-project__stats">
              {project.stats.map((stat) => (
                <li key={stat.label}>
                  <p className="print-stat__value">{stat.value}</p>
                  <p className="print-stat__label">{stat.label}</p>
                  {stat.note ? <p className="print-stat__note">{stat.note}</p> : null}
                </li>
              ))}
            </ul>

            {project.links ? (
              <p className="print-project__links">
                {project.links.map((link) => (
                  <span key={link.href}>
                    {link.label}：{link.href}
                  </span>
                ))}
              </p>
            ) : null}
          </header>

          <div className="print-project__body">
            {project.sections.map((section) => (
              <section className="print-sec" key={section.title}>
                <h4 className="print-sec__title">{section.title}</h4>
                {section.lead ? (
                  <p className="print-lead">
                    <RichText text={section.lead} />
                  </p>
                ) : null}
                {section.blocks.map((block, blockIndex) => {
                  if (block.type === 'h') {
                    return (
                      <h5 className="print-subtitle" key={blockIndex}>
                        {block.text}
                      </h5>
                    )
                  }
                  if (block.type === 'p') {
                    return (
                      <p className="print-p" key={blockIndex}>
                        <RichText text={block.text} />
                      </p>
                    )
                  }
                  if (block.type === 'figure') {
                    return <Figure key={blockIndex} kind={block.kind} />
                  }
                  return <Bullets key={blockIndex} items={block.items} className="print-list" />
                })}
              </section>
            ))}
          </div>

          <footer className="print-project__foot">
            <span className="print-keywords-label">技术关键词</span>
            <span className="print-keywords">{project.keywords.join('、')}</span>
          </footer>
        </article>
      ))}
    </div>
  )
}