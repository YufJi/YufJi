import { sectionLabel } from '../content/nav'

interface StatusBarProps {
  activeSection: string
}

export function StatusBar({ activeSection }: StatusBarProps) {
  return (
    <div className="statusbar" aria-hidden="true">
      <div className="statusbar__inner">
        <span className="statusbar__left">
          <span className="statusbar__mode">NORMAL</span>
          <span className="statusbar__sep">│</span>
          <span>§ {sectionLabel(activeSection)}</span>
        </span>
        <span className="statusbar__right">
          <span>
            <kbd>⌘K</kbd> 命令
          </span>
          <span className="statusbar__sep">·</span>
          <span>
            <kbd>1</kbd>–<kbd>4</kbd> 项目
          </span>
          <span className="statusbar__sep">·</span>
          <span>
            <kbd>Esc</kbd> 关闭
          </span>
        </span>
      </div>
    </div>
  )
}