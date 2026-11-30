import { useState } from 'react'
import { TradePreview } from './TradePreview'
import type { Preview } from './TradePreview'
import styles from '../../workspace/Workspace.module.css'

export function ReportFolder({ onSessionExpired, onImported }: { onSessionExpired: () => void; onImported: () => void }) {
  const [opening, setOpening] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [saving, setSaving] = useState(false)
  const busy = opening || scanning || saving
  const [preview, setPreview] = useState<Preview | null>(null)
  const [message, setMessage] = useState('')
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
    <h2 id="reports-heading">Gotrade PDF reports</h2>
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
  {preview && <TradePreview preview={preview} />}
  </>
}
