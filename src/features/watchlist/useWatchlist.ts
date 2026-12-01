import { useEffect, useState } from 'react'

const endpoint = '/api/v1/market-emailer/watchlist'

export function useWatchlist(onSessionExpired: () => void) {
  const [symbols, setSymbols] = useState<string[] | null>(null)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch(endpoint, { cache: 'no-store', signal: controller.signal })
        if (controller.signal.aborted) return
        if (response.status === 401) return onSessionExpired()
        if (!response.ok) throw new Error()
        const data = await response.json() as { symbols: string[] }
        if (!controller.signal.aborted) setSymbols(data.symbols)
      } catch {
        if (!controller.signal.aborted) setError('Could not load your watchlist.')
      }
    }
    void load()
    return () => controller.abort()
  }, [revision, onSessionExpired])

  async function save(next: string[]) {
    const response = await fetch(endpoint, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ symbols: next }) })
    if (response.status === 401) onSessionExpired()
    if (!response.ok) throw new Error('Could not save your watchlist. Try again.')
    const data = await response.json() as { symbols: string[] }
    setSymbols(data.symbols)
  }
  function retry() {
    setError('')
    setRevision(value => value + 1)
  }
  return { symbols, error, retry, save }
}
