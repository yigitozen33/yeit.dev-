type Post = { data: { pubDate: Date; draft: boolean } }

/** Newest first, without drafts unless `showDrafts` is set. */
export function visiblePosts<T extends Post>(
  posts: T[],
  showDrafts: boolean
): T[] {
  return posts
    .filter((post) => showDrafts || !post.data.draft)
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf())
}

// Frontmatter dates are parsed as UTC midnight, so format them in UTC too.
const dateFormat = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "long",
  timeZone: "UTC",
})

export function formatDate(date: Date): string {
  return dateFormat.format(date)
}
