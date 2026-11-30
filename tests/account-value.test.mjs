import test from 'node:test'
import assert from 'node:assert/strict'
import { parseAccountValue, accountComparison } from '../src/features/portfolio/cash-ledger/accountValue.ts'

test('accepts zero and cents but rejects invalid values and currencies', () => {
  assert.deepEqual(parseAccountValue('0', 'PHP'), { amount: '0', currency: 'PHP' })
  for (const amount of ['', '-1', '1e3', '1.234']) assert.equal(parseAccountValue(amount, 'USD'), null)
  assert.equal(parseAccountValue('100', 'EUR'), null)
})

test('compares PHP against actual PHP deposits and USD against estimated USD deposits', () => {
  assert.deepEqual(accountComparison({ amount: '6000', currency: 'PHP' }, 500000n, 8000n, 60), { difference: 100000n, equivalent: 100 })
  assert.deepEqual(accountComparison({ amount: '60', currency: 'USD' }, 500000n, 8000n, 60), { difference: -2000n, equivalent: 3600 })
  assert.deepEqual(accountComparison({ amount: '80', currency: 'USD' }, 500000n, 8000n, null), { difference: 0n, equivalent: null })
})
