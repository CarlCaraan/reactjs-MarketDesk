import assert from 'node:assert/strict'
import test from 'node:test'
import { quoteForDay } from '../src/features/workspace/dailyQuote.ts'

test('the same Philippine calendar day keeps the same quote', () => {
  const start = new Date('2026-11-29T16:00:00Z')
  const end = new Date('2026-11-30T15:59:59.999Z')
  assert.equal(quoteForDay(start), quoteForDay(end))
})

test('the next quote starts at midnight in the Philippines', () => {
  const before = new Date('2026-11-30T15:59:59.999Z')
  const after = new Date('2026-11-30T16:00:00Z')
  assert.notEqual(quoteForDay(before).text, quoteForDay(after).text)
})

test('the rotation continues across December and January', () => {
  const before = new Date('2026-12-31T15:59:59.999Z')
  const after = new Date('2026-12-31T16:00:00Z')
  assert.notEqual(quoteForDay(before).text, quoteForDay(after).text)
})