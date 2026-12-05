import type { ReactNode } from 'react'
import { CashLedger } from './cash-ledger/CashLedger'
import { PortfolioTargetCard } from './target/PortfolioTargetCard'
import { ReportFolder } from './reports/ReportFolder'
import { Holdings, Transactions } from './PortfolioData'
import type { Snapshot } from './PortfolioData'
import styles from '../workspace/Workspace.module.css'

type Props = { portfolio: Snapshot | null; portfolioStatus: ReactNode; hideValue: boolean; onSessionExpired: () => void; onImported: () => void; onOpenEmailer: () => void }

// Portfolio lang ang nag-aayos ng cards; Workspace ang namamahala sa navigation.
export function PortfolioPage({ portfolio, portfolioStatus, hideValue, onSessionExpired, onImported, onOpenEmailer }: Props) {
  return <>
    <CashLedger hidden={hideValue} onSessionExpired={onSessionExpired}
      target={<PortfolioTargetCard hideValue={hideValue} investedUsd={portfolio ? portfolio.net_invested : null} />} />
    <div className={`${styles.columns} ${styles.reportLayout}`}>
      {portfolio ? <section className={styles.panel}>
        <h2>Saved transactions</h2>
        <p className={styles.small}>{portfolio.trade_count} saved · USD trade confirmations</p>
        <Transactions trades={portfolio.trades} />
      </section> : portfolioStatus}
      <ReportFolder onSessionExpired={onSessionExpired} onImported={onImported} onOpenEmailer={onOpenEmailer} />
      {portfolio && <section className={styles.panel}>
        <h2>Share balances</h2><p className={styles.small}>Imported buys minus sells; balances depend on report coverage.</p>
        <Holdings rows={portfolio.holdings} />
      </section>}
    </div>
  </>
}
