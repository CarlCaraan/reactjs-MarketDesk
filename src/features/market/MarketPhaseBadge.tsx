import { useEffect, useState } from 'react'
import { getMarketPhase } from './marketPhase'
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

export function MarketPhaseBadge() {
  const [phase, setPhase] = useState(() => getMarketPhase(new Date()))
  // I-update ang phase ayon sa schedule kahit hindi nire-refresh ang page.
  useEffect(() => {
    const refresh = () => setPhase(getMarketPhase(new Date()))
    const timer = window.setInterval(refresh, 1000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  return <div className={styles.badge} data-phase={phase} role="status"
    title="Scheduled U.S. stock session in New York time. Not a live broker feed; eligibility varies by stock.">
    <span className={styles.dot} aria-hidden="true" />
    <span>US Market</span>
    <strong>{labels[phase]}</strong>
  </div>
}
