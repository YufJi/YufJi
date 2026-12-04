import { useCallback, useEffect, useRef, useState } from 'react'
import { Advantages } from './components/Advantages'
import { CommandPalette } from './components/CommandPalette'
import { Contact } from './components/Contact'
import { Experience } from './components/Experience'
import { Hero } from './components/Hero'
import { Keywords } from './components/Keywords'
import { PrintProjects } from './components/PrintProjects'
import { ProjectDrawer } from './components/ProjectDrawer'
import { Projects } from './components/Projects'
import { SectionHeading } from './components/SectionHeading'
import { StatusBar } from './components/StatusBar'
import { TopBar } from './components/TopBar'
import { SECTION_IDS, sectionLabel } from './content/nav'
import { profile } from './content/profile'
import { projectById, projects } from './content/projects'
import { periodLabel } from './lib/dates'
import { useActiveSection } from './hooks/useActiveSection'
import { useProjectRoute } from './hooks/useProjectRoute'
import { useReveal } from './hooks/useReveal'

const YEAR = new Date().getFullYear()

/** 工作经历的首段起始时间由 profile.experience 推导，避免标题里的年份写死后过期 */
const FIRST_JOB_START = [...profile.experience].map((item) => item.start).sort()[0]

export default function App() {
  const { activeId, openProject, closeProject } = useProjectRoute()
  const activeSection = useActiveSection(SECTION_IDS)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)

  const activeProject = activeId ? (projectById(activeId) ?? null) : null

  useReveal()

  const notify = useCallback((message: string) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2200)
  }, [])

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  // 打印 / 存 PDF 时给文件一个明确的默认名
  useEffect(() => {
    let previousTitle = document.title
    const handleBeforePrint = () => {
      previousTitle = document.title
      document.title = `${profile.name}-${profile.role}-简历`
    }
    const handleAfterPrint = () => {
      document.title = previousTitle
    }

    window.addEventListener('beforeprint', handleBeforePrint)
    window.addEventListener('afterprint', handleAfterPrint)
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint)
      window.removeEventListener('afterprint', handleAfterPrint)
    }
  }, [])

  const goToSection = useCallback((id: string) => {
    window.history.pushState(null, '', `#${id}`)
    const element = document.getElementById(id)
    if (!element) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  }, [])

  // 键盘操作：⌘K 命令面板、/ 搜索、1–4 打开项目、Esc 关闭
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const isTyping =
        !!target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
        return
      }

      if (isTyping) return

      if (event.key === 'Escape') {
        if (paletteOpen) {
          setPaletteOpen(false)
          return
        }
        if (activeId) closeProject()
        return
      }

      if (event.key === '/' && !paletteOpen) {
        event.preventDefault()
        setPaletteOpen(true)
        return
      }

      if (!paletteOpen && !activeId && /^[1-4]$/.test(event.key)) {
        const project = projects[Number(event.key) - 1]
        if (project) openProject(project.id)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeId, closeProject, openProject, paletteOpen])

  return (
    <div className="site">
      <a className="skip-link" href="#capabilities">
        跳到正文
      </a>

      <TopBar activeSection={activeSection} onOpenPalette={() => setPaletteOpen(true)} />

      <main>
        <Hero onOpenPalette={() => setPaletteOpen(true)} onNotify={notify} />

        <section className="section container" id="capabilities" aria-labelledby="capabilities-title">
          <SectionHeading id="capabilities-title" index="01" label="CAPABILITIES" title="个人优势" note={`${profile.advantages.length} 项 · 简历原文`} />
          <Advantages />
        </section>

        <section className="section container" id="experience" aria-labelledby="experience-title">
          <SectionHeading id="experience-title" index="02" label="EXPERIENCE" title="工作经历" note={`${periodLabel(FIRST_JOB_START, null)} · ${profile.experience.length} 段`} />
          <Experience onOpenProject={openProject} />
        </section>

        <section className="section container" id="projects" aria-labelledby="projects-title">
          <SectionHeading
            id="projects-title"
            index="03"
            label="PROJECTS"
            title="项目经历"
            note={`${projects.length} 个深度案例 · 点击查看全文`}
          />
          <Projects onOpen={openProject} />
          <PrintProjects />
        </section>

        <section className="section container" id="keywords" aria-labelledby="keywords-title">
          <SectionHeading id="keywords-title" index="04" label="STACK" title="技术关键词" note="按主题分组" />
          <Keywords />
        </section>

        <section className="section container" id="contact" aria-labelledby="contact-title">
          <SectionHeading id="contact-title" index="05" label="CONTACT" title="联系方式" note="在职 · 开放机会" />
          <Contact />
        </section>
      </main>

      <footer className="footer">
        <div className="footer__inner">
          <p className="footer__copy">
            © {YEAR} {profile.name} · {profile.alias}
          </p>
          <p className="footer__meta">
            <a href={profile.resumeSource} target="_blank" rel="noreferrer noopener">
              简历源文件 ↗
            </a>
            <span>内容整理自 简历/*.md</span>
            <span>React 19 + Vite</span>
          </p>
        </div>
      </footer>

      <StatusBar activeSection={activeSection} />

      <ProjectDrawer project={activeProject} onClose={closeProject} onOpenProject={openProject} />

      {paletteOpen ? (
        <CommandPalette
          onClose={() => setPaletteOpen(false)}
          onOpenProject={openProject}
          onGoToSection={goToSection}
          onNotify={notify}
        />
      ) : null}

      <div className="sr-only" role="status" aria-live="polite">
        {activeProject ? `已打开项目：${activeProject.name}` : ''}
      </div>

      {toast ? <div className="toast">{toast}</div> : null}

      <span className="sr-only">当前章节：{sectionLabel(activeSection)}</span>
    </div>
  )
}