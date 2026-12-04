import type { ReactNode } from 'react'
import { profile } from '../content/profile'
import { copyText } from '../lib/clipboard'

interface HeroProps {
  onOpenPalette: () => void
  onNotify: (message: string) => void
}

function JsonLine({ n, indent = 0, children }: { n: number; indent?: number; children: ReactNode }) {
  return (
    <div className="code-line">
      <span className="code-line__ln" aria-hidden="true">
        {n}
      </span>
      <span className="code-line__code" style={{ paddingLeft: `${indent * 18}px` }}>
        {children}
      </span>
    </div>
  )
}

export function Hero({ onOpenPalette, onNotify }: HeroProps) {
  const wechat = profile.wechat

  const handleCopyWechat = async () => {
    if (!wechat) return
    const ok = await copyText(wechat)
    onNotify(ok ? `已复制微信号 ${wechat}` : '复制失败，请手动选择微信号')
  }

  return (
    <section className="hero container" id="top">
      <div className="hero__grid">
        <div className="hero__main">
          <p className="hero__prompt">
            <span className="prompt-sign">❯</span>
            <span className="hero__cmd">whoami</span>
            <span className="hero__flag">--brief</span>
          </p>

          <h1 className="hero__name">
            <span className="hero__name-cn">{profile.name}</span>
            <span className="hero__alias">{profile.alias}</span>
          </h1>

          <p className="hero__role">
            <span className="hero__role-main">{profile.role}</span>
            <span className="hero__role-tag">求职意向 · {profile.openTo}</span>
          </p>

          <p className="hero__summary">{profile.summary}</p>

          <div className="hero__actions">
            <a className="btn btn--primary" href={`mailto:${profile.email}`}>
              写封邮件
              <span aria-hidden="true">↗</span>
            </a>
            <a
              className="btn"
              href={profile.github}
              target="_blank"
              rel="noreferrer noopener"
            >
              GitHub
              <span aria-hidden="true">↗</span>
            </a>
            <button type="button" className="btn btn--ghost" onClick={onOpenPalette}>
              命令面板
              <kbd>⌘K</kbd>
            </button>
          </div>

          <p className="hero__status">
            <span className="status-dot" aria-hidden="true" />
            在职 · 开放跨端/全栈机会
            <span className="hero__status-sep" aria-hidden="true">
              /
            </span>
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
            {wechat ? (
              <>
                <span className="hero__status-sep" aria-hidden="true">
                  /
                </span>
                <button
                  type="button"
                  className="hero__wechat"
                  onClick={() => void handleCopyWechat()}
                  title="点击复制微信号"
                >
                  微信 {wechat}
                </button>
              </>
            ) : null}
          </p>
        </div>

        <aside className="codecard" aria-label="个人档案（profile.json）">
          <div className="codecard__bar">
            <span className="dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="codecard__file">profile.json</span>
          </div>
          <div className="codecard__body">
            <JsonLine n={1}>
              <span className="tok-punc">{'{'}</span>
            </JsonLine>
            <JsonLine n={2} indent={1}>
              <span className="tok-key">"name"</span>
              <span className="tok-punc">: </span>
              <span className="tok-str">"{profile.name}"</span>
              <span className="tok-punc">,</span>
            </JsonLine>
            <JsonLine n={3} indent={1}>
              <span className="tok-key">"alias"</span>
              <span className="tok-punc">: </span>
              <span className="tok-str">"{profile.alias}"</span>
              <span className="tok-punc">,</span>
            </JsonLine>
            <JsonLine n={4} indent={1}>
              <span className="tok-key">"role"</span>
              <span className="tok-punc">: </span>
              <span className="tok-str">"{profile.role}"</span>
              <span className="tok-punc">,</span>
            </JsonLine>
            <JsonLine n={5} indent={1}>
              <span className="tok-key">"since"</span>
              <span className="tok-punc">: </span>
              <span className="tok-num">{profile.since}</span>
              <span className="tok-punc">,</span>
            </JsonLine>
            <JsonLine n={6} indent={1}>
              <span className="tok-key">"focus"</span>
              <span className="tok-punc">: [</span>
            </JsonLine>
            {profile.focus.map((focus, index) => (
              <JsonLine key={focus} n={7 + index} indent={2}>
                <span className="tok-str">"{focus}"</span>
                {index < profile.focus.length - 1 ? <span className="tok-punc">,</span> : null}
              </JsonLine>
            ))}
            <JsonLine n={7 + profile.focus.length} indent={1}>
              <span className="tok-punc">]</span>
            </JsonLine>
            <JsonLine n={8 + profile.focus.length}>
              <span className="tok-punc">{'}'}</span>
              <span className="code-caret" aria-hidden="true" />
            </JsonLine>
          </div>
          <div className="codecard__foot">
            <span className="mono">// 事实来源：简历/index.md</span>
            <span className="mono codecard__ok">● valid</span>
          </div>
        </aside>
      </div>
    </section>
  )
}