import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let vite
let SavedNewsPanel
before(async () => {
  vite = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, oxc: { jsx: { runtime: 'automatic' } }, server: { middlewareMode: true, ws: false, watch: null } })
  const module = await vite.ssrLoadModule('/src/features/research/SavedNews.tsx')
  SavedNewsPanel = module.SavedNewsPanel
})
after(async () => vite?.close())

const article = {
  title: 'Old market news',
  url: 'https://example.com/old',
  source: 'Example News',
  summary: '<script>untrusted feed text</script>',
  published_at: '2020-01-01T12:00:00Z',
}
const render = articles => renderToStaticMarkup(createElement(SavedNewsPanel, { articles, onRemove: () => {} }))

test('panel names its section and gives empty-state directions', () => {
  const html = render([])
  assert.match(html, /<section[^>]+aria-labelledby="([^"]+)"[^>]*>.*<h2 id="\1"[^>]*>Saved articles<\/h2>/)
  assert.match(html, /No saved articles yet\. Open a story in Market News to save it here\./)
})

test('panel shows old article metadata, safe source and a named remove button', () => {
  const html = render([article])
  assert.match(html, /href="https:\/\/example\.com\/old" target="_blank" rel="noopener noreferrer"/)
  assert.match(html, /Example News/)
  assert.match(html, /<time dateTime="2020-01-01T12:00:00Z">[^<]+ PHT<\/time>/)
  assert.match(html, /type="button" aria-label="Remove Old market news"/)
  assert.match(html, /&lt;script&gt;untrusted feed text&lt;\/script&gt;/)
})

test('panel does not render an active source link for untrusted URLs', () => {
  const html = render([{ ...article, url: 'javascript:alert(1)' }])
  assert.match(html, /Old market news/)
  assert.doesNotMatch(html, /href=/)
})
