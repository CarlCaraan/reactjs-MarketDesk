import assert from 'node:assert/strict'
import test from 'node:test'
import { readSavedNews, toggleSavedNews, writeSavedNews } from '../src/features/research/savedNewsStorage.ts'

const article = {
  title: 'An older market headline',
  source: 'Example News',
  url: 'https://example.com/news/market',
  published_at: '2020-01-01T12:00:00Z',
  summary: 'Source excerpt.',
}

function browserStorage() {
  const entries = new Map()
  return {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  }
}

test('a bookmarked article persists on reload even after the news cutoff', () => {
  const storage = browserStorage()
  writeSavedNews(storage, toggleSavedNews(readSavedNews(storage), { ...article, group: 'market' }))
  assert.deepEqual(readSavedNews(storage), [article])
})

test('toggling an existing source URL removes its bookmark on reload', () => {
  const storage = browserStorage()
  writeSavedNews(storage, toggleSavedNews([], article))
  writeSavedNews(storage, toggleSavedNews(readSavedNews(storage), { ...article, title: 'Updated headline' }))
  assert.deepEqual(readSavedNews(storage), [])
})

test('only well-formed absolute HTTP(S) source URLs can be bookmarked', () => {
  for (const url of ['javascript:alert(1)', 'data:text/html,hello', '//example.com/story', '/story', 'https://',
    'https:///example.com', 'https://user:secret@example.com', 'https://example.com\\@elsewhere.com', 'ht\ttps://example.com']) {
    assert.deepEqual(toggleSavedNews([], { ...article, url }), [], url)
  }
  const http = { ...article, url: 'http://example.com/story' }
  assert.deepEqual(toggleSavedNews([], http), [http])
})

test('stored bookmarks skip malformed entries and deduplicate source URLs', () => {
  const storage = { getItem: () => JSON.stringify([null, 5, {}, { ...article, url: 'data:text/plain,no' },
    { ...article, published_at: 'bad date' }, article, { ...article, title: 'Repeat' }]) }
  assert.deepEqual(readSavedNews(storage), [article])
})

test('invalid storage and unavailable browser storage do not crash', () => {
  assert.deepEqual(readSavedNews({ getItem: () => '{' }), [])
  assert.deepEqual(readSavedNews({ getItem: () => '{}' }), [])
  assert.deepEqual(readSavedNews({ getItem: () => { throw new Error('Blocked') } }), [])
  assert.doesNotThrow(() => writeSavedNews({ setItem: () => { throw new Error('Quota exceeded') } }, [article]))
})
