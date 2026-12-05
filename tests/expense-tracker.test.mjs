import assert from 'node:assert/strict'
import test from 'node:test'
import { calendarDays, dateLabel, formatPhp, moveMonth, parseExpenseAmount, summarizeExpenses } from '../src/features/expenses/expenseCalendar.ts'

test('calendar includes leap day and full Sunday-first rows without adjacent-month dates', () => {
  const cells = calendarDays('2028-02')
  assert.equal(cells.length, 35)
  assert.deepEqual(cells.slice(0, 3), [null, null, '2028-02-01'])
  assert.deepEqual(cells.slice(-5), ['2028-02-29', null, null, null, null])
  assert.equal(calendarDays('2027-02').filter(Boolean).length, 28)
  assert.equal(calendarDays('9999-12').filter(Boolean).at(-1), '9999-12-31')
})

test('month navigation rolls between years and civil labels stay on the same date', () => {
  assert.equal(moveMonth('2026-12', 1), '2027-01')
  assert.equal(moveMonth('2027-01', -1), '2026-12')
  assert.equal(dateLabel('2026-12-05', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), 'Saturday, December 5, 2026')
})

test('server-provided occurrences contribute exact cents to their own day and the displayed month', () => {
  const series = { id: 'series', date: '2026-12-01', amount: '0.10', repeat: 'daily' }
  const rows = [series, { ...series, date: '2026-12-02' }, { id: 'one-off', date: '2026-12-02', amount: '10.2', repeat: 'none' }]
  const { byDay, monthTotal } = summarizeExpenses(rows)
  assert.equal(byDay.size, 2)
  assert.deepEqual(byDay.get('2026-12-02').rows, rows.slice(1))
  assert.equal(formatPhp(byDay.get('2026-12-02').total), '₱10.30')
  assert.equal(formatPhp(monthTotal), '₱10.40')
  assert.equal(formatPhp(100000000000000001n), '₱1,000,000,000,000,000.01')
})

test('amount parsing preserves cents and rejects values outside the API precision', () => {
  for (const [input, expected] of [[' .5 ', '0.50'], ['0001', '1.00'], ['9999999999.99', '9999999999.99'], ['0.01', '0.01']]) {
    assert.equal(parseExpenseAmount(input), expected)
  }
  for (const invalid of ['', '0', '0.00', '-5', '0.001', '10000000000.00', '1e2', 'NaN']) {
    assert.equal(parseExpenseAmount(invalid), null)
  }
})