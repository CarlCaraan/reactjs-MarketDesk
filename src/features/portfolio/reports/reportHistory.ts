type ReportActivity = {
  action: 'scan' | 'import'
  occurred_at: string
  files_scanned: number
  imported: number
}

const reportTime = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'medium' })

export function formatReportTime(occurredAt: string) {
  return reportTime.format(new Date(occurredAt))
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isReportActivity(value: unknown): value is ReportActivity {
  if (!value || typeof value !== 'object') return false
  const { action, occurred_at, files_scanned, imported } = value as Partial<ReportActivity>
  return (action === 'scan' || action === 'import') && typeof occurred_at === 'string'
    && /(?:Z|[+-]\d{2}:\d{2})$/i.test(occurred_at) && Number.isFinite(Date.parse(occurred_at))
    && isCount(files_scanned) && isCount(imported)
}

export async function loadReportHistory(signal: AbortSignal, request = fetch): Promise<ReportActivity[]> {
  const response = await request('/api/v1/reports/history', {
    method: 'GET', credentials: 'same-origin', cache: 'no-store', signal,
  })
  if (!response.ok) throw new Error('Report history unavailable')
  const entries: unknown = await response.json()
  signal.throwIfAborted()
  if (!Array.isArray(entries) || !entries.every(isReportActivity)) throw new Error('Invalid report history')
  return entries.sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at))
}
