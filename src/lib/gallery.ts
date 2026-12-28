/*
  How the theme gallery moves, measured on rauno.me. The row travels one pixel
  for each pixel scrolled. While you scroll away from the card it rests on it
  steps back, faster the further you are, and it stays back until the start of
  the row or until a card is opened.
*/

/** Overdamped, so it never overshoots: 90% there in 0.2s, 99% in 0.35s. */
const SLOW = 13.8
const FAST = 36.2

/**
  How far below its zoom of the moment the row aims while the page scrolls,
  for each pixel away from the card.
*/
const RETREAT = 1 / 6000

export type Spring = [value: number, speed: number]

/**
  Exact for any `dt`, so a 120Hz screen moves the same as a 60Hz one. It stops
  once it is within `close`, which should be too little to see.
*/
export function spring(
  [value, speed]: Spring,
  target: number,
  dt: number,
  close = 0.001
): Spring {
  const gap = value - target
  if (Math.abs(gap) < close && Math.abs(speed) < close * FAST)
    return [target, 0]
  const slow = (speed + FAST * gap) / (FAST - SLOW)
  const a = slow * Math.exp(-SLOW * dt)
  const b = (gap - slow) * Math.exp(-FAST * dt)
  return [target + a + b, -SLOW * a - FAST * b]
}

export interface Shape {
  /** A card's width while travelling, and the distance to the next one. */
  card: number
  pitch: number
  count: number
  /** How much larger a card is when the row rests on it. */
  rest: number
}

export interface Row {
  /** How far the page is scrolled since the stage pinned. */
  y: number
  /** The card the row is zoomed on. It stays put while the row zooms. */
  on: number
  /** The zoom the row is heading for. */
  aim: number
  zoom: Spring
  /** What is left of the way from the last card zoomed on to this one. */
  drift: Spring
}

/** Nothing moving: forward at the start of the row, stepped back after it. */
export function settled(y: number, { rest }: Shape): Row {
  const zoom = y <= 0 ? rest : 1
  return { y, on: 0, aim: zoom, zoom: [zoom, 0], drift: [0, 0] }
}

/** The row `dt` seconds later, with the page now at `y`. */
export function step(
  row: Row,
  y: number,
  dt: number,
  { pitch, rest }: Shape,
  open: number | null = null
): Row {
  const [zoom, speed] = row.zoom
  const on = open ?? (y <= 0 ? 0 : row.on)
  let aim = row.aim
  if (open !== null || y <= 0) aim = rest
  else if (y !== row.y) {
    const back = zoom - RETREAT * Math.abs(y - on * pitch)
    aim = Math.max(1, Math.min(aim, back))
  }

  const [drift, drifting] = row.drift
  const change = (row.on - on) * pitch
  return {
    y,
    on,
    aim,
    // A new aim counts from the next frame, as on rauno.me.
    zoom: spring(row.zoom, open === null ? row.aim : rest, dt),
    drift: spring(
      [drift + change * (1 - zoom), drifting - change * speed],
      0,
      dt,
      0.5
    ),
  }
}

/** The row's left edge, from where it is when the first card is centred. */
export function left(
  { y, on, zoom: [zoom], drift: [drift] }: Row,
  { card, pitch, count }: Shape
): number {
  const travelled = Math.min((count - 1) * pitch, Math.max(0, y))
  return (on * pitch + card / 2) * (1 - zoom) + drift - travelled
}
