import { useEffect, useState } from 'react'
import { getMarketPhase, getNextRegularOpen } from './marketPhase'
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

function readClock() {
  const now = new Date()
  const phase = getMarketPhase(now)
  const next = phase === 'regular' ? null : getNextRegularOpen(now)
  const seconds = next === null ? 0 : Math.ceil((next - +now) / 1000)
  const countdown = next === null ? null : [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':')
  return {phase, countdown}
}

export function MarketPhaseBadge() {
  const [{phase, countdown}, setClock] = useState(readClock)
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
    <div className={styles.badge} data-phase={phase} role="status"
    title="Scheduled U.S. stock session in New York time. Not a live broker feed; eligibility varies by stock.">
    <span className={styles.dot} aria-hidden="true" />
    <span>US Market</span>
    <strong>{labels[phase]}</strong>
    </div>
    {countdown && <span className={styles.countdown} role="timer" title="Time until the scheduled 9:30 AM New York regular session (hours:minutes:seconds)">Regular Market starts in <strong>{countdown}</strong></span>}
  </div>
}
