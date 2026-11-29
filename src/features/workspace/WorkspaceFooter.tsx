import { useEffect, useState } from 'react'
import { fallbackQuote, philippineDay, quoteKind } from './dailyQuote'
import styles from './Workspace.module.css'

const cacheKey = 'marketdesk-daily-quote'
type Quote = { text: string; source?: string }
type DailyQuote = { day: number; quote: Quote; fromApi: boolean }

function parseQuote(value: unknown): Quote | null {
  if (!value || typeof value !== 'object' || !('text' in value) || typeof value.text !== 'string' ||
    !value.text.trim() || value.text.length > 420 || !('source' in value) || typeof value.source !== 'string' ||
    !value.source.trim() || value.source.length > 120) return null
  return { text: value.text, source: value.source }
}

function cachedQuote(day: number): DailyQuote | null {
  try {
    const data = JSON.parse(localStorage.getItem(cacheKey) ?? 'null')
    const quote = data?.day === day && parseQuote(data.quote)
    return quote ? { day, quote, fromApi: true } : null
  } catch { return null }
}

export function WorkspaceFooter() {
  const [day, setDay] = useState(() => philippineDay(new Date()))
  const [result, setResult] = useState(() => cachedQuote(day))
  const kind = quoteKind(day)

  useEffect(() => {
    const update = () => setDay(philippineDay(new Date()))
    // Ito lang ang chine-check kada segundo; hindi kada segundo ang API request.
    const timer = window.setInterval(update, 1000)
    document.addEventListener('visibilitychange', update)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    async function load(): Promise<DailyQuote> {
      const saved = cachedQuote(day)
      if (saved) return saved
      try {
        const response = await fetch(`/api/v1/daily-quote/${kind}`, {
          credentials: 'same-origin', cache: 'no-store',
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(6500)]),
        })
        if (!response.ok) throw new Error('Quote API unavailable')
        const quote = parseQuote(await response.json())
        if (!quote) throw new Error('Invalid quote')
        // I-cache ang successful quote para hindi magpalit sa bawat refresh.
        if (!controller.signal.aborted) {
          try { localStorage.setItem(cacheKey, JSON.stringify({ day, quote })) } catch { /* Private browsing can deny storage. */ }
        }
        return { day, quote, fromApi: true }
      } catch {
        return { day, quote: fallbackQuote(day), fromApi: false }
      }
    }
    void load().then(value => { if (!controller.signal.aborted) setResult(value) })
    return () => controller.abort()
  }, [day, kind])

  const current = result?.day === day ? result : null
  const quote = current?.quote
  return <footer className={styles.footer}>
    {quote ? <blockquote>“{quote.text}”</blockquote> : <p className={styles.quoteSource}>Loading daily quote…</p>}
    {quote?.source && <p className={styles.quoteSource}>— {quote.source}
      {current?.fromApi && (kind === 'motivation' ? <> · <a href="https://zenquotes.io/" target="_blank" rel="noreferrer">ZenQuotes</a></> :
        <> · <a href="https://bible-api.com/" target="_blank" rel="noreferrer">Bible API</a></>)}
    </p>}
    <small>Carl Caraan © 2026</small>
  </footer>
}
