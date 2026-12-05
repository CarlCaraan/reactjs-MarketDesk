import { type FormEvent, useEffect, useId, useRef, useState } from 'react'
import { manilaDate } from '../workspace/manilaDate'
import drawer from '../workspace/CompactDrawer.module.css'
import workspace from '../workspace/Workspace.module.css'
import { calendarDays, categoryLabel, dateLabel, expenseCents, formatPhp, frequencies, moveMonth, summarizeExpenses, type Expense } from './expenseCalendar'
import { ExpenseEditor } from './ExpenseEditor'
import { expensesPath, expenseRequestOptions } from './expenseRequest'
import styles from './ExpenseTracker.module.css'

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
type LoadResult = { month: string; revision: number; rows: Expense[] | null }

export function ExpenseTracker({ onSessionExpired }: { onSessionExpired: () => void }) {
  const today = manilaDate(new Date()).iso
  const [selected, setSelected] = useState(today)
  const month = selected.slice(0, 7)
  const monthLabel = dateLabel(`${month}-01`, { month: 'long', year: 'numeric' })
  const [showMonth, setShowMonth] = useState(false)
  const monthListId = useId()
  const [result, setResult] = useState<LoadResult | null>(null)
  const [revision, setRevision] = useState(0)
  const [notice, setNotice] = useState('')
  const [deleting, setDeleting] = useState<Expense | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [deleteBusy, setDeleteBusy] = useState(false)
  const confirmDelete = useRef<HTMLDialogElement>(null)
  const dayHeading = useRef<HTMLHeadingElement>(null)
  const current = result?.month === month && result.revision === revision ? result : null
  const rows = current?.rows
  const { byDay, monthTotal } = summarizeExpenses(rows ?? [])
  const day = byDay.get(selected)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch(`${expensesPath}?month=${month}`, { ...expenseRequestOptions, signal: controller.signal })
        if (controller.signal.aborted) return
        if (response.status === 401) return onSessionExpired()
        if (!response.ok) throw new Error('Expenses unavailable')
        const rows = await response.json() as Expense[]
        if (!Array.isArray(rows)) throw new Error('Invalid expense response')
        if (!controller.signal.aborted) setResult({ month, revision, rows })
      } catch {
        if (!controller.signal.aborted) setResult({ month, revision, rows: null })
      }
    }
    void load()
    return () => controller.abort()
  }, [month, revision, onSessionExpired])

  function navigate(offset: number) {
    setNotice('')
    setSelected(`${moveMonth(month, offset)}-01`)
    setRevision(n => n + 1)
  }

  function onSaved(date: string) {
    setSelected(date)
    setRevision(n => n + 1)
    setNotice('Expense added.')
  }

  function openDelete(row: Expense) {
    setDeleting(row)
    setDeleteError('')
    confirmDelete.current?.showModal()
  }

  async function deleteExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!deleting || deleteBusy) return
    setDeleteBusy(true)
    setDeleteError('')
    setNotice('')
    try {
      const response = await fetch(`${expensesPath}/${encodeURIComponent(deleting.id)}`, { ...expenseRequestOptions, method: 'DELETE' })
      if (response.status === 401) return onSessionExpired()
      if (!response.ok) throw new Error('Could not delete expense')
      confirmDelete.current?.close()
      dayHeading.current?.focus({ preventScroll: true })
      setRevision(n => n + 1)
      setNotice(deleting.repeat === 'none' ? 'Expense deleted.' : 'Recurring series deleted.')
    } catch {
      setDeleteError('Could not delete the expense. Please try again.')
    } finally {
      setDeleteBusy(false)
    }
  }

  const series = deleting && deleting.repeat !== 'none'
  return <>
    <section className={`${workspace.panel} ${styles.summary}`} aria-label="Monthly summary">
      <div><h2>Month total</h2><strong>{rows ? formatPhp(monthTotal) : '—'}</strong></div>
      <div className={styles.heading}>
        {rows ? <button type="button" className={styles.monthToggle} aria-expanded={showMonth} aria-controls={monthListId} onClick={() => setShowMonth(open => !open)}>
          {rows.length} {rows.length === 1 ? 'expense' : 'expenses'} <span className={styles.chevron} aria-hidden="true" />
        </button> : current ?
          <div><p role="alert">Could not load expenses.</p><button type="button" className={workspace.action} onClick={() => setRevision(n => n + 1)}>Retry</button></div> :
          <p role="status">Loading expenses…</p>}
        <ExpenseEditor selected={selected} onSaved={onSaved} onSessionExpired={onSessionExpired} />
      </div>
    </section>
    <section id={monthListId} className={`${workspace.panel} ${styles.monthList}`} aria-label={`${monthLabel} expenses`} hidden={!showMonth || !rows}>
      <h2>{monthLabel} expenses</h2>
      {showMonth && (rows?.length ? <ul className={styles.entries}>{rows.map(row => <li key={`${row.id}:${row.date}`} className={styles.entry}>
        <div><span>{row.description}</span><small><time dateTime={row.date}>{dateLabel(row.date, { month: 'short', day: 'numeric' })}</time> · {categoryLabel(row.category)}{row.repeat !== 'none' ? ` · ${frequencies[row.repeat]}` : ''}</small></div>
        <strong>{formatPhp(expenseCents(row.amount))}</strong>
      </li>)}</ul> : <p>No expenses this month.</p>)}
    </section>
    {notice && <p className={styles.notice} role="status">{notice}</p>}
    <div className={styles.board}>
      <section className={workspace.panel} aria-label="Expense calendar">
        <header className={styles.heading}>
          <h2 aria-live="polite">{monthLabel}</h2>
          <nav className={styles.monthNav} aria-label="Calendar month">
            <button type="button" aria-label="Previous month" disabled={month === '0001-01'} onClick={() => navigate(-1)}>‹</button>
            <button className={styles.today} type="button" onClick={() => {
              setNotice('')
              if (today.slice(0, 7) !== month) setRevision(n => n + 1)
              setSelected(today)
            }}>Today</button>
            <button type="button" aria-label="Next month" disabled={month === '9999-12'} onClick={() => navigate(1)}>›</button>
          </nav>
        </header>
        <div className={styles.week} aria-hidden="true">{weekdays.map(label => <span key={label}>{label}</span>)}</div>
        <div className={styles.days}>{calendarDays(month).map((iso, index) => {
          if (!iso) return <span key={`blank-${index}`} aria-hidden="true" />
          const total = byDay.get(iso)?.total
          const label = dateLabel(iso, { month: 'long', day: 'numeric', year: 'numeric' })
          return <button key={iso} type="button" aria-pressed={iso === selected} aria-current={iso === today ? 'date' : undefined}
            aria-label={`${label}${total !== undefined ? `, ${formatPhp(total)}` : rows ? ', no expenses' : ''}`} onClick={() => setSelected(iso)}>
            <span className={styles.dayNumber}>{Number(iso.slice(-2))}</span>
            {total !== undefined && <><span className={styles.calendarAmount} aria-hidden="true">{formatPhp(total).replace(/\.00$/, '')}</span><span className={styles.marker} aria-hidden="true" /></>}
          </button>
        })}</div>
        <p className={styles.hint}>Select a date to see its expenses.</p>
      </section>
      <section className={workspace.panel} aria-label="Selected day" aria-live="polite">
        <header className={styles.heading}>
          <div><p className="eyebrow">Selected day</p><h2 ref={dayHeading} tabIndex={-1}>{dateLabel(selected, { weekday: 'short', month: 'short', day: 'numeric' })}</h2></div>
          {rows && <strong className={styles.dayTotal}>{formatPhp(day?.total ?? 0n)}</strong>}
        </header>
        {day ? <ul className={styles.entries}>{day.rows.map(row => <li key={row.id} className={styles.entry}>
          <div><span>{row.description}</span><small>{categoryLabel(row.category)}{row.repeat !== 'none' ? ` · ${frequencies[row.repeat]}` : ''}</small></div>
          <strong>{formatPhp(expenseCents(row.amount))}</strong>
          <button type="button" className={styles.remove} aria-label={`Delete expense: ${row.description}`} aria-haspopup="dialog" onClick={() => openDelete(row)}>Delete</button>
        </li>)}</ul> : rows && <p>No expenses on this date.</p>}
      </section>
    </div>
    <dialog className={`${drawer.drawer} ${styles.editor}`} ref={confirmDelete} aria-labelledby="expense-delete-heading"
      onCancel={event => { if (deleteBusy) event.preventDefault() }}>
      <form onSubmit={deleteExpense}>
        <h2 id="expense-delete-heading">{series ? 'Delete recurring series?' : 'Delete expense?'}</h2>
        <p>{series ? `Delete every occurrence of “${deleting.description}”?` : `Delete “${deleting?.description ?? ''}”?`} This cannot be undone.</p>
        {deleteError && <p role="alert">{deleteError}</p>}
        <div className={styles.formActions}>
          <button type="button" className={styles.secondary} disabled={deleteBusy} onClick={() => confirmDelete.current?.close()}>Cancel</button>
          <button type="submit" className={workspace.action} disabled={deleteBusy}>{deleteBusy ? 'Deleting…' : series ? 'Delete series' : 'Delete expense'}</button>
        </div>
      </form>
    </dialog>
  </>
}
