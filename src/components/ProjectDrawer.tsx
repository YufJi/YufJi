import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { projects } from '../content/projects'
import type { Project } from '../content/types'
import { durationLabel, periodLabel } from '../lib/dates'
import { useScrollLock } from '../hooks/useScrollLock'
import { Bullets } from './Bullets'
import { Figure } from './Figure'
import { RichText } from './RichText'

interface ProjectDrawerProps {
  project: Project | null
  onClose: () => void
  onOpenProject: (id: string) => void
}

const EXIT_MS = 300

export function ProjectDrawer({ project, onClose, onOpenProject }: ProjectDrawerProps) {
  const [mounted, setMounted] = useState(Boolean(project))
  const [open, setOpen] = useState(false)
  const [display, setDisplay] = useState<Project | null>(project)
  const panelRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const restoreFocusRef = useRef<HTMLElement | null>(null)

  useScrollLock(mounted)

  // 进出场：点击关闭时先播放 300ms 退场动画，再真正卸载。
  useEffect(() => {
    if (project) {
      setDisplay(project)
      setMounted(true)
      const frame = window.requestAnimationFrame(() => setOpen(true))
      return () => window.cancelAnimationFrame(frame)
    }

    setOpen(false)
    const timer = window.setTimeout(() => {
      setMounted(false)
      setDisplay(null)
    }, EXIT_MS)
    return () => window.clearTimeout(timer)
  }, [project])

  // 切换项目时回到顶部
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [display?.id])

  // 打开时聚焦关闭按钮，关闭后把焦点还给触发元素
  useEffect(() => {
    if (!project) return
    restoreFocusRef.current = document.activeElement as HTMLElement | null
    const timer = window.setTimeout(() => panelRef.current?.focus(), 60)
    return () => {
      window.clearTimeout(timer)
      restoreFocusRef.current?.focus?.()
    }
  }, [project])

  if (!mounted || !display) return null

  const index = projects.findIndex((item) => item.id === display.id)
  const previous = index > 0 ? projects[index - 1] : null
  const next = index >= 0 && index < projects.length - 1 ? projects[index + 1] : null

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onClose()
      return
    }
    if (event.key !== 'Tab') return

    const panel = panelRef.current
    if (!panel) return
    const focusables = Array.from(
      panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    )
    if (focusables.length === 0) return

    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    const active = document.activeElement
    const outside = !panel.contains(active) || active === panel

    if (outside || (event.shiftKey && active === first)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <>
      <div
        className={`drawer-backdrop${open ? ' is-open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`drawer${open ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        tabIndex={-1}
        ref={panelRef}
        onKeyDown={handleKeyDown}
      >
        <div className="drawer__chrome">
          <span className="dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="drawer__file">~/projects/{display.fileName}</span>
          <button
            type="button"
            className="drawer__close"
            onClick={onClose}
            aria-label="关闭项目详情"
          >
            <span aria-hidden="true">✕</span>
            <kbd>Esc</kbd>
          </button>
        </div>

        <div className="drawer__scroll" ref={scrollRef}>
          <header className="drawer__head">
            <p className="drawer__kicker">
              <span className="drawer__kicker-index">PROJECT {String(index + 1).padStart(2, '0')}</span>
              <span aria-hidden="true">/</span>
              <span>{periodLabel(display.start, display.end)}</span>
              <span aria-hidden="true">/</span>
              <span>{durationLabel(display.start, display.end)}</span>
            </p>

            <h2 className="drawer__title" id="drawer-title">
              {display.name}
            </h2>
            <p className="drawer__role">{display.role}</p>
            <p className="drawer__summary">{display.summary}</p>

            <ul className="drawer__stats">
              {display.stats.map((stat) => (
                <li key={stat.label}>
                  <p className="drawer__stat-value">{stat.value}</p>
                  <p className="drawer__stat-label">{stat.label}</p>
                  {stat.note ? <p className="drawer__stat-note">{stat.note}</p> : null}
                </li>
              ))}
            </ul>

            {display.links ? (
              <div className="drawer__links">
                {display.links.map((link) => (
                  <a
                    key={link.href}
                    className="btn btn--ghost btn--small"
                    href={link.href}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    {link.label}
                    <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
            ) : null}
          </header>

          <div className="drawer__content">
            {display.sections.map((section) => (
              <section className="doc-sec" key={section.title}>
                <h3 className="doc-sec__title">{section.title}</h3>
                {section.lead ? (
                  <p className="doc-sec__lead">
                    <RichText text={section.lead} />
                  </p>
                ) : null}
                {section.blocks.map((block, blockIndex) => {
                  if (block.type === 'h') {
                    return (
                      <h4 className="doc-subtitle" key={blockIndex}>
                        {block.text}
                      </h4>
                    )
                  }
                  if (block.type === 'p') {
                    return (
                      <p className="doc-p" key={blockIndex}>
                        <RichText text={block.text} />
                      </p>
                    )
                  }
                  if (block.type === 'figure') {
                    return <Figure key={blockIndex} kind={block.kind} />
                  }
                  return <Bullets key={blockIndex} items={block.items} />
                })}
              </section>
            ))}
          </div>

          <footer className="drawer__foot">
            <p className="drawer__foot-label">// 技术关键词</p>
            <ul className="drawer__keywords">
              {display.keywords.map((keyword) => (
                <li key={keyword}>{keyword}</li>
              ))}
            </ul>
            <p className="drawer__source">
              来源 / 简历/项目经历/{display.fileName}
            </p>

            <nav className="drawer__nav" aria-label="在项目之间切换">
              {previous ? (
                <button
                  type="button"
                  className="drawer__nav-item drawer__nav-item--prev"
                  onClick={() => onOpenProject(previous.id)}
                >
                  <span className="drawer__nav-label">← 上一个</span>
                  <span className="drawer__nav-name">{previous.name}</span>
                </button>
              ) : (
                <span />
              )}
              {next ? (
                <button
                  type="button"
                  className="drawer__nav-item drawer__nav-item--next"
                  onClick={() => onOpenProject(next.id)}
                >
                  <span className="drawer__nav-label">下一个 →</span>
                  <span className="drawer__nav-name">{next.name}</span>
                </button>
              ) : null}
            </nav>
          </footer>
        </div>
      </div>
    </>
  )
}