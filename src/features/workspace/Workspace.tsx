import { useEffect, useRef, useState } from 'react'
import { version } from '../../../package.json'
import pikachu from '../../assets/pikachu-pixel.svg'
import { ThemeToggle } from '../../components/ThemeToggle'
import { MarketPhaseBadge } from '../market/MarketPhaseBadge'
import { TradePreview } from './TradePreview'
import { ChangePin } from './ChangePin'
import { PortfolioTargetCard } from './PortfolioTargetCard'
import { Deposits } from './Deposits'
import { WorkspaceFooter } from './WorkspaceFooter'
import type { Preview } from './TradePreview'
import { CashHistory, Holdings, Transactions } from './PortfolioData'
import { money } from './money'
import type { Snapshot } from './PortfolioData'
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
  news: ['No watchlist or headlines yet', 'This is where saved symbols, filings, and source links will appear.'],
  research: ['Research is not connected yet', 'This is where sourced AI reviews and risk notes will appear.'],
  goals: ['No learning goals yet', 'This is where milestones and AI-assisted study suggestions will appear.'],
  briefing: ['No briefing yet', 'Saved market summaries and their source timestamps will appear here.'],
} as const

type Props = { name: string; signingOut: boolean; signOutError: string; onSignOut: () => void; onSessionExpired: () => void; onPinChanged: () => void }

function ReportFolder({ onSessionExpired, onImported }: { onSessionExpired: () => void; onImported: () => void }) {
  const [opening, setOpening] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [saving, setSaving] = useState(false)
  const busy = opening || scanning || saving
  const [preview, setPreview] = useState<Preview | null>(null)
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

  // Basahin muna ang reports para ma-review ang rows; wala pang nase-save.
  async function scan() {
    setScanning(true)
    setPreview(null)
    setMessage('')
    try {
      const response = await fetch('/api/v1/reports/preview', { method: 'POST', credentials: 'same-origin', cache: 'no-store' })
      if (response.status === 401) return onSessionExpired()
      if (!response.ok) throw new Error('Scan failed')
      setPreview(await response.json() as Preview)
      setMessage('Scan complete. Review the results below.')
    } catch {
      setMessage('Could not scan reports. Check that the local API is running and try again.')
    } finally {
      setScanning(false)
    }
  }

  // Backend ang muling nagva-validate at nagsa-save; i-reload ang totals pagkatapos.
  async function save() {
    setSaving(true)
    setMessage('')
    try {
      const response = await fetch('/api/v1/reports/import', { method: 'POST', credentials: 'same-origin' })
      if (response.status === 401) return onSessionExpired()
      if (!response.ok) throw new Error('Import failed')
      const result = await response.json() as { saved: number; already_saved: number; not_ready: number; report_warnings: number }
      setMessage(`${result.saved} saved · ${result.already_saved} already saved · ${result.not_ready} flagged rows skipped · ${result.report_warnings} report warnings.`)
      setPreview(null)
      onImported()
    } catch {
      setMessage('Import unavailable. Check that FastAPI is running and the portfolio database migration has been applied.')
    } finally {
      setSaving(false)
    }
  }

  return <>
  <section className={styles.panel} aria-labelledby="reports-heading">
    <h2 id="reports-heading">Gotrade PDF reports</h2>
    <p>Copy your Gotrade PDFs into the private folder, then scan to preview trades.</p>
    <div className={styles.reportActions}>
      <button className={styles.action} type="button" disabled={!isLocal || busy} onClick={() => void openFolder()}>
        {opening ? 'Opening…' : 'Open reports folder'}
      </button>
      <button className={styles.action} type="button" disabled={!isLocal || busy} onClick={() => void scan()}>
        {scanning ? 'Scanning…' : 'Scan reports'}
      </button>
      {preview?.reports.some(report => report.trades.some(trade => trade.status === 'ready')) &&
        <button className={styles.action} type="button" disabled={busy} onClick={() => void save()}>
          {saving ? 'Saving…' : 'Import ready trades'}
        </button>}
    </div>
    {preview && <p className={styles.small}>Import re-scans the current folder and saves only validated trades.</p>}
    <p role="status">{message || (isLocal ? '' : 'Open MarketDesk on your local Windows PC to use this button.')}</p>
  </section>
  {preview && <TradePreview preview={preview} />}
  </>
}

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

function Overview({ data, hideValue, onPortfolio }: { data: Snapshot; hideValue: boolean; onPortfolio: () => void }) {
  const metrics = [['Net cash invested', money(data.net_invested), true], ['Broker fees', money(data.fees), true], ['Saved trades', data.trade_count, false]] as const
  return <>
    <section className={`${styles.panel} ${styles.metrics}`} aria-label="Portfolio snapshot">
      {metrics.map(([label, value, moneyMetric]) => <div key={label}>
        <span className="eyebrow">{label}</span>
        <strong>{hideValue && moneyMetric ? <span role="img" aria-label={label === 'Net cash invested' ? 'Portfolio value hidden' : 'Broker fees hidden'}>••••</span> : value}</strong>
      </div>)}
    </section>
    <div className={styles.columns}>
      <section className={styles.panel} aria-labelledby="history-heading">
        <h2 id="history-heading">Trade cash history</h2>
        <p className={styles.small}>Cumulative buy cash outflows minus sell proceeds, after fees. Not market value.</p>
        {hideValue ? <p>Cash amounts hidden.</p> : <CashHistory rows={data.history} />}
      </section>
      <section className={styles.panel} aria-labelledby="watch-heading">
        <h2 id="watch-heading">Share balances</h2>
        <p className={styles.small}>Based on imported trades only. Market value needs quotes; P&amp;L also needs matched cost basis.</p>
        <Holdings rows={data.holdings} />
      </section>
    </div>
    <section className={styles.panel} aria-labelledby="recent-heading">
      <div className={styles.transactions}>
        <h2 id="recent-heading">Recent transactions</h2>
        <button type="button" className={styles.action} onClick={onPortfolio}>View portfolio</button>
      </div>
      <Transactions trades={data.trades.slice(0, 5)} compact />
    </section>
  </>
}

export function Workspace({ name, signingOut, signOutError, onSignOut, onSessionExpired, onPinChanged }: Props) {
  const [view, setView] = useState<View>('overview')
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
  const refresh = () => { setPortfolioError(''); setRevision(value => value + 1) }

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
        <div className={styles.marketStatus}><MarketPhaseBadge /></div>
        <ThemeToggle />
      </header>
      <div className={styles.layout}>
        <div className={styles.side}>
          <aside className={`glass ${styles.rail}`}>
            <p className="eyebrow">Workspace</p>
            <nav aria-label="Desktop menu">
              {[...primary, ...secondary].map((key) => (
                <button key={key} type="button" aria-current={view === key ? 'page' : undefined} onClick={() => select(key)}><i aria-hidden="true" />{pages[key].title}</button>
              ))}
            </nav>
          </aside>
          <section className={styles.alerts} aria-labelledby="alerts-heading">
            <h2 className="eyebrow" id="alerts-heading">Alerts</h2>
            <p>No alerts yet.</p>
          </section>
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
              {secondary.map((key) => <button key={key} type="button" className={styles.action} onClick={() => select(key)}>{pages[key].title}</button>)}
            </nav>
          ) : view === 'settings' ? (
            <div className={styles.columns}>
              <ChangePin onChanged={onPinChanged} onSessionExpired={onSessionExpired} />
              <section className={styles.panel} aria-labelledby="session-heading">
                <h2 id="session-heading">Session</h2><p>Signed in as {name}.</p>
                <button className={styles.action} type="button" disabled={signingOut} onClick={onSignOut}>{signingOut ? 'Signing out…' : 'Sign out'}</button>
                {signOutError && <p role="status">{signOutError}</p>}
              </section>
            </div>
          ) : view === 'portfolio' ? (<>
            <Deposits hidden={hideValue} onSessionExpired={onSessionExpired}
              target={<PortfolioTargetCard hideValue={hideValue} investedUsd={portfolio && !portfolioError ? portfolio.net_invested : null} />} />
            <div className={`${styles.columns} ${styles.reportLayout}`}>
              {portfolio && !portfolioError ? <section className={styles.panel}>
                <h2>Saved transactions</h2>
                <p className={styles.small}>{portfolio.trade_count} saved · USD trade confirmations</p>
                <Transactions trades={portfolio.trades} />
              </section> : portfolioStatus}
              <ReportFolder onSessionExpired={onSessionExpired} onImported={refresh} />
              {portfolio && !portfolioError && <section className={styles.panel}>
                <h2>Share balances</h2><p className={styles.small}>Imported buys minus sells; balances depend on report coverage.</p>
                <Holdings rows={portfolio.holdings} />
              </section>}
            </div>
          </>) : (
            <section className={styles.panel}><h2>{emptyStates[view][0]}</h2><p>{emptyStates[view][1]}</p></section>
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
