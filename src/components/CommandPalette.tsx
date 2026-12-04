import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { NAV_SECTIONS } from '../content/nav'
import { profile } from '../content/profile'
import { projects } from '../content/projects'
import { copyText } from '../lib/clipboard'
import { useScrollLock } from '../hooks/useScrollLock'

interface CommandPaletteProps {
  onClose: () => void
  onOpenProject: (id: string) => void
  onGoToSection: (id: string) => void
  onNotify: (message: string) => void
}

interface CommandItem {
  id: string
  label: string
  kind: '页面' | '项目' | '操作'
  hint: string
  keywords: string
  run: () => void
}

export function CommandPalette({
  onClose,
  onOpenProject,
  onGoToSection,
  onNotify,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  useScrollLock(true)

  const handleCopyEmail = useCallback(async () => {
    const ok = await copyText(profile.email)
    onNotify(ok ? `已复制 ${profile.email}` : '复制失败，请手动选择邮箱')
    onClose()
  }, [onClose, onNotify])

  const handleCopyWechat = useCallback(async () => {
    if (!profile.wechat) return
    const ok = await copyText(profile.wechat)
    onNotify(ok ? `已复制微信号 ${profile.wechat}` : '复制失败，请手动选择微信号')
    onClose()
  }, [onClose, onNotify])

  const items = useMemo<CommandItem[]>(() => {
    const sections: CommandItem[] = NAV_SECTIONS.map((section) => ({
      id: `nav-${section.id}`,
      label: `${section.label} · ${section.en}`,
      kind: '页面',
      hint: '跳转',
      keywords: `${section.en} section 章节`,
      run: () => {
        onClose()
        onGoToSection(section.id)
      },
    }))

    const projectItems: CommandItem[] = projects.map((project) => ({
      id: `project-${project.id}`,
      label: project.name,
      kind: '项目',
      hint: '打开详情',
      keywords: [project.role, project.tagline, project.fileName, ...project.keywords].join(' '),
      run: () => {
        onClose()
        onOpenProject(project.id)
      },
    }))

    const copyWechatActions: CommandItem[] = profile.wechat
      ? [
          {
            id: 'copy-wechat',
            label: '复制微信号',
            kind: '操作',
            hint: profile.wechat,
            keywords: '微信 wechat 联系 复制',
            run: () => {
              void handleCopyWechat()
            },
          },
        ]
      : []

    const actions: CommandItem[] = [
      {
        id: 'copy-email',
        label: '复制邮箱',
        kind: '操作',
        hint: profile.email,
        keywords: 'email mail 联系 复制',
        run: () => {
          void handleCopyEmail()
        },
      },
      ...copyWechatActions,
      {
        id: 'send-mail',
        label: '写邮件',
        kind: '操作',
        hint: profile.email,
        keywords: 'email mail 联系',
        run: () => {
          onClose()
          window.location.href = `mailto:${profile.email}`
        },
      },
      {
        id: 'github',
        label: '打开 GitHub',
        kind: '操作',
        hint: `github.com/${profile.githubHandle}`,
        keywords: 'github 代码 开源',
        run: () => {
          onClose()
          window.open(profile.github, '_blank', 'noopener,noreferrer')
        },
      },
      {
        id: 'resume-source',
        label: '查看简历源文件',
        kind: '操作',
        hint: 'Markdown',
        keywords: '简历 文档 md source',
        run: () => {
          onClose()
          window.open(profile.resumeSource, '_blank', 'noopener,noreferrer')
        },
      },
    ]

    return [...sections, ...projectItems, ...actions]
  }, [handleCopyEmail, handleCopyWechat, onClose, onGoToSection, onOpenProject])

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    if (!keyword) return items
    return items.filter((item) => `${item.label} ${item.keywords}`.toLowerCase().includes(keyword))
  }, [items, query])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const node = listRef.current?.children[activeIndex] as HTMLElement | undefined
    node?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  const runItem = (item: CommandItem | undefined) => {
    if (!item) return
    item.run()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => (filtered.length ? (index + 1) % filtered.length : 0))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => (filtered.length ? (index - 1 + filtered.length) % filtered.length : 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      runItem(filtered[activeIndex])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose()
    } else if (event.key === 'Tab') {
      event.preventDefault()
    }
  }

  return (
    <div
      className="palette-layer"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="palette" role="dialog" aria-modal="true" aria-label="命令面板">
        <div className="palette__bar">
          <span className="palette__prompt" aria-hidden="true">
            ❯
          </span>
          <input
            ref={inputRef}
            className="palette__input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入命令或搜索：项目 / 章节 / 邮箱 / 微信"
            aria-label="搜索命令"
            spellCheck={false}
            autoComplete="off"
          />
          <kbd>Esc</kbd>
        </div>

        <ul className="palette__list" ref={listRef}>
          {filtered.length === 0 ? (
            <li className="palette__empty">没有匹配的命令 · 试试「项目」「邮箱」「微信」「GitHub」</li>
          ) : (
            filtered.map((item, index) => (
              <li key={item.id}>
                <button
                  type="button"
                  tabIndex={-1}
                  className={`palette__item${index === activeIndex ? ' is-active' : ''}`}
                  onMouseMove={() => setActiveIndex(index)}
                  onClick={() => runItem(item)}
                >
                  <span className="palette__kind">{item.kind}</span>
                  <span className="palette__label">{item.label}</span>
                  <span className="palette__hint">{item.hint}</span>
                </button>
              </li>
            ))
          )}
        </ul>

        <div className="palette__foot">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> 选择
          </span>
          <span>
            <kbd>↵</kbd> 执行
          </span>
          <span>
            <kbd>Esc</kbd> 关闭
          </span>
        </div>
      </div>
    </div>
  )
}