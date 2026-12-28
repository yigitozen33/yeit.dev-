export type Lang = "tr" | "en"

type Entry = { data: { pubDate: Date; draft: boolean } }

/** Newest first, without drafts unless `showDrafts` is set. */
export function visiblePosts<T extends Entry>(
  entries: T[],
  showDrafts: boolean
): T[] {
  return entries
    .filter((entry) => showDrafts || !entry.data.draft)
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf())
}

const LOCALE = { tr: "tr-TR", en: "en-US" }

// Frontmatter dates are parsed as UTC midnight, so format them in UTC too.
export function formatDate(date: Date, lang: Lang): string {
  return date.toLocaleDateString(LOCALE[lang], {
    dateStyle: "long",
    timeZone: "UTC",
  })
}

export function formatMonth(date: Date, lang: Lang): string {
  return date.toLocaleDateString(LOCALE[lang], {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
}
