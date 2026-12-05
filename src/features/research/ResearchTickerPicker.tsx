import { useEffect, useRef, useState } from 'react'
import workspace from '../workspace/Workspace.module.css'
import { ResearchImageField } from './ResearchImageField'
import { ChartReviewResult } from './ChartReviewResult'
import { ResearchSessionExpired } from './generateResearch'
import { CHART_RANGES, reviewChart, type ChartRange, type ChartReview } from './reviewChart'
import styles from './ResearchTickerPicker.module.css'

export function ResearchTickerPicker({ holdings, watchlist, onSessionExpired }: { holdings: string[]; watchlist: string[]; onSessionExpired: () => void }) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState('')
  const [chart, setChart] = useState<File | null>(null)
  const [chartRange, setChartRange] = useState<ChartRange>('1W')
  const [result, setResult] = useState<ChartReview | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  const term = query.trim().toUpperCase()
  const holdingSet = new Set(holdings)
  const groups = [
    ['Current Holdings', [...holdingSet]],
    ['Your Watchlist', [...new Set(watchlist)].filter(symbol => !holdingSet.has(symbol))],
  ] as const
  const symbols = groups.flatMap(([, tickers]) => tickers)
  const visible = symbols.filter(symbol => symbol.includes(term))
  const active = symbols.includes(selected) ? selected : ''

  function select(symbol: string) {
    if (request.current) return
    setResult(null)
    setError('')
    setSelected(symbol)
    setQuery('')
  }

  async function generate() {
    if (!active || !chart || request.current) return
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setError('')
    setResult(null)
    try {
      const answer = await reviewChart(active, chart, chartRange, controller.signal)
      if (!controller.signal.aborted) setResult(answer)
    } catch (cause) {
      if (!controller.signal.aborted) {
        if (cause instanceof ResearchSessionExpired) onSessionExpired()
        else setError(cause instanceof Error ? cause.message : 'Could not review chart.')
      }
    } finally {
      request.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  return <section className={`${workspace.panel} ${styles.picker}`} aria-label="Research ticker">
    <form role="search" className={styles.search} onSubmit={event => {
      event.preventDefault()
      if (term && visible.length === 1) select(visible[0])
      else if (symbols.includes(term)) select(term)
    }}>
      <label htmlFor="research-ticker-search">Search ticker</label>
      <input id="research-ticker-search" type="search" value={query} onChange={event => setQuery(event.target.value)}
        placeholder="e.g. MSFT or NVDA" autoComplete="off" spellCheck={false} />
    </form>
    {groups.map(([label, tickers]) => {
      const matches = tickers.filter(symbol => symbol.includes(term))
      return matches.length > 0 && <div className={styles.group} role="group" aria-label={label} key={label}>
        <span>{label}</span>
        {matches.map(symbol => <button className={styles.chip} key={symbol} type="button" disabled={busy} aria-pressed={active === symbol}
          onClick={() => select(active === symbol ? '' : symbol)}>{symbol}</button>)}
      </div>
    })}
    {(!visible.length || active) && <p className={styles.status} role="status">
      {!visible.length ? (term ? 'No matching tickers.' : 'No holdings or watchlist tickers available.') : `Selected: ${active}`}
    </p>}
    <ResearchImageField locked={busy} onImageChange={file => { setChart(file); setResult(null); setError('') }} />
    <div className={styles.rangeField}>
      <label htmlFor="research-chart-range">Chart range</label>
      <div className={styles.rangeControl}>
        <input id="research-chart-range" type="range" min={0} max={CHART_RANGES.length - 1} step={1}
          value={CHART_RANGES.indexOf(chartRange)} aria-valuetext={chartRange} disabled={busy} onChange={event => {
            const range = CHART_RANGES[event.currentTarget.valueAsNumber]
            if (!range) return
            setChartRange(range)
            setResult(null)
            setError('')
          }} />
        <div className={styles.rangeTicks} aria-hidden="true">
          {CHART_RANGES.map(range => <span key={range} data-current={range === chartRange}>{range}</span>)}
        </div>
      </div>
    </div>
    <div className={styles.generate}>
      <button className={`${workspace.action} ${styles.generateButton}`} type="button" disabled={!active || !chart || busy} onClick={() => void generate()}>
        <span className={styles.generateSpark} aria-hidden="true">✦</span>Generate
      </button>
      {!busy && <p className={styles.status} role="status">{!active || !chart
        ? 'Select one ticker and attach a screenshot with its ticker visible.' : 'The screenshot ticker must match your selection.'}</p>}
    </div>
    {busy && <div className={`${styles.insightFrame} ${styles.loading}`} role="status">
      <div className={styles.insightHeading}>
        <span className={styles.sparkPair} aria-hidden="true">
          <span className={styles.spark}>✦</span><span className={`${styles.spark} ${styles.sparkSmall}`}>✦</span>
        </span>
        <strong>Preparing your review…</strong>
      </div>
      <p className={styles.status}>Comparing the chart and reviewing ticker news.</p>
      <div className={styles.loadingTrack} aria-hidden="true" />
    </div>}
    {error && <p role="alert">{error}</p>}
    {result && result.ticker === active && <ChartReviewResult result={result} />}
  </section>
}