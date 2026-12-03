import { useId, useRef } from 'react'
import shared from '../workspace/Workspace.module.css'
import styles from './SavedNews.module.css'
import { safeNewsUrl, type SavedNewsArticle } from './savedNewsStorage'

export type { SavedNewsArticle } from './savedNewsStorage'
// Public entry point for the Workspace reader and research view.
// eslint-disable-next-line react-refresh/only-export-components
export { safeNewsUrl, useSavedNews } from './useSavedNews'

const dates = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' })

type Props = { articles: readonly SavedNewsArticle[]; onRemove: (article: SavedNewsArticle) => void }

export function SavedNewsPanel({ articles, onRemove }: Props) {
  const headingId = useId()
  const heading = useRef<HTMLHeadingElement>(null)

  return <section className={`${shared.panel} ${styles.panel}`} aria-labelledby={headingId}>
    <h2 id={headingId} ref={heading} tabIndex={-1}>Saved articles</h2>
    {articles.length === 0 ? <p>No saved articles yet. Open a story in Market News to save it here.</p> : <>
      <p className={shared.small}>Saved in this browser. Articles stay here after they leave Market News.</p>
      <ul className={styles.list} role="list">
        {articles.map(article => {
          const url = safeNewsUrl(article.url)
          const timestamp = Date.parse(article.published_at)
          return <li className={styles.row} key={article.url}>
            <div className={styles.details}>
              <h3>{url ? <a href={url} target="_blank" rel="noopener noreferrer">{article.title} <span aria-hidden="true">↗</span></a> : article.title}</h3>
              <p className={shared.small}>{article.source}{Number.isFinite(timestamp) && <>
                {' · '}<time dateTime={article.published_at}>{dates.format(timestamp)} PHT</time>
              </>}</p>
              {article.summary && <p>{article.summary}</p>}
            </div>
            <button className={shared.action} type="button" aria-label={`Remove ${article.title}`} onClick={event => {
              const { currentTarget } = event
              if (document.activeElement === currentTarget) {
                const row = currentTarget.closest('li')
                const neighbor = row?.nextElementSibling ?? row?.previousElementSibling
                const focusTarget = neighbor?.querySelector('button') ?? heading.current
                focusTarget?.focus()
              }
              onRemove(article)
            }}>Remove</button>
          </li>
        })}
      </ul>
    </>}
  </section>
}
