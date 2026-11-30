import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { parseTarget, parseUsdPhpRate, targetProgress } from './portfolioTarget'
import type { Currency, PortfolioTarget } from './portfolioTarget'
import styles from '../../workspace/Workspace.module.css'
import targetStyles from './PortfolioTargetCard.module.css'

const storageKey = 'marketdesk-portfolio-target'
const targetUrl = '/api/v1/portfolio/target'
const currencies = {
  PHP: new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 0 }),
  USD: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }),
}
const percent = new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 1 })

function readTarget(): PortfolioTarget | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (value && typeof value === 'object' && 'amount' in value && typeof value.amount === 'number' &&
      'currency' in value && (value.currency === 'PHP' || value.currency === 'USD')) {
      const amount = parseTarget(String(value.amount))
      if (amount !== null) return { amount, currency: value.currency }
    }
  } catch { /* No previous browser target to offer. */ }
  return null
}

function readSharedTarget(value: unknown): PortfolioTarget {
  if (!value || typeof value !== 'object' || !('amount' in value) || typeof value.amount !== 'string' ||
      !('currency' in value) || (value.currency !== 'PHP' && value.currency !== 'USD')) throw new Error('Invalid target response')
  const amount = parseTarget(value.amount)
  if (amount === null) throw new Error('Invalid target amount')
  return { amount, currency: value.currency }
}

export function PortfolioTargetCard({ investedUsd, hideValue }: { investedUsd: string | null; hideValue: boolean }) {
  const [target, setTarget] = useState<PortfolioTarget | null>(null)
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState<Currency>('PHP')
  const [notice, setNotice] = useState('')
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const [fx, setFx] = useState<ReturnType<typeof parseUsdPhpRate>>(null)
  const [fxFailed, setFxFailed] = useState(false)
  const [fxAttempt, setFxAttempt] = useState(0)
  const needsFx = target?.currency === 'PHP'

  useEffect(() => {
    const check = new AbortController()
    void (async () => {
      try {
        const response = await fetch(targetUrl, { cache: 'no-store', signal: check.signal })
        if (!response.ok) throw new Error('Target unavailable')
        const data: unknown = await response.json()
        const saved = data === null ? null : readSharedTarget(data)
        if (check.signal.aborted) return
        // Kung wala pang shared target, prefill lang ang lumang value. User pa rin ang pipili kung ise-save.
        const previous = saved ?? readTarget()
        setTarget(saved)
        setAmount(previous ? String(previous.amount) : '')
        setCurrency(previous?.currency ?? 'PHP')
        setNotice(!saved && previous ? 'Previous browser target found. Select Save target to share it.' : '')
        setLoadState('ready')
      } catch {
        if (!check.signal.aborted) setLoadState('error')
      }
    })()
    return () => check.abort()
  }, [loadAttempt])

  // PHP target lang ang kailangan ng exchange rate. Currency pair lang ang request.
  useEffect(() => {
    if (!needsFx) return
    const controller = new AbortController()
    const deadline = window.setTimeout(() => {
      controller.abort()
      setFxFailed(true)
    }, 8000)
    fetch('https://api.frankfurter.dev/v2/rate/USD/PHP', {
      signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer',
    }).then(async (response) => {
      if (!response.ok) throw new Error('Rate unavailable')
      const quote = parseUsdPhpRate(await response.json())
      if (!quote) throw new Error('Invalid rate')
      if (!controller.signal.aborted) setFx(quote)
    }).catch(() => {
      if (!controller.signal.aborted) setFxFailed(true)
    }).finally(() => window.clearTimeout(deadline))
    return () => { window.clearTimeout(deadline); controller.abort() }
  }, [needsFx, fxAttempt])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loadState !== 'ready' || saving) return
    const parsed = parseTarget(amount)
    if (parsed === null) return setNotice('Enter a positive amount up to 1 billion, with at most two decimal places.')
    setSaving(true)
    setNotice('')
    try {
      const response = await fetch(targetUrl, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: parsed, currency }),
      })
      if (!response.ok) throw new Error('Target unavailable')
      const next = readSharedTarget(await response.json())
      if (next.currency !== target?.currency) { setFx(null); setFxFailed(false) }
      setTarget(next)
      setNotice('Target saved to MarketDesk.')
    } catch {
      setNotice('Could not save the shared target. Try again.')
    } finally {
      setSaving(false)
    }
  }

  const progress = target && targetProgress(target, investedUsd === null ? null : Number(investedUsd), fx?.rate ?? null)
  const goal = target && currencies[target.currency].format(target.amount)
  return <section className={`${styles.panel} ${targetStyles.card}`} aria-labelledby="portfolio-target-heading">
    <h2 id="portfolio-target-heading">Portfolio target</h2>
    <form className={targetStyles.form} onSubmit={save}>
      <label>Target amount<input disabled={loadState !== 'ready' || saving} inputMode="decimal" value={amount} maxLength={20} placeholder="1,000,000" required onChange={event => setAmount(event.target.value)} /></label>
      <label>Currency<select disabled={loadState !== 'ready' || saving} value={currency} onChange={event => setCurrency(event.target.value === 'USD' ? 'USD' : 'PHP')}>
        <option value="PHP">PHP</option><option value="USD">USD</option>
      </select></label>
      <button className={styles.action} type="submit" disabled={loadState !== 'ready' || saving}>{saving ? 'Saving…' : 'Save target'}</button>
    </form>
    {loadState === 'loading' && <p role="status">Loading shared target…</p>}
    {loadState === 'error' && <><p role="alert">Could not load the shared target. Check the API and database setup.</p>
      <button type="button" className={styles.action} onClick={() => { setLoadState('loading'); setLoadAttempt(n => n + 1) }}>Retry target</button></>}
    {notice && <p role="status">{notice}</p>}
    {target && (hideValue ? <p>Target progress hidden.</p> : <div className={targetStyles.result}>
      {progress ? <>
        <strong>{progress.remaining === 0 ? `Target reached: ${goal}` : `${target.currency === 'PHP' ? 'About ' : ''}${currencies.USD.format(progress.remainingUsd)} more to reach ${goal}`}</strong>
        <div className={targetStyles.track}>
          <progress aria-label="Portfolio target progress" value={progress.fraction} max={1} />
          <span>{percent.format(progress.fraction)}</span>
        </div>
        {target.currency === 'PHP' && progress.remaining > 0 && <p>{currencies.PHP.format(progress.remaining)} remaining in PHP.</p>}
      </> : <>
        <strong>Target: {goal}</strong>
        {investedUsd === null && <p>Progress is unavailable until saved trade totals load.</p>}
        {needsFx && !fx && <p>{fxFailed ? 'USD/PHP rate unavailable.' : 'Getting the USD/PHP reference rate…'}</p>}
        {needsFx && fxFailed && <button type="button" className={styles.action} onClick={() => { setFxFailed(false); setFxAttempt(value => value + 1) }}>Retry rate</button>}
      </>}
      <p className={styles.small}>Progress uses net cash invested from imported trades, not live portfolio value or earnings.</p>
      {needsFx && fx && <p className={styles.small}>Reference: 1 USD = {new Intl.NumberFormat('en', { maximumFractionDigits: 6 }).format(fx.rate)} PHP · {fx.date} · <a href="https://frankfurter.dev/" target="_blank" rel="noreferrer">Frankfurter</a></p>}
    </div>)}
  </section>
}
