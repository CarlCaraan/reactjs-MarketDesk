import { useState } from 'react'
import styles from './LandingPage.module.css'

export function AccessCard() {
  const [code, setCode] = useState('')

  return (
    <section className={`glass ${styles.access}`} aria-labelledby="access-title">
      <div className={styles.accessTop}>
        <span className={styles.lock} aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 12 12" fill="currentColor" shapeRendering="crispEdges">
            <path d="M4 1h4v1h1v3h2v6H1V5h2V2h1Zm0 2v2h4V3H7V2H5v1Zm1 4v2h2V7Z" fillRule="evenodd" />
          </svg>
        </span>
        <span className="eyebrow">Design preview</span>
      </div>
      <h2 id="access-title">Workspace access</h2>
      <label className={styles.codeLabel} htmlFor="access-code">6-digit code</label>
      <div className={styles.codeGroup}>
        <input
          className={styles.code}
          id="access-code"
          type="password"
          inputMode="numeric"
          maxLength={6}
          autoComplete="off"
          aria-describedby="access-note"
          value={code}
          onChange={(event) => setCode(event.currentTarget.value.replace(/\D/g, '').slice(0, 6))}
        />
        <div className={styles.codeSlots} aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <span
              key={index}
              data-code-slot=""
              className={index === Math.min(code.length, 5) ? styles.nextSlot : undefined}
            >
              {index < code.length ? '■' : '–'}
            </span>
          ))}
        </div>
      </div>
      <button className={styles.open} type="button" disabled>
        Open workspace
        <svg width="14" height="14" viewBox="0 0 7 7" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true"><path d="M2 0h1v1h1v1h1v1h1v1H5v1H4v1H3v1H2Z" /></svg>
      </button>
      <p className={styles.note} id="access-note">Access isn’t connected yet. Use placeholder digits only.</p>
    </section>
  )
}
