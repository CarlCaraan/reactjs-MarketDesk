// Order matters: an explicit outlook or analyst action takes precedence over accompanying results.
const eventRules: readonly (readonly [string, readonly RegExp[]])[] = [
  ['Guidance', [
    /\b(?:rais(?:e|es|ed)|lower(?:s|ed)?|cuts?|hik(?:e|es|ed)|slash(?:es|ed)?|reaffirm(?:s|ed)?|withdraws?|withdrew) (?:its )?guidance\b/i,
    /\b(?:rais(?:e|es|ed)|lower(?:s|ed)?|cuts?|hik(?:e|es|ed)|slash(?:es|ed)?|(?:re)?affirm(?:s|ed)?|issu(?:e|es|ed)|updat(?:e|es|ed)|withdraws?|withdrew) (?:its )?(?:(?:(?:full[- ]year|quarterly|q[1-4]|fy\d{2,4}|20\d{2}) )?(?:revenue|earnings|sales|profit|bookings|eps) (?:outlook|forecasts?|guidance)|(?:full[- ]year|quarterly|q[1-4]|fy\d{2,4}|20\d{2}) (?:outlook|guidance))\b/i,
  ]],
  ['Analyst Rating', [
    /\b(?:analyst rating|analysts? (?:up|down)grad(?:e|es|ed)|(?:initiates?|resumes?) coverage)\b/i,
    /\b(?:rais(?:e|es|ed)|lower(?:s|ed)?|cuts?|hik(?:e|es|ed)|maintain(?:s|ed)?) (?:its )?(?:stock )?price target\b/i,
    /\b(?:up|down)grad(?:e|es|ed) (?:[^,;.!?]{1,65} )?to [‘“'"]?(?:(?:strong )?(?:buy|sell)|hold|overweight|underweight|equal[- ]weight|neutral|outperform|underperform)\b/i,
  ]],
  ['Earnings', [
    /\b(?:quarterly results|(?:first|second|third|fourth)[- ]quarter results|q[1-4] results|earnings (?:estimates|report|release|call)|eps of|earnings per share)\b/i,
    /\b(?:beats?|miss(?:es|ed)?) (?:on earnings|earnings expectations|revenue (?:estimates|expectations))\b/i,
  ]],
  ['Fed & Macro', [
    /\b(?:federal reserve|fomc|fed (?:minutes|meeting|decision|rate|policy|chair|holds? (?:interest )?rates|cuts? (?:interest )?rates|raises? (?:interest )?rates))\b/i,
    /\bfed signals? [^,;.!?]{0,55}\brate (?:cuts?|hikes?)\b/i,
    /\b(?:cpi|gdp|pce|(?:jobs|inflation) (?:data|report)|nonfarm payrolls|consumer price index|producer price index|unemployment rate)\b/i,
    /\b(?:u\.?s\.? |core )inflation (?:cools?|slows?|accelerates?|rises?|falls?|eases?)\b/i,
  ]],
]

export function classifyNewsEvent(title: string): string | null {
  const headline = title.replace(/\s+/g, ' ')
  return eventRules.find(([, patterns]) => patterns.some(pattern => pattern.test(headline)))?.[0] ?? null
}

const comparableText = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.!?]+$/, '')

/** Return the supplied publisher excerpt, never a headline inference. */
export function getNewsWhatChanged(title: string, summary?: string | null): string | null {
  const excerpt = summary?.trim()
  if (!excerpt || comparableText(excerpt) === comparableText(title)) return null
  return excerpt
}
