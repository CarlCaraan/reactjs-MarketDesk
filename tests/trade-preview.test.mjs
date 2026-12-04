import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

test('trade preview labels a split order without adding a row for each fill', async () => {
  const vite = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, oxc: { jsx: { runtime: 'automatic' } }, server: { middlewareMode: true, ws: false, watch: null } })
  try {
    const { TradePreview } = await vite.ssrLoadModule('/src/features/portfolio/reports/TradePreview.tsx')
    const trade = { page: 1, trade_date: '2026-12-03', symbol: 'XYZ', side: 'sell', currency: 'USD', quantity: '1.5', price: '100', fees: '0.25', gross: '150', net: '149.75', status: 'ready', warnings: [] }
    const render = fill_count => renderToStaticMarkup(createElement(TradePreview, { preview: { warnings: [], reports: [{ filename: 'fixture.pdf', warnings: [], trades: [{ ...trade, fill_count }] }] } }))
    const split = render(2)
    assert.match(split, /SELL · 2 fills/)
    assert.match(split, /149\.75/)
    assert.equal((split.match(/<tr>/g) ?? []).length, 2)
    assert.doesNotMatch(render(1), /fills/)
  } finally {
    await vite.close()
  }
})
