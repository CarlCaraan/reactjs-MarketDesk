import { useEffect, useId, useState } from 'react'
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

const easternTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
  second: '2-digit', timeZoneName: 'shortOffset',
})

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
  const detailsId = useId()
  const titleId = `${detailsId}-title`
  const nextSession = showDetails ? getNextMarketSession(now) : null
  const seconds = nextSession ? Math.ceil((nextSession.at - +now) / 1000) : 0
  const units = [[Math.floor(seconds / 86400), 'day'], [Math.floor(seconds / 3600) % 24, 'hr'],
    [Math.floor(seconds / 60) % 60, 'min'], [seconds % 60, 'sec']] as const
  const timeLeft = units.filter(([value, unit]) => value || unit === 'sec').map(([value, unit]) => `${value} ${unit}${value === 1 ? '' : 's'}`).join(' ')
  const { hour, minute, second, timeZoneName } = Object.fromEntries(easternTime.formatToParts(now).map(({ type, value }) => [type, value]))
  const offset = timeZoneName.replace('GMT', 'UTC')
  const currentTime = `${hour}:${minute}`
  // This is position on a 24-hour wall clock, not progress toward the next open.
  const dayPosition = (Number(hour) * 3600 + Number(minute) * 60 + Number(second)) / 86400 * 100
  const closed = phase === 'closed'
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
      title="View the U.S. market schedule" popoverTarget={detailsId}>
      <span className={styles.dot} aria-hidden="true" />
      <span>US Market</span>
      <strong>{labels[phase]}</strong>
      <span className={styles.chevron} aria-hidden="true" />
    </button>
    <div id={detailsId} popover="auto" className={styles.details} data-session={phase} role="dialog" aria-labelledby={titleId} tabIndex={-1}
      onToggle={event => setShowDetails(event.newState === 'open')}>
      <h2 className={styles.detailsTitle} id={titleId}><span className={styles.dot} aria-hidden="true" />{closed ? 'Market closed' : labels[phase]}</h2>
      {nextSession ? <p className={styles.next}><span>{labels[nextSession.phase]} starts in</span><strong role="timer">{timeLeft}</strong></p>
        : <p className={styles.next}>Next scheduled session unavailable.</p>}
      {!closed && countdown && nextSession?.phase !== 'regular' && <p className={styles.caption} title="Hours:minutes:seconds">Regular Market starts in <strong className={styles.digits}>{countdown}</strong></p>}
      <div className={styles.clockScale}>
        <div className={styles.clockTrack}>
          <span className={styles.clockMarker} role="img" aria-label={`Current New York time: ${currentTime}`} style={{ left: `${dayPosition}%` }} />
        </div>
        <div className={styles.clockLabels} aria-hidden="true"><span>00:00</span><strong>{currentTime} now</strong><span>23:59</span></div>
      </div>
      <p className={styles.caption}>{!closed && 'Typical session starts · '}New York ({offset})</p>
      {!closed && <ul className={styles.timeline} aria-label="Typical session starts in New York">
        {sessionTimeline.map(session => <li key={session.phase} data-session={session.phase}
          aria-current={phase === session.phase ? 'true' : undefined}>
          <span className={styles.segment} aria-hidden="true" />
          <strong>{session.start}</strong><span>{labels[session.phase]}</span>
        </li>)}
      </ul>}
      {!closed && <p className={styles.caption}>Schedule only. Holidays and early closes may change hours; availability varies by broker and ticker.</p>}
    </div>
  </div>
}
