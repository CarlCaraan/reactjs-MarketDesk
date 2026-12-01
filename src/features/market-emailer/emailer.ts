export const maxSchedules = 6
export const maxCc = 12
export const draftKey = 'marketdesk-market-emailer'
export const maxFacebookPages = 5
export type FacebookPage = { name: string | null; url: string }
export type Draft = { to: string; cc: string[]; schedules: string[]; alerts: boolean; facebookPages: FacebookPage[] }
type DraftInput = Omit<Draft, 'facebookPages'> & { facebookPages?: (FacebookPage | string)[] }
export const emptyDraft: Draft = { to: '', cc: [], schedules: ['07:00'], alerts: false, facebookPages: [] }

function facebookPage(value: string) {
  const u = /^https:\/\/(?:www\.|m\.)?facebook\.com\/(?:profile\.php\?id=([0-9]{1,24})(?:&[^\s]*)?|([a-z0-9][a-z0-9.]{0,99})\/?(?:\?[^\s]*)?)$/i.exec(value.trim())
  const slug = u?.[2]?.toLowerCase()
  if (!u || (slug && ['profile.php', 'groups', 'share', 'watch', 'reel', 'login', 'pages', 'events', 'marketplace'].includes(slug))) throw new Error('Use a public Facebook Page link, not a post or share link.')
  return 'https://www.facebook.com/' + (u[1] ? `profile.php?id=${u[1]}` : slug)
}

const isEmail = (s: string) => s.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(s)
const isTime = (s: string) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s)
const isSymbol = (s: string) => /^[A-Z0-9][A-Z0-9.-]{0,14}$/.test(s)

export function parseDraft(draft: DraftInput): Draft {
  const to = draft.to.trim()
  const seen = new Set([to.toLowerCase()])
  const cc = draft.cc.map(s => s.trim()).filter(email => {
    const key = email.toLowerCase()
    if (!email || seen.has(key)) return false
    seen.add(key)
    return true
  })
  const schedules = [...new Set(draft.schedules)].sort()
  if (!isEmail(to) || cc.some(s => !isEmail(s))) throw new Error('Enter one valid email address per To or CC field.')
  if (cc.length > maxCc) throw new Error(`Add up to ${maxCc} CC addresses.`)
  if (schedules.length === 0 || schedules.length > maxSchedules || schedules.some(s => !isTime(s))) throw new Error(`Choose 1–${maxSchedules} valid daily times (Philippine time).`)
  const pageInputs = draft.facebookPages ?? []
  if (pageInputs.length > maxFacebookPages) throw new Error(`Add up to ${maxFacebookPages} extra Facebook Pages.`)
  const pages = new Map<string, FacebookPage>()
  // Older settings kept only URLs. Keep those links and let the owner add names.
  for (const input of pageInputs) {
    const name = typeof input === 'string' ? null : input.name?.trim() ?? null
    if (name !== null && (!name || [...name].length > 120)) throw new Error('Enter an FB Page Name of up to 120 characters.')
    const url = facebookPage(typeof input === 'string' ? input : input.url)
    if (!pages.get(url)?.name) pages.set(url, { name, url })
  }
  const facebookPages = [...pages.values()]
  return { to, cc, schedules, alerts: draft.alerts === true, facebookPages }
}

export function holdingSymbols(rows: { symbol: string; shares: string }[]) {
  return [...new Set(rows.filter(row => Number(row.shares) > 0).map(row => row.symbol.trim().toUpperCase()).filter(isSymbol))].sort()
}

export function readDraft(): Draft {
  try {
    const value = JSON.parse(localStorage.getItem(draftKey) ?? 'null')
    if (value) return parseDraft(value)
  } catch { /* A bad or unavailable browser draft should not block the editor. */ }
  return emptyDraft
}

export function generateScript(template: string, input: Draft, holdings: string[], watchlist: string[] = []) {
  const draft = parseDraft(input)
  const symbols = [...new Set(holdings.filter(isSymbol))].sort()
  const schedules = draft.schedules.map(time => {
    const [hour, minute] = time.split(':').map(Number)
    return { handler: `marketDeskBrief_${time.replace(':', '')}`, time, hour, minute }
  })
  // JSON ang ginagamit para data ang inputs, hindi executable na JavaScript.
  const config = { recipient: draft.to, dailyCc: draft.cc.join(','), symbols,
    watchlist: [...new Set(watchlist.map(s => s.trim().toUpperCase()).filter(isSymbol))].sort(),
    schedules, newsAlerts: draft.alerts, facebookPages: draft.facebookPages }
  return template.replace('/* MARKETDESK_CONFIG */', () => JSON.stringify(config, null, 2)) + '\n' +
    schedules.map(({handler, time}) => `function ${handler}() { sendScheduledBriefing_(${JSON.stringify(time)}); }`).join('\n') + '\n'
}
