import assert from "node:assert/strict"
import { test } from "node:test"

import {
  left,
  settled,
  spring,
  step,
  type Row,
  type Spring,
} from "./gallery.ts"

// The page at 1440x900: 720px cards, 24px apart, 1.47 times larger at rest.
const shape = { card: 720, pitch: 744, count: 8, rest: 1.4706 }
const FRAME = 1 / 60

const near = (actual: number, expected: number, slack: number) =>
  assert.ok(Math.abs(actual - expected) < slack, `${actual}, not ${expected}`)

/** Scrolls to each position in turn, a frame apart. */
const scroll = (row: Row, positions: number[], open: number | null = null) =>
  positions.reduce((row, y) => step(row, y, FRAME, shape, open), row)

const still = (y: number, frames = 60) => Array<number>(frames).fill(y)
const ramp = (from: number, to: number, frames: number) =>
  Array.from({ length: frames }, (_, i) => from + ((to - from) * i) / frames)

/** Where a card's centre is on screen, from the centre of the stage. */
const centre = (row: Row, card: number) =>
  left(row, shape) +
  (card * shape.pitch + shape.card / 2) * row.zoom[0] -
  shape.card / 2

test("once it has stepped back, the row moves a pixel per pixel scrolled", () => {
  const row = scroll(settled(0, shape), [...ramp(0, 1488, 40), ...still(1488)])
  near(row.zoom[0], 1, 0.001)
  near(centre(row, 2), 0, 0.5)
  near(centre(scroll(row, [1588]), 2), -100, 0.5)
})

test("stops at both ends while the page scrolls on", () => {
  const end = 7 * 744
  const row = scroll(settled(0, shape), [...ramp(0, end, 60), ...still(end)])
  near(centre(row, 7), 0, 0.5)
  near(centre(scroll(row, [end + 500]), 7), 0, 0.5)
  near(centre(scroll(settled(0, shape), [-500]), 0), 0, 0.5)
})

test("a nudge hardly zooms, a scroll steps all the way back and stays there", () => {
  const nudged = scroll(settled(0, shape), [...ramp(0, 60, 8), ...still(60)])
  assert.ok(nudged.zoom[0] > 1.4)
  const gone = scroll(nudged, [...ramp(60, 1400, 60), ...still(1400)])
  near(gone.zoom[0], 1, 0.001)
  const almostBack = scroll(gone, [...ramp(1400, 20, 60), ...still(20)])
  near(almostBack.zoom[0], 1, 0.001)
  near(scroll(almostBack, still(0)).zoom[0], shape.rest, 0.001)
})

test("a gentle flick steps back only part of the way, as on rauno.me", () => {
  // 290px of wheel over 50 frames. Its row went from 0.882 to 0.726.
  let y = 0
  const flick = Array.from({ length: 50 }, (_, i) => {
    const ease = Math.min(1, (i + 1) / 5) * Math.exp(-Math.max(0, i - 9) / 14)
    return (y += Math.max(1, Math.round(14 * ease)))
  })
  const row = scroll(settled(0, shape), [...flick, ...still(y)])
  near(row.zoom[0] * 0.6, 0.726, 0.01)
})

test("the card being opened stays centred while the row zooms around it", () => {
  let row = scroll(settled(0, shape), [...ramp(0, 2232, 60), ...still(2232)])
  for (let i = 0; i < 40; i++) {
    row = step(row, 2232, FRAME, shape, 3)
    near(centre(row, 3), 0, 0.01)
  }
  near(row.zoom[0], shape.rest, 0.001)
})

test("a card closed on purpose steps back, even if you scroll on at once", () => {
  const opened = scroll(settled(2232, shape), still(2232), 3)
  near(opened.zoom[0], shape.rest, 0.001)
  const closed = scroll({ ...opened, aim: 1 }, ramp(2232, 2262, 30))
  near(closed.zoom[0], 1, 0.01)
})

test("opening the next card slides over without a jump, and then stops", () => {
  // Zoomed on the first card, and told to step back just before.
  let row: Row = { ...settled(0, shape), aim: 1 }
  let last = centre(row, 1)
  // Half a second, because the shop only starts loading after it.
  for (let i = 0; i < 32; i++) {
    row = step(row, 744, FRAME, shape, 1)
    // The page got there at once, the row's own share of the way is sprung.
    if (i > 0) assert.ok(Math.abs(centre(row, 1) - last) < 120)
    near(row.zoom[0], shape.rest, 0.001)
    last = centre(row, 1)
  }
  assert.equal(last, 0)
  assert.deepEqual(
    [row.zoom, row.drift],
    [
      [shape.rest, 0],
      [0, 0],
    ]
  )
})

test("springs as rauno.me does", () => {
  // Scale of its row in the frames after returning to the top.
  const measured = { 50: 0.682, 100: 0.7723, 150: 0.8256, 200: 0.8537 }
  for (const [ms, scale] of Object.entries(measured))
    near(spring([0.6, 0], 0.88235, Number(ms) / 1000)[0], scale, 0.004)
})

test("the frame rate does not change where the spring is", () => {
  let sixty: Spring = [0, 0]
  let oneTwenty: Spring = [0, 0]
  for (let i = 0; i < 10; i++) {
    sixty = spring(sixty, 1, FRAME)
    oneTwenty = spring(spring(oneTwenty, 1, FRAME / 2), 1, FRAME / 2)
  }
  near(sixty[0], oneTwenty[0], 1e-9)
})
