import { useEffect, useRef, useState } from 'react'
import { version } from '../../../package.json'
import pikachu from '../../assets/pikachu-pixel.svg'
import { ThemeToggle } from '../../components/ThemeToggle'
import { MarketPhaseBadge } from '../market/MarketPhaseBadge'
import { MarketEmailer } from '../market-emailer/MarketEmailer'
import { WatchlistPage } from '../watchlist/WatchlistPage'
import { NewsFeed } from '../news/NewsFeed'
import { TodayAlerts } from '../news/TodayAlerts'
import { TechnicalAnalysis } from '../technical-analysis/TechnicalAnalysis'
import { holdingSymbols } from '../market-emailer/emailer'
import { useWatchlist } from '../watchlist/useWatchlist'
import { ResearchTickerPicker } from '../research/ResearchTickerPicker'
import { ChangePin } from '../settings/ChangePin'
import { DisplayName } from '../settings/DisplayName'
import { Overview } from '../overview/Overview'
import { PortfolioPage } from '../portfolio/PortfolioPage'
import { ExpenseTracker } from '../expenses/ExpenseTracker'
import type { Snapshot } from '../portfolio/PortfolioData'
import { WorkspaceFooter } from './WorkspaceFooter'
import { WorkspaceDate } from './WorkspaceDate'
import styles from './Workspace.module.css'

const pages = {
  overview: { title: 'Overview', subtitle: 'Portfolio snapshot and what to review next.' },
  portfolio: { title: 'Portfolio', subtitle: 'Track completed buys and sells, holdings, and P&L.' },
  expenses: { title: 'Expense Tracker', subtitle: 'Track what you spend, one day at a time.' },
  news: { title: 'Watchlist & News', subtitle: 'Follow the companies you own or are watching.' },
  technical: { title: 'Technical Analysis', subtitle: 'Build your own library of bullish and bearish chart patterns.' },
  research: { title: 'AI Research', subtitle: 'Review evidence and risks. No orders are placed.' },

  emailer: { title: 'Market Emailer', subtitle: 'Build a portfolio-based digest and schedule it in Google Apps Script.' },
  settings: { title: 'Settings', subtitle: 'Manage your workspace session and appearance.' },
  more: { title: 'More', subtitle: 'Open another workspace section.' },
} as const

type View = keyof typeof pages
const primary = ['overview', 'portfolio', 'news', 'research'] as const
const secondary = ['expenses', 'emailer', 'settings'] as const
const desktopDestinations = ['overview', 'portfolio', 'news', 'technical', 'research', ...secondary] as const
const mobileLabels = ['Home', 'Portfolio', 'News', 'Research']


type Props = { name: string; signingOut: boolean; signOutError: string; onSignOut: () => void; onSessionExpired: () => void; onPinChanged: () => void; onNameChanged: (profile: { display_name: string }) => void }

const visibilityKey = 'marketdesk-hide-portfolio-value'

function PortfolioEye({ hidden, onToggle }: { hidden: boolean; onToggle: () => void }) {
  const label = hidden ? 'Show portfolio value' : 'Hide portfolio value'
  return <button type="button" className={styles.eye} aria-label={label} title={label} onClick={onToggle}>
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {hidden ? <path d="M3 3l18 18M10.6 10.7a2 2 0 0 0 2.7 2.7M9.5 5.9a10 10 0 0 1 2.5-.4c6 0 10 6.5 10 6.5a17 17 0 0 1-2.3 2.8M6.1 7.2A18 18 0 0 0 2 12s4 6.5 10 6.5a9 9 0 0 0 4-.9" /> :
        <><path d="M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="2.5" /></>}
    </svg>
  </button>
}

export function Workspace({ name, signingOut, signOutError, onSignOut, onSessionExpired, onPinChanged, onNameChanged }: Props) {
  const [view, setView] = useState<View>('overview')
  const watchlist = useWatchlist(onSessionExpired)
  // Display preference lang ito; hindi binabago ang data o access permissions.
  const [hideValue, setHideValue] = useState(() => {
    try { return localStorage.getItem(visibilityKey) === 'true' } catch { return false }
  })
  function toggleValue() {
    const next = !hideValue
    setHideValue(next)
    try { localStorage.setItem(visibilityKey, String(next)) } catch { /* Keep the setting in memory for this visit. */ }
  }
  const [portfolio, setPortfolio] = useState<Snapshot | null>(null)
  const [portfolioError, setPortfolioError] = useState('')
  const [revision, setRevision] = useState(0)
  const refresh = () => {
    // Do not let Overview or the code generator use pre-import positions.
    setPortfolio(null)
    setPortfolioError('')
    setRevision(value => value + 1)
  }

  // I-load ang saved trades sa pag-open at pagkatapos ng successful import.
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch('/api/v1/portfolio', { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
        if (controller.signal.aborted) return
        if (response.status === 401) return onSessionExpired()
        if (!response.ok) throw new Error('Portfolio unavailable')
        const data = await response.json() as Snapshot
        if (!controller.signal.aborted) setPortfolio(data)
      } catch {
        if (!controller.signal.aborted) setPortfolioError('Could not load saved trades. Check FastAPI and the portfolio database migration.')
      }
    }
    void load()
    // Kanselahin ang lumang request para hindi nito mapatungan ang bagong result.
    return () => controller.abort()
  }, [revision, onSessionExpired])


  const portfolioStatus = portfolioError ? <section className={styles.panel} role="status">
    <p>{portfolioError}</p><button className={styles.action} type="button" onClick={refresh}>Retry</button>
  </section> : <section className={styles.panel} role="status"><p>Loading saved trades…</p></section>
  const heading = useRef<HTMLHeadingElement>(null)
  const holdingTickers = holdingSymbols(portfolio?.holdings ?? [])
  const active = pages[view]
  const select = (next: View) => {
    setView(next)
    heading.current?.focus({ preventScroll: true })
    // Bottom navigation stays visible after scrolling; start the next view at its heading.
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return (
    <div className={styles.shell}>
      <img className={styles.sprite} src={pikachu} alt="" aria-hidden="true" draggable={false} />
      <header className={`glass ${styles.top}`}>
        <div className={styles.brand}>
          <svg viewBox="0 0 16 16" width="28" height="28" aria-hidden="true" shapeRendering="crispEdges"><path fill="currentColor" d="M3 3h1v9h9v1H3zm2 7h2V8h2v1h2V5h2v2h-2v4H9v-1H7v2H5z" /></svg>
          <div>MarketDesk <span className={styles.version}>v{version}</span></div>
        </div>
        <div className={styles.marketStatus}><WorkspaceDate /><MarketPhaseBadge /></div>
        <ThemeToggle />
      </header>
      <div className={styles.layout}>
        <div className={styles.side}>
          <aside className={`glass ${styles.rail}`}>
            <p className="eyebrow">Workspace</p>
            <nav aria-label="Desktop menu">
              {desktopDestinations.map((key) => (
                <button key={key} type="button" data-group-start={key === secondary[0] || undefined} aria-current={view === key ? 'page' : undefined} onClick={() => select(key)}><i aria-hidden="true" />{pages[key].title}</button>
              ))}
            </nav>
          </aside>
          <TodayAlerts holdings={holdingTickers} watchlist={watchlist.symbols ?? []} onSessionExpired={onSessionExpired} />
        </div>
        <main className={styles.content}>
          <p className="eyebrow">{name}’s investing notebook · Manual updates</p>
          <div className={styles.pageTitle}>
            <h1 ref={heading} tabIndex={-1}>{active.title}</h1>
            {(view === 'overview' || view === 'portfolio') && <PortfolioEye hidden={hideValue} onToggle={toggleValue} />}
          </div>
          <p className={styles.subtitle}>{active.subtitle}</p>
          {view === 'overview' ? (portfolio && !portfolioError ? <Overview data={portfolio} hideValue={hideValue} onPortfolio={() => select('portfolio')} /> : portfolioStatus) : view === 'more' ? (
            <nav className={`${styles.panel} ${styles.more}`} aria-label="More destinations">
              {(['technical', ...secondary] as const).map((key) => <button key={key} type="button" className={styles.action} onClick={() => select(key)}>{pages[key].title}</button>)}
            </nav>
          ) : view === 'settings' ? (
            <div className={styles.columns}>
              <DisplayName name={name} onChanged={onNameChanged} onSessionExpired={onSessionExpired} />
              <ChangePin onChanged={onPinChanged} onSessionExpired={onSessionExpired} />
              <section className={styles.panel} aria-labelledby="session-heading">
                <h2 id="session-heading">Session</h2><p>Signed in as {name}.</p>
                <button className={styles.action} type="button" disabled={signingOut} onClick={onSignOut}>{signingOut ? 'Signing out…' : 'Sign out'}</button>
                {signOutError && <p role="status">{signOutError}</p>}
              </section>
            </div>
          ) : view === 'expenses' ? <ExpenseTracker onSessionExpired={onSessionExpired} /> : view === 'technical' ? <TechnicalAnalysis onSessionExpired={onSessionExpired} /> : view === 'news' ? <>
            <WatchlistPage {...watchlist} />
            <NewsFeed holdings={holdingTickers} watchlist={watchlist.symbols ?? []} onSessionExpired={onSessionExpired} />
          </> : view === 'emailer' ? <MarketEmailer holdings={portfolio?.holdings ?? null}
            portfolioError={Boolean(portfolioError)} watchlist={watchlist.symbols} watchlistError={watchlist.error} retryWatchlist={watchlist.retry} /> : view === 'portfolio' ? (<>
            <PortfolioPage portfolio={portfolioError ? null : portfolio} portfolioStatus={portfolioStatus}
              hideValue={hideValue} onSessionExpired={onSessionExpired} onImported={refresh}
              onOpenEmailer={() => select('emailer')} />
          </>) : (
            <>
              <section className={styles.panel}><h2>Local AI research</h2><p>Compare a chart with the pattern library and review important ticker news, pros, and cons.</p></section>
              <ResearchTickerPicker holdings={holdingTickers} watchlist={watchlist.symbols ?? []} onSessionExpired={onSessionExpired} />
            </>
          )}
        </main>
      </div>
      <WorkspaceFooter />
      <nav className={`glass ${styles.bottom}`} aria-label="Mobile menu">
        {primary.map((key, index) => <button key={key} type="button" aria-current={view === key ? 'page' : undefined} onClick={() => select(key)}>{mobileLabels[index]}</button>)}
        <button type="button" aria-current={primary.some((key) => key === view) ? undefined : 'page'} onClick={() => select('more')}>More</button>
      </nav>
    </div>
  )
}
