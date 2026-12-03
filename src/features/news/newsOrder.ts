
type NewsText = { title: string; summary: string; published_at: string }

// Some publishers use the company name instead of its ticker.
const companyNames: Readonly<Partial<Record<string, RegExp>>> = {
  NVDA: /\bnvidia\b/i,
  TTWO: /\btake[-\s–]two\b/i,
  SNDK: /\bsandisk\b/i,
  WMT: /\bwalmart\b/i,
}

function possibleSignal(title: string) {
  // Headline cues only: conflicting language is unclassified, not a prediction.
  const positive = /\b(?:ris(?:e|es|ing)|rose|rall(?:y|ies|ied)|surg(?:e|es|ed)|jump(?:s|ed)?|upgrad(?:e|es|ed)|(?:earnings|revenue) beat|beat expectations|rais(?:es|ed) (?:its )?(?:guidance|outlook))\b/i.test(title)
  const negative = /\b(?:fall(?:s|ing)?|fell|slid(?:e|es)?|plung(?:e|es|ed)|drop(?:s|ped)?|downgrad(?:e|es|ed)|(?:weak|missed) earnings|miss(?:es|ed) expectations|cut(?:s)? (?:its )?(?:guidance|outlook))\b/i.test(title)
  return positive === negative ? null : positive ? 'bullish' : 'bearish'
}

export function orderNews<T extends NewsText>(articles: T[], holdings: string[], watchlist: string[], filtered = false) {
  const held = new Set(holdings)
  const patterns = [...new Set([...watchlist, ...holdings])].map(symbol => {
    const literal = symbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return { symbol, ticker: new RegExp(`(?:^|[^A-Za-z0-9])${literal}(?![A-Za-z0-9])`) }
  })
  return articles.map(article => {
    const text = `${article.title} ${article.summary}`
    const matches = patterns.filter(({ symbol, ticker }) => ticker.test(text) || companyNames[symbol]?.test(text)).map(({ symbol }) => symbol)
    const signal = possibleSignal(article.title)
    const priority = matches.some(symbol => held.has(symbol)) ? 0 : matches.length ? 1 : signal ? 2 : 3
    return { article, matches, signal, priority, time: Date.parse(article.published_at) }
  }).sort((a, b) => {
    return (!filtered && a.priority !== b.priority) ? a.priority - b.priority : b.time - a.time
  })
}
