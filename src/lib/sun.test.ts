import assert from "node:assert/strict"
import { test } from "node:test"

import { moon, sky, sunDay } from "./sun.ts"

const minutesApart = (a: number, b: string) =>
  Math.abs(a - Date.parse(b)) / 60000

test("sunrise and sunset in Ankara on the longest day", () => {
  const { rise, set } = sunDay(Date.parse("2026-06-21T12:00+03:00"))
  assert.ok(minutesApart(rise, "2026-06-21T05:20+03:00") < 5)
  assert.ok(minutesApart(set, "2026-06-21T20:20+03:00") < 5)
})

test("day, night and the twilight between them", () => {
  assert.equal(sky(Date.parse("2026-12-28T12:00+03:00")), "day")
  assert.equal(sky(Date.parse("2026-12-28T23:30+03:00")), "night")
  const { rise, set } = sunDay(Date.parse("2026-12-28T12:00+03:00"))
  assert.equal(sky(set + 10 * 60000), "dusk")
  assert.equal(sky(rise - 10 * 60000), "dawn")
})

test("a known full moon is lit, a known new moon is dark", () => {
  assert.ok(moon(Date.parse("2026-12-24T01:28Z")).lit > 0.97)
  assert.ok(moon(Date.parse("2026-08-12T17:37Z")).lit < 0.03)
})
