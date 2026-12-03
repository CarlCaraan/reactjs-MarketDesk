import { useEffect, useState } from 'react'
import { selectTodayAlerts } from './newsAlerts'
import shared from '../workspace/Workspace.module.css'
import styles from './TodayAlerts.module.css'

type Article = Parameters<typeof selectTodayAlerts>[0][number]
type Props = { holdings: string[]; watchlist: string[]; onSessionExpired: () => void }
const time = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', timeStyle: 'short' })

export function TodayAlerts({ holdings, watchlist, onSessionExpired }: Props) {
  const query = new URLSearchParams({ symbols: [...new Set([...watchlist, ...holdings])].slice(0, 50).sort().join(',') }).toString()
  const [snapshot, setSnapshot] = useState<{ query: string; articles: Article[]; unavailable: boolean } | null>(null)
  const [failedQuery, setFailedQuery] = useState<string | null>(null)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const controller = new AbortController()
    let timer: number | undefined
    let pending = false
    async function check() {
      if (pending || document.hidden || controller.signal.aborted) return
      pending = true
      setNow(new Date())
      window.clearTimeout(timer)
      try {
        const reply = await fetch(`/api/v1/news?${query}`, { cache: 'no-store', signal: controller.signal })
        if (controller.signal.aborted) return
        if (reply.status === 401) { onSessionExpired(); return }
        if (!reply.ok) throw new Error('News unavailable')
        const result = await reply.json() as { articles: Article[]; unavailable_sources: string[] }
        if (!controller.signal.aborted) {
          setSnapshot({ query, articles: result.articles, unavailable: result.unavailable_sources.length > 0 })
          setFailedQuery(null)
          setNow(new Date())
        }
      } catch {
        if (!controller.signal.aborted) setFailedQuery(query)
      } finally {
        pending = false
        if (!controller.signal.aborted) timer = window.setTimeout(check, 30_000)
      }
    }
    void check()
    document.addEventListener('visibilitychange', check)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [query, onSessionExpired])

  const current = snapshot?.query === query ? snapshot : null
  const failed = failedQuery === query
  const alerts = current ? selectTodayAlerts(current.articles, holdings, watchlist, now) : []
  return <section className={shared.alerts} aria-labelledby="alerts-heading">
    <h2 className="eyebrow" id="alerts-heading">Alerts</h2>
    <p>Today’s important news · PHT</p>
    {alerts.length ? <ul className={styles.list}>{alerts.map(({ article, event, matches, time: published }) => <li key={article.url}>
      <a href={article.url} target="_blank" rel="noreferrer">
        <span className={styles.category}>{matches.length ? `${matches.join(', ')} · ` : ''}{event}</span>
        <strong>{article.title}</strong>
        <span className={styles.source}>{article.source} · {time.format(published)}</span>
      </a>
    </li>)}</ul> : <p role="status">{failed ? 'News unavailable. Retrying automatically.' : !current ? 'Checking headlines…' : current.unavailable ? 'No qualifying alerts from available sources.' : 'No important headlines today yet.'}</p>}
    {failed && alerts.length > 0 && <p role="status">Showing last checked headlines.</p>}
  </section>
}