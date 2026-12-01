import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import plusle from '../../assets/plusle-pixel.png'
import compact from '../workspace/CompactDrawer.module.css'
import edge from '../workspace/EdgeActions.module.css'
import shared from '../workspace/Workspace.module.css'
import styles from './WatchlistPage.module.css'

const limit = 3
type Props = { symbols: string[] | null; error: string; retry: () => void; save: (symbols: string[]) => Promise<void> }

function isBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false
  // Native dialogs also receive clicks on their own padding.
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect()
  return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom
}

export function WatchlistPage({ symbols, error, retry, save }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const pressedBackdrop = useRef(false)
  const limitTimer = useRef<number | null>(null)
  const [target, setTarget] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [value, setValue] = useState('')
  const [notice, setNotice] = useState('')
  const [limitPrompt, setLimitPrompt] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => () => {
    if (limitTimer.current !== null) window.clearTimeout(limitTimer.current)
  }, [])

  function open(symbol: string | null = null, remove = false) {
    if (limitTimer.current !== null) {
      window.clearTimeout(limitTimer.current)
      limitTimer.current = null
    }
    if (!symbol && symbols && symbols.length >= limit) {
      setLimitPrompt(true)
      limitTimer.current = window.setTimeout(() => {
        setLimitPrompt(false)
        limitTimer.current = null
      }, 4000)
      return
    }
    setLimitPrompt(false)
    pressedBackdrop.current = false
    setTarget(symbol)
    setDeleting(remove)
    setValue(symbol ?? '')
    setNotice('')
    dialog.current?.showModal()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!symbols || saving) return
    const cleaned = value.trim().toUpperCase()
    const additions = deleting ? [] : (target ? [cleaned] : cleaned.split(/[\s,]+/).filter(Boolean))
    if (!deleting && (!additions.length || additions.some(s => !/^[A-Z0-9][A-Z0-9.-]{0,14}$/.test(s)))) {
      return setNotice('Enter valid ticker symbols, for example SNDK or NVDA.')
    }
    const remaining = symbols.filter(symbol => symbol !== target)
    if (additions.some(symbol => remaining.includes(symbol))) return setNotice('That ticker is already on your watchlist.')
    const next = [...new Set([...remaining, ...additions])]
    if (next.length > limit) return setNotice(`Save up to ${limit} tickers.`)
    setSaving(true)
    setNotice('')
    try {
      await save(next)
      dialog.current?.close()
    } catch {
      setNotice('Could not save your watchlist. Try again.')
    } finally {
      setSaving(false)
    }
  }

  const title = deleting ? 'Delete ticker' : target ? 'Edit ticker' : 'Add tickers'
  const addDisabled = !symbols
  return <>
    <div className={edge.edgeAnchor}><div className={edge.edgeActions}>
      <button type="button" className={`${shared.action} ${edge.add} ${edge.edgeAdd}`} aria-label="Add tickers" title="Add tickers" disabled={addDisabled} onClick={() => open()}>
        <img className={edge.edgeSprite} src={plusle} width="16" height="19" alt="" draggable={false} /><span aria-hidden="true">+</span>
      </button>
    </div></div>
    <section className={shared.panel} aria-labelledby="your-watchlist">
    <div className={styles.header}>
      <h2 id="your-watchlist">Your Watchlist</h2>
      <button type="button" className={`${shared.action} ${edge.add} ${edge.inlineAdd}`} disabled={addDisabled} onClick={() => open()}>
        <span aria-hidden="true">+</span>Add tickers
      </button>
    </div>
    {symbols && <p className={shared.small}>{symbols.length} / {limit} tickers</p>}
    {limitPrompt && <p className={shared.small} role="alert">Maximum {limit} tickers. Delete one to add another, or edit an existing ticker.</p>}
    {error ? <p role="status">{error} <button type="button" className={shared.action} onClick={retry}>Retry</button></p> : !symbols ? <p role="status">Loading saved tickers…</p> :
      !symbols.length ? <p>No tickers yet. Add stocks you want to follow in your briefing.</p> :
      <ul className={styles.list}>{symbols.map(symbol => <li key={symbol}>
        <a href={`https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}/`} target="_blank" rel="noreferrer">{symbol}</a>
        <button type="button" className={styles.icon} aria-label={`Edit ${symbol}`} title={`Edit ${symbol}`} onClick={() => open(symbol)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6 4 4M4 20l4-1 12-12-4-4L4 15z" /></svg>
        </button>
        <button type="button" className={styles.icon} aria-label={`Delete ${symbol}`} title={`Delete ${symbol}`} onClick={() => open(symbol, true)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7" /></svg>
        </button>
      </li>)}</ul>}
    <dialog ref={dialog} className={`${compact.drawer} ${styles.drawer}`} aria-labelledby="watchlist-editor"
      onCancel={event => { if (saving) event.preventDefault() }}
      onPointerDown={event => { pressedBackdrop.current = isBackdrop(event) }}
      onPointerCancel={() => { pressedBackdrop.current = false }}
      onClick={event => {
        const startedOutside = pressedBackdrop.current
        pressedBackdrop.current = false
        if (!saving && startedOutside && isBackdrop(event)) event.currentTarget.close()
      }}>
      <form className={styles.form} onSubmit={submit}>
        <div className={styles.header}><h2 id="watchlist-editor">{title}</h2>
          <button className={shared.action} type="button" disabled={saving} onClick={() => dialog.current?.close()}>Cancel</button></div>
        {deleting ? <p>Remove <strong>{target}</strong> from Your Watchlist? This won’t change your holdings.</p> :
          <label>{target ? 'Ticker' : 'Tickers'}<input value={value} onChange={event => setValue(event.target.value)} maxLength={target ? 15 : 400}
            placeholder={target ? 'NVDA' : 'SNDK, NVDA, AAPL'} autoComplete="off" spellCheck={false} required disabled={saving} /></label>}
        {notice && <p role="alert">{notice}</p>}
        <button className={shared.action} type="submit" disabled={saving}>{saving ? 'Saving…' : deleting ? 'Delete ticker' : 'Save'}</button>
      </form>
    </dialog>
    </section>
  </>
}
