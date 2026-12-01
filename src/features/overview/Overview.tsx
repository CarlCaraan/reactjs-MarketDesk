import { CashHistory, Holdings, Transactions } from '../portfolio/PortfolioData'
import type { Snapshot } from '../portfolio/PortfolioData'
import { money } from '../portfolio/money'
import styles from '../workspace/Workspace.module.css'

export function Overview({ data, hideValue, onPortfolio }: { data: Snapshot; hideValue: boolean; onPortfolio: () => void }) {
  const metrics = [['Portfolio estimate', data.estimated_trade_value == null ? '—' : money(data.estimated_trade_value), 'Portfolio value hidden'],
    ['Broker fees', money(data.fees), 'Broker fees hidden'], ['Saved trades', data.trade_count, null]] as const
  return <>
    <section className={`${styles.panel} ${styles.metrics}`} aria-label="Portfolio snapshot">
      {metrics.map(([label, value, hiddenLabel]) => <div key={label}>
        <span className="eyebrow">{label}</span>
        <strong>{hideValue && hiddenLabel ? <span role="img" aria-label={hiddenLabel}>••••</span> : value}</strong>
        {label === 'Portfolio estimate' && <p className={styles.small}>Holdings at cost + estimated remaining sale cash. Not a live balance.</p>}
      </div>)}
    </section>
    <div className={styles.columns}>
      <section className={styles.panel} aria-labelledby="history-heading">
        <h2 id="history-heading">Trade cash history</h2>
        <p className={styles.small}>Cumulative buy cash outflows minus sell proceeds, after fees. Not market value.</p>
        {hideValue ? <p>Cash amounts hidden.</p> : <CashHistory rows={data.history} />}
      </section>
      <section className={styles.panel} aria-labelledby="watch-heading">
        <h2 id="watch-heading">Active holdings</h2>
        <p className={styles.small}>Open positions from imported buys and sells. Fully sold positions stay in transaction history.</p>
        <Holdings rows={data.holdings} />
      </section>
    </div>
    <section className={styles.panel} aria-labelledby="recent-heading">
      <div className={styles.transactions}>
        <h2 id="recent-heading">Recent transactions</h2>
        <button type="button" className={styles.action} onClick={onPortfolio}>View portfolio</button>
      </div>
      <Transactions trades={data.trades.slice(0, 5)} compact />
    </section>
  </>
}
