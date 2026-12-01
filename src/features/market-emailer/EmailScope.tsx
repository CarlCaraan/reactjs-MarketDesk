import type { RefObject } from 'react'
import type { Draft } from './emailer'
import shared from '../workspace/Workspace.module.css'
import styles from './MarketEmailer.module.css'

const sections = [
  ['The big picture', 'Last completed U.S. session: index moves, biggest change, and what to watch next.'],
  ['Market snapshot', 'S&P 500, Nasdaq Composite, and Dow: closing levels, percent changes, session dates (ET), and source links. Not live.'],
  ['Top stories', 'Up to 3 headlines from the past 72 hours, with originals, Tagalog translations when available, links, and why they matter.'],
  ['Portfolio watchlist', 'Current Holdings (from Overview) and Your Watchlist (from Watchlist & News): closing prices, percent changes, source links, and up to one related headline across both lists. No shares, balances, or P&L.'],
  ['Research ideas', 'Up to one ETF and one stock with notable price moves or upcoming earnings. Not buy recommendations.'],
  ['From Facebook', 'Market-related excerpts from the public Pages you add, with a post or Page link. Claims in posts are not independently fact-checked.'],
  ['Coming up', 'Upcoming earnings, GDP and PCE releases, and NYSE holidays or early closes, when available.'],
] as const

export function EmailScope({ dialog, saved, symbols, watchlist }: { dialog: RefObject<HTMLDialogElement | null>; saved: Draft | null; symbols: string[]; watchlist: string[] | null }) {
  return <dialog ref={dialog} className={`${styles.modal} ${styles.scopeModal}`} aria-labelledby="emailer-scope">
    <div className={`${styles.form} ${styles.scopeBody}`}>
      <header className={styles.header}><h2 id="emailer-scope">Email content & preferences</h2><button type="button" className={shared.action} onClick={() => dialog.current?.close()}>Close</button></header>
      <h3>Daily US Market Briefing</h3>
      <p><strong>Subject:</strong> Daily US Market Briefing — [Philippine date]</p>
      {saved ? <dl className={styles.summary}>
        <dt>To</dt><dd>{saved.to}</dd><dt>CC</dt><dd>{saved.cc.join(', ') || 'None'}</dd>
        <dt>Daily times (PHT)</dt><dd>{saved.schedules.join(' · ')}</dd>
        <dt>Current Holdings</dt><dd>{symbols.join(', ') || 'No symbols available'}</dd>
        <dt>Your Watchlist</dt><dd>{watchlist ? watchlist.join(', ') || 'No saved tickers' : 'Not available'}</dd>
        <dt>Added Facebook Pages</dt><dd>{saved.facebookPages.length > 0 ? <ul>{saved.facebookPages.map(({name,url}) => <li key={url}>{name && <><strong>{name}</strong> · </>}<span>{url}</span></li>)}</ul> : 'None added'}</dd>
      </dl> : <p>No saved settings available yet.</p>}
      <dl className={styles.scope}>{sections.map(([title, description]) => <div key={title}><dt>{title}</dt><dd>{description}</dd></div>)}</dl>
      <h3>Important-news alert{saved ? saved.alerts ? ' · On' : ' · Off' : ''}</h3>
      <p>Checks every 15 minutes and sends only for qualifying new headlines. Up to 3 stories per alert and 6 alerts per Philippine day. To only, no CC.</p>
      <p className={shared.small}>After changes, regenerate and paste the code into Google Apps Script. Test emails go to the primary recipient only.</p>
    </div>
  </dialog>
}
