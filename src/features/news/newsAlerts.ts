import { classifyNewsEvent } from './newsEvents.ts'
import { orderNews } from './newsOrder.ts'

type AlertArticle = { title: string; summary: string; published_at: string; source: string; url: string }
const manilaDay = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'short' })

export function selectTodayAlerts<T extends AlertArticle>(articles: T[], holdings: string[], watchlist: string[], now: Date) {
  const today = manilaDay.format(now)
  const ranked = orderNews(articles, holdings, watchlist).flatMap(row => {
    if (!Number.isFinite(row.time) || row.time > +now || manilaDay.format(row.time) !== today) return []
    if (!/^https?:\/\//i.test(row.article.url)) return []
    const event = classifyNewsEvent(row.article.title)
    if (!event || (row.priority > 1 && event !== 'Fed & Macro')) return []
    // A generic ratings page is not an analyst action.
    if (event === 'Analyst Rating' && !/\b(?:[a-z]*(?:upgrade|downgrade)[a-z]*|initiates?|resumes?|raises?|lowers?|cuts?|hikes?)\b/i.test(row.article.title)) return []
    const group = Math.min(row.priority, 2)
    const importance = event === 'Analyst Rating' ? 1 : 0
    return [{ ...row, event, rank: group * 2 + importance }]
  })
  return ranked.sort((a, b) => a.rank - b.rank || b.time - a.time).slice(0, 3)
}