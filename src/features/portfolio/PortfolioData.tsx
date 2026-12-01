import { money } from './money'
import styles from '../workspace/Workspace.module.css'

export type Trade = {
  trade_date: string; symbol: string; side: string; currency: string
  quantity: string; price: string; fees: string; gross: string; net: string
}

// Ito ang shape ng portfolio response mula sa FastAPI.
export type Snapshot = {
  trade_count: number; net_invested: string; fees: string
  estimated_trade_value?: string | null
  holdings: { symbol: string; shares: string }[]
  history: { date: string; net_invested: string }[]
  trades: Trade[]
}

const units = (amount: string) => amount.includes('.') ? amount.replace(/0+$/, '').replace(/\.$/, '') : amount

export function Transactions({ trades, compact = false }: { trades: Trade[]; compact?: boolean }) {
  if (!trades.length) return <p>No saved transactions yet. Scan reports and import ready trades in Portfolio.</p>
  // Parehong table ang gamit; mas kaunti lang ang columns sa Overview.
  const headers = compact ? ['Date', 'Ticker', 'Side', 'Shares', 'Net cash'] : ['Date', 'Ticker', 'Side', 'Shares', 'Execution price', 'Fees', 'Gross cash', 'Net cash']
  return <div className={styles.previewScroll} tabIndex={0} role="region" aria-label="Saved transactions table">
    <table className={styles.previewTable}>
      <thead><tr>{headers.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{trades.map((trade, index) => <tr key={index}>
        <td>{trade.trade_date}</td><th scope="row">{trade.symbol}</th><td>{trade.side.toUpperCase()}</td><td>{units(trade.quantity)}</td>
        {!compact && <><td>{units(trade.price)} {trade.currency}</td><td>{money(trade.fees)}</td><td>{money(trade.gross)}</td></>}
        <td>{money(trade.net)}</td>
      </tr>)}</tbody>
    </table>
  </div>
}

export function Holdings({ rows }: { rows: Snapshot['holdings'] }) {
  return rows.length ? <ul className={styles.dataList}>
    {rows.map(row => <li key={row.symbol}><strong>{row.symbol}</strong><span>{units(row.shares)} shares</span></li>)}
  </ul> : <p>No open share balances in imported trades.</p>
}

export function CashHistory({ rows }: { rows: Snapshot['history'] }) {
  return rows.length ? <ul className={styles.dataList}>
    {rows.slice(-10).reverse().map(row => <li key={row.date}><time dateTime={row.date}>{row.date}</time><strong>{money(row.net_invested)}</strong></li>)}
  </ul> : <p>No saved trade dates yet.</p>
}