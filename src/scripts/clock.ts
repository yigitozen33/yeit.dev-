import type { Lang } from "@/lib/blog"
import {
  dayProgress,
  moon,
  nextSunrise,
  sky,
  sunDay,
  type Sky,
} from "@/lib/sun"

import { currentLang, onLanguageChange } from "./language"

/*
  The time in Turkey, and behind it a small card: what part of the day it
  is there (or which holiday), the sun or the moon, and how far that clock
  is from the reader's. Hover opens it on a mouse; a tap or Enter
  everywhere else.
*/

const ZONE = "Europe/Istanbul"
/** Turkey keeps UTC+3 all year. */
const OFFSET = 180
const MINUTE = 60000

const COPY = {
  tr: {
    night: "Türkiye’de gece.",
    morning: "Türkiye’de sabah.",
    work: "Türkiye’de mesai saati.",
    weekend: "Türkiye’de hafta sonu.",
    evening: "Türkiye’de akşam.",
    holiday: (name: string) => `Bugün ${name}.`,
    sunset: (time: string, wait: string) =>
      `Ankara’da gün batımı ${time}, ${wait} sonra.`,
    sunrise: (time: string, wait: string) =>
      `Ankara’da gün doğumu ${time}, ${wait} sonra.`,
    justSet: (time: string) => `Ankara’da güneş az önce battı: ${time}.`,
    moon: (percent: number, waxing: boolean) =>
      `Ay %${percent} aydınlık, ${waxing ? "büyüyor" : "küçülüyor"}.`,
    same: "Seninle aynı saatte.",
    ahead: (span: string) => `Senden ${span} ileride.`,
    behind: (span: string) => `Senden ${span} geride.`,
    hours: (n: number) => `${n} saat`,
    minutes: (n: number) => `${n} dakika`,
    holidays: {
      "01-01": "Yılbaşı",
      "04-23": "Ulusal Egemenlik ve Çocuk Bayramı",
      "05-01": "Emek ve Dayanışma Günü",
      "05-19": "Atatürk’ü Anma, Gençlik ve Spor Bayramı",
      "07-15": "Demokrasi ve Millî Birlik Günü",
      "08-30": "Zafer Bayramı",
      "10-29": "Cumhuriyet Bayramı",
    } as Record<string, string>,
  },
  en: {
    night: "Night in Türkiye.",
    morning: "Morning in Türkiye.",
    work: "Working hours in Türkiye.",
    weekend: "Weekend in Türkiye.",
    evening: "Evening in Türkiye.",
    holiday: (name: string) => `Today is ${name}.`,
    sunset: (time: string, wait: string) =>
      `Sunset in Ankara at ${time}, in ${wait}.`,
    sunrise: (time: string, wait: string) =>
      `Sunrise in Ankara at ${time}, in ${wait}.`,
    justSet: (time: string) => `The sun set in Ankara at ${time}.`,
    moon: (percent: number, waxing: boolean) =>
      `The moon is ${percent}% lit, ${waxing ? "waxing" : "waning"}.`,
    same: "Same time as you.",
    ahead: (span: string) => `${span} ahead of you.`,
    behind: (span: string) => `${span} behind you.`,
    hours: (n: number) => `${n} ${n === 1 ? "hour" : "hours"}`,
    minutes: (n: number) => `${n} ${n === 1 ? "minute" : "minutes"}`,
    holidays: {
      "01-01": "New Year’s Day",
      "04-23": "National Sovereignty and Children’s Day",
      "05-01": "Labour Day",
      "05-19": "Atatürk Commemoration, Youth and Sports Day",
      "07-15": "Democracy and National Unity Day",
      "08-30": "Victory Day",
      "10-29": "Republic Day",
    } as Record<string, string>,
  },
}

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONE,
  hour: "2-digit",
  minute: "2-digit",
})

const partsFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: ZONE,
  weekday: "short",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
})

function dayPart(hour: number, weekend: boolean) {
  if (hour < 7) return "night"
  if (hour < 9) return "morning"
  if (!weekend && hour < 18) return "work"
  if (weekend && hour < 19) return "weekend"
  return "evening"
}

function cardLines(now: number, state: Sky, lang: Lang): string[] {
  const copy = COPY[lang]
  const span = (ms: number) => {
    const total = Math.max(1, Math.round(ms / MINUTE))
    const hours = Math.floor(total / 60)
    const minutes = total % 60
    return [hours && copy.hours(hours), minutes && copy.minutes(minutes)]
      .filter(Boolean)
      .join(" ")
  }

  const parts = Object.fromEntries(
    partsFormat.formatToParts(now).map((part) => [part.type, part.value])
  )
  const part = dayPart(
    Number(parts.hour),
    parts.weekday === "Sat" || parts.weekday === "Sun"
  )
  const holiday = copy.holidays[`${parts.month}-${parts.day}`]
  const lines = [
    holiday && part !== "night" ? copy.holiday(holiday) : copy[part],
  ]

  const { set } = sunDay(now)
  if (state === "day")
    lines.push(copy.sunset(clock.format(set), span(set - now)))
  else if (state === "dusk") lines.push(copy.justSet(clock.format(set)))
  else {
    const rise = nextSunrise(now)
    lines.push(copy.sunrise(clock.format(rise), span(rise - now)))
  }
  if (state === "night") {
    const { lit, waxing } = moon(now)
    lines.push(copy.moon(Math.round(lit * 100), waxing))
  }

  const difference = OFFSET + new Date(now).getTimezoneOffset()
  const size = span(Math.abs(difference) * MINUTE)
  if (difference === 0) lines.push(copy.same)
  else lines.push(difference > 0 ? copy.ahead(size) : copy.behind(size))
  return lines
}

/** The lit part of a moon of radius r at (cx, cy), seen from the north. */
function moonPath(cx: number, cy: number, r: number, phase: number): string {
  const waxing = phase < 0.5
  const gibbous = phase > 0.25 && phase < 0.75
  const rx = (r * Math.abs(Math.cos(2 * Math.PI * phase))).toFixed(2)
  return `M${cx} ${cy - r}A${r} ${r} 0 0 ${waxing ? 1 : 0} ${cx} ${cy + r}A${rx} ${r} 0 0 ${waxing === gibbous ? 1 : 0} ${cx} ${cy - r}Z`
}

/** The sun on its arc, half under the horizon at twilight, or tonight's moon. */
function drawSky(now: number, state: Sky): string {
  if (state === "night")
    return `<circle data-moon cx="8" cy="5" r="3.6" /><path data-lit d="${moonPath(8, 5, 3.6, moon(now).phase)}" />`

  const angle = Math.PI * (1 - dayProgress(now))
  const x = { day: 8 + 6 * Math.cos(angle), dusk: 14, dawn: 2 }[state]
  const y = state === "day" ? 8.5 - 6 * Math.sin(angle) : 8.5
  return `<clipPath id="horizon"><path d="M-2 -2H18V8.5H-2Z" /></clipPath><path d="M0 8.5H16" /><path data-arc d="M2 8.5A6 6 0 0 1 14 8.5" /><circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="1.6"${state === "day" ? "" : ' clip-path="url(#horizon)"'} />`
}

const root = document.querySelector<HTMLElement>("[data-clock]")

if (root) {
  const button = root.querySelector("button")!
  const glyph = root.querySelector("svg")!
  const digits = root.querySelector("time")!
  const card = root.querySelector<HTMLElement>(".clock-card")!

  const render = () => {
    const now = Date.now()
    const state = sky(now)
    glyph.innerHTML = drawSky(now, state)
    card.replaceChildren(
      ...cardLines(now, state, currentLang()).map((text) => {
        const line = document.createElement("span")
        line.textContent = text
        return line
      })
    )
    // Each digit is its own box, so only the ones that changed roll in.
    ;[...clock.format(now)].forEach((char, index) => {
      const old = digits.children[index]
      if (old?.textContent === char) return
      const digit = document.createElement("span")
      digit.textContent = char
      if (old) old.replaceWith(digit)
      else digits.append(digit)
    })
    // Digit by digit it would be read out as "0, 9, colon, 5, 6".
    button.ariaLabel = `Türkiye ${clock.format(now)}`
    root.dataset.ready = ""
  }

  const tick = () => {
    render()
    setTimeout(tick, MINUTE - (Date.now() % MINUTE))
  }
  tick()
  onLanguageChange(render)

  let timer = 0
  const isOpen = () => button.ariaExpanded === "true"
  const open = (next: boolean, delay = 0) => {
    clearTimeout(timer)
    timer = window.setTimeout(() => (button.ariaExpanded = String(next)), delay)
  }

  button.addEventListener("click", () => open(!isOpen()))
  root.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") open(true, 150)
  })
  root.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") open(false, 200)
  })
  document.addEventListener("pointerdown", (event) => {
    if (isOpen() && !root.contains(event.target as Node)) open(false)
  })
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !isOpen()) return
    open(false)
    button.focus()
  })
}
