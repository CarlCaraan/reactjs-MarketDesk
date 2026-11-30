import assert from 'node:assert/strict'
import test from 'node:test'
import { parseTarget, targetProgress, parseUsdPhpRate } from '../src/features/portfolio/target/portfolioTarget.ts'

test('accepts formatted PHP or USD amounts but rejects invalid or out-of-range targets', () => {
  assert.equal(parseTarget('1,000,000'), 1000000)
  assert.equal(parseTarget('17,000.25'), 17000.25)
  for (const value of ['0', '-1000', '', 'Infinity', '1e6', '10,00', '1.001', '1000000001']) assert.equal(parseTarget(value), null)
})

test('converts remaining PHP target to USD using a reference rate', () => {
  assert.deepEqual(targetProgress({ amount: 1000000, currency: 'PHP' }, 4200, 50), { remaining: 790000, remainingUsd: 15800, fraction: .21 })
  assert.equal(targetProgress({ amount: 1000000, currency: 'PHP' }, 4200, null), null)
})

test('USD does not require exchange rates and over-target remainder stays zero', () => {
  assert.deepEqual(targetProgress({ amount: 1000, currency: 'USD' }, 1200, null), { remaining: 0, remainingUsd: 0, fraction: 1 })
  assert.deepEqual(targetProgress({ amount: 1000, currency: 'USD' }, -100, null), { remaining: 1100, remainingUsd: 1100, fraction: 0 })
})

test('missing saved trade data is unknown, not zero', () => {
  assert.equal(targetProgress({ amount: 1000, currency: 'USD' }, null, null), null)
})

test('FX response must be a valid dated positive USD/PHP quote', () => {
  const quote = { base: 'USD', quote: 'PHP', date: '2026-11-29', rate: 63.72 }
  assert.deepEqual(parseUsdPhpRate(quote), { rate: 63.72, date: '2026-11-29' })
  assert.equal(parseUsdPhpRate({ ...quote, rate: 0 }), null)
  assert.equal(parseUsdPhpRate({ ...quote, quote: 'JPY' }), null)
})