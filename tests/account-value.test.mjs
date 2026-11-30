import test from 'node:test'
import assert from 'node:assert/strict'
import { parseAccountValue, accountComparison, applyWithdrawal, reconcileWithdrawal } from '../src/features/workspace/accountValue.ts'

test('editing a linked withdrawal applies only the difference; deleting reverses it', () => {
  const value = { amount: '389.06', currency: 'USD' }
  const edited = reconcileWithdrawal(value, '25.40', '30', null)
  assert.deepEqual(edited, { amount: '384.46', currency: 'USD' })
  assert.deepEqual(reconcileWithdrawal(edited, '30', null, null), { amount: '414.46', currency: 'USD' })
})

test('reverses the original PHP deduction using the stored rate and centavo rounding', () => {
  assert.deepEqual(reconcileWithdrawal({ amount: '0.49', currency: 'PHP' }, '0.01', null, 50.5), { amount: '1.00', currency: 'PHP' })
})

test('deducts a withdrawal from a saved USD or PHP account value', () => {
  assert.deepEqual(applyWithdrawal({ amount: '414.46', currency: 'USD' }, '25.40', null), { amount: '389.06', currency: 'USD' })
  assert.deepEqual(applyWithdrawal({ amount: '6000', currency: 'PHP' }, '25.40', 60), { amount: '4476.00', currency: 'PHP' })
  assert.deepEqual(applyWithdrawal({ amount: '1', currency: 'PHP' }, '0.01', 50.5), { amount: '0.49', currency: 'PHP' })
})

test('requires a saved value and enough balance; PHP also needs an FX rate', () => {
  assert.throws(() => applyWithdrawal(null, '2', null), /saved account value/i)
  assert.throws(() => applyWithdrawal({ amount: '6000', currency: 'PHP' }, '2', null), /reference rate/i)
  assert.throws(() => applyWithdrawal({ amount: '1', currency: 'USD' }, '2', null), /exceeds/i)
})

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
