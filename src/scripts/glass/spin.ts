/*
  How the logo turns. Every motion is the same damped spring: the hand pulls
  on a stiff one, and once let go a slow one brings the glass back to face the
  reader, a full turn further on if it was thrown hard enough.
*/

/** Something that moves: where it is, and how fast it goes, per second. */
export interface Moving {
  at: number
  speed: number
}

interface Spring {
  /** Swings per second, in radians: higher is stiffer. */
  rate: number
  /** 1 stops without swinging past, less than that swings. */
  damping: number
}

/** Tight enough to feel held, loose enough to feel heavy. */
export const HAND: Spring = { rate: 26, damping: 1 }
export const FREE: Spring = { rate: 2.4, damping: 0.6 }

const FULL = Math.PI * 2

/** Small fixed steps, so 60 and 120 frames a second draw the same motion. */
const STEP = 1 / 480

export function pull(
  thing: Moving,
  to: number,
  { rate, damping }: Spring,
  seconds: number
) {
  const steps = Math.max(1, Math.round(seconds / STEP))
  const dt = seconds / steps
  for (let i = 0; i < steps; i++) {
    const push = rate * rate * (to - thing.at)
    thing.speed += (push - 2 * damping * rate * thing.speed) * dt
    thing.at += thing.speed * dt
  }
}

/**
 * Where a logo let go at this speed comes to rest: at `home`, or as many full
 * turns away from it as the throw is good for.
 */
export const landing = ({ at, speed }: Moving, home: number) =>
  home + FULL * Math.round((at + speed * 0.45 - home) / FULL)

/** Pulling past `limit` moves things less and less, and never past it. */
export const resist = (pulled: number, limit: number) =>
  limit * Math.tanh(pulled / limit)
