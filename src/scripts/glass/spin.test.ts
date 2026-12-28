import assert from "node:assert/strict"
import { test } from "node:test"

import { FREE, HAND, landing, type Moving, pull, resist } from "./spin.ts"

const HOME = -0.42
const FULL = Math.PI * 2

/** Lets go of a logo and reports where it is after every frame. */
const release = (start: Moving, seconds: number, fps = 60) => {
  const logo = { ...start }
  const to = landing(logo, HOME)
  return Array.from({ length: Math.round(seconds * fps) }, () => {
    pull(logo, to, FREE, 1 / fps)
    return logo.at
  })
}

test("a slow release swings back to the pose it came from", () => {
  const path = release({ at: 1.2, speed: 0 }, 4)
  assert.ok(Math.abs(path.at(-1)! - HOME) < 0.001)
  assert.ok(Math.min(...path) < HOME - 0.05, "it swings past once")
  assert.ok(Math.min(...path) > HOME - 0.35, "but only a little")
})

test("a throw carries it round, whichever way, and the logo faces front", () => {
  for (const way of [1, -1]) {
    const path = release({ at: HOME, speed: 14 * way }, 5)
    assert.ok(Math.abs(path.at(-1)! - HOME - FULL * way) < 0.001)
  }
  assert.equal(landing({ at: HOME, speed: 28 }, HOME), HOME + FULL * 2)
})

test("60 and 120 frames a second draw the same motion", () => {
  const start = { at: 0.4, speed: 9 }
  const [slow, fast] = [release(start, 2, 60), release(start, 2, 120)]
  slow.forEach((at, i) => assert.ok(Math.abs(at - fast[i * 2 + 1]) < 1e-9))
})

test("the hand is followed closely and without overshoot", () => {
  const logo = { at: 0, speed: 0 }
  for (let i = 0; i < 18; i++) {
    pull(logo, 1, HAND, 1 / 60)
    assert.ok(logo.at <= 1)
  }
  assert.ok(logo.at > 0.99, `after 300ms at ${logo.at}`)
})

test("pulling past the limit gives way less and less", () => {
  assert.ok(Math.abs(resist(0.02, 0.4) - 0.02) < 1e-3)
  assert.ok(resist(0.8, 0.4) > resist(0.4, 0.4))
  assert.ok(resist(5, 0.4) <= 0.4 && resist(-5, 0.4) >= -0.4)
})
