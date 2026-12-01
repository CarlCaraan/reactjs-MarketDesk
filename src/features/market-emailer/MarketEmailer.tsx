import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import plusle from '../../assets/plusle-pixel.png'
import template from './Code.gs.template?raw'
import { draftKey, emptyDraft, generateScript, holdingSymbols, maxCc, maxFacebookPages, maxSchedules, parseDraft, readDraft } from './emailer'
import { EmailScope } from './EmailScope'
import type { Draft } from './emailer'
import type { Snapshot } from '../portfolio/PortfolioData'
import shared from '../workspace/Workspace.module.css'
import compact from '../workspace/CompactDrawer.module.css'
import styles from './MarketEmailer.module.css'

const appsScriptUrl = 'https://script.google.com'
const settingsUrl = '/api/v1/market-emailer/settings'

export function MarketEmailer({ holdings, portfolioError, watchlist, watchlistError, retryWatchlist }: {
  holdings: Snapshot['holdings'] | null; portfolioError: boolean; watchlist: string[] | null; watchlistError: string; retryWatchlist: () => void
}) {
  const [saved, setSaved] = useState<Draft | null>(null)
  const [legacy, setLegacy] = useState(readDraft)
  const [draft, setDraft] = useState(legacy)
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [code, setCode] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const editor = useRef<HTMLDialogElement>(null)
  const output = useRef<HTMLDialogElement>(null)
  const scope = useRef<HTMLDialogElement>(null)
  const pageList = useRef<HTMLDialogElement>(null)
  const codeField = useRef<HTMLTextAreaElement>(null)
  const symbols = holdingSymbols(holdings ?? [])

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      try {
        const response = await fetch(settingsUrl, { cache: 'no-store', signal: controller.signal })
        if (!response.ok) throw new Error('Settings unavailable')
        const data = await response.json()
        if (controller.signal.aborted) return
        setSaved(data === null ? null : parseDraft(data))
        setLoadState('ready')
      } catch {
        if (!controller.signal.aborted) setLoadState('error')
      }
    })()
    return () => controller.abort()
  }, [loadAttempt])

  function openEditor() {
    if (loadState !== 'ready') return
    setDraft(saved ?? legacy)
    setError('')
    editor.current?.showModal()
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingRef.current || loadState !== 'ready') return
    savingRef.current = true
    setSaving(true)
    setError('')
    try {
      const next = parseDraft(draft)
      const response = await fetch(settingsUrl, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next),
      })
      if (!response.ok) throw new Error('Could not save to MarketDesk. Check the API and database setup.')
      setSaved(parseDraft(await response.json()))
      // Remove the browser copy only after PostgreSQL confirms the save.
      try { localStorage.removeItem(draftKey) } catch { /* Database save already succeeded. */ }
      setLegacy(emptyDraft)
      setStatus('Settings saved to MarketDesk. No email has been sent.')
      editor.current?.close()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save settings.')
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  function getCode() {
    if (!saved || !holdings || portfolioError || !watchlist || watchlistError) return
    // Kinukuha ang ticker symbols sa parehong snapshot na ginagamit ng Overview.
    setCode(generateScript(template, saved, symbols, watchlist))
    setCopyStatus('')
    output.current?.showModal()
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code)
      setCopyStatus('Code copied.')
    } catch {
      codeField.current?.select()
      setCopyStatus('Clipboard unavailable. Code selected; press Ctrl+C to copy.')
    }
  }

  async function copyAppsScriptLink() {
    try {
      await navigator.clipboard.writeText(appsScriptUrl)
      setCopyStatus('Google Apps Script link copied.')
    } catch {
      setCopyStatus(`Clipboard unavailable. Copy this address manually: ${appsScriptUrl}`)
    }
  }

  return <>
    <div className={styles.edgeAnchor}>
      <button type="button" className={`${shared.action} ${styles.edge}`} aria-label="Edit email settings" title="Edit email settings" disabled={loadState !== 'ready'} onClick={openEditor}>
        <img className={styles.edgeSprite} src={plusle} width="16" height="19" alt="" draggable={false} />
        <span aria-hidden="true">+</span>
      </button>
    </div>
    <section className={`${shared.panel} ${styles.settingsCard}`} aria-labelledby="emailer-config">
      <div className={styles.header}>
        <div className={styles.title}><h2 id="emailer-config">Email settings</h2>
          <button type="button" className={styles.info} aria-label="Email content and preferences" title="Email content and preferences" onClick={() => scope.current?.showModal()}><span aria-hidden="true">ⓘ</span></button>
        </div>
        <button type="button" className={`${shared.action} ${styles.inline}`} disabled={loadState !== 'ready'} onClick={openEditor}>+ Email settings</button>
      </div>
      <div className={styles.settingsLayout}>
        <div className={styles.settingsDetails}>
          {loadState === 'loading' ? <p role="status">Loading shared email settings…</p> : loadState === 'error' ? <>
            <p role="alert">Could not load shared email settings. Check the API and migration 008.</p>
            <button type="button" className={shared.action} onClick={() => { setLoadState('loading'); setLoadAttempt(n => n + 1) }}>Retry settings</button>
          </> : <>
            {!saved && (legacy.to ? <p>Previous browser settings found. Click <strong>+</strong> to review and save them to MarketDesk.</p> : <p>Use <strong>+</strong> to set the main recipient, optional CCs, and daily send times.</p>)}
            <dl className={`${styles.summary} ${styles.cardSummary}`}>
              {saved && <>
                <dt>To</dt><dd>{saved.to}</dd>
                <dt>CC</dt><dd>{saved.cc.join(', ') || 'None'}</dd>
                <dt>Daily schedules (PHT)</dt><dd>{saved.schedules.join(' · ')}</dd>
                <dt>Important-news alerts</dt><dd>{saved.alerts ? 'On · To only' : 'Off'}</dd>
              </>}
              <dt>Facebook Pages</dt>
              <dd className={styles.pageSummary}>{saved?.facebookPages.length || 'None saved'}
                <button type="button" className={styles.info} aria-label="View saved Facebook Pages" title="View saved Facebook Pages" aria-haspopup="dialog" onClick={() => pageList.current?.showModal()}><span aria-hidden="true">ⓘ</span></button>
              </dd>
            </dl>
          </>}
        </div>
        <div className={styles.scriptPanel}>
          <h3>Portfolio watchlist</h3>
          <p><strong>Current Holdings:</strong> {portfolioError ? 'Could not load holdings.' : !holdings ? 'Loading…' : symbols.join(', ') || 'None'}</p>
          <p><strong>Your Watchlist:</strong> {watchlistError || (watchlist ? watchlist.join(', ') || 'None' : 'Loading…')}
            {watchlistError && <> <button className={shared.action} type="button" onClick={retryWatchlist}>Retry</button></>}
          </p>
          <p className={shared.small}>Updates after report imports or watchlist edits. To update scheduled emails, replace the saved Code.gs in Google Apps Script.</p>
          <div className={styles.actions}>
            <button className={shared.action} type="button" onClick={getCode} disabled={!saved || !holdings || portfolioError || !watchlist || Boolean(watchlistError)}>Generate code</button>
            {status && <span role="status">{status}</span>}
          </div>
        </div>
      </div>
    </section>

    <dialog ref={editor} className={`${compact.drawer} ${styles.drawer}`} aria-labelledby="emailer-edit" onCancel={event => { if (savingRef.current) event.preventDefault() }} onClick={event => {
      const bounds = event.currentTarget.getBoundingClientRect()
      if (!savingRef.current && event.target === event.currentTarget && (event.clientX < bounds.left || event.clientX >= bounds.right || event.clientY < bounds.top || event.clientY >= bounds.bottom)) editor.current?.close()
    }}>
      <form onSubmit={save} className={styles.form}>
        <header className={styles.header}><h2 id="emailer-edit">Email settings</h2><button type="button" className={shared.action} disabled={saving} onClick={() => editor.current?.close()}>Close</button></header>
        <label>Main email (To)<input autoFocus type="email" required maxLength={254} value={draft.to} onChange={event => setDraft({...draft, to:event.target.value})} /></label>
        <fieldset>
          <legend>CC recipients</legend>
          {draft.cc.map((email,index) => <div className={styles.row} key={index}>
            <label>CC email {index+1}<input type="email" required maxLength={254} value={email} onChange={event => setDraft({...draft, cc:draft.cc.map((value,i)=>i===index ? event.target.value : value)})} /></label>
            <button type="button" className={shared.action} aria-label={`Remove CC email ${index+1}`} onClick={() => setDraft({...draft, cc:draft.cc.filter((_,i)=>i!==index)})}>−</button>
          </div>)}
          <button type="button" className={shared.action} disabled={draft.cc.length >= maxCc} onClick={() => setDraft({...draft, cc:[...draft.cc,'']})}>+ Add email</button>
        </fieldset>
        <fieldset>
          <legend>Delivery schedule</legend>
          <p>Daily, including weekends · Philippine time · Google may run ±15 minutes.</p>
          {draft.schedules.map((time,index) => <div className={styles.row} key={index}>
            <label>Daily time {index+1}<input type="time" required value={time} onChange={event => setDraft({...draft, schedules:draft.schedules.map((value,i)=>i===index ? event.target.value : value)})} /></label>
            <button type="button" className={shared.action} disabled={draft.schedules.length <= 1} aria-label={`Remove daily time ${index+1}`} onClick={() => setDraft({...draft, schedules:draft.schedules.filter((_,i)=>i!==index)})}>−</button>
          </div>)}
          <button type="button" className={shared.action} disabled={draft.schedules.length >= maxSchedules} onClick={() => setDraft({...draft, schedules:[...draft.schedules,'']})}>+ Add schedule</button>
        </fieldset>
        <fieldset disabled={saving}>
          <legend>Facebook Pages</legend>
          <p>Use a public Page URL, not a post or share link.</p>
          {draft.facebookPages.map((page,index) => <div className={styles.row} key={index}>
            <div className={styles.pageFields}>
              <label>FB Page Name {index+1}<input required maxLength={120} value={page.name ?? ''} onChange={event => setDraft({...draft, facebookPages:draft.facebookPages.map((value,i)=>i===index ? {...value, name:event.target.value} : value)})} /></label>
              <label>FB Page Link {index+1}<input type="url" required maxLength={500} placeholder="https://www.facebook.com/yourpage" value={page.url} onChange={event => setDraft({...draft, facebookPages:draft.facebookPages.map((value,i)=>i===index ? {...value, url:event.target.value} : value)})} /></label>
            </div>
            <button type="button" className={shared.action} aria-label={`Remove FB Page Link ${index+1}`} onClick={() => setDraft({...draft, facebookPages:draft.facebookPages.filter((_,i)=>i!==index)})}>−</button>
          </div>)}
          <button type="button" className={shared.action} disabled={draft.facebookPages.length >= maxFacebookPages} onClick={() => setDraft({...draft, facebookPages:[...draft.facebookPages,{name:'',url:''}]})}>+ Add FB Page Link</button>
        </fieldset>
        <label className={styles.check}><input type="checkbox" checked={draft.alerts} onChange={event => setDraft({...draft, alerts:event.target.checked})} /> Also check for important news every 15 minutes (To only)</label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" className={shared.action} disabled={saving}>{saving ? 'Saving…' : 'Save settings'}</button>
      </form>
    </dialog>

    <EmailScope dialog={scope} saved={saved} symbols={symbols} watchlist={watchlist} />
    <dialog ref={pageList} className={`${styles.modal} ${styles.scopeModal} ${styles.pageListModal}`} aria-labelledby="emailer-page-list">
      <div className={`${styles.form} ${styles.scopeBody}`}>
        <header className={styles.header}><h2 id="emailer-page-list">Saved Facebook Pages</h2><button type="button" className={shared.action} onClick={() => pageList.current?.close()}>Close</button></header>
        {saved?.facebookPages.length ? <ul className={styles.savedPages}>
          {saved.facebookPages.map(({name, url}) => <li key={url}>
            {name && <strong>{name}</strong>}
            <a href={url} target="_blank" rel="noopener noreferrer">{url}</a>
          </li>)}
        </ul> : <p>No Facebook Pages saved yet.</p>}
      </div>
    </dialog>
    <dialog ref={output} className={styles.modal} aria-labelledby="emailer-code">
      <div className={styles.form}>
        <header className={styles.header}><h2 id="emailer-code">Get Apps Script code</h2><button type="button" className={shared.action} onClick={() => output.current?.close()}>Close</button></header>
        <ol>
          <li>Click <button type="button" className={styles.copyLink} title="Copy Google Apps Script link" onClick={() => void copyAppsScriptLink()}>Google Apps Script</button> to copy its link. Paste it into your browser’s address bar, then return here and click <strong>Copy code</strong>.</li>
          <li>Open your existing briefing project, back up <code>Code.gs</code>, then replace its contents with the copied code and save.</li>
          <li>Run <code>testEmailConnection</code> and authorize if prompted. Check your inbox, then optionally run <code>sendTestEmail</code> for the full digest. Both tests send to <strong>To</strong> only.</li>
          <li>Run <code>installMarketDeskTriggers</code> once and check the <strong>Triggers</strong> panel. This replaces the old briefing triggers with your settings. No Deploy needed.</li>
        </ol>
        <div className={styles.actions}><button type="button" className={shared.action} onClick={() => void copyCode()}>Copy code</button><span role="status">{copyStatus}</span></div>
        <label>Generated Code.gs<textarea ref={codeField} value={code} readOnly spellCheck={false} rows={7} /></label>
      </div>
    </dialog>
  </>
}
