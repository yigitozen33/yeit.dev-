import assert from "node:assert/strict"
import { test } from "node:test"

import { formatDate, formatMonth, visiblePosts } from "./blog.ts"

const post = (id: string, date: string, draft = false) => ({
  id,
  data: { pubDate: new Date(date), draft },
})

const posts = [
  post("old", "2026-01-05"),
  post("draft", "2026-06-01", true),
  post("new", "2026-12-28"),
]

test("hides drafts and sorts newest first", () => {
  assert.deepEqual(
    visiblePosts(posts, false).map((p) => p.id),
    ["new", "old"]
  )
})

test("keeps drafts when asked", () => {
  assert.deepEqual(
    visiblePosts(posts, true).map((p) => p.id),
    ["new", "draft", "old"]
  )
})

test("formats the frontmatter day, whatever the machine's time zone", () => {
  const date = new Date("2026-12-01")
  assert.equal(formatDate(date, "tr"), "1 Aralık 2026")
  assert.equal(formatDate(date, "en"), "December 1, 2026")
  assert.equal(formatMonth(date, "tr"), "Ara 2026")
})
