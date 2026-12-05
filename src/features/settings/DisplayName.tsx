import { useState, type FormEvent } from 'react'
import { AuthError, renameOwner, type Session } from '../auth/api'
import styles from '../workspace/Workspace.module.css'

export function DisplayName({ name, onChanged, onSessionExpired }: { name: string; onChanged: (owner: Session) => void; onSessionExpired: () => void }) {
  const [value, setValue] = useState(name)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = value.trim()
    if (!next || next === name || busy) return
    setBusy(true)
    try {
      const owner = await renameOwner(next)
      onChanged(owner)
      setValue(owner.display_name)
      setNotice('Display name saved.')
    } catch (cause) {
      if (cause instanceof AuthError && cause.status === 401) onSessionExpired()
      else setNotice('Could not save your name. Check the local API and database setup.')
    } finally {
      setBusy(false)
    }
  }

  return <section className={styles.panel} aria-labelledby="profile-heading">
    <h2 id="profile-heading">Workspace profile</h2>
    <p id="profile-name-help">This name appears in your welcome greeting. Your PIN stays the same.</p>
    <form className={styles.pinForm} onSubmit={save} aria-describedby="profile-name-help">
      <fieldset disabled={busy}>
        <label>Name or nickname<input name="name" value={value} onChange={event => { setValue(event.target.value); setNotice('') }} maxLength={60} autoComplete="nickname" required /></label>
        <button className={styles.action} type="submit" disabled={!value.trim() || value.trim() === name}>{busy ? 'Saving…' : 'Save name'}</button>
      </fieldset>
      {notice && <p role="status">{notice}</p>}
    </form>
  </section>
}