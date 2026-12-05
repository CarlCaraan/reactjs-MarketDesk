export const categories = ['Food', 'Transport', 'Bills', 'Shopping', 'Loan', 'Rent', 'Other'] as const
export function categoryLabel(category: typeof categories[number]) {
  return category === 'Loan' ? 'Loans and Insurance' : category
}
export const frequencies = { daily: 'Daily', weekly: 'Weekly', semimonthly: 'Twice a month (per cutoff)', monthly: 'Monthly', quarterly: 'Quarterly', yearly: 'Yearly' } as const

export type ExpenseInput = {
  date: string
  description: string
  amount: string
  category: typeof categories[number]
  repeat: 'none' | keyof typeof frequencies
  end_date: string | null
}
export type Expense = ExpenseInput & { id: string; start_date: string }

const dateAsUtc = (iso: string) => new Date(`${iso}T00:00:00Z`)
const isoDate = (date: Date) => date.toISOString().slice(0, 10)

export function moveMonth(month: string, offset: number) {
  const first = dateAsUtc(`${month}-01`)
  first.setUTCMonth(first.getUTCMonth() + offset)
  return isoDate(first).slice(0, 7)
}

export function calendarDays(month: string) {
  const first = dateAsUtc(`${month}-01`)
  const last = dateAsUtc(`${month}-01`)
  last.setUTCMonth(last.getUTCMonth() + 1, 0)
  const start = first.getUTCDay()
  const count = last.getUTCDate()
  return Array.from({ length: Math.ceil((start + count) / 7) * 7 }, (_, index) => {
    const day = index - start + 1
    return day < 1 || day > count ? null : `${month}-${String(day).padStart(2, '0')}`
  })
}

export const dateLabel = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(dateAsUtc(iso))

export function expenseCents(amount: string) {
  const [pesos, centavos = ''] = amount.split('.')
  return BigInt(pesos) * 100n + BigInt(centavos.padEnd(2, '0'))
}

const decimalAmount = (cents: bigint) => `${cents / 100n}.${String(cents % 100n).padStart(2, '0')}` as `${number}`

export function parseExpenseAmount(input: string) {
  const amount = input.trim()
  if (!/^(?:\d{1,10}(?:\.\d{1,2})?|\.\d{1,2})$/.test(amount)) return null
  const cents = expenseCents(amount)
  return cents > 0n ? decimalAmount(cents) : null
}

const php = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' })
export const formatPhp = (cents: bigint) => php.format(decimalAmount(cents))

export function summarizeExpenses(rows: Expense[]) {
  const byDay = new Map<string, { rows: Expense[]; total: bigint }>()
  let monthTotal = 0n
  for (const row of rows) {
    const day = byDay.get(row.date) ?? { rows: [], total: 0n }
    const cents = expenseCents(row.amount)
    day.rows.push(row)
    day.total += cents
    monthTotal += cents
    byDay.set(row.date, day)
  }
  return { byDay, monthTotal }
}
