import assert from 'node:assert/strict'
import test from 'node:test'
import { countNewStories } from '../src/features/news/newsUpdates.ts'

const now = Date.parse('2026-12-03T10:00:00Z')
const fresh = '2026-12-03T09:00:00Z'
const old = '2026-12-01T09:00:00Z'
const story = (url, published_at = fresh, alternate) => ({url,published_at,also_covered_by: alternate ? [{url:alternate}] : []})

test('counts only fresh unseen coverage, not a replacement lead for a known story', () => {
  const shown = [story('original'),story('another')]
  const latest = [story('updated',fresh,'original'),story('another'),story('new'),story('expired',old)]
  assert.equal(countNewStories(shown,latest,now),1)
  assert.equal(countNewStories(latest,latest,now),0)
})
