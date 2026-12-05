import { useEffect, useRef, useState } from 'react'
import { formatReportTime, loadReportHistory } from './reportHistory'
import { TradePreview } from './TradePreview'
import type { Preview } from './TradePreview'
import styles from '../../workspace/Workspace.module.css'
import guide from './ReportFolder.module.css'

export function ReportFolder({ onSessionExpired, onImported, onOpenEmailer }: { onSessionExpired: () => void; onImported: () => void; onOpenEmailer: () => void }) {
  const [opening, setOpening] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [saving, setSaving] = useState(false)
  const busy = opening || scanning || saving
  const [preview, setPreview] = useState<Preview | null>(null)
  const [message, setMessage] = useState('')
  const [history, setHistory] = useState<Awaited<ReturnType<typeof loadReportHistory>> | null>(null)
  const [historyError, setHistoryError] = useState(false)
  const [historyRevision, setHistoryRevision] = useState(0)
  const historyRequest = useRef<AbortController | null>(null)
  const instructions = useRef<HTMLDialogElement>(null)
  const emailerReminder = useRef<HTMLDialogElement>(null)
  const scanButton = useRef<HTMLButtonElement>(null)
  const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)

  useEffect(() => {
    const request = new AbortController()
    historyRequest.current = request
    void loadReportHistory(request.signal).then(entries => {
      if (request.signal.aborted) return
      setHistory(entries)
      setHistoryError(false)
    }, () => {
      if (!request.signal.aborted) setHistoryError(true)
    })
    return () => request.abort()
  }, [historyRevision])

  function refreshHistory() {
    historyRequest.current?.abort()
    setHistoryError(false)
    setHistoryRevision(value => value + 1)
  }

  async function openFolder() {
    setOpening(true)
    setMessage('')
    try {
      const response = await fetch('/api/v1/reports/open-folder', { method: 'POST', credentials: 'same-origin' })
      if (response.status === 401) return onSessionExpired()
      setMessage(response.status === 204 ? 'File Explorer requested. Paste your PDF reports there.' :
        response.status === 403 || response.status === 501 ? 'Available only on your local Windows PC.' :
          'Could not open the folder. Check that FastAPI is running and try again.')
    } catch {
      setMessage('Could not open the folder. Check that FastAPI is running and try again.')
    } finally {
      setOpening(false)
    }
  }

  // Basahin muna ang reports para ma-review ang rows; wala pang nase-save.
  async function scan() {
    setScanning(true)
    setPreview(null)
    setMessage('')
    try {
      const response = await fetch('/api/v1/reports/preview', { method: 'POST', credentials: 'same-origin', cache: 'no-store' })
      if (response.status === 401) return onSessionExpired()
      if (!response.ok) throw new Error('Scan failed')
      setPreview(await response.json() as Preview)
      setMessage('Scan complete. Review the results below.')
      refreshHistory()
    } catch {
      setMessage('Could not scan reports. Check that the local API is running and try again.')
    } finally {
      setScanning(false)
    }
  }

  // Backend ang muling nagva-validate at nagsa-save; i-reload ang totals pagkatapos.
  async function save() {
    setSaving(true)
    setMessage('')
    try {
      const response = await fetch('/api/v1/reports/import', { method: 'POST', credentials: 'same-origin' })
      if (response.status === 401) return onSessionExpired()
      if (!response.ok) throw new Error('Import failed')
      const result = await response.json() as { saved: number; already_saved: number; not_ready: number; report_warnings: number }
      setMessage(`${result.saved} saved · ${result.already_saved} already saved · ${result.not_ready} flagged rows skipped · ${result.report_warnings} report warnings.`)
      setPreview(null)
      refreshHistory()
      onImported()
      if (result.saved > 0) emailerReminder.current?.showModal()
    } catch {
      setMessage('Import unavailable. Check that FastAPI is running and the portfolio database migration has been applied.')
    } finally {
      setSaving(false)
    }
  }

  return <>
  <section className={styles.panel} aria-labelledby="reports-heading">
    <div className={guide.title}>
      <h2 id="reports-heading">Gotrade PDF reports</h2>
      <button type="button" className={guide.info} aria-label="How to get Gotrade PDF reports" aria-haspopup="dialog" onClick={() => instructions.current?.showModal()}><span aria-hidden="true">ⓘ</span></button>
    </div>
    <p>Copy one or more Gotrade Trade Confirmation PDFs into the private folder. Any PDF filename works. Scanning previews trades without saving them.</p>
    <div className={styles.reportActions}>
      <button className={styles.action} type="button" disabled={!isLocal || busy} onClick={() => void openFolder()}>
        {opening ? 'Opening…' : 'Open reports folder'}
      </button>
      <button ref={scanButton} className={styles.action} type="button" disabled={!isLocal || busy} onClick={() => void scan()}>
        {scanning ? 'Scanning…' : 'Scan reports'}
      </button>
      {preview?.reports.some(report => report.trades.some(trade => trade.status === 'ready')) &&
        <button className={styles.action} type="button" disabled={busy} onClick={() => void save()}>
          {saving ? 'Saving…' : 'Import ready trades'}
        </button>}
    </div>
    {preview && <p className={styles.small}>Import re-scans the current folder and saves only validated trades.</p>}
    <p role="status">{message || (isLocal ? '' : 'Open MarketDesk on your local Windows PC to use the report actions.')}</p>
    <section className={guide.history} aria-labelledby="report-history">
      <h3 id="report-history">Report activity <span>Manila time</span></h3>
      {historyError && <p className={styles.small} role="status">{history ? 'Could not refresh report activity.' : 'Could not load report activity.'}</p>}
      {!historyError && history === null && <p className={styles.small}>Loading report activity…</p>}
      {!historyError && history?.length === 0 && <p className={styles.small}>No scans or imports yet.</p>}
      {!!history?.length && <ol className={guide.historyList}>
        {history.map(({ action, occurred_at, files_scanned, imported }, index) => <li key={`${action}-${occurred_at}-${index}`}>
          <strong>{action === 'scan' ? 'Scan' : 'Import'}</strong>
          <time dateTime={occurred_at}>{formatReportTime(occurred_at)}</time>
          <span className={guide.historyCounts}>{files_scanned} {files_scanned === 1 ? 'PDF' : 'PDFs'} scanned{action === 'import' && ` · ${imported} ${imported === 1 ? 'trade' : 'trades'} imported`}</span>
        </li>)}
      </ol>}
    </section>
  </section>
  <dialog ref={instructions} className={guide.modal} aria-labelledby="report-guide">
    <header className={guide.title}>
      <h2 id="report-guide">Get your Gotrade trade confirmations</h2>
      <button type="button" className={styles.action} onClick={() => instructions.current?.close()}>Close</button>
    </header>
    <ol>
      <li>In Gotrade Ultra, open your profile menu and go to <strong>Account Settings → Investing → Reports</strong>.</li>
      <li>Choose <strong>Trade Confirmation</strong> and select the <strong>Trade Date</strong> for each PDF you want to download.</li>
      <li>In MarketDesk, click <strong>Open reports folder</strong> and copy your PDFs into that private folder. You can scan multiple PDFs at once, with any filenames.</li>
      <li>Click <strong>Scan reports</strong>, review the preview, then click <strong>Import ready trades</strong> to save.</li>
    </ol>
    <p>Use Trade Confirmation PDFs, not Financial Transaction reports or Monthly Statements.</p>
  </dialog>
  <dialog ref={emailerReminder} className={guide.modal} aria-labelledby="emailer-reminder-title"
    aria-describedby="emailer-reminder-message" onClose={() => scanButton.current?.focus({ preventScroll: true })}>
    <h2 id="emailer-reminder-title">Update Market Emailer</h2>
    <p id="emailer-reminder-message">New trades were saved. To reflect any holdings changes in your scheduled emails, generate fresh code in Market Emailer and replace your saved Code.gs in Google Apps Script.</p>
    <div className={styles.reportActions}>
      <button type="button" className={styles.action} autoFocus onClick={() => emailerReminder.current?.close()}>Not now</button>
      <button type="button" className={styles.action} onClick={() => { emailerReminder.current?.close(); onOpenEmailer() }}>Go to Market Emailer</button>
    </div>
  </dialog>
  {preview && <TradePreview preview={preview} />}
  </>
}
