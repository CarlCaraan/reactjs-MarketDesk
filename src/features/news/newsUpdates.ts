export type CoverageLink = { title: string; source: string; url: string }

type Story = { url: string; published_at: string; also_covered_by?: Pick<CoverageLink, 'url'>[] }
const windowMs = 48 * 60 * 60 * 1000

export function isRecentStory(story: Story, now: number) {
  const age = now - Date.parse(story.published_at)
  return age >= 0 && age <= windowMs
}

export function countNewStories(shown: Story[], latest: Story[], now: number) {
  const urls = (story: Story) => [story.url, ...(story.also_covered_by ?? []).map(link => link.url)]
  const known = new Set(shown.flatMap(urls))
  return latest.filter(story => isRecentStory(story, now) && !urls(story).some(url => known.has(url))).length
}
