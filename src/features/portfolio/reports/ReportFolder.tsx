import { useRef, useState } from 'react'
import { TradePreview } from './TradePreview'
import type { Preview } from './TradePreview'
import styles from '../../workspace/Workspace.module.css'
import guide from './ReportFolder.module.css'

export function ReportFolder({ onSessionExpired, onImported }: { onSessionExpired: () => void; onImported: () => void }) {
  const [opening, setOpening] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [saving, setSaving] = useState(false)
  const busy = opening || scanning || saving
  const [preview, setPreview] = useState<Preview | null>(null)
  const [message, setMessage] = useState('')
  const instructions = useRef<HTMLDialogElement>(null)
  const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)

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
      onImported()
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
    <p>Copy your Gotrade PDFs into the private folder, then scan to preview trades.</p>
    <div className={styles.reportActions}>
      <button className={styles.action} type="button" disabled={!isLocal || busy} onClick={() => void openFolder()}>
        {opening ? 'Opening…' : 'Open reports folder'}
      </button>
      <button className={styles.action} type="button" disabled={!isLocal || busy} onClick={() => void scan()}>
        {scanning ? 'Scanning…' : 'Scan reports'}
      </button>
      {preview?.reports.some(report => report.trades.some(trade => trade.status === 'ready')) &&
        <button className={styles.action} type="button" disabled={busy} onClick={() => void save()}>
          {saving ? 'Saving…' : 'Import ready trades'}
        </button>}
    </div>
    {preview && <p className={styles.small}>Import re-scans the current folder and saves only validated trades.</p>}
    <p role="status">{message || (isLocal ? '' : 'Open MarketDesk on your local Windows PC to use this button.')}</p>
  </section>
  <dialog ref={instructions} className={guide.modal} aria-labelledby="report-guide">
    <header className={guide.title}>
      <h2 id="report-guide">Get your Gotrade trade confirmations</h2>
      <button type="button" className={styles.action} onClick={() => instructions.current?.close()}>Close</button>
    </header>
    <ol>
      <li>In Gotrade Ultra, open your profile menu and go to <strong>Account Settings → Investing → Reports</strong>.</li>
      <li>Choose <strong>Trade Confirmation</strong> and download the PDF for the trading date you want to import.</li>
      <li>In MarketDesk, click <strong>Open reports folder</strong> and copy the PDF into that private folder.</li>
      <li>Click <strong>Scan reports</strong>, review the preview, then click <strong>Import ready trades</strong> to save.</li>
    </ol>
    <p>Use Trade Confirmation PDFs, not Financial Transaction reports or Monthly Statements.</p>
  </dialog>
  {preview && <TradePreview preview={preview} />}
  </>
}
