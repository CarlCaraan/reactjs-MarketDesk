import assert from 'node:assert/strict'
import test from 'node:test'
import { selectTodayAlerts } from '../src/features/news/newsAlerts.ts'

const now = new Date('2026-12-03T16:20:00Z') // Dec 4 in Manila
const row = (title, time, url = `https://example.com/${encodeURIComponent(title)}`) => ({title, url, source: 'Example', summary: '', published_at: `2026-12-03T${time}:00Z`})

test('alerts prioritize material holdings and watchlist stories from today in Manila', () => {
  const fed = row('Fed cuts rates', '16:15')
  const watch = row('Nvidia issues full-year guidance', '16:12')
  const holding = row('Walmart quarterly results', '16:01')
  const rows = [fed, watch, holding, row('Walmart cuts guidance', '15:59'), row('Walmart stock forecasts', '16:16'), row('Walmart earnings report', '16:22'), row('Other company quarterly results', '16:18'), row('WMT analyst rating', '16:17')]
  assert.deepEqual(selectTodayAlerts(rows, ['WMT'], ['NVDA'], now).map(x => x.article), [holding, watch, fed])
})

test('unsafe source links and ordinary headlines never appear as alerts', () => {
  assert.deepEqual(selectTodayAlerts([row('Fed cuts rates', '16:15', 'javascript:alert(1)'), row('Market opens', '16:10')], [], [], now), [])
})
