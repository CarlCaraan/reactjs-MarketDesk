const quotes: readonly { text: string; source?: string }[] = [
  { text: 'Let all your things be done with charity.', source: '1 Corinthians 16:14 · KJV' },
  { text: 'Make today’s next step small enough to start.' },
  { text: 'The LORD is my shepherd; I shall not want.', source: 'Psalm 23:1 · KJV' },
  { text: 'When the outcome is uncertain, improve the part you control.' },
  { text: 'Pray without ceasing.', source: '1 Thessalonians 5:17 · KJV' },
  { text: 'Write down what you learned, not just what you finished.' },
  { text: 'Thy word is a lamp unto my feet, and a light unto my path.', source: 'Psalm 119:105 · KJV' },
  { text: 'A slow day can still move you forward.' },
  { text: 'Rejoice evermore.', source: '1 Thessalonians 5:16 · KJV' },
  { text: 'Give the same care to your process on good days and bad days.' },
  { text: 'He that is faithful in that which is least is faithful also in much', source: 'Luke 16:10 · KJV (excerpt)' },
  { text: 'Leave room to change your mind when the facts change.' },
  { text: 'Blessed are the peacemakers: for they shall be called the children of God.', source: 'Matthew 5:9 · KJV' },
  { text: 'Take a breath before you decide. Clarity is worth the pause.' },
]

const philippineDate = new Intl.DateTimeFormat('en', {
  timeZone: 'Asia/Manila', year: 'numeric', month: 'numeric', day: 'numeric',
})

export function philippineDay(now: Date) {
  // Gamitin ang calendar date sa Pilipinas, hindi ang timezone ng browser.
  const parts = Object.fromEntries(philippineDate.formatToParts(now).map(({ type, value }) => [type, value]))
  return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / 86_400_000
}

export function fallbackQuote(day: number) {
  return quotes[((day % quotes.length) + quotes.length) % quotes.length]
}

export function quoteForDay(now: Date) {
  return fallbackQuote(philippineDay(now))
}

export function quoteKind(day: number) {
  return day % 2 === 0 ? 'bible' : 'motivation'
}
