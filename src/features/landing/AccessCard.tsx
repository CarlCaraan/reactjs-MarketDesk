import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { AuthError, unlock } from '../auth/api'
import type { Session } from '../auth/api'
import styles from './LandingPage.module.css'

export function AccessCard({ onUnlock }: { onUnlock: (session: Session) => void }) {
  const [code, setCode] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [retryAt, setRetryAt] = useState<number | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const unlocking = useRef(false)

  // Pag lumabas ang PIN form, puwede nang mag-type nang hindi nagki-click o tumatalon ang page.
  useEffect(() => {
    input.current?.focus({ preventScroll: true })
  }, [])

  // Gamitin ang cooldown na ibinigay ng API bago muling payagan ang input.
  useEffect(() => {
    if (retryAt === null) return
    const timer = window.setTimeout(() => {
      setRetryAt(null)
      setError('You can try again now.')
    }, Math.max(0, retryAt - Date.now()))
    return () => window.clearTimeout(timer)
  }, [retryAt])

  async function submitCode(pin: string) {
    if (pin.length !== 6 || unlocking.current || retryAt !== null) return
    // Guard immediately in case Enter arrives before React renders pending state.
    unlocking.current = true
    setPending(true)
    setError('')
    setCode('')
    try {
      onUnlock(await unlock(pin))
    } catch (cause) {
      if (cause instanceof AuthError && cause.status === 429) {
        setRetryAt(Date.now() + cause.retryAfter * 1000)
        setError(`Too many attempts. Try again in about ${Math.ceil(cause.retryAfter / 60)} min.`)
      } else {
        setError(cause instanceof AuthError && cause.status === 401
          ? 'Incorrect PIN. Try again.'
          : 'Could not unlock. Check that the local API is running and try again.')
        input.current?.focus()
      }
    } finally {
      unlocking.current = false
      setPending(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submitCode(code)
  }

  // Pag kumpleto na ang anim na digit, i-submit agad nang walang Enter.
  function updateCode(value: string) {
    const pin = value.replace(/\D/g, '').slice(0, 6)
    if (pin.length === 6) void submitCode(pin)
    else setCode(pin)
  }

  return (
    <section className={`glass ${styles.access}`} aria-labelledby="access-title">
      <div className={styles.accessTop}>
        <span className={styles.lock} aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 12 12" fill="currentColor" shapeRendering="crispEdges">
            <path d="M4 1h4v1h1v3h2v6H1V5h2V2h1Zm0 2v2h4V3H7V2H5v1Zm1 4v2h2V7Z" fillRule="evenodd" />
          </svg>
        </span>
        <span className="eyebrow">Private workspace</span>
      </div>
      <h2 id="access-title">Workspace access</h2>
      <form onSubmit={submit}>
      <label className={styles.codeLabel} htmlFor="access-code">6-digit code</label>
      <div className={styles.codeGroup}>
        <input
          className={styles.code}
          id="access-code"
          ref={input}
          type="password"
          inputMode="numeric"
          maxLength={6}
          autoComplete="off"
          aria-describedby="access-note"
          value={code}
          readOnly={pending || retryAt !== null}
          onChange={(event) => updateCode(event.currentTarget.value)}
        />
        {/* Display lang ang anim na kahon; iisang input ang tumatanggap ng PIN. */}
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
      <button className={styles.open} type="submit" disabled={code.length !== 6 || pending || retryAt !== null}>
        {pending ? 'Unlocking…' : 'Open workspace'}
        <svg width="14" height="14" viewBox="0 0 7 7" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true"><path d="M2 0h1v1h1v1h1v1h1v1H5v1H4v1H3v1H2Z" /></svg>
      </button>
      <p className={styles.note} id="access-note" role="status">{pending ? 'Checking your PIN…' : error || 'Enter six digits to unlock automatically.'}</p>
      </form>
    </section>
  )
}
