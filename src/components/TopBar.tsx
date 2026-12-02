import { NAV_SECTIONS } from '../content/nav'
import { profile } from '../content/profile'
import { useScrollProgress } from '../hooks/useScrollProgress'

interface TopBarProps {
  activeSection: string
  onOpenPalette: () => void
}

export function TopBar({ activeSection, onOpenPalette }: TopBarProps) {
  const progress = useScrollProgress()

  return (
    <header className="topbar">
      <div className="topbar__inner">
        <a className="brand" href="#top" aria-label="回到页面顶部">
          <span className="dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="brand__path">
            <span className="brand__user">yufji</span>
            <span className="brand__muted">@resume</span>
            <span className="brand__prompt">:~$</span>
          </span>
        </a>

        <nav className="topbar__nav" aria-label="页面章节">
          {NAV_SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className={activeSection === section.id ? 'is-active' : undefined}
              aria-current={activeSection === section.id ? 'true' : undefined}
            >
              {section.label}
            </a>
          ))}
        </nav>

        <div className="topbar__actions">
          <button type="button" className="kbd-btn" onClick={onOpenPalette} aria-label="打开命令面板">
            <kbd className="kbd-btn__keys">⌘K</kbd>
            <span className="kbd-btn__label kbd-btn__label--desktop">命令</span>
            <span className="kbd-btn__label kbd-btn__label--mobile">目录</span>
          </button>
          <a
            className="topbar__github"
            href={profile.github}
            target="_blank"
            rel="noreferrer noopener"
          >
            GitHub <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
      <div className="topbar__progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${progress})` }} />
      </div>
    </header>
  )
}