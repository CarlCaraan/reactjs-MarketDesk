import styles from '../../workspace/Workspace.module.css'

export type Preview = {
  warnings: string[]
  reports: Array<{
    filename: string
    warnings: string[]
    trades: Array<{
      page: number; trade_date: string; symbol: string; side: string; currency: string
      quantity: string; price: string; fees: string; gross: string; net: string
      fill_count?: number
      status: 'ready' | 'possible_duplicate' | 'needs_review'; warnings: string[]
    }>
  }>
}

const statusLabels = { ready: 'Ready', possible_duplicate: 'Possible duplicate', needs_review: 'Needs review' }

export function TradePreview({ preview }: { preview: Preview }) {
  return <section className={styles.panel} aria-labelledby="trade-preview">
    <h2 id="trade-preview">Trade preview</h2>
    <p>Preview only · Scanning does not save trades.</p>
    {!preview.reports.length && <p>No PDFs found. Copy a report to the folder, then scan again.</p>}
    {preview.warnings.map((warning, index) => <p key={index}>{warning}</p>)}
    {preview.reports.map((report) => <section key={report.filename} className={styles.reportResult}>
      <h3>{report.filename}</h3>
      {report.warnings.map((warning, index) => <p key={index}><strong>Needs review:</strong> {warning}</p>)}
      {!!report.trades.length && <div className={styles.previewScroll} tabIndex={0} role="region" aria-label="Trade rows">
        <table className={styles.previewTable}>
          <thead><tr>{['Page', 'Trade date', 'Symbol', 'Side', 'Shares', 'Price', 'Fees', 'Gross', 'Net', 'Status'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{report.trades.map((trade, index) => <tr key={index}>
            <td>{trade.page}</td><td>{trade.trade_date}</td><td>{trade.symbol}</td>
            <td>{`${trade.side.toUpperCase()}${trade.fill_count && trade.fill_count > 1 ? ` · ${trade.fill_count} fills` : ''}`}</td>
            <td>{trade.quantity}</td><td>{trade.price} {trade.currency}</td><td>{trade.fees}</td><td>{trade.gross}</td><td>{trade.net}</td>
            <td>{statusLabels[trade.status]}{trade.warnings.map(warning => <p key={warning}>{warning}</p>)}</td>
          </tr>)}</tbody>
        </table>
      </div>}
    </section>)}
  </section>
}
