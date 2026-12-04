import { useEffect, useRef, useState, type FormEvent } from 'react'
import plusle from '../../assets/plusle-pixel.png'
import shared from '../workspace/Workspace.module.css'
import compact from '../workspace/CompactDrawer.module.css'
import edge from '../workspace/EdgeActions.module.css'
import styles from './TechnicalAnalysis.module.css'

const endpoint = '/api/v1/technical-analysis/patterns'
const categories = { bullish: 'Bullish', bearish: 'Bearish' } as const
type Category = keyof typeof categories
type Draft = { name: string; category: Category; image: string; setup: string; confirmation: string; invalidation: string; reference: string }
type Pattern = Draft & { id: string | number; system_default: boolean }
const fields = [
  ['setup', 'Setup', 'What should the chart look like before the breakout?'],
  ['confirmation', 'Confirmation', 'What price action confirms the pattern?'],
  ['invalidation', 'Invalidation', 'What would prove this setup wrong?'],
  ['reference', 'Source reference', 'Example: Chart Patterns.pdf, p. 12'],
] as const
const empty = { name: '', category: 'bullish', image: '', setup: '', confirmation: '', invalidation: '', reference: '' } as const
const imageLimit = 1024 * 1024

function readImage(file: File): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > imageLimit || !file.size) {
    return Promise.reject(new Error('Choose a PNG, JPEG, or WebP image up to 1 MiB.'))
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read image.'))
    reader.onerror = () => reject(new Error('Could not read image.'))
    reader.readAsDataURL(file)
  })
}

export function TechnicalAnalysis({ onSessionExpired }: { onSessionExpired: () => void }) {
  const [patterns, setPatterns] = useState<Pattern[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [revision, setRevision] = useState(0)
  const [opening, setOpening] = useState(0)
  const [current, setCurrent] = useState<Pattern | null>(null)
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('edit')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const saving = useRef(false)
  const activeWrite = useRef<AbortController | null>(null)
  const pressedBackdrop = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch(endpoint, { cache: 'no-store', signal: controller.signal })
        if (response.status === 401) return onSessionExpired()
        if (!response.ok) throw new Error('Could not load patterns.')
        const rows = await response.json() as Pattern[]
        if (!controller.signal.aborted) setPatterns(rows)
      } catch {
        if (!controller.signal.aborted) setLoadError(true)
      }
    }
    void load()
    return () => controller.abort()
  }, [revision, onSessionExpired])

  useEffect(() => () => activeWrite.current?.abort(), [])
  useEffect(() => {
    if (opening) dialog.current?.showModal()
  }, [opening])

  function open(pattern: Pattern | null) {
    setCurrent(pattern)
    setMode(pattern ? 'view' : 'edit')
    setError('')
    setOpening(n => n + 1)
  }

  function outside(element: HTMLDialogElement, x: number, y: number) {
    const box = element.getBoundingClientRect()
    return x < box.left || x >= box.right || y < box.top || y >= box.bottom
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current) return
    const data = new FormData(event.currentTarget)
    const value = (key: keyof Draft) => String(data.get(key) ?? '').trim()
    const deleting = mode === 'delete'
    const controller = new AbortController()
    activeWrite.current = controller
    saving.current = true
    setBusy(true)
    setError('')
    try {
      let draft: Draft | undefined
      if (!deleting) {
        const file = data.get('image')
        const image = file instanceof File && file.size ? await readImage(file) : current?.image
        if (!value('name') || !image) throw new Error('Enter a pattern name and choose a chart image.')
        draft = { name: value('name'), category: value('category') === 'bearish' ? 'bearish' : 'bullish', image,
          setup: value('setup'), confirmation: value('confirmation'), invalidation: value('invalidation'), reference: value('reference') }
      }
      // Panatilihin ang dating larawan sa edit kapag walang bagong in-upload.
      const path = current ? `${endpoint}/${encodeURIComponent(current.id)}` : endpoint
      const response = await fetch(path, { method: deleting ? 'DELETE' : current ? 'PUT' : 'POST', signal: controller.signal,
        ...(draft && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft) }) })
      if (controller.signal.aborted) return
      if (response.status === 401) return onSessionExpired()
      if (response.status === 403 && current) throw new Error('This change is not allowed.')
      if (!response.ok) throw new Error('Could not save this change. Check the image format and try again.')
      if (deleting) setPatterns(rows => rows?.filter(row => row.id !== current?.id) ?? [])
      else {
        const row = await response.json() as Pattern
        if (controller.signal.aborted) return
        setPatterns(rows => [row, ...(rows ?? []).filter(other => other.id !== row.id)])
      }
      dialog.current?.close()
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Could not save this change.')
    } finally {
      activeWrite.current = null
      saving.current = false
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  const draft = current ?? empty
  return <>
  <div className={edge.edgeAnchor}><div className={edge.edgeActions}>
    <button type="button" className={`${shared.action} ${edge.add} ${edge.edgeAdd}`} aria-label="Add pattern" title="Add pattern" disabled={!patterns} onClick={() => open(null)}>
      <img className={edge.edgeSprite} src={plusle} width="16" height="19" alt="" draggable={false} /><span aria-hidden="true">+</span>
    </button>
  </div></div>
  <section className={shared.panel} aria-labelledby="pattern-library">
    <div className={styles.bar}><h2 id="pattern-library">Pattern Library</h2>
      <button type="button" className={`${shared.action} ${edge.add} ${edge.inlineAdd}`} disabled={!patterns} onClick={() => open(null)}>
        <span aria-hidden="true">+</span>Add pattern
      </button>
    </div>
    {loadError ? <p role="alert">Could not load patterns. Check FastAPI and the Technical Analysis migration.{' '}
      <button type="button" className={shared.action} onClick={() => { setLoadError(false); setRevision(n => n + 1) }}>Retry</button></p> : !patterns ? <p role="status">Loading patterns…</p> :
      (Object.entries(categories) as [Category, string][]).map(([key, label]) => {
        const rows = patterns.filter(row => row.category === key).sort((a, b) => a.name.localeCompare(b.name))
        return <section key={key} className={styles.category} aria-labelledby={`patterns-${key}`}>
          <h3 id={`patterns-${key}`}>{label}</h3>
          {!rows.length ? <p>No {key} patterns yet.</p> : <ul className={styles.cards}>{rows.map(row => <li key={row.id}>
            <button className={styles.card} type="button" aria-label={`View ${row.name}${row.system_default ? ' (system default)' : ''}`} onClick={() => open(row)}>
              <img src={row.image} alt="" loading="lazy" /><strong>{row.name}</strong>
              {row.system_default && <small className={styles.systemDefault}>System default</small>}
            </button></li>)}</ul>}
        </section>
      })}
    <dialog ref={dialog} className={mode === 'view' ? styles.reader : compact.drawer} aria-labelledby="pattern-dialog-title"
      onClose={() => { pressedBackdrop.current = false }}
      onCancel={event => { if (saving.current) event.preventDefault() }}
      onPointerDown={event => { pressedBackdrop.current = event.target === event.currentTarget && outside(event.currentTarget, event.clientX, event.clientY) }}
      onPointerCancel={() => { pressedBackdrop.current = false }}
      onClick={event => {
        const startedOutside = pressedBackdrop.current
        pressedBackdrop.current = false
        if (!saving.current && startedOutside && event.target === event.currentTarget && outside(event.currentTarget, event.clientX, event.clientY)) event.currentTarget.close()
      }}>
      <div className={styles.bar}>
        <h2 id="pattern-dialog-title">{mode === 'view' ? current?.name : mode === 'delete' ? 'Delete pattern?' : current ? 'Edit pattern' : 'Add pattern'}</h2>
        <button type="button" className={shared.action} disabled={busy} onClick={() => dialog.current?.close()}>Close</button>
      </div>
      {mode === 'view' && current ? <>
        <p className={styles.badge}>{categories[current.category]}{current.system_default && ' · System default (read-only)'}</p>
        <img className={styles.fullChart} src={current.image} alt={`${current.name} chart example`} />
        <dl className={styles.details}>{fields.filter(([key]) => current[key]).map(([key, label]) =>
          <div key={key}><dt>{label}</dt><dd>{current[key]}</dd></div>)}</dl>
        {!current.system_default && <div className={styles.actions}>
          <button type="button" className={shared.action} onClick={() => setMode('edit')}>Edit pattern</button>
          <button type="button" className={shared.action} onClick={() => setMode('delete')}>Delete pattern</button>
        </div>}
      </> : <form key={`${opening}-${mode}-${current?.id ?? 'new'}`} onSubmit={save} className={styles.form}>
        {mode === 'delete' ? <p>Remove <strong>{current?.name}</strong> from your library?</p> : <>
          <label>Pattern name<input name="name" required maxLength={120} defaultValue={draft.name} /></label>
          <label>Category<select name="category" defaultValue={draft.category}><option value="bullish">Bullish</option><option value="bearish">Bearish</option></select></label>
          <label>Chart image<input type="file" name="image" accept="image/png,image/jpeg,image/webp" required={!current} /></label>
          <p>PNG, JPEG, or WebP · Max 1 MiB{current ? ' · Leave blank to keep the existing image.' : ''}</p>
          <fieldset><legend>Optional notes</legend>{fields.map(([key, label, placeholder]) => <label key={key}>{label}
            <textarea name={key} rows={2} maxLength={key === 'reference' ? 300 : 1000} defaultValue={draft[key]} placeholder={placeholder} />
          </label>)}</fieldset>
        </>}
        {error && <p role="alert">{error}</p>}
        <button type="submit" className={shared.action} disabled={busy}>{busy ? 'Saving…' : mode === 'delete' ? 'Confirm delete' : 'Save pattern'}</button>
      </form>}
    </dialog>
  </section>
  </>
}
