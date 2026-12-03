import { useEffect, useRef, useState } from 'react'
import shared from '../workspace/Workspace.module.css'
import styles from './NewsFeed.module.css'
import { orderNews } from './newsOrder'
import { countNewStories, isRecentStory, type CoverageLink } from './newsUpdates'

type Article = { title: string; source: string; url: string; published_at: string; summary: string; group: 'market' | 'watch'; also_covered_by?: CoverageLink[] }
type Snapshot = { checked_at: string; articles: Article[]; unavailable_sources: string[] }
const refreshMs = 30_000

const dates = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' })
const stamp = (value: string) => `${dates.format(new Date(value))} PHT`


function context(title: string) {
  if (/\b(ai|nvidia|chips?|semiconductor|amd|anthropic)\b/i.test(title)) return 'Bantayan kung iilang chip stocks lang ang apektado o kung kasabay ang ibang growth stocks.'
  if (/\b(fed|inflation|pce|cpi|rates?|treasury|yield|gdp)\b/i.test(title)) return 'Bantayan kung naiiba ang susunod na datos sa inaasahan at kung tumutugon ang Treasury yields.'
  if (/\b(earnings|revenue|guidance|profit)\b/i.test(title)) return 'Bukod sa kita, bantayan ang pagtataya ng kumpanya at kung may kaparehong senyales sa mga kakumpitensya.'
  return 'Bantayan kung limitado sa isang kumpanya o sektor ang epekto, o kung kasabay nito ang galaw ng mas malawak na market.'
}

export function NewsFeed({ holdings, watchlist, onSessionExpired }: { holdings: string[]; watchlist: string[]; onSessionExpired: () => void }) {
  const [filter, setFilter] = useState<{ list: 'holdings' | 'watchlist'; ticker: string } | null>(null)

  const trackedSymbols = [...new Set([...watchlist, ...holdings])]
  const tickers = trackedSymbols.slice(0, 50).sort().join(',')
  const active = filter && (filter.list === 'holdings' ? holdings : watchlist).includes(filter.ticker) ? filter : null
  const ticker = active?.ticker ?? ''
  const query = new URLSearchParams(ticker ? { ticker } : { symbols: tickers }).toString()
  const [result, setResult] = useState<{ query: string; shown: Article[]; latest: Snapshot } | null>(null)
  const current = result?.query === query ? result : null
  const feed = current?.latest
  const [now, setNow] = useState(() => Date.now())
  const [failedQuery, setFailedQuery] = useState('')
  const error = failedQuery === query
  const [visibleCount, setVisibleCount] = useState(12)
  const [selected, setSelected] = useState<Article | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const backdrop = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    let pending = false
    let timer: number | undefined
    async function refresh() {
      if (pending || controller.signal.aborted || document.hidden) return
      pending = true
      setNow(Date.now())
      window.clearTimeout(timer)
      try {
        const response = await fetch(`/api/v1/news?${query}`, { cache: 'no-store', signal: controller.signal })
        if (controller.signal.aborted) return
        if (response.status === 401) return onSessionExpired()
        if (!response.ok) throw new Error()
        const next = await response.json() as Snapshot
        if (!controller.signal.aborted) {
          // Keep the cards still until the reader chooses to show new stories.
          setResult(previous => ({ query, shown: previous?.query === query ? previous.shown : next.articles, latest: next }))
          setNow(Date.now())
          setFailedQuery('')
        }
      } catch {
        if (!controller.signal.aborted) setFailedQuery(query)
      } finally {
        pending = false
        if (!controller.signal.aborted) timer = window.setTimeout(() => void refresh(), refreshMs)
      }
    }
    function wake() { if (!document.hidden) void refresh() }
    void refresh()
    document.addEventListener('visibilitychange', wake)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [query, onSessionExpired])

  const articles = (current?.shown ?? []).filter(article => isRecentStory(article, now))
  const newCount = current ? countNewStories(current.shown, current.latest.articles, now) : 0
  const unavailable = feed?.unavailable_sources ?? []
  const ordered = orderNews(articles, holdings, watchlist, Boolean(ticker))
  const sourceStatus = unavailable.length ? `Unavailable: ${unavailable.join(', ')}.` : ''
  const outside = (element: HTMLDialogElement, x: number, y: number) => {
    const { left, right, top, bottom } = element.getBoundingClientRect()
    return x < left || x >= right || y < top || y >= bottom
  }
  function open(article: Article) {
    backdrop.current = false
    const updated = feed?.articles.find(candidate => candidate.url === article.url || candidate.also_covered_by?.some(link => link.url === article.url))
    setSelected(updated ?? article)
    dialog.current?.showModal()
  }
  function choose(list: 'holdings' | 'watchlist', selectedTicker: string) {
    setFilter(selectedTicker ? { list, ticker: selectedTicker } : null)
    setVisibleCount(12)
  }
  return <section className={`${shared.panel} ${styles.section}`} aria-labelledby="news-heading">
    <header className={styles.header}>
      <div>
        <h2 id="news-heading">Market News</h2>
        <p className={shared.small}>{ticker ? `Showing ${ticker} · Newest first` : 'Holdings first'} · Last 48 hours{feed ? ` · Last check ${stamp(feed.checked_at)}` : ''}</p>
      </div>
      <div className={styles.filters}>
        <select aria-label="Your Holdings" value={active?.list === 'holdings' ? ticker : ''} onChange={event => choose('holdings', event.target.value)} disabled={!holdings.length}>
          <option value="">{active?.list === 'holdings' ? 'All news' : 'Your Holdings'}</option>
          {holdings.map(symbol => <option key={symbol}>{symbol}</option>)}
        </select>
        <select aria-label="Watchlist" value={active?.list === 'watchlist' ? ticker : ''} onChange={event => choose('watchlist', event.target.value)} disabled={!watchlist.length}>
          <option value="">{active?.list === 'watchlist' ? 'All news' : 'Watchlist'}</option>
          {watchlist.map(symbol => <option key={symbol}>{symbol}</option>)}
        </select>

      </div>
    </header>
    {newCount > 0 && <button className={`${shared.action} ${styles.newStories}`} type="button" onClick={() => {
      setResult(previous => previous?.query === query ? { ...previous, shown: previous.latest.articles } : previous)
    }}>{newCount} new {newCount === 1 ? 'story' : 'stories'}</button>}
    {error && <p role="status">News refresh failed. Retrying automatically.</p>}
    {sourceStatus && <p className={shared.small}>{sourceStatus}</p>}
    {!feed && !error && <p role="status">Checking news sources…</p>}
    {feed && !articles.length && <p>{unavailable.length ? 'No recent headlines returned by the available sources.' : `No ${ticker ? `${ticker} ` : ''}headlines from the last 48 hours.`}</p>}
    <ul className={styles.grid}>{ordered.slice(0, visibleCount).map(({ article, matches, signal, priority }) => {
      return <li key={article.url}>
      <button className={styles.card} type="button" aria-haspopup="dialog" onClick={() => open(article)}>
        <span className={styles.cardHeader}>
          <span className={styles.category}>{priority === 0 ? 'Your Holdings' : priority === 1 ? 'Watchlist' : article.group === 'watch' ? 'Tracked tickers' : 'US market'}</span>
          <span className={styles.badges}>
            {matches.length ? matches.map(symbol => <span className={styles.badge} key={symbol}>{symbol}</span>) :
              article.group === 'watch' ? <span className={styles.meta}>No ticker match</span> : null}
          </span>
        </span>
        <strong>{article.title}</strong>
        {priority === 2 && signal && <span className={styles.meta} title="Based on headline wording, not a price forecast">Potential {signal} signal</span>}
        <span className={styles.meta}>{article.source} · {stamp(article.published_at)}</span>
      </button>
    </li>})}</ul>
    {articles.length > visibleCount && <button className={shared.action} type="button" onClick={() => setVisibleCount(n => n + 12)}>Show more</button>}
    <dialog ref={dialog} className={styles.modal} aria-labelledby="news-title"
      onPointerDown={e => { backdrop.current = e.target === e.currentTarget && outside(e.currentTarget, e.clientX, e.clientY) }}
      onPointerCancel={() => { backdrop.current = false }}
      onClick={e => {
        const startedOutside = backdrop.current
        backdrop.current = false
        if (startedOutside && e.target === e.currentTarget && outside(e.currentTarget, e.clientX, e.clientY)) e.currentTarget.close()
      }}>
      {selected && <article>
        <div className={styles.readerHeader}><span className={styles.category}>{selected.group === 'watch' ? 'Tracked tickers' : 'US market'}</span>
          <button className={shared.action} type="button" onClick={() => dialog.current?.close()}>Close</button></div>
        <h2 id="news-title">{selected.title}</h2>
        <p className={styles.meta}>{selected.source} · {stamp(selected.published_at)}</p>
        {selected.summary ? <><h3>From the source</h3><p>{selected.summary}</p></> : <p>This feed provides the headline only. Read the full report at the source.</p>}
        <h3>Bakit mahalaga / dapat bantayan</h3><p>{context(selected.title)}</p>
        <a href={selected.url} target="_blank" rel="noreferrer">Read full article ↗</a>
        {Boolean(selected.also_covered_by?.length) && <section aria-label="Also covered by">
          <h3>Also covered by</h3>
          <ul className={styles.coverage}>{selected.also_covered_by?.map(link => <li key={link.url}>
            <a href={link.url} target="_blank" rel="noreferrer">{link.source}</a><span> — {link.title}</span>
          </li>)}</ul>
        </section>}
      </article>}
    </dialog>
  </section>
}
