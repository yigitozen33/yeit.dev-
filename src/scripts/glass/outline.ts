/*
  The logo the way the shader reads it: each contour cut into short straight
  pieces that also carry the true curve's outward normal at both ends, so a
  few hundred pieces bend light as one smooth edge.
*/

/** Numbers per piece: both ends (x y x y), then the normal at each (x y x y). */
export const STRIDE = 8

/** Curves are cut so that no piece turns more than this, in radians. */
const TURN = 0.15

/** Stacked, the space between bolt and word, in heights of the logo. */
const GAP = 0.12

/**
 * Reads SVG path data that sticks to absolute M, H, V, L, C and Z, as the logo
 * does. Coordinates stay in the SVG's own units, with y pointing down.
 */
export function outline(d: string): number[] {
  const pieces: number[] = []
  let [x, y, startX, startY] = [0, 0, 0, 0]
  // Twice the signed area of the first contour: which side of it is outside.
  let area = 0
  let contours = 0

  // Tangents come first and are turned into normals once the area is known.
  const add = (toX: number, toY: number, ...tangents: number[]) => {
    if (toX === x && toY === y) return
    pieces.push(x, y, toX, toY, ...tangents)
    if (contours === 1) area += x * toY - toX * y
    ;[x, y] = [toX, toY]
  }
  const line = (toX: number, toY: number) =>
    add(toX, toY, toX - x, toY - y, toX - x, toY - y)

  const curve = (n: number[]) => {
    const [x0, y0] = [x, y]
    const at = (t: number, a: number, b: number, c: number, e: number) =>
      (1 - t) ** 3 * a +
      3 * (1 - t) ** 2 * t * b +
      3 * (1 - t) * t ** 2 * c +
      t ** 3 * e
    const slope = (t: number, a: number, b: number, c: number, e: number) =>
      (1 - t) ** 2 * (b - a) + 2 * (1 - t) * t * (c - b) + t ** 2 * (e - c)
    const tangent = (t: number) => {
      // A handle that sits on its end point has no direction right there.
      const safe = Math.min(1 - 1e-3, Math.max(1e-3, t))
      return [
        slope(safe, x0, n[0], n[2], n[4]),
        slope(safe, y0, n[1], n[3], n[5]),
      ]
    }
    const heading = (t: number) => {
      const [dx, dy] = tangent(t)
      return Math.atan2(dy, dx)
    }
    let turn = 0
    for (let i = 0; i < 4; i++) {
      const step = heading((i + 1) / 4) - heading(i / 4)
      turn += Math.abs(Math.atan2(Math.sin(step), Math.cos(step)))
    }
    const cuts = Math.max(1, Math.ceil(turn / TURN))
    for (let i = 1; i <= cuts; i++)
      add(
        at(i / cuts, x0, n[0], n[2], n[4]),
        at(i / cuts, y0, n[1], n[3], n[5]),
        ...tangent((i - 1) / cuts),
        ...tangent(i / cuts)
      )
  }

  for (const [, command, rest] of d.matchAll(/([MHVLCZ])([^A-Z]*)/g)) {
    const n = (rest.match(/-?[\d.]+/g) ?? []).map(Number)
    if (command === "M") {
      contours++
      ;[x, y] = [startX, startY] = n
    } else if (command === "H") line(n[0], y)
    else if (command === "V") line(x, n[0])
    else if (command === "L") line(n[0], n[1])
    else if (command === "C") curve(n)
    else line(startX, startY)
  }

  // A hole runs the other way round, so one side serves every contour.
  const side = Math.sign(area)
  for (let i = 4; i < pieces.length; i += STRIDE)
    for (const at of [i, i + 2]) {
      const [tx, ty] = [pieces[at], pieces[at + 1]]
      const length = Math.hypot(tx, ty) * side
      pieces[at] = ty / length
      pieces[at + 1] = -tx / length
    }
  return pieces
}

const bounds = (pieces: number[]) => {
  const xs = pieces.filter((_, i) => i % STRIDE === 0)
  const ys = pieces.filter((_, i) => i % STRIDE === 1)
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}

const move = (pieces: number[], x: number, y: number) =>
  pieces.map((n, i) => [n + x, n + y, n + x, n + y, n, n, n, n][i % STRIDE])

/**
 * The logo in the shader's space: centred, y up, one unit for the height of
 * the SVG. `stacked` sets the bolt above the word, which fills a phone better
 * than one long line; every shape keeps its size and form.
 */
export function lockup(svg: string, stacked: boolean) {
  const [bolt, ...letters] = [...svg.matchAll(/ d="([^"]+)"/g)].map(([, d]) =>
    outline(d)
  )
  const unit = Number(/viewBox="0 0 \S+ (\S+)"/.exec(svg)![1])
  const word = letters.flat()
  let all = [...bolt, ...word]
  if (stacked) {
    const [left, , right, bottom] = bounds(bolt)
    const [start, top, end] = bounds(word)
    const x = (start + end - left - right) / 2
    all = [...move(bolt, x, top - bottom - unit * GAP), ...word]
  }
  const [left, top, right, bottom] = bounds(all)
  const centred = move(all, -(left + right) / 2, -(top + bottom) / 2)
  return {
    pieces: Float32Array.from(centred, (n, i) => {
      const size = i % STRIDE < 4 ? unit : 1
      return (i % 2 ? -n : n) / size
    }),
    half: [(right - left) / 2 / unit, (bottom - top) / 2 / unit] as const,
  }
}
