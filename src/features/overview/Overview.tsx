import { CashHistory, Holdings, Transactions } from '../portfolio/PortfolioData'
import type { Snapshot } from '../portfolio/PortfolioData'
import { money } from '../portfolio/money'
import styles from '../workspace/Workspace.module.css'

export function Overview({ data, hideValue, onPortfolio }: { data: Snapshot; hideValue: boolean; onPortfolio: () => void }) {
  const metrics = [['Net cash invested', money(data.net_invested), true], ['Broker fees', money(data.fees), true], ['Saved trades', data.trade_count, false]] as const
  return <>
    <section className={`${styles.panel} ${styles.metrics}`} aria-label="Portfolio snapshot">
      {metrics.map(([label, value, moneyMetric]) => <div key={label}>
        <span className="eyebrow">{label}</span>
        <strong>{hideValue && moneyMetric ? <span role="img" aria-label={label === 'Net cash invested' ? 'Portfolio value hidden' : 'Broker fees hidden'}>••••</span> : value}</strong>
      </div>)}
    </section>
    <div className={styles.columns}>
      <section className={styles.panel} aria-labelledby="history-heading">
        <h2 id="history-heading">Trade cash history</h2>
        <p className={styles.small}>Cumulative buy cash outflows minus sell proceeds, after fees. Not market value.</p>
        {hideValue ? <p>Cash amounts hidden.</p> : <CashHistory rows={data.history} />}
      </section>
      <section className={styles.panel} aria-labelledby="watch-heading">
        <h2 id="watch-heading">Share balances</h2>
        <p className={styles.small}>Based on imported trades only. Market value needs quotes; P&amp;L also needs matched cost basis.</p>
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
