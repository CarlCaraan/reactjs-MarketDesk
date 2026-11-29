import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { flushSync } from 'react-dom'

const preferenceKey = 'marketdesk-theme'

function readTheme(): 'light' | 'dark' {
  const saved = localStorage.getItem(preferenceKey)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeToggle() {
  const [theme, setTheme] = useState(readTheme)
  const isDark = theme === 'dark'
  const activeTransition = useRef<ViewTransition | null>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(preferenceKey, theme)
  }, [theme])

  function toggleTheme(event: MouseEvent<HTMLButtonElement>) {
    const nextTheme = isDark ? 'light' : 'dark'
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTheme(nextTheme)
      return
    }
    if (activeTransition.current) return

    const button = event.currentTarget.getBoundingClientRect()
    const x = button.left + button.width / 2
    const y = button.top + button.height / 2
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
    const drop = `circle(0px at ${x}px ${y}px)`
    const flood = `circle(${radius}px at ${x}px ${y}px)`
    const transition = document.startViewTransition(() => {
      flushSync(() => setTheme(nextTheme))
      document.documentElement.dataset.theme = nextTheme
    })
    activeTransition.current = transition

    void transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: isDark ? [flood, drop] : [drop, flood] },
        {
          duration: 600,
          easing: 'cubic-bezier(.22, .75, .25, 1)',
          pseudoElement: isDark ? '::view-transition-old(root)' : '::view-transition-new(root)',
        },
      )
    }, () => { /* Theme still updates if the browser skips the transition. */ })
    const finish = () => { activeTransition.current = null }
    void transition.finished.then(finish, finish)
  }

  return (
    <button
      className="theme-switch"
      type="button"
      aria-label="Dark mode"
      aria-pressed={isDark}
      onClick={toggleTheme}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        {isDark ? <path d="M20.8 14.5A8.9 8.9 0 0 1 9.5 3.2 9 9 0 1 0 20.8 14.5Z" /> : <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4" /></>}
      </svg>
      <span>{isDark ? 'Graphite' : 'Paper'}</span>
    </button>
  )
}
