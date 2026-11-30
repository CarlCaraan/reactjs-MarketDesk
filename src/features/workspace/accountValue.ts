import type { Currency } from './portfolioTarget'

type AccountValue = { amount: string; currency: Currency }

export function parseAccountValue(amount: unknown, currency: unknown): AccountValue | null {
  if (typeof amount !== 'string' || !/^\d{1,10}(?:\.\d{1,2})?$/.test(amount) || (currency !== 'PHP' && currency !== 'USD')) return null
  return { amount, currency }
}

export function cents(value: string) {
  const [whole, fraction = ''] = value.split('.')
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'))
}

export function accountComparison(value: AccountValue, totalPhp: bigint, totalUsd: bigint, rate: number | null) {
  // Same currency ang comparison; reference FX is only for the alternate display.
  const difference = cents(value.amount) - (value.currency === 'PHP' ? totalPhp : totalUsd)
  const amount = Number(value.amount)
  const equivalent = rate === null ? null : value.currency === 'PHP' ? amount / rate : amount * rate
  return { difference, equivalent }
}

export function applyWithdrawal(value: AccountValue | null, amountUsd: unknown, rate: number | null): AccountValue {
  return reconcileWithdrawal(value, null, amountUsd, rate)
}

function withdrawalCents(amountUsd: unknown, currency: Currency, rate: number | null) {
  if (amountUsd === null) return 0n
  const withdrawal = parseAccountValue(amountUsd, 'USD')
  if (!withdrawal || cents(withdrawal.amount) <= 0n) throw new Error('Enter a positive USD amount with up to two decimal places.')
  let deduction = cents(withdrawal.amount)
  if (currency === 'PHP') {
    if (rate === null || !Number.isFinite(rate) || rate <= 0) throw new Error('USD/PHP reference rate unavailable. Try again or uncheck the option.')
    // I-convert ang USD cents to PHP centavos, rounded to the nearest centavo.
    const [whole, fraction = ''] = rate.toFixed(8).split('.')
    const scale = 100_000_000n
    deduction = (deduction * BigInt(whole + fraction) + scale / 2n) / scale
  }
  return deduction
}

export function reconcileWithdrawal(value: AccountValue | null, previousUsd: string | null, nextUsd: unknown, rate: number | null): AccountValue {
  if (!value) throw new Error('Set a saved account value first, or uncheck the option.')
  // Ibalik muna ang dating bawas, saka ibawas ang bagong amount gamit ang parehong FX rate.
  const remaining = cents(value.amount) + withdrawalCents(previousUsd, value.currency, rate) - withdrawalCents(nextUsd, value.currency, rate)
  if (remaining < 0n) throw new Error('Withdrawal exceeds the saved account value. Update the value or uncheck the option.')
  const next = parseAccountValue(`${remaining / 100n}.${String(remaining % 100n).padStart(2, '0')}`, value.currency)
  if (!next) throw new Error('Adjusted account value is outside the supported range.')
  return next
}
