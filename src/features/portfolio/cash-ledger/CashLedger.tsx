import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import styles from '../../workspace/Workspace.module.css'
import compact from '../../workspace/CompactDrawer.module.css'
import ui from './CashLedger.module.css'
import plusle from '../../../assets/plusle-pixel.png'
import minun from '../../../assets/minun-pixel.png'
import { accountComparison, cents, parseAccountValue } from './accountValue'
import { parseUsdPhpRate } from '../target/portfolioTarget'
import type { Currency } from '../target/portfolioTarget'

type Withdrawal = { id: string; date: string; amount_usd: string; applied: boolean }
type Deposit = { id: string; date: string; amount_php: string; amount_usd: string; usd_php: string; fx_date: string }
const url = '/api/v1/deposits'
const withdrawalsUrl = '/api/v1/withdrawals'
const accountValueUrl = `${withdrawalsUrl}/account-value`
const php = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' })
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Manila', dateStyle: 'short' }).format(new Date())

const valueKey = 'marketdesk-gotrade-account-value'
function readLegacyAccountValue() {
  try {
    const saved = JSON.parse(localStorage.getItem(valueKey) ?? 'null')
    return parseAccountValue(saved?.amount, saved?.currency)
  } catch { return null }
}

const money = (format: Intl.NumberFormat, amount: bigint) => format.format(Number(amount) / 100)

export function CashLedger({ target, hidden, onSessionExpired }: { target: ReactNode; hidden: boolean; onSessionExpired: () => void }) {
  const [rows, setRows] = useState<Deposit[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [withdrawals, setWithdrawals] = useState<Withdrawal[] | null>(null)
  const [withdrawalError, setWithdrawalError] = useState('')
  const [reload, setReload] = useState(0)
  const [selected, setSelected] = useState<Deposit | Withdrawal | null>(null)
  const [isWithdrawal, setIsWithdrawal] = useState(false)
  const [mode, setMode] = useState<'form' | 'delete'>('form')
  const [formVersion, setFormVersion] = useState(0)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [savedValue, setSavedValue] = useState<ReturnType<typeof parseAccountValue>>(null)
  const [value, setValue] = useState('')
  const [currency, setCurrency] = useState<Currency>('USD')
  const [valueState, setValueState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [valueAttempt, setValueAttempt] = useState(0)
  const [savingValue, setSavingValue] = useState(false)
  const [valueNotice, setValueNotice] = useState('')
  const [fx, setFx] = useState<ReturnType<typeof parseUsdPhpRate>>(null)
  const [fxUnavailable, setFxUnavailable] = useState(false)
  const showEquivalent = savedValue !== null && (!hidden || savedValue.currency === 'PHP')
  useEffect(() => {
    if (!showEquivalent) return
    const controller = new AbortController()
    // Currency pair lang ang pinapadala; hindi kasama ang saved account value.
    void fetch('https://api.frankfurter.dev/v2/rate/USD/PHP', { credentials: 'omit', referrerPolicy: 'no-referrer',
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]) })
      .then(async response => response.ok ? parseUsdPhpRate(await response.json()) : null)
      .catch(() => null)
      .then(rate => { if (!controller.signal.aborted) { setFx(rate); setFxUnavailable(!rate) } })
    return () => controller.abort()
  }, [showEquivalent])

  const dialog = useRef<HTMLDialogElement>(null)
  const pressedBackdrop = useRef(false)
  const expiry = useRef(onSessionExpired)
  useEffect(() => { expiry.current = onSessionExpired }, [onSessionExpired])

  const request = useCallback(async (path: string, options?: RequestInit) => {
    const response = await fetch(path, { credentials: 'same-origin', cache: 'no-store', ...options })
    if (response.status === 401) { expiry.current(); throw new Error('Session expired.') }
    if (!response.ok) {
      const data = await response.json().catch(() => null)
      throw new Error(typeof data?.detail === 'string' ? data.detail : 'Check the date and amount, then try again.')
    }
    return response
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void request(accountValueUrl, { signal: controller.signal }).then(r => r.json()).then(data => {
      if (controller.signal.aborted) return
      // Prefill lang ang legacy browser value; walang automatic overwrite o pag-link ng lumang withdrawals.
      const legacy = data === null ? readLegacyAccountValue() : null
      setSavedValue(data)
      setValue((data ?? legacy)?.amount ?? '')
      setCurrency((data ?? legacy)?.currency ?? 'USD')
      setValueState('ready')
      setValueNotice(legacy ? 'Previous browser value found. Select Save value to share it.' : '')
    }).catch(() => { if (!controller.signal.aborted) setValueState('error') })
    return () => controller.abort()
  }, [request, valueAttempt])

  async function saveAccountValue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingValue || busy || valueState !== 'ready') return
    const next = parseAccountValue(value, currency)
    if (!next && value !== '') { setValueNotice('Enter a valid non-negative amount with up to two decimal places.'); return }
    setSavingValue(true)
    try {
      const response = await request(accountValueUrl, next ? {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next),
      } : { method: 'DELETE' })
      const saved = next ? await response.json() : null
      setSavedValue(saved)
      setValue(saved?.amount ?? '')
      setWithdrawals(current => current?.map(row => ({ ...row, applied: false })) ?? null)
      setValueNotice(next ? 'Account value saved to MarketDesk.' : 'Saved account value cleared.')
      try { localStorage.removeItem(valueKey) } catch { /* Shared value is already saved. */ }
    } catch (cause) {
      setValueNotice(cause instanceof Error ? cause.message : 'Could not save the account value.')
    } finally { setSavingValue(false) }
  }

  useEffect(() => {
    const controller = new AbortController()
    void request(url, { signal: controller.signal }).then(r => r.json()).then(data => {
      if (!controller.signal.aborted) { setRows(data); setLoadError('') }
    }).catch(error => { if (!controller.signal.aborted) setLoadError(error.message) })
    void request(withdrawalsUrl, { signal: controller.signal }).then(r => r.json()).then(data => {
      if (!controller.signal.aborted) { setWithdrawals(data); setWithdrawalError('') }
    }).catch(error => { if (!controller.signal.aborted) setWithdrawalError(error.message) })
    return () => controller.abort()
  }, [request, reload])

  function open(row: Deposit | Withdrawal | null, action: 'form' | 'delete' = 'form', withdrawal = false) {
    pressedBackdrop.current = false
    setFormVersion(version => version + 1)
    setSelected(row)
    setIsWithdrawal(withdrawal)
    setMode(action)
    setError('')
    setMessage('')
    // Native dialog handles focus trapping, Escape, and restoring focus to the trigger.
    requestAnimationFrame(() => dialog.current?.showModal())
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || savingValue) return
    const data = new FormData(event.currentTarget)
    const base = isWithdrawal ? withdrawalsUrl : url
    const endpoint = selected ? `${base}/${selected.id}` : base
    setBusy(true)
    setError('')
    try {
      const amount = mode === 'delete' ? null : data.get('amount')
      const applied = isWithdrawal && !selected && data.has('apply-to-value') && savedValue
        ? { apply_currency: savedValue.currency, apply_rate: savedValue.currency === 'PHP' ? fx?.rate.toFixed(8) : undefined } : {}
      let saved: Deposit | Withdrawal | null = null
      if (mode === 'delete') await request(endpoint, { method: 'DELETE' })
      else saved = await (await request(endpoint, { method: selected ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: data.get('date'), [isWithdrawal ? 'amount_usd' : 'amount_php']: amount, ...applied }) })).json()
      // Recompute totals immediately from the confirmed row, not an old list request.
      const update = <T extends { id: string; date: string },>(list: T[] | null, row: T | null) =>
        [...(list ?? []).filter(item => item.id !== (selected?.id ?? row?.id)), ...(row ? [row] : [])]
          .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
      if (isWithdrawal) setWithdrawals(list => update(list, saved && 'applied' in saved ? saved : null))
      else setRows(list => update(list, saved && 'amount_php' in saved ? saved : null))
      dialog.current?.close()
      setMessage(`${isWithdrawal ? 'Withdrawal' : 'Deposit'} ${mode === 'delete' ? 'deleted' : 'saved'}.`)
      if (isWithdrawal) {
        try {
          // The API already committed the adjustment; read back the shared value for display.
          const current = await (await request(accountValueUrl)).json()
          setSavedValue(current)
          if (current?.amount !== savedValue?.amount || current?.currency !== savedValue?.currency) {
            setValue(current?.amount ?? '')
            setCurrency(current?.currency ?? 'USD')
            setValueNotice('Shared account value refreshed.')
          }
        } catch { setMessage('Withdrawal updated. Refresh Portfolio to reload the saved account value.') }
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the change.')
    } finally { setBusy(false) }
  }

  const totalPhp = rows?.reduce((sum, row) => sum + cents(row.amount_php), 0n) ?? 0n
  const totalUsd = rows?.reduce((sum, row) => sum + cents(row.amount_usd), 0n) ?? 0n
  const withdrawnUsd = withdrawals?.reduce((sum, row) => sum + cents(row.amount_usd), 0n) ?? 0n
  // Compare USD equity with deposits less withdrawals, not with trade executions.
  const comparison = savedValue ? accountComparison(savedValue, totalPhp, totalUsd - withdrawnUsd, fx?.rate ?? null) : null
  const difference = rows?.length && !loadError && withdrawals && !withdrawalError && (savedValue?.currency === 'USD' || !withdrawals.length) ? comparison?.difference ?? null : null
  const comparisonBase = withdrawnUsd > 0n ? 'net contributions' : 'deposits'
  const withdrawDisabled = withdrawals === null || !!withdrawalError || savingValue || busy
  const recordName = isWithdrawal ? 'withdrawal' : 'deposit'
  const canApplyWithdrawal = Boolean(savedValue && (savedValue.currency === 'USD' || fx))
  const addDisabled = rows === null || !!loadError
  return <>
  {/* Ito ang vertical anchor ng desktop +, kapantay ng top ng target card. */}
  <div className={ui.edgeAnchor}>
    <div className={ui.edgeActions}>
      <button className={`${styles.action} ${ui.add} ${ui.edgeAdd}`} type="button" aria-label="Add deposit" title="Add deposit" disabled={addDisabled} onClick={() => open(null)}><img className={ui.edgeSprite} src={plusle} alt="" width="16" height="19" draggable={false} /><span aria-hidden="true">+</span></button>
      <button className={`${styles.action} ${ui.add} ${ui.edgeAdd}`} type="button" aria-label="Record withdrawal" title="Record withdrawal" disabled={withdrawDisabled} onClick={() => open(null, 'form', true)}><img className={ui.edgeSprite} src={minun} alt="" width="16" height="19" draggable={false} /><span aria-hidden="true">−</span></button>
    </div>
  </div>
  {target}
  <section className={`${styles.panel} ${ui.panel}`} aria-labelledby="deposits-heading">
    <div className={ui.heading}>
      <h2 id="deposits-heading">Your deposits</h2>
      <button className={`${styles.action} ${ui.add} ${ui.inlineAdd}`} type="button" disabled={addDisabled} onClick={() => open(null)}><span aria-hidden="true">+</span>Add deposit</button>
    </div>
    {loadError ? <><p role="alert">{loadError}</p><button className={styles.action} onClick={() => setReload(n => n + 1)}>Retry</button></> : rows === null ? <p>Loading deposits…</p> : <>
      <p className={ui.total}>Total deposits: <strong>{hidden ? '••••' : `${money(php, totalPhp)} · ≈ ${money(usd, totalUsd)}`}</strong></p>
      {!rows.length ? <p>No deposits recorded yet.</p> : <>
        <div className={styles.previewScroll} tabIndex={0} role="region" aria-label="Deposit ledger"><table className={styles.previewTable}>
          <thead><tr><th scope="col">Date</th><th scope="col">Amount (PHP)</th><th scope="col">Est. USD</th><th scope="col">Actions</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.id}><td>{row.date}</td><td>{hidden ? '••••' : php.format(Number(row.amount_php))}</td>
            <td>{hidden ? '••••' : <>{usd.format(Number(row.amount_usd))}<small className={ui.rate}>FX {row.usd_php} · {row.fx_date}</small></>}</td>
            <td><div className={ui.actions}><button type="button" onClick={() => open(row)}>Edit</button><button type="button" onClick={() => open(row, 'delete')}>Delete</button></div></td></tr>)}</tbody>
        </table></div>
      </>}
      {!hidden && <div className={ui.comparison}>
        <form className={ui.valueForm} onSubmit={saveAccountValue}>
          <label>Current Gotrade account value<input disabled={valueState !== 'ready' || savingValue || busy} type="number" min="0" max="9999999999.99" step="0.01" value={value} onChange={event => { setValue(event.target.value); setValueNotice('') }} placeholder="Enter the total including cash" /></label>
          <label>Account value currency<select disabled={valueState !== 'ready' || savingValue || busy} value={currency} onChange={event => { setCurrency(event.target.value === 'PHP' ? 'PHP' : 'USD'); setValueNotice('') }}><option value="USD">USD</option><option value="PHP">PHP</option></select></label>
          <button className={styles.action} type="submit" disabled={valueState !== 'ready' || savingValue || busy}>{savingValue ? 'Saving…' : 'Save value'}</button>
        </form>
        {valueState === 'loading' && <p role="status">Loading shared account value…</p>}
        {valueState === 'error' && <><p role="alert">Could not load the shared account value. Check migration 007 and the API.</p>
          <button type="button" className={styles.action} onClick={() => { setValueState('loading'); setValueAttempt(n => n + 1) }}>Retry account value</button></>}
        {valueNotice && <p role="status">{valueNotice}</p>}
        {savedValue && <p>Saved value: <strong>{(savedValue.currency === 'PHP' ? php : usd).format(Number(savedValue.amount))}</strong>
          {comparison?.equivalent != null && <> · ≈ {(savedValue.currency === 'PHP' ? usd : php).format(comparison.equivalent)} ({fx?.date} FX)</>}
          {fxUnavailable && <> · FX currently unavailable</>}
        </p>}
        {difference !== null && <p role="status"><strong>{difference > 0n ? 'Above' : difference < 0n ? 'Below' : 'Equal to'} {comparisonBase}:</strong> {money(savedValue?.currency === 'PHP' ? php : usd, difference)}</p>}
        {savedValue?.currency === 'PHP' && !!withdrawals?.length && <p>Record your account value in USD to include USD withdrawals in the comparison.</p>}
        {savedValue && withdrawalError && <p>Comparison unavailable: withdrawals could not be loaded.</p>}
        <p>Enter holdings plus cash from Gotrade and record all cash movements. USD deposit amounts use reference FX, not the broker rate. This is not trading P&amp;L.</p>
      </div>}
    </>}
    <div className={ui.comparison}>
      <div className={ui.heading}>
        <h2>Withdrawals</h2>
        <button className={`${styles.action} ${ui.add} ${ui.inlineAdd}`} type="button" disabled={withdrawDisabled} onClick={() => open(null, 'form', true)}><span aria-hidden="true">−</span>Record withdrawal</button>
      </div>
      {withdrawalError ? <><p role="alert">{withdrawalError}</p><button className={styles.action} type="button" onClick={() => setReload(n => n + 1)}>Retry withdrawals</button></> : withdrawals === null ? <p>Loading withdrawals…</p> : <>
        <p>Total withdrawals: <strong>{hidden ? '••••' : money(usd, withdrawnUsd)}</strong></p>
        {rows && !loadError && <><p>Net contributions (est. USD): <strong>{hidden ? '••••' : money(usd, totalUsd - withdrawnUsd)}</strong></p>
          <p className={styles.small}>Estimated USD deposits minus recorded withdrawals. This is not your account balance.</p></>}
        {!withdrawals.length ? <p>No withdrawals recorded yet.</p> : <div className={styles.previewScroll} tabIndex={0} role="region" aria-label="Withdrawal ledger">
          <table className={styles.previewTable}><thead><tr><th scope="col">Date</th><th scope="col">Amount (USD)</th><th scope="col">Actions</th></tr></thead>
            <tbody>{withdrawals.map(row => <tr key={row.id}><td>{row.date}</td><td>{hidden ? '••••' : usd.format(Number(row.amount_usd))}</td>
              <td><div className={ui.actions}><button type="button" onClick={() => open(row, 'form', true)}>Edit</button><button type="button" onClick={() => open(row, 'delete', true)}>Delete</button></div></td></tr>)}</tbody>
          </table>
        </div>}
      </>}
    </div>
    {message && <p role="status">{message}</p>}
    <dialog ref={dialog} className={`${compact.drawer} ${ui.drawer}`} aria-labelledby="deposit-form-heading"
      onCancel={event => { if (busy) event.preventDefault() }}
      onPointerDown={event => {
        // Parehong dialog ang target ng backdrop at padding, kaya i-check ang bounds.
        const bounds = event.currentTarget.getBoundingClientRect()
        pressedBackdrop.current = event.target === event.currentTarget &&
          (event.clientX < bounds.left || event.clientX >= bounds.right ||
           event.clientY < bounds.top || event.clientY >= bounds.bottom)
      }}
      onPointerCancel={() => { pressedBackdrop.current = false }}
      onClick={event => {
        const startedOutside = pressedBackdrop.current
        pressedBackdrop.current = false
        if (busy || !startedOutside || event.target !== event.currentTarget) return
        const bounds = event.currentTarget.getBoundingClientRect()
        if (event.clientX < bounds.left || event.clientX >= bounds.right ||
            event.clientY < bounds.top || event.clientY >= bounds.bottom) event.currentTarget.close()
      }}>
      <form onSubmit={submit} key={formVersion}>
        <div className={ui.heading}><h2 id="deposit-form-heading">{mode === 'delete' ? `Delete ${recordName}?` : selected ? `Edit ${recordName}` : isWithdrawal ? 'Record withdrawal' : 'Add deposit'}</h2><button className={ui.close} type="button" aria-label={`Close ${recordName} drawer`} disabled={busy} onClick={() => dialog.current?.close()}>×</button></div>
        {mode === 'delete' ? <p>Remove the {recordName} dated {selected?.date}? This cannot be undone.</p> : <>
          <div className={ui.details}>
            <label>Date<input name="date" type="date" required min="1999-01-01" max={today()} defaultValue={selected?.date ?? today()} /></label>
            <label>Amount ({isWithdrawal ? 'USD' : 'PHP'})<input name="amount" type="number" inputMode="decimal" required min="0.01" max="1000000000" step="0.01" defaultValue={isWithdrawal ? selected?.amount_usd : selected && 'amount_php' in selected ? selected.amount_php : undefined} /></label>
          </div>
          {isWithdrawal && !selected && <div>
            <label className={ui.applyValue}><input type="checkbox" name="apply-to-value" defaultChecked={canApplyWithdrawal} disabled={!canApplyWithdrawal} aria-describedby="apply-withdrawal-help" />Apply to Go Trade Current Value?</label>
            <p id="apply-withdrawal-help">{!savedValue ? 'Save a current account value first.' : !canApplyWithdrawal ? 'A USD/PHP reference rate is required to update your saved PHP value.' : `Deducts from your saved ${savedValue.currency} value when you save. Uncheck if that value already includes this withdrawal.`}</p>
          </div>}
          <p>{isWithdrawal ? 'Record a completed withdrawal. This does not move money from Gotrade.' : 'USD is estimated using the deposit date or the closest earlier Frankfurter reference rate.'}</p>
        </>}
        {isWithdrawal && selected && 'applied' in selected && selected.applied && <p>{mode === 'delete' ? 'The previously applied amount will be added back to your saved value.' : 'Only the difference will be applied to your saved value.'}</p>}
        {error && <p role="alert">{error}</p>}
        <button className={styles.action} type="submit" disabled={busy}>{busy ? 'Working…' : `${mode === 'delete' ? 'Delete' : 'Save'} ${recordName}`}</button>
      </form>
    </dialog>
  </section>
  </>
}
