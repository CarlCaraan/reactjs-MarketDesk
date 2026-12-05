export type MarketPhase = 'pre-market' | 'regular' | 'post-market' | 'overnight' | 'closed' | 'unconfirmed'

export const sessionTimeline = [
  { phase: 'overnight', start: '20:00' },
  { phase: 'pre-market', start: '04:00' },
  { phase: 'regular', start: '09:30' },
  { phase: 'post-market', start: '16:00' },
] as const

const easternClock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

// Published NYSE calendar coverage. Update before extending the year range.
const holidays = new Set([
  '2026-01-01', '2026-01-19', '2026-02-16', '2026-04-03', '2026-05-25',
  '2026-06-19', '2026-07-03', '2026-09-07', '2026-11-26', '2026-12-25',
  '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31',
  '2027-06-18', '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24',
  '2028-01-17', '2028-02-21', '2028-04-14', '2028-05-29', '2028-06-19',
  '2028-07-04', '2028-09-04', '2028-11-23', '2028-12-25',
])
const blackFriday = new Set(['2026-11-27', '2027-11-26', '2028-11-24'])
const otherEarlyCloses = new Set(['2026-12-24', '2028-07-03'])

export function getNextMarketSession(now: Date) {
  const parts = Object.fromEntries(easternClock.formatToParts(now).map(({ type, value }) => [type, value]))
  for (let offset = 0; offset < 7; offset++) {
    const day = Date.UTC(+parts.year, +parts.month - 1, +parts.day + offset)
    // Chronological order within the New York day; 20:00 belongs to the next trade date.
    for (const { phase, start } of [...sessionTimeline.slice(1), sessionTimeline[0]]) {
      const [hour, minute] = start.split(':').map(Number)
      for (const utcOffset of [4, 5]) {
        const at = day + ((hour + utcOffset) * 60 + minute) * 60_000
        const candidate = new Date(at)
        if (at <= +now || !easternClock.formatToParts(candidate).some(part => part.type === 'hour' && +part.value === hour)) continue
        if (getMarketPhase(candidate) === phase) return { phase, at }
      }
    }
  }
  return null
}

// Resolve 9:30 ET using New York's clock, including daylight saving time.
export function getNextRegularOpen(now: Date): number | null {
  const parts = Object.fromEntries(easternClock.formatToParts(now).map(({type, value}) => [type, value]))
  for (let offset = 0; offset < 7; offset++) {
    const day = new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day + offset))
    const year = day.getUTCFullYear()
    const date = day.toISOString().slice(0, 10)
    if (year < 2026 || year > 2028) return null
    if ([0, 6].includes(day.getUTCDay()) || holidays.has(date)) continue
    for (const hour of [13, 14]) {
      const candidate = new Date(day.getTime())
      candidate.setUTCHours(hour, 30)
      if (+candidate <= +now) continue
      if (easternClock.formatToParts(candidate).some(part => part.type === 'hour' && part.value === '09')) return +candidate
    }
  }
  return null
}

export function getMarketPhase(now: Date): MarketPhase {
  const parts = Object.fromEntries(easternClock.formatToParts(now).map(({ type, value }) => [type, value]))
  const minutes = Number(parts.hour) * 60 + Number(parts.minute)
  // The 8 PM overnight session belongs to tomorrow's trade date. UTC here
  // is just for calendar arithmetic, not the time zone used for the schedule.
  const tradingDate = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1,
    Number(parts.day) + (minutes >= 20 * 60 ? 1 : 0)))
  const year = tradingDate.getUTCFullYear()
  const day = tradingDate.getUTCDay()
  const date = tradingDate.toISOString().slice(0, 10)
  if (day === 0 || day === 6) return 'closed'
  if (year < 2026 || year > 2028) return 'unconfirmed'
  if (holidays.has(date)) return 'closed'
  if (minutes >= 20 * 60 || minutes < 4 * 60) return 'overnight'
  if (minutes < 9 * 60 + 30) return 'pre-market'
  if (blackFriday.has(date)) return minutes < 13 * 60 ? 'regular' : 'closed'
  if (otherEarlyCloses.has(date)) return minutes < 13 * 60 ? 'regular' : 'unconfirmed'
  return minutes < 16 * 60 ? 'regular' : 'post-market'
}
