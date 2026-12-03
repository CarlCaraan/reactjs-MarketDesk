export type SavedNewsArticle = {
  title: string
  source: string
  url: string
  published_at: string
  summary: string
}

const key = 'marketdesk-saved-news-v1'

export function safeNewsUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !/^https?:\/\/[^/?#]/i.test(value) || /[\s\\]/u.test(value)) return null
  try {
    const url = new URL(value)
    return url.username || url.password ? null : url.href
  } catch {
    return null
  }
}

function snapshot(value: unknown): SavedNewsArticle | null {
  if (!value || typeof value !== 'object') return null
  const { title, source, url, published_at, summary } = value as Partial<SavedNewsArticle>
  const safeUrl = safeNewsUrl(url)
  if (!safeUrl || typeof title !== 'string' || !title.trim() || typeof source !== 'string' || !source.trim()
    || typeof published_at !== 'string' || !Number.isFinite(Date.parse(published_at)) || typeof summary !== 'string') return null
  return { title, source, url: safeUrl, published_at, summary }
}

export function readSavedNews(storage?: Pick<Storage, 'getItem'>): SavedNewsArticle[] {
  try {
    const data: unknown = JSON.parse((storage ?? window.localStorage).getItem(key) ?? '[]')
    if (!Array.isArray(data)) return []
    const seen = new Set<string>()
    return data.flatMap(value => {
      const article = snapshot(value)
      if (!article || seen.has(article.url)) return []
      seen.add(article.url)
      return [article]
    })
  } catch {
    return []
  }
}

export function writeSavedNews(storage: Pick<Storage, 'setItem'> | undefined, articles: readonly SavedNewsArticle[]) {
  try {
    (storage ?? window.localStorage).setItem(key, JSON.stringify(articles))
  } catch {
    // Keep the updated bookmarks in memory if browser storage is unavailable.
  }
}

export function toggleSavedNews(articles: SavedNewsArticle[], article: SavedNewsArticle): SavedNewsArticle[] {
  const url = safeNewsUrl(article.url)
  if (!url) return articles
  if (articles.some(saved => saved.url === url)) return articles.filter(saved => saved.url !== url)
  const saved = snapshot(article)
  return saved ? [saved, ...articles] : articles
}
