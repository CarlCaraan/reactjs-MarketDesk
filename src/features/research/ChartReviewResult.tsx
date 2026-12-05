import type { ChartReview, ChartSource, EvidencePoint } from './reviewChart'
import styles from './ResearchTickerPicker.module.css'
import { ResearchSparkles } from './ResearchSparkles'

const newsDate = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' })

function NewsLink({ source, label }: { source: ChartSource; label?: string }) {
  return /^https?:\/\//i.test(source.url)
    ? <a href={source.url} target="_blank" rel="noreferrer">{label ?? source.title}</a>
    : <span>{label ?? source.title}</span>
}

function SummaryPoints({ title, points, news, empty }: { title: string; points: EvidencePoint[]; news: ChartSource[]; empty: string }) {
  return <div className={styles.summaryCard}>
    <h4>{title}</h4>
    {points.length ? <ul>{points.map(({ text, evidence }, i) => {
      const source = news.find(row => row.number === evidence)
      return <li key={i}>{text} {source ? <NewsLink source={source} label={`[${source.number}]`} />
        : evidence === 0 && <span className={styles.status}>[Chart]</span>}</li>
    })}</ul> : <p className={styles.status}>{empty}</p>}
  </div>
}

export function ChartReviewResult({ result }: { result: ChartReview }) {
  const { pattern, news } = result
  return <section className={`${styles.result} ${styles.review} ${styles.insightFrame}`} aria-label="Research result" aria-live="polite">
    <header>
      <div className={styles.insightHeading}><ResearchSparkles /><h2>Chart &amp; News Review</h2></div>
      <p className={styles.status}>{result.ticker} · {result.group} · Chart range: {result.chart_range}</p>
    </header>
    <div className={styles.reviewCard}>
      <h3>Closest pattern</h3>
      {pattern ? <>
        <p className={styles.patternLine}><strong>{pattern.name}</strong> <span className={styles.category}>{pattern.category === 'bullish' ? 'Bullish' : 'Bearish'}</span>
          <span className={styles.status}>{pattern.similarity === 'partial' ? 'Partial resemblance' : 'Close resemblance'}</span></p>
        <p>{pattern.visual_basis}</p>
        <p className={styles.status}>Visual resemblance only. The label is the library category, not a confirmed signal.</p>
        <details>
          <summary>View pattern reference</summary>
          <img className={styles.referenceImage} src={pattern.image} alt={`${pattern.name} library reference`} />
          {pattern.confirmation && <p><strong>Confirmation:</strong> {pattern.confirmation}</p>}
          {pattern.invalidation && <p><strong>Invalidation:</strong> {pattern.invalidation}</p>}
          {pattern.reference && <p className={styles.status}>Source: {pattern.reference}</p>}
        </details>
      </> : <p>{result.reference_picture_count ? 'No clear match in the pattern library.' : 'No usable pattern pictures in the library.'}</p>}
      <p className={styles.status}>{result.reference_picture_count} reference pictures compared</p>
    </div>
    <div className={styles.reviewCard}>
      <h3>Important news</h3>
      {news.length > 0 && <ul>{news.map(source => {
        const date = new Date(source.published_at)
        return <li key={source.number}>[{source.number}] <NewsLink source={source} />
          <span className={styles.status}> · {source.publisher}{Number.isNaN(date.valueOf()) ? '' : ` · ${newsDate.format(date)} PHT`}</span></li>
      })}</ul>}
      {result.news_status !== 'available' ? <p className={styles.status}>Ticker news coverage is {result.news_status === 'partial' ? 'partial' : 'unavailable'}.</p>
        : !news.length && <p className={styles.status}>No material ticker headlines identified in the recent feed.</p>}
      {!!news.length && <p className={styles.status}>Headlines are reports, not independently verified facts.</p>}
    </div>
    <div className={styles.reviewCard}>
      <h3>Decision summary</h3>
      <div className={styles.reviewColumns}>
        <SummaryPoints title="Pros" points={result.pros} news={news} empty="No supported positives identified in this review." />
        <SummaryPoints title="Cons" points={result.cons} news={news} empty={pattern
          ? 'No additional risks identified from the supplied evidence. The pattern still needs confirmation.'
          : 'No clear pattern match to support a chart-based decision.'} />
      </div>
    </div>
    <footer className={styles.reviewFooter}>
      <p className={styles.status}>Verify the chart and news before acting. No orders are placed.</p>
      <p className={styles.status}><strong>NOTE: Not financial advice.</strong></p>
    </footer>
  </section>
}
