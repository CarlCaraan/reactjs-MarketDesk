import { useEffect, useId, useRef, useState } from 'react'
import { getMarketPhase, getNextMarketSession, getNextRegularOpen, sessionTimeline } from './marketPhase'
import type { MarketPhase } from './marketPhase'
import styles from './MarketPhaseBadge.module.css'

const labels: Record<MarketPhase, string> = {
  'pre-market': 'Pre-market',
  regular: 'Regular Market',
  'post-market': 'Post-market',
  overnight: 'Overnight',
  closed: 'Closed',
  unconfirmed: 'Hours unconfirmed',
}

const timezone = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', timeZoneName: 'shortOffset' })

function readClock() {
  const now = new Date()
  const phase = getMarketPhase(now)
  const next = phase === 'regular' ? null : getNextRegularOpen(now)
  const seconds = next === null ? 0 : Math.ceil((next - +now) / 1000)
  const countdown = next === null ? null : [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':')
  return {now, phase, countdown}
}

export function MarketPhaseBadge() {
  const [{now, phase, countdown}, setClock] = useState(readClock)
  const [showDetails, setShowDetails] = useState(false)
  const details = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const nextSession = showDetails ? getNextMarketSession(now) : null
  const seconds = nextSession ? Math.ceil((nextSession.at - +now) / 1000) : 0
  const units = [[Math.floor(seconds / 86400), 'day'], [Math.floor(seconds / 3600) % 24, 'hr'],
    [Math.floor(seconds / 60) % 60, 'min'], [seconds % 60, 'sec']] as const
  const timeLeft = units.filter(([value, unit]) => value || unit === 'sec').map(([value, unit]) => `${value} ${unit}${value === 1 ? '' : 's'}`).join(' ')
  const offset = timezone.formatToParts(now).find(part => part.type === 'timeZoneName')?.value.replace('GMT', 'UTC')
  // I-update ang phase ayon sa schedule kahit hindi nire-refresh ang page.
  useEffect(() => {
    const refresh = () => setClock(readClock())
    const timer = window.setInterval(refresh, 1000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  return <div className={styles.marketClock}>
    <button className={styles.badge} data-phase={phase} type="button" aria-haspopup="dialog"
      title="View the U.S. market schedule" onClick={() => { details.current?.showModal(); setShowDetails(true) }}>
      <span className={styles.dot} aria-hidden="true" />
      <span>US Market</span>
      <strong>{labels[phase]}</strong>
    </button>
    {countdown && <span className={styles.countdown} role="timer" title="Time until the scheduled 9:30 AM New York regular session (hours:minutes:seconds)">Regular Market starts in <strong>{countdown}</strong></span>}
    <dialog ref={details} className={styles.details} aria-labelledby={titleId} onClose={() => setShowDetails(false)}>
      <header className={styles.detailsHeader}>
        <h2 id={titleId} data-session={phase}><span className={styles.dot} aria-hidden="true" />{phase === 'closed' ? 'Market closed' : labels[phase]}</h2>
        <button className={styles.close} type="button" autoFocus onClick={() => details.current?.close()}>Close</button>
      </header>
      {nextSession ? <p className={styles.next}><span>{labels[nextSession.phase]} starts in</span><strong role="timer">{timeLeft}</strong></p>
        : <p className={styles.next}>Next scheduled session unavailable.</p>}
      <p className={styles.caption}>Typical session starts · New York{offset ? ` (${offset})` : ''}</p>
      <ul className={styles.timeline} aria-label="Typical session starts in New York">
        {sessionTimeline.map(session => <li key={session.phase} data-session={session.phase}
          aria-current={phase === session.phase ? 'true' : undefined}>
          <span className={styles.segment} aria-hidden="true" />
          <strong>{session.start}</strong><span>{labels[session.phase]}</span>
        </li>)}
      </ul>
      <p className={styles.caption}>Schedule only. Holidays and early closes may change hours; availability varies by broker and ticker.</p>
    </dialog>
  </div>
}
