import { useRef, useState } from 'react'
import { readSavedNews, toggleSavedNews, writeSavedNews, type SavedNewsArticle } from './savedNewsStorage'

export { safeNewsUrl } from './savedNewsStorage'

export function useSavedNews() {
  const [articles, setArticles] = useState(() => readSavedNews())
  const current = useRef(articles)

  function toggle(article: SavedNewsArticle) {
    const next = toggleSavedNews(current.current, article)
    if (next === current.current) return
    current.current = next
    setArticles(next)
    writeSavedNews(undefined, next)
  }

  return { articles, toggle }
}
