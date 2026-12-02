import { useCallback, useEffect, useState } from 'react'
import { projectById } from '../content/projects'

const HASH_PATTERN = /^#\/p\/([\w-]+)$/

function readProjectFromHash() {
  const match = window.location.hash.match(HASH_PATTERN)
  if (!match) return null
  return projectById(match[1]) ? match[1] : null
}

/**
 * 项目抽屉的 hash 深链：`#/p/codewave`。
 * 用 pushState 而非改 hash，保证浏览器后退能关闭抽屉，且不触发重复的锚点滚动。
 */
export function useProjectRoute() {
  const [activeId, setActiveId] = useState<string | null>(() => readProjectFromHash())

  useEffect(() => {
    const sync = () => setActiveId(readProjectFromHash())
    window.addEventListener('hashchange', sync)
    window.addEventListener('popstate', sync)
    return () => {
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('popstate', sync)
    }
  }, [])

  const openProject = useCallback((id: string) => {
    if (!projectById(id)) return
    const nextHash = `#/p/${id}`
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash)
    }
    setActiveId(id)
  }, [])

  const closeProject = useCallback(() => {
    if (readProjectFromHash()) {
      window.history.pushState(null, '', window.location.pathname + window.location.search)
    }
    setActiveId(null)
  }, [])

  return { activeId, openProject, closeProject }
}