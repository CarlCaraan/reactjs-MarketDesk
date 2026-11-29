import { ThemeToggle } from '../../components/ThemeToggle'
import { AccessCard } from './AccessCard'
import styles from './LandingPage.module.css'

const contents = ['Stock news', 'Trade history', 'AI stock research', 'Learning goals']

export function LandingPage() {
  return (
    <div className={styles.site}>
      <header className={`glass ${styles.header}`}>
        <div className={styles.brand}>
          <svg className={styles.brandMark} width="32" height="32" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
            <path d="M2 0h12v2h2v12h-2v2H2v-2H0V2h2Z" fill="var(--pixel-frame)" />
            <path d="M2 2h12v12H2Z" fill="var(--pixel-screen)" />
            <path d="M3 3h10v1H3Z" fill="var(--highlight)" />
            <path d="M4 10h2V8h2v1h2V6h2v2h-2v3H8v-1H6v2H4Z" fill="var(--pixel-ink)" />
          </svg>
          <span>MarketDesk</span>
        </div>
        <ThemeToggle />
      </header>

      <main>
        <div className={styles.hero}>
          <section className={styles.intro} aria-labelledby="welcome-title">
            <p className={`eyebrow ${styles.kicker}`}><span aria-hidden="true" />Your personal investing notebook<span aria-hidden="true" /></p>
            <h1 id="welcome-title">Hello Carl, <em>welcome back.</em></h1>
            <p className={styles.description}>Follow the market, track your trades, and use AI to research ideas and plan what to learn next.</p>
          </section>
          <div className={styles.accessStage}>
            <AccessCard />
          </div>
        </div>

        <ul className={styles.contentsList} aria-label="Workspace features" role="list">
          {contents.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </main>
    </div>
  )
}
