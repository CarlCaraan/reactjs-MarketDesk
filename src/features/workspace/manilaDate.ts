const timeZone = 'Asia/Manila'
const weekday = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long' })
const date = new Intl.DateTimeFormat('en-US', { timeZone, dateStyle: 'medium' })
const iso = new Intl.DateTimeFormat('sv-SE', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })

export function manilaDate(now: Date) {
  return { iso: iso.format(now), weekday: weekday.format(now), date: date.format(now) }
}