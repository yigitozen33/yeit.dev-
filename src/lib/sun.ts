/*
  Where the sun is over Ankara, from the sunrise equation, and the moon's
  phase. Good to about a minute, which is all a 12px drawing needs.
*/

const LAT = 39.9334
const LON = 32.8597
const RAD = Math.PI / 180
const DAY = 86400000
const J2000 = 2451545

const toJulian = (ms: number) => ms / DAY + 2440587.5
const fromJulian = (julian: number) => (julian - 2440587.5) * DAY

/**
 * Sunrise and sunset for the day containing `at`. `altitude` is where the
 * sun's centre counts as crossing: -0.833° for the rim at the horizon,
 * -6° for the end of civil twilight.
 */
export function sunDay(at: number, altitude = -0.833) {
  const n = Math.round(toJulian(at) - J2000 + 0.0008)
  const meanNoon = n - LON / 360
  const anomaly = (357.5291 + 0.98560028 * meanNoon) % 360
  const center =
    1.9148 * Math.sin(anomaly * RAD) +
    0.02 * Math.sin(2 * anomaly * RAD) +
    0.0003 * Math.sin(3 * anomaly * RAD)
  const longitude = (anomaly + center + 180 + 102.9372) % 360
  const transit =
    J2000 +
    meanNoon +
    0.0053 * Math.sin(anomaly * RAD) -
    0.0069 * Math.sin(2 * longitude * RAD)
  const declination = Math.asin(
    Math.sin(longitude * RAD) * Math.sin(23.4397 * RAD)
  )
  const hourAngle = Math.acos(
    (Math.sin(altitude * RAD) - Math.sin(LAT * RAD) * Math.sin(declination)) /
      (Math.cos(LAT * RAD) * Math.cos(declination))
  )
  const half = hourAngle / (2 * Math.PI)
  return { rise: fromJulian(transit - half), set: fromJulian(transit + half) }
}

/** 0 at sunrise, 1 at sunset. */
export function dayProgress(at: number): number {
  const { rise, set } = sunDay(at)
  return Math.min(1, Math.max(0, (at - rise) / (set - rise)))
}

export function nextSunrise(at: number): number {
  const { rise } = sunDay(at)
  return at < rise ? rise : sunDay(at + DAY).rise
}

export type Sky = "day" | "dusk" | "dawn" | "night"

/** Day, night, or the civil twilight between them. */
export function sky(at: number): Sky {
  const sun = sunDay(at)
  if (at >= sun.rise && at <= sun.set) return "day"
  const civil = sunDay(at, -6)
  if (at > sun.set && at <= civil.set) return "dusk"
  if (at < sun.rise && at >= civil.rise) return "dawn"
  return "night"
}

/* Mean synodic month, counted from the new moon of 6 January 2000, 18:14 UTC. */
const SYNODIC = 29.530588853
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14)

/** `phase`: 0 new, 0.25 first quarter, 0.5 full. `lit`: share of the disc, 0–1. */
export function moon(at: number) {
  const phase = ((((at - NEW_MOON) / DAY / SYNODIC) % 1) + 1) % 1
  return {
    phase,
    lit: (1 - Math.cos(2 * Math.PI * phase)) / 2,
    waxing: phase < 0.5,
  }
}
