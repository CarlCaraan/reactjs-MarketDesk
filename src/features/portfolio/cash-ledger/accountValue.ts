import type { Currency } from '../target/portfolioTarget'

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
