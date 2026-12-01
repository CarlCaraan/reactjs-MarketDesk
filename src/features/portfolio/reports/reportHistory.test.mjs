import assert from 'node:assert/strict'
import test from 'node:test'
import { loadReportHistory } from './reportHistory.ts'

const scan = { action: 'scan', occurred_at: '2026-12-01T16:05:00Z', files_scanned: 12, imported: 0 }
const imported = { action: 'import', occurred_at: '2026-12-02T01:00:00Z', files_scanned: 12, imported: 7 }

test('loads private, uncached report activity newest first', async () => {
  const { signal } = new AbortController()
  const result = await loadReportHistory(signal, async (path, options) => {
    assert.equal(path, '/api/v1/reports/history')
    assert.deepEqual(options, { method: 'GET', credentials: 'same-origin', cache: 'no-store', signal })
    return Response.json([scan, imported])
  })
  assert.deepEqual(result, [imported, scan])
})

test('rejects malformed activity rather than rendering invalid rows', async () => {
  for (const payload of [{}, [{ ...scan, occurred_at: 'invalid' }], [{ ...scan, files_scanned: '12' }], [null]]) {
    await assert.rejects(loadReportHistory(new AbortController().signal, async () => Response.json(payload)), /Invalid report history/)
  }
})

test('rejects unsuccessful history responses, including expired sessions', async () => {
  for (const status of [401, 500]) {
    await assert.rejects(loadReportHistory(new AbortController().signal, async () => Response.json([], { status })), /Report history unavailable/)
  }
})

test('discards a superseded response even when its body resolves after abort', async () => {
  const controller = new AbortController()
  let resolveBody
  const body = new Promise(resolve => { resolveBody = resolve })
  const pending = loadReportHistory(controller.signal, async () => ({ ok: true, json: () => body }))
  await Promise.resolve()
  controller.abort()
  resolveBody([scan])
  await assert.rejects(pending, { name: 'AbortError' })
})

test('formats UTC history timestamps in Manila, including midnight rollover', async () => {
  const { formatReportTime } = await import('./reportHistory.ts')
  assert.match(formatReportTime(scan.occurred_at), /Dec 2, 2026.*12:05:00\s*AM/)
})
