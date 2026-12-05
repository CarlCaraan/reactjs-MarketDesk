import assert from 'node:assert/strict'
import test from 'node:test'
import { getMarketPhase, getNextRegularOpen, getNextMarketSession } from '../src/features/market/marketPhase.ts'

test('next scheduled session follows weekends, daylight saving time, holidays and coverage', () => {
  for (const [now, phase, at] of [
    ['2026-12-05T04:55:00Z', 'overnight', '2026-12-07T01:00:00Z'],
    ['2026-03-07T12:00:00Z', 'overnight', '2026-03-09T00:00:00Z'],
    ['2026-09-06T12:00:00Z', 'overnight', '2026-09-08T00:00:00Z'],
    ['2026-12-07T13:00:00Z', 'regular', '2026-12-07T14:30:00Z'],
    ['2026-11-27T17:00:00Z', 'overnight', '2026-11-30T01:00:00Z'],
  ]) assert.deepEqual(getNextMarketSession(new Date(now)), { phase, at: Date.parse(at) })
  assert.equal(getNextMarketSession(new Date('2028-12-30T12:00:00Z')), null)
})

test('next regular open accounts for ET daylight saving, weekends, holidays and coverage', () => {
  for (const [now, expected] of [
    ['2026-11-30T14:29:59Z', '2026-11-30T14:30:00Z'],
    ['2026-11-30T14:30:00Z', '2026-12-01T14:30:00Z'],
    ['2026-03-06T22:00:00Z', '2026-03-09T13:30:00Z'],
    ['2026-11-25T22:00:00Z', '2026-11-27T14:30:00Z'],
  ]) assert.equal(getNextRegularOpen(new Date(now)), Date.parse(expected))
  assert.equal(getNextRegularOpen(new Date('2028-12-30T12:00:00Z')), null)
})

const cases = [
  ['2026-11-30T00:59:59Z', 'closed', 'Sunday before 8 PM ET'],
  ['2026-11-30T01:00:00Z', 'overnight', 'Sunday overnight belongs to Monday'],
  ['2026-11-30T08:59:59Z', 'overnight', 'just before 4 AM ET'],
  ['2026-11-30T09:00:00Z', 'pre-market', '4 AM ET'],
  ['2026-11-30T14:29:59Z', 'pre-market', 'just before the opening bell'],
  ['2026-11-30T14:30:00Z', 'regular', 'winter 9:30 AM ET'],
  ['2026-07-06T13:30:00Z', 'regular', 'summer 9:30 AM ET'],
  ['2026-11-30T21:00:00Z', 'post-market', '4 PM ET'],
  ['2026-12-05T00:59:59Z', 'post-market', 'Friday before 8 PM ET'],
  ['2026-12-05T01:00:00Z', 'closed', 'Friday after 8 PM ET'],
  ['2026-11-26T01:00:00Z', 'closed', 'no overnight into Thanksgiving'],
  ['2026-11-26T15:00:00Z', 'closed', 'Thanksgiving core session closed'],
  ['2026-11-27T01:00:00Z', 'overnight', 'overnight resumes before Black Friday'],
  ['2026-11-27T17:59:59Z', 'regular', 'Black Friday before 1 PM ET'],
  ['2026-11-27T18:00:00Z', 'closed', 'Black Friday after-hours not scheduled by Alpaca'],
  ['2026-12-24T18:00:00Z', 'unconfirmed', 'other half-day post-market needs broker confirmation'],
  ['2026-12-25T01:00:00Z', 'closed', 'no overnight into Christmas'],
  ['2028-01-01T01:00:00Z', 'closed', 'Friday 8 PM, next day is Saturday'],
  ['2027-12-31T15:00:00Z', 'regular', 'no observed closure for Saturday New Year 2028'],
  ['2026-09-07T14:00:00Z', 'closed', 'Labor Day'],
  ['2029-06-19T14:00:00Z', 'unconfirmed', 'calendar data outside supported years'],
]

for (const [iso, phase, description] of cases) {
  test(description, () => assert.equal(getMarketPhase(new Date(iso)), phase))
}
