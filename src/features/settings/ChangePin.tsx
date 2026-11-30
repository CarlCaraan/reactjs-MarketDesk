import { useState } from 'react'
import type { FormEvent } from 'react'
import { AuthError, changePin } from '../auth/api'
import styles from '../workspace/Workspace.module.css'

export function ChangePin({ onChanged, onSessionExpired }: { onChanged: () => void; onSessionExpired: () => void }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const values = new FormData(form)
    const current = String(values.get('current') ?? '')
    const next = String(values.get('next') ?? '')
    const confirmation = String(values.get('confirmation') ?? '')
    // React ang nagche-check ng confirmation; backend ang nagve-verify ng current PIN.
    if (next !== confirmation) return setMessage('New PINs do not match.')
    form.reset()
    setMessage('')
    setBusy(true)
    try {
      await changePin(current, next)
    } catch (error) {
      setBusy(false)
      if (error instanceof AuthError) {
        if (error.status === 401) return onSessionExpired()
        if (error.status === 400) return setMessage('Current PIN is incorrect.')
        if (error.status === 403) return setMessage('Change your PIN from the local MarketDesk app.')
        if (error.status === 409) return setMessage('Choose a new PIN different from your current PIN.')
        if (error.status === 422) return setMessage('Use exactly six digits (0–9) for each PIN.')
        if (error.status === 429) return setMessage(`Too many attempts. Try again in ${error.retryAfter} seconds.`)
      }
      return setMessage('Could not confirm the PIN change. Check the connection before retrying.')
    }
    onChanged()
  }

  return <section className={styles.panel} aria-labelledby="change-pin-heading">
    <h2 id="change-pin-heading">Change PIN</h2>
    <p id="pin-help">Use six digits. After saving, sign in again with your new PIN.</p>
    <form className={styles.pinForm} onSubmit={save} aria-describedby="pin-help">
      <fieldset disabled={busy}>
        <label>Current PIN<input name="current" type="password" inputMode="numeric" autoComplete="current-password" pattern="[0-9]{6}" maxLength={6} required /></label>
        <label>New PIN<input name="next" type="password" inputMode="numeric" autoComplete="new-password" pattern="[0-9]{6}" maxLength={6} required /></label>
        <label>Confirm new PIN<input name="confirmation" type="password" inputMode="numeric" autoComplete="new-password" pattern="[0-9]{6}" maxLength={6} required /></label>
        <button className={styles.action} type="submit">{busy ? 'Saving…' : 'Save new PIN'}</button>
      </fieldset>
      {message && <p role="alert">{message}</p>}
    </form>
  </section>
}
