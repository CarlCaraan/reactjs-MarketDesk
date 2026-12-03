import { useEffect, useState } from 'react'
import { manilaDate } from './manilaDate'
import styles from './Workspace.module.css'

export function WorkspaceDate() {
  const [today, setToday] = useState(() => manilaDate(new Date()))
  useEffect(() => {
    let timer: number
    function refresh() {
      window.clearTimeout(timer)
      const now = new Date()
      const next = manilaDate(now)
      setToday(current => current.iso === next.iso ? current : next)
      // Schedule the next minute boundary so Manila midnight rolls over without reload.
      timer = window.setTimeout(refresh, 60_000 - (+now % 60_000))
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  return <time className={styles.workspaceDate} dateTime={today.iso} title="Philippine date" aria-label={`${today.weekday}, ${today.date}, Philippine time`}>
    <strong>{today.weekday}</strong><span>{today.date} PHT</span>
  </time>
}