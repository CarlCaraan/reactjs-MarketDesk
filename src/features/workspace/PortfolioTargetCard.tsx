import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { parseTarget, parseUsdPhpRate, targetProgress } from './portfolioTarget'
import type { Currency, PortfolioTarget } from './portfolioTarget'
import styles from './Workspace.module.css'
import targetStyles from './PortfolioTargetCard.module.css'

const storageKey = 'marketdesk-portfolio-target'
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
  } catch { /* Storage may be unavailable; the form can still show a temporary target. */ }
  return null
}

export function PortfolioTargetCard({ investedUsd, hideValue }: { investedUsd: string | null; hideValue: boolean }) {
  const [target, setTarget] = useState(readTarget)
  const [amount, setAmount] = useState(() => target ? String(target.amount) : '')
  const [currency, setCurrency] = useState<Currency>(() => target?.currency ?? 'PHP')
  const [notice, setNotice] = useState('')
  const [fx, setFx] = useState<ReturnType<typeof parseUsdPhpRate>>(null)
  const [fxFailed, setFxFailed] = useState(false)
  const [fxAttempt, setFxAttempt] = useState(0)
  const needsFx = target?.currency === 'PHP'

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

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = parseTarget(amount)
    if (parsed === null) return setNotice('Enter a positive amount up to 1 billion, with at most two decimal places.')
    const next = { amount: parsed, currency }
    if (currency !== target?.currency) { setFx(null); setFxFailed(false) }
    setTarget(next)
    try {
      // Browser lang ang may saved goal; hindi ito nagsusulat sa PostgreSQL.
      localStorage.setItem(storageKey, JSON.stringify(next))
      setNotice('Target saved on this browser.')
    } catch {
      setNotice('Target set for this visit. Browser storage is unavailable.')
    }
  }

  const progress = target && targetProgress(target, investedUsd === null ? null : Number(investedUsd), fx?.rate ?? null)
  const goal = target && currencies[target.currency].format(target.amount)
  return <section className={`${styles.panel} ${targetStyles.card}`} aria-labelledby="portfolio-target-heading">
    <h2 id="portfolio-target-heading">Portfolio target</h2>
    <form className={targetStyles.form} onSubmit={save}>
      <label>Target amount<input inputMode="decimal" value={amount} maxLength={20} placeholder="1,000,000" required onChange={event => setAmount(event.target.value)} /></label>
      <label>Currency<select value={currency} onChange={event => setCurrency(event.target.value === 'USD' ? 'USD' : 'PHP')}>
        <option value="PHP">PHP</option><option value="USD">USD</option>
      </select></label>
      <button className={styles.action} type="submit">Save target</button>
    </form>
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
