import { prepareChart, ResearchSessionExpired } from './generateResearch'

export const CHART_RANGES = ['1D', '1W', '1M', '3M', '1TD', '1YR', '5YR'] as const
export type ChartRange = typeof CHART_RANGES[number]

export type ChartSource = { number: number; title: string; publisher: string; url: string; published_at: string }
export type EvidencePoint = { text: string; evidence: number }
export type ChartReview = {
  ticker: string; group: string; model: string; reference_picture_count: number; chart_range: ChartRange
  pattern: { id: string; name: string; category: 'bullish' | 'bearish'; image: string; visual_basis: string;
    similarity: 'close' | 'partial'; confirmation: string | null; invalidation: string | null; reference: string | null } | null
  news: ChartSource[]; news_status: 'available' | 'unavailable' | 'partial'
  pros: EvidencePoint[]; cons: EvidencePoint[]
}

export async function reviewChart(ticker: string, file: File, chartRange: ChartRange, signal: AbortSignal): Promise<ChartReview> {
  const image = await prepareChart(file)
  const response = await fetch('/api/v1/research/chart-review', {
    method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ticker, image, chart_range: chartRange }),
  })
  if (response.status === 401) throw new ResearchSessionExpired()
  const result = await response.json().catch(() => null)
  if (!response.ok || result?.ticker !== ticker || result?.chart_range !== chartRange || !Array.isArray(result?.news) || !Array.isArray(result?.pros) || !Array.isArray(result?.cons)) {
    throw new Error(typeof result?.detail === 'string' ? result.detail : 'Could not review chart. Check the local API and Ollama.')
  }
  return result
}
