const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
// The API serializes Decimal as numeric strings. Keep them as strings for formatting.
export const money = (amount: string) => usd.format(amount as `${number}`)
