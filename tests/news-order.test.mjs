import assert from 'node:assert/strict'
import test from 'node:test'
import { orderNews } from '../src/features/news/newsOrder.ts'

const story = (title, minute, summary = '') => ({ title, summary, published_at: `2026-12-03T10:${minute}:00Z` })
const rows = [story('Market calendar', '59'), story('Stocks fall after weak earnings', '54'),
  story('NVDA coverage', '58'), story('Walmart update', '45'), story('VTI update', '50'),
  story('Stocks rise after earnings beat', '52'), story('Nvidia and VTI', '48')]
const holdings = ['WMT', 'VTI']
const watchlist = ['NVDA']
const order = (filtered = false) => orderNews(rows, holdings, watchlist, filtered)
const titles = stories => stories.map(({article}) => article.title)

test('default prioritizes holdings, watchlist, then possible market signals', () => {
  assert.deepEqual(titles(order()), [rows[4], rows[6], rows[3], rows[2], rows[1], rows[5], rows[0]].map(r => r.title))
  assert.deepEqual(order().slice(4).map(r => r.signal), ['bearish', 'bullish', null])
})

test('a ticker filter uses publication time only, newest first', () => {
  assert.deepEqual(titles(order(true)), [rows[0], rows[2], rows[1], rows[5], rows[4], rows[6], rows[3]].map(r => r.title))
})

test('mixed or unsupported signals are not presented as bullish or bearish', () => {
  assert.deepEqual(orderNews([story('Stocks rise but bank shares fall', '50'), story('Earnings scheduled', '40')], [], []).map(r => r.signal), [null, null])
})
