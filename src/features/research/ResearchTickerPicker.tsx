import { useEffect, useRef, useState } from 'react'
import workspace from '../workspace/Workspace.module.css'
import { ResearchImageField } from './ResearchImageField'
import { generateResearch, ResearchSessionExpired, type ResearchResult } from './generateResearch'
import styles from './ResearchTickerPicker.module.css'

export function ResearchTickerPicker({ holdings, watchlist, onSessionExpired }: { holdings: string[]; watchlist: string[]; onSessionExpired: () => void }) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState('')
  const [chart, setChart] = useState<File | null>(null)
  const [result, setResult] = useState<ResearchResult | null>(null)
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
  const daily = result?.daily_technical
  const shortSetup = daily?.short_setup
  const limited = result?.indicator === 'Limited History'
  const scores = result?.evidence_scores
  const dailySummary = daily && [daily.trend, daily.range_signal,
    daily.relative_volume != null ? `${daily.relative_volume}× average volume` : null].filter(Boolean).join(' · ')

  function select(symbol: string) {
    if (request.current) return
    setResult(null)
    setError('')
    setSelected(symbol)
    setQuery('')
  }

  async function generate() {
    if (!active || request.current) return
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setError('')
    setResult(null)
    try {
      const answer = await generateResearch(active, chart, controller.signal)
      if (!controller.signal.aborted) setResult(answer)
    } catch (cause) {
      if (!controller.signal.aborted) {
        if (cause instanceof ResearchSessionExpired) onSessionExpired()
        else setError(cause instanceof Error ? cause.message : 'Could not generate research.')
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
    <div className={styles.generate}>
      <button className={workspace.action} type="button" disabled={!active || busy} onClick={() => void generate()}>Generate</button>
      <p className={styles.status} role="status">{busy ? 'Generating with local Qwen…' : !active ? 'Select one ticker to generate research.' : 'News + Technical Analysis + Market Phase'}</p>
    </div>
    {error && <p role="alert">{error}</p>}
    {result && result.ticker === active && <section className={styles.result} aria-label="Research result" aria-live="polite">
      <p className={styles.status}>{result.ticker} · {result.group} · {result.market_phase}</p>
      <h2>{scores ? 'Evidence scores' : limited && daily ? `Limited History — ${daily.session_count}/${daily.required_sessions} sessions` : result.indicator}</h2>
      {scores && <>
        <ul className={styles.scores} aria-label="Evidence score breakdown">
          <li>Strong Buy <strong>{scores.strong_buy}%</strong></li>
          <li>Strong Sell <strong>{scores.strong_sell}%</strong></li>
          <li>Hold <strong>{scores.hold}%</strong></li>
        </ul>
        <p className={styles.status}>Status: {result.indicator === 'Sell' ? 'Strong Sell' : result.indicator}</p>
        <details>
          <summary>How these scores work</summary>
          <p>These are rule-based evidence scores, not probabilities or AI confidence. Trend, a close outside the prior range, and volume confirmation on that range break contribute 15 points each. A trade signal that passes the full review adds 35. The remaining points go to Hold.</p>
        </details>
      </>}
      {limited && <p className={styles.status}>Short-term observations only. No trade signal without a 50-day trend.</p>}
      <p>{result.explanation}</p>
      {daily && <div className={styles.status}>
        <p className={styles.status}>Completed daily candle · {daily.session_date} (US ET) · {daily.source}</p>
        {dailySummary && <p className={styles.status}>{dailySummary}</p>}
        <p className={styles.status}>Close ${daily.close.toFixed(2)}{daily.prior_20_low != null && daily.prior_20_high != null &&
          ` · Prior ${daily.prior_sessions ?? 20}-session range $${daily.prior_20_low.toFixed(2)}–$${daily.prior_20_high.toFixed(2)}`}</p>
      </div>}
      {result.confirmation && <p className={styles.status}>
        <strong>Daily close to watch:</strong> breakout above ${result.confirmation.breakout_above.toFixed(2)} · breakdown below ${result.confirmation.breakdown_below.toFixed(2)} · at least {result.confirmation.minimum_relative_volume}× average volume. Trend and news must also support the move.
      </p>}
      {shortSetup && <details>
        <summary>Experimental short-range setup</summary>
        <p><strong>{shortSetup.signal}.</strong> Does not change the main signal or scores.</p>
        <p className={styles.status}>Prior 5-session swing range ${shortSetup.swing_low.toFixed(2)}–${shortSetup.swing_high.toFixed(2)} · Prior ATR (14) ${shortSetup.atr14.toFixed(2)}</p>
        <p className={styles.status}>ATR-adjusted daily close: above ${shortSetup.bullish_level.toFixed(2)} or below ${shortSetup.bearish_level.toFixed(2)} · Volume: {shortSetup.relative_volume.toFixed(2)}× average</p>
        <p className={styles.status}>20-session relative strength vs. {shortSetup.benchmark}{shortSetup.benchmark === 'SPY' ? ' (market benchmark)' : ' (sector benchmark)'}: {shortSetup.relative_strength_pp == null
          ? 'Unavailable for matching dates' : `${shortSetup.relative_strength_pp > 0 ? '+' : ''}${shortSetup.relative_strength_pp.toFixed(2)} percentage points`}</p>
      </details>}
      {limited && chart && <p className={styles.status}>Screenshot not reviewed in Limited History mode.</p>}
      {result.model && <p className={styles.status}>{limited ? `Headline review · ${result.model}` :
        `${result.chart_used ? 'Chart provided' : 'No screenshot provided'} · ${result.pattern_count} pattern references${result.reference_picture_count ? ` (${result.reference_picture_count} pictures)` : ''} · ${result.model}`}</p>}
      {!!result.sources.length && <details><summary>News sources provided</summary><ul>
        {result.sources.map(source => <li key={source.url}>
          {/^https?:\/\//i.test(source.url) ? <a href={source.url} target="_blank" rel="noreferrer">{source.title}</a> : source.title} · {source.publisher}
        </li>)}
      </ul></details>}

      <p className={styles.status}><strong>NOTE: Not financial advice.</strong> AI research only. Verify the evidence before acting. No orders are placed.</p>
    </section>}
  </section>
}