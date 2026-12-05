import { useRef, useState, type FormEvent } from 'react'
import { AuthError, setupOwner, type Session } from '../auth/api'
import { PinSlots } from './PinSlots'
import styles from './LandingPage.module.css'

export function SetupCard({ onCreated, onConflict }: { onCreated: (session: Session) => void; onConflict: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const saving = useRef(false)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current) return
    const form = event.currentTarget
    const data = new FormData(form)
    const name = String(data.get('name') ?? '').trim()

    if (!name) return setError('Enter a display name.')
    if (!/^[0-9]{6}$/.test(pin) || !/^[0-9]{6}$/.test(confirm)) return setError('Use exactly six digits for both PIN fields.')
    if (pin !== confirm) return setError('PINs do not match.')
    saving.current = true
    setBusy(true)
    setError('')
    setPin('')
    setConfirm('')
    try {
      onCreated(await setupOwner(name, pin, confirm))
    } catch (cause) {
      if (cause instanceof AuthError && cause.status === 409) return onConflict()
      setError('Could not set up the workspace. Check the local API and database setup before retrying.')
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  return <section className={`glass ${styles.access}`} aria-labelledby="setup-title">
    <div className={styles.accessTop}><span className="eyebrow">First-time setup</span></div>
    <h2 id="setup-title">Set up your workspace</h2>
    <form onSubmit={save}>
      <fieldset disabled={busy} className={styles.setupFields}>
        <label className={styles.setupName}>Display name<input name="name" autoComplete="nickname" maxLength={60} required /></label>
        <PinSlots id="setup-pin" label="6-digit PIN" name="pin" autoComplete="new-password" required value={pin} onValueChange={setPin} />
        <PinSlots id="setup-confirm-pin" label="Confirm PIN" name="confirm" autoComplete="new-password" required value={confirm} onValueChange={setConfirm} />
      </fieldset>
      <button className={styles.open} type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create workspace'}</button>
      <p className={styles.note} role="status">{error || 'Use six digits to protect your local workspace.'}</p>
    </form>
  </section>
}