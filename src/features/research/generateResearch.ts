import { getMarketPhase, type MarketPhase } from '../market/marketPhase'

const researchIndicators = ['Strong Buy', 'Hold', 'Sell', 'Insufficient Data', 'Limited History', 'Bullish Watch', 'Bearish Watch', 'No Setup'] as const

type ReadinessSide = { percentage: number; checks: Record<'daily_close' | 'trend' | 'volume' | 'news', boolean> }

export type ResearchResult = {
  ticker: string; group: string; market_phase: MarketPhase; model: string | null
  indicator: typeof researchIndicators[number]; explanation: string
  confirmation?: { breakout_above: number; breakdown_below: number; minimum_relative_volume: number }
  readiness?: { buy: ReadinessSide; sell: ReadinessSide; news_source_index: number | null; review_pending: boolean }
  readiness_unavailable?: string
  daily_technical?: { source: string; session_date: string; close: number; sma20: number | null; sma50: number | null;
    session_count: number; required_sessions: number; prior_sessions: number;
    trend: string | null; range_signal: string | null; relative_volume: number | null; volume_confirmed: boolean;
    prior_20_high: number | null; prior_20_low: number | null;
    short_setup?: { signal: string; swing_high: number; swing_low: number; atr14: number;
      bullish_level: number; bearish_level: number; relative_volume: number; benchmark: string;
      relative_strength_pp: number | null } }
  chart_used: boolean; pattern_count: number; reference_picture_count?: number
  sources: { title: string; publisher: string; url: string }[]
}

export class ResearchSessionExpired extends Error {}

export async function prepareChart(file: File) {
  const bitmap = await createImageBitmap(file)
  try {
    // Keep the chart readable without sending full-size screenshots to the model.
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Could not prepare chart image.')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', .85)
  } finally { bitmap.close() }
}

export async function generateResearch(ticker: string, file: File | null, signal: AbortSignal): Promise<ResearchResult> {
  const image = file ? await prepareChart(file) : null
  const response = await fetch('/api/v1/research/generate', {
    method: 'POST', signal, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ticker, market_phase: getMarketPhase(new Date()), image }),
  })
  if (response.status === 401) throw new ResearchSessionExpired()
  const result = await response.json().catch(() => null)
  if (!response.ok || !result || result.ticker !== ticker || !researchIndicators.includes(result.indicator)) {
    throw new Error(typeof result?.detail === 'string' ? result.detail : 'Could not generate research. Check the local API and Ollama.')
  }
  return result
}