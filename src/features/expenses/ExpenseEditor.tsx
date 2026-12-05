import { type FormEvent, useRef, useState } from 'react'
import plusle from '../../assets/plusle-pixel.png'
import drawer from '../workspace/CompactDrawer.module.css'
import edge from '../workspace/EdgeActions.module.css'
import workspace from '../workspace/Workspace.module.css'
import { categories, categoryLabel, frequencies, parseExpenseAmount, type Expense, type ExpenseInput } from './expenseCalendar'
import { expensesPath, expenseRequestOptions } from './expenseRequest'
import styles from './ExpenseTracker.module.css'

export function ExpenseEditor({ selected, onSaved, onSessionExpired }: {
  selected: string; onSaved: (date: string) => void; onSessionExpired: () => void
}) {
  const [date, setDate] = useState(selected)
  const [repeat, setRepeat] = useState(false)
  const [frequency, setFrequency] = useState<keyof typeof frequencies>('daily')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const editor = useRef<HTMLDialogElement>(null)
  const form = useRef<HTMLFormElement>(null)

  function open() {
    form.current?.reset()
    setDate(selected)
    setRepeat(false)
    setFrequency('daily')
    setError('')
    editor.current?.showModal()
  }

  async function saveExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const fields = new FormData(event.currentTarget)
    const description = String(fields.get('description')).trim()
    if (!description) {
      setError('Enter a description.')
      return
    }
    const amount = parseExpenseAmount(String(fields.get('amount')))
    if (!amount) {
      setError('Enter a positive PHP amount with up to two decimal places.')
      return
    }
    const payload: ExpenseInput = {
      date, description, amount,
      category: fields.get('category') as ExpenseInput['category'],
      repeat: repeat ? frequency : 'none',
      end_date: repeat ? String(fields.get('end_date') ?? '') || null : null,
    }
    setSaving(true)
    setError('')
    try {
      const response = await fetch(expensesPath, {
        ...expenseRequestOptions, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      })
      if (response.status === 401) return onSessionExpired()
      if (response.status === 422 && payload.repeat === 'semimonthly') {
        const failure = await response.json()
        if (failure?.detail === 'End date must be on or after the first cutoff.') return setError(failure.detail)
      }
      if (!response.ok) throw new Error('Could not save expense')
      const saved = await response.json() as Expense
      editor.current?.close()
      onSaved(saved.date)
    } catch {
      setError('Could not save the expense. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const sprite = <img className={edge.edgeSprite} src={plusle} alt="" width="16" height="19" draggable={false} />
  return <>
    <div className={edge.edgeAnchor}>
      <div className={edge.edgeActions}>
        <button className={`${workspace.action} ${edge.add} ${edge.edgeAdd}`} type="button" aria-label="Add expense" title="Add expense" aria-haspopup="dialog" onClick={open}>
          {sprite}<span aria-hidden="true">+</span>
        </button>
      </div>
    </div>
    <button className={`${workspace.action} ${edge.add} ${edge.inlineAdd}`} type="button" aria-haspopup="dialog" onClick={open}>
      {sprite}<span aria-hidden="true">+</span>Add expense
    </button>
    <dialog className={`${drawer.drawer} ${styles.editor}`} ref={editor} aria-labelledby="expense-editor-heading"
      onCancel={event => { if (saving) event.preventDefault() }}>
      <form ref={form} onSubmit={saveExpense}>
        <h2 id="expense-editor-heading">Add expense</h2>
        <fieldset disabled={saving} className={styles.fields}>
          <label>Description<input name="description" required maxLength={255} placeholder="e.g. Groceries" /></label>
          <div className={styles.fieldPair}>
            <label>Amount (PHP)<input name="amount" inputMode="decimal" required placeholder="0.00" /></label>
            <label>Category<select name="category">{categories.map(category => <option key={category} value={category}>{categoryLabel(category)}</option>)}</select></label>
          </div>
          <label>Date<input name="date" type="date" required min="0001-01-01" max="9999-12-31" value={date} onChange={event => setDate(event.target.value)} /></label>
          <label className={styles.repeat}><input type="checkbox" checked={repeat} onChange={event => {
            setRepeat(event.target.checked)
            if (!event.target.checked) setFrequency('daily')
          }} />Repeat</label>
          {repeat && <div className={styles.fieldPair}>
            <label>Frequency<select name="frequency" value={frequency} onChange={event => setFrequency(event.target.value as keyof typeof frequencies)}>{Object.entries(frequencies).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label>End date (optional)<input name="end_date" type="date" min={date || '0001-01-01'} max="9999-12-31" /></label>
          </div>}
          {repeat && frequency === 'semimonthly' && <p>Repeats on the 15th and last day of each month, starting on or after the selected date.</p>}
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <div className={styles.formActions}>
          <button type="button" className={styles.secondary} disabled={saving} onClick={() => editor.current?.close()}>Cancel</button>
          <button type="submit" className={workspace.action} disabled={saving}>{saving ? 'Saving…' : 'Add expense'}</button>
        </div>
      </form>
    </dialog>
  </>
}
