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
      <svg width="20" height="20" viewBox="0 0 20 20" shapeRendering="crispEdges" data-sprite={isDark ? 'lunatone' : 'solrock'} aria-hidden="true" focusable="false">
        {isDark ? <>
          <path fill="#7a7160" d="M10 1h7v2h-2v2h-2v3h-1v2h3v1h1v2h-3v1h1v2h2v1h2v2h-8v-1H7v-2H5v-3H4V7h1V5h2V3h3Z" />
          <path fill="#d9d0aa" d="M10 2h5v1h-1v2h-2v3h-1v3h4v1h-3v2h1v2h2v2h-5v-1H8v-2H6v-3H5V8h1V6h2V4h2Z" />
          <path fill="#f1e5bd" d="M10 3h3v1h-2v2H9v2H7v3H6V8h1V6h2V4h1Z" />
          <path fill="#a79b79" d="M6 12h1v3h2v2h2v1h-1v-1H8v-2H6zm3 2h2v1H9z" />
          <path fill="#534235" d="M8 8h3v4H8z" />
          <path fill="#d25d56" d="M9 9h1v2H9z" />
        </> : <>
          <path fill="#624632" d="M9 0h2v4h2V3h3v3h-1v2h5v4h-5v2h1v3h-3v-1h-2v4H9v-4H7v1H4v-3h1v-2H0V8h5V6H4V3h3v1h2Z" />
          <path fill="#e9b755" d="M9 1h2v4H9zM5 4h2v2H5zm8 0h2v2h-2zM1 9h4v2H1zm14 0h4v2h-4zM5 14h2v2H5zm8 0h2v2h-2zm-4 1h2v4H9z" />
          <path fill="#d58946" d="M8 5h4v1h2v2h1v4h-1v2h-2v1H8v-1H6v-2H5V8h1V6h2Z" />
          <path fill="#f2bc68" d="M8 6h4v1h1v1H7V7h1zm-2 3h1v3H6zm2 4h4v1H8z" />
          <path fill="#4c3530" d="M6 9h3v2H6zm5 0h3v2h-3z" />
          <path fill="#fff0bd" d="M7 9h1v1H7zm5 0h1v1h-1z" />
        </>}
      </svg>
      <span>{isDark ? 'Graphite' : 'Paper'}</span>
    </button>
  )
}
