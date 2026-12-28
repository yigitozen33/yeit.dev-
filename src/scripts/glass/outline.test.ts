import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"

import { bolt, outline, STRIDE } from "./outline.ts"

const pieces = (d: string) => {
  const flat = outline(d)
  return Array.from({ length: flat.length / STRIDE }, (_, i) =>
    flat.slice(i * STRIDE, (i + 1) * STRIDE)
  )
}

test("a square: four pieces, normals pointing out, whichever way it is drawn", () => {
  for (const d of ["M0 0H2V2H0Z", "M0 0V2H2V0Z"]) {
    const square = pieces(d)
    assert.equal(square.length, 4)
    for (const [ax, ay, bx, by, nx, ny] of square) {
      assert.equal(Math.hypot(nx, ny), 1)
      const middle = [(ax + bx) / 2 - 1, (ay + by) / 2 - 1]
      assert.ok(middle[0] * nx + middle[1] * ny > 0.99)
    }
  }
})

test("a circle: normals follow the curve, not the straight pieces", () => {
  const k = 0.5522847
  const circle = pieces(
    `M1 0C1 ${k} ${k} 1 0 1C-${k} 1 -1 ${k} -1 0C-1 -${k} -${k} -1 0 -1C${k} -1 1 -${k} 1 0Z`
  )
  for (const [ax, ay, , , nx, ny] of circle)
    assert.ok(ax * nx + ay * ny > 0.9999, `${ax} ${ay} -> ${nx} ${ny}`)
})

const svg = readFileSync(
  new URL("../../assets/ikas.svg", import.meta.url),
  "utf8"
)

test("the logo: closed contours, normals leaving the ink on every edge", () => {
  const paths = [...svg.matchAll(/ d="([^"]+)"/g)].map(([, d]) => pieces(d))
  assert.equal(paths.length, 6)

  const all = paths.flat()
  const inked = (x: number, y: number) =>
    all.filter(
      ([ax, ay, bx, by]) =>
        ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax
    ).length %
      2 ===
    1
  for (const [ax, ay, bx, by, , , nx, ny] of all) {
    const [x, y] = [(ax + bx) / 2, (ay + by) / 2]
    if (Math.hypot(bx - ax, by - ay) < 0.5) continue
    assert.ok(inked(x - nx * 0.2, y - ny * 0.2), `inside at ${x} ${y}`)
    assert.ok(!inked(x + nx * 0.2, y + ny * 0.2), `outside at ${x} ${y}`)
  }
})

test("the bolt: centred, one unit high, y pointing up, not mirrored", () => {
  const { pieces, half } = bolt(svg)
  const at = (axis: number) => pieces.filter((_, i) => i % STRIDE === axis)
  for (const axis of [0, 1]) {
    assert.ok(Math.abs(Math.max(...at(axis)) - half[axis]) < 1e-5)
    assert.ok(Math.abs(Math.min(...at(axis)) + half[axis]) < 1e-5)
  }
  assert.equal(half[1], 0.5)
  // Upside down a bolt looks the same, but in a mirror its left corner would
  // be the higher one.
  const left = at(0).indexOf(Math.min(...at(0)))
  assert.ok(at(1)[left] < 0)
  assert.ok(at(4)[left] < -0.9, "its normal points left")
  const top = at(1).indexOf(Math.max(...at(1)))
  assert.ok(at(5)[top] > 0.9, "the normal at the top points up")
})
