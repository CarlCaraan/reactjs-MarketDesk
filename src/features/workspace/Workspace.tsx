import { useRef, useState } from 'react'
import { version } from '../../../package.json'
import pikachu from '../../assets/pikachu-pixel.svg'
import { ThemeToggle } from '../../components/ThemeToggle'
import styles from './Workspace.module.css'

const pages = {
  overview: { title: 'Overview', subtitle: 'Portfolio snapshot and what to review next.' },
  portfolio: { title: 'Portfolio', subtitle: 'Track completed buys and sells, holdings, and P&L.' },
  news: { title: 'Watchlist & News', subtitle: 'Follow the companies you own or are watching.' },
  research: { title: 'AI Research', subtitle: 'Review evidence and risks. No orders are placed.' },
  goals: { title: 'Learning Goals', subtitle: 'Set learning goals and track your progress.' },
  briefing: { title: 'Morning Brief', subtitle: 'Read your latest saved U.S. market digest.' },
  settings: { title: 'Settings', subtitle: 'Manage your workspace session and appearance.' },
  more: { title: 'More', subtitle: 'Open another workspace section.' },
} as const

type View = keyof typeof pages
const primary = ['overview', 'portfolio', 'news', 'research'] as const
const secondary = ['goals', 'briefing', 'settings'] as const
const mobileLabels = ['Home', 'Portfolio', 'News', 'Research']
const emptyStates = {
  portfolio: ['No transactions yet', 'Recording buys and sells will be available when the portfolio module is connected.'],
  news: ['No watchlist or headlines yet', 'This is where saved symbols, filings, and source links will appear.'],
  research: ['Research is not connected yet', 'This is where sourced AI reviews and risk notes will appear.'],
  goals: ['No learning goals yet', 'This is where milestones and AI-assisted study suggestions will appear.'],
  briefing: ['No briefing yet', 'Saved market summaries and their source timestamps will appear here.'],
} as const

type Props = { name: string; signingOut: boolean; signOutError: string; onSignOut: () => void; onSessionExpired: () => void }

function ReportFolder({ onSessionExpired }: { onSessionExpired: () => void }) {
  const [opening, setOpening] = useState(false)
  const [message, setMessage] = useState('')
  const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)

  async function openFolder() {
    setOpening(true)
    setMessage('')
    try {
      const response = await fetch('/api/v1/reports/open-folder', { method: 'POST', credentials: 'same-origin' })
      if (response.status === 401) return onSessionExpired()
      setMessage(response.status === 204 ? 'File Explorer requested. Paste your PDF reports there.' :
        response.status === 403 || response.status === 501 ? 'Available only on your local Windows PC.' :
          'Could not open the folder. Check that FastAPI is running and try again.')
    } catch {
      setMessage('Could not open the folder. Check that FastAPI is running and try again.')
    } finally {
      setOpening(false)
    }
  }

  return <section className={styles.panel} aria-labelledby="reports-heading">
    <h2 id="reports-heading">Gotrade PDF reports</h2>
    <p>Paste your trade confirmations and statements into the private folder. Files are not imported yet.</p>
    <button className={styles.action} type="button" disabled={!isLocal || opening} onClick={() => void openFolder()}>
      {opening ? 'Opening…' : 'Open reports folder'}
    </button>
    <p role="status">{message || (isLocal ? '' : 'Open MarketDesk on your local Windows PC to use this button.')}</p>
  </section>
}

function Overview({ onPortfolio }: { onPortfolio: () => void }) {
  return <>
    <section className={`${styles.panel} ${styles.metrics}`} aria-label="Portfolio snapshot">
      {['Portfolio value', 'Open P&L', 'Closed P&L'].map((label) => (
        <div key={label}><span className="eyebrow">{label}</span><strong aria-label="Not available">—</strong></div>
      ))}
    </section>
    <div className={styles.columns}>
      <section className={styles.panel} aria-labelledby="history-heading">
        <h2 id="history-heading">Portfolio history</h2>
        <div className={styles.chartEmpty}><span>No portfolio history yet</span></div>
      </section>
      <section className={styles.panel} aria-labelledby="watch-heading">
        <h2 id="watch-heading">Watchlist notes</h2>
        <p>No symbols to review yet.</p>
        <p className={styles.small}>Quotes and news are not connected.</p>
      </section>
    </div>
    <section className={`${styles.panel} ${styles.transactions}`} aria-labelledby="recent-heading">
      <div><h2 id="recent-heading">Recent transactions</h2><p>No recorded trades yet.</p></div>
      <button type="button" className={styles.action} onClick={onPortfolio}>View portfolio</button>
    </section>
  </>
}

export function Workspace({ name, signingOut, signOutError, onSignOut, onSessionExpired }: Props) {
  const [view, setView] = useState<View>('overview')
  const heading = useRef<HTMLHeadingElement>(null)
  const active = pages[view]
  const select = (next: View) => {
    setView(next)
    heading.current?.focus({ preventScroll: true })
  }

  return (
    <div className={styles.shell}>
      <img className={styles.sprite} src={pikachu} alt="" aria-hidden="true" draggable={false} />
      <header className={`glass ${styles.top}`}>
        <div className={styles.brand}>
          <svg viewBox="0 0 16 16" width="28" height="28" aria-hidden="true" shapeRendering="crispEdges"><path fill="currentColor" d="M3 3h1v9h9v1H3zm2 7h2V8h2v1h2V5h2v2h-2v4H9v-1H7v2H5z" /></svg>
          <div>MarketDesk <span className={styles.version}>v{version}</span></div>
        </div>
        <ThemeToggle />
      </header>
      <div className={styles.layout}>
        <aside className={`glass ${styles.rail}`}>
          <p className="eyebrow">Workspace</p>
          <nav aria-label="Desktop menu">
            {[...primary, ...secondary].map((key) => (
              <button key={key} type="button" aria-current={view === key ? 'page' : undefined} onClick={() => select(key)}><i aria-hidden="true" />{pages[key].title}</button>
            ))}
          </nav>
        </aside>
        <main className={styles.content}>
          <p className="eyebrow">{name}’s investing notebook · Manual updates</p>
          <h1 ref={heading} tabIndex={-1}>{active.title}</h1>
          <p className={styles.subtitle}>{active.subtitle}</p>
          {view === 'overview' ? <Overview onPortfolio={() => select('portfolio')} /> : view === 'more' ? (
            <nav className={`${styles.panel} ${styles.more}`} aria-label="More destinations">
              {secondary.map((key) => <button key={key} type="button" className={styles.action} onClick={() => select(key)}>{pages[key].title}</button>)}
            </nav>
          ) : view === 'settings' ? (
            <section className={styles.panel} aria-labelledby="session-heading">
              <h2 id="session-heading">Session</h2><p>Signed in as {name}.</p>
              <button className={styles.action} type="button" disabled={signingOut} onClick={onSignOut}>{signingOut ? 'Signing out…' : 'Sign out'}</button>
              {signOutError && <p role="status">{signOutError}</p>}
            </section>
          ) : view === 'portfolio' ? (
            <div className={styles.columns}>
              <section className={styles.panel}><h2>{emptyStates.portfolio[0]}</h2><p>{emptyStates.portfolio[1]}</p></section>
              <ReportFolder onSessionExpired={onSessionExpired} />
            </div>
          ) : (
            <section className={styles.panel}><h2>{emptyStates[view][0]}</h2><p>{emptyStates[view][1]}</p></section>
          )}
        </main>
      </div>
      <nav className={`glass ${styles.bottom}`} aria-label="Mobile menu">
        {primary.map((key, index) => <button key={key} type="button" aria-current={view === key ? 'page' : undefined} onClick={() => select(key)}>{mobileLabels[index]}</button>)}
        <button type="button" aria-current={primary.some((key) => key === view) ? undefined : 'page'} onClick={() => select('more')}>More</button>
      </nav>
    </div>
  )
}
