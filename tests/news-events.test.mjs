import assert from 'node:assert/strict'
import test from 'node:test'
import { classifyNewsEvent, getNewsWhatChanged } from '../src/features/news/newsEvents.ts'

test('tags earnings reports without treating price moves as events', () => {
  for (const title of [
    'Nvidia reports Q3 results and shares rise',
    'Walmart misses earnings estimates',
    'Take-Two posts quarterly results',
    'Micron reports adjusted EPS of $2.18',
  ]) assert.equal(classifyNewsEvent(title), 'Earnings', title)

  for (const title of [
    '',
    'Nvidia shares surge in late trading',
    'Why these five stocks fell today',
    'How to boost your earnings this summer',
    'Stock rallies after beating its rival to market',
  ]) assert.equal(classifyNewsEvent(title), null, title)
})

test('tags a changed company outlook ahead of accompanying earnings', () => {
  for (const title of [
    'Walmart cuts full-year guidance after reporting quarterly results',
    'Nvidia raises its revenue outlook',
    'Take-Two lowers its 2026 bookings forecast',
    'Adobe updates full-year revenue guidance',
  ]) assert.equal(classifyNewsEvent(title), 'Guidance', title)

  for (const title of [
    'FDA issues new guidance on clinical trials',
    'Weather outlook improves for holiday travelers',
    'Analysts raise their revenue forecasts for Nvidia',
    'Walmart reaffirms its policy on store returns',
  ]) assert.equal(classifyNewsEvent(title), null, title)
})

test('tags analyst actions without treating product upgrades as ratings', () => {
  for (const title of [
    'Morgan Stanley upgrades Nvidia to Overweight',
    'Nvidia downgraded to Hold at Jefferies',
    'Analyst leaves Walmart rating unchanged but cuts price target',
    'BofA initiates coverage on Adobe',
    'JPMorgan raises price target on Nvidia after earnings report',
  ]) assert.equal(classifyNewsEvent(title), 'Analyst Rating', title)

  for (const title of [
    'Microsoft upgrades cloud storage',
    'Moody’s downgrades sovereign credit rating',
  ]) assert.equal(classifyNewsEvent(title), null, title)
})

test('tags monetary policy and economic releases without treating isolated market words as events', () => {
  for (const title of [
    'Fed holds interest rates steady',
    'Federal Reserve signals another rate cut',
    'FOMC minutes show policymakers remain divided',
    'US core CPI rises 0.2% in October',
    'October jobs report shows payroll growth slowed',
    'GDP grew at a 2.8% annual rate',
    'New inflation data push Treasury yields up',
  ]) assert.equal(classifyNewsEvent(title), 'Fed & Macro', title)

  for (const title of [
    'Workers are fed up with soaring parking rates',
    'Investors debate whether Treasury yields have peaked',
    'Retailer cuts shipping rates for holiday shoppers',
  ]) assert.equal(classifyNewsEvent(title), null, title)
})

test('what changed uses only a non-duplicate publisher summary', () => {
  const title = 'Nvidia reports quarterly results'
  const excerpt = 'Revenue was $57 billion, the company said.'
  assert.equal(getNewsWhatChanged(title, `  ${excerpt}  `), excerpt)
  assert.equal(getNewsWhatChanged(title, ' NVIDIA  reports quarterly results. '), null)
  assert.equal(getNewsWhatChanged(title, '   '), null)
  assert.equal(getNewsWhatChanged(title, null), null)
})

test('recognizes common headline shorthand only when it names the event', () => {
  for (const [title, event] of [
    ['Nvidia beats on earnings, shares rise', 'Earnings'],
    ['Retailer misses revenue estimates', 'Earnings'],
    ['Walmart cuts its guidance', 'Guidance'],
    ['Take-Two raises guidance after results beat', 'Guidance'],
    ['Analysts upgrade Nvidia after a selloff', 'Analyst Rating'],
    ['Fed signals a slower pace of rate cuts', 'Fed & Macro'],
    ['US inflation cools more than expected in October', 'Fed & Macro'],
    ['Health agency issues guidance on vaccines', null],
    ['Investors brace for an AI-driven rally', null],
  ]) assert.equal(classifyNewsEvent(title), event, title)
})
