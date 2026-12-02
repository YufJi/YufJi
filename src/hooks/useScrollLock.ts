import { useEffect } from 'react'

let locks = 0
let previousOverflow = ''
let previousPaddingRight = ''

/**
 * 弹层打开时锁定页面滚动。
 * 用模块级计数，避免抽屉与命令面板同时打开时互相提前解锁。
 */
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return

    if (locks === 0) {
      previousOverflow = document.body.style.overflow
      previousPaddingRight = document.body.style.paddingRight
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
      document.body.style.overflow = 'hidden'
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`
      }
    }

    locks += 1

    return () => {
      locks -= 1
      if (locks === 0) {
        document.body.style.overflow = previousOverflow
        document.body.style.paddingRight = previousPaddingRight
      }
    }
  }, [locked])
}