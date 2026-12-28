import assert from "node:assert/strict"
import { test } from "node:test"

import { findMe } from "./find-me.ts"

const x = { name: "X", suffix: "’te", href: "https://x.com" }
const github = { name: "GitHub", suffix: "’da", href: "https://github.com" }

/** The sentence as text, links in brackets. */
const read = (places: (typeof x)[], lang: "tr" | "en") =>
  findMe(places, lang)
    .map((piece) => (typeof piece === "string" ? piece : `[${piece.name}]`))
    .join("")

test("says every place in both languages", () => {
  assert.equal(read([x, github], "en"), "Find me on [X] or [GitHub]")
  assert.equal(read([x, github], "tr"), "Beni [X] veya [GitHub]’da bul")
})

test("leaves out a place without an address", () => {
  const places = [{ ...x, href: "" }, github]
  assert.equal(read(places, "en"), "Find me on [GitHub]")
  assert.equal(read(places, "tr"), "Beni [GitHub]’da bul")
})

test("the Turkish suffix is the last name's own", () => {
  assert.equal(read([github, x], "tr"), "Beni [GitHub] veya [X]’te bul")
  assert.equal(read([x, { ...github, href: "" }], "tr"), "Beni [X]’te bul")
})
