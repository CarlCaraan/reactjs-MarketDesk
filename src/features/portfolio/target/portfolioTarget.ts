export type Currency = 'PHP' | 'USD'
export type PortfolioTarget = { amount: number; currency: Currency }

export function parseTarget(text: string): number | null {
  const value = text.trim()
  if (!/^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:\.[0-9]{1,2})?$/.test(value)) return null
  const amount = Number(value.replaceAll(',', ''))
  return amount > 0 && amount <= 1_000_000_000 ? amount : null
}

export function targetProgress(target: PortfolioTarget, investedUsd: number | null, usdPhp: number | null) {
  if (investedUsd === null || !Number.isFinite(investedUsd)) return null
  const multiplier = target.currency === 'USD' ? 1 : usdPhp
  if (multiplier === null || !Number.isFinite(multiplier) || multiplier <= 0) return null
  const invested = investedUsd * multiplier
  const remaining = Math.max(0, target.amount - invested)
  return { remaining, remainingUsd: remaining / multiplier, fraction: Math.max(0, Math.min(1, invested / target.amount)) }
}

export function parseUsdPhpRate(value: unknown) {
  if (!value || typeof value !== 'object' || !('base' in value) || value.base !== 'USD' ||
    !('quote' in value) || value.quote !== 'PHP' || !('rate' in value) || typeof value.rate !== 'number' ||
    !Number.isFinite(value.rate) || value.rate <= 0 || !('date' in value) || typeof value.date !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value.date)) return null
  return { rate: value.rate, date: value.date }
}
