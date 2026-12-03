import assert from 'node:assert/strict'
import test from 'node:test'
import { manilaDate } from '../src/features/workspace/manilaDate.ts'

test('weekday and calendar date advance together at Manila midnight', () => {
  assert.deepEqual(manilaDate(new Date('2026-12-03T15:59:59Z')), { iso: '2026-12-03', weekday: 'Thursday', date: 'Dec 3, 2026' })
  assert.deepEqual(manilaDate(new Date('2026-12-03T16:00:00Z')), { iso: '2026-12-04', weekday: 'Friday', date: 'Dec 4, 2026' })
})
