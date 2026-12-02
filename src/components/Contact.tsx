import { useEffect, useRef, useState } from 'react'
import { profile } from '../content/profile'
import { copyText } from '../lib/clipboard'

export function Contact() {
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'failed'>('idle')
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const handleCopy = async () => {
    const ok = await copyText(profile.email)
    setCopyState(ok ? 'done' : 'failed')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopyState('idle'), 2000)
  }

  return (
    <div className="contact" data-reveal>
      <div className="contact__panel">
        <p className="contact__cmd">
          <span className="prompt-sign">❯</span> mail -s "hi" {profile.email}
        </p>
        <h3 className="contact__title">
          有合适的前端<span className="nowrap">（全栈 / 跨端）机会</span>，欢迎找我。
        </h3>
        <p className="contact__desc">
          邮件直达；也可以先看看 GitHub 上的代码与项目。
        </p>

        <div className="contact__actions">
          <a className="btn btn--primary" href={`mailto:${profile.email}`}>
            写邮件
            <span aria-hidden="true">↗</span>
          </a>
          <button type="button" className="btn" onClick={handleCopy}>
            {copyState === 'done' ? '已复制 ✓' : copyState === 'failed' ? '复制失败，请手动选择' : '复制邮箱'}
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => window.print()}
            title="在打印窗口中选「另存为 PDF」，PDF 将包含 4 个项目的完整详情"
          >
            导出 PDF（含项目详情）
          </button>
          <a
            className="btn btn--ghost"
            href={profile.github}
            target="_blank"
            rel="noreferrer noopener"
          >
            GitHub
            <span aria-hidden="true">↗</span>
          </a>
        </div>

        <div className="contact__meta">
          <span className="contact__status">
            <span className="status-dot" aria-hidden="true" />
            在职 · 开放机会
          </span>
          <span className="contact__email">{profile.email}</span>
        </div>
      </div>
    </div>
  )
}