import svg from "@/assets/ikas.svg?raw"

import { createGlass } from "./glass"
import { bolt } from "./outline"
import { FREE, HAND, landing, pull, resist } from "./spin"

/*
  The glass bolt on the page: what it sees behind it, how it answers the hand,
  the pointer and the scroll, and when it draws. Loaded by hero.ts, three.js in
  tow. The clouds need none of this: glass-hero.css moves them.
*/

/** The pose at rest: turned enough to show its thickness, easy to read. */
const YAW = -0.42
const PITCH = 0.15

/** Speeds in radians a second: a throw goes round once, a nudge swings back. */
const THROW = 14
const NUDGE = 5

/** Through the pinned scene it turns to its other side, seen from below. */
const TURN = 1.7
const SINK = -0.7
/** The scroll is followed a little late, in seconds, as if through thick air. */
const LAG = 0.12

/** What one frame may take, in milliseconds, and the most rays it may send. */
const BUDGET = 10
const RAYS = 7e6

let opened = false

/**
 * Glass shows what is behind it, so it is given a small painting of that.
 * Returns how far the sky has cleared, from 0 to 1.
 */
function paint(page: CanvasRenderingContext2D, canvas: Element, hero: Element) {
  const area = canvas.getBoundingClientRect()
  const scene = hero.querySelector(".glass-scene")!.getBoundingClientRect()
  const style = getComputedStyle(hero)
  const color = (name: string) => style.getPropertyValue(name)
  page.resetTransform()
  page.scale(page.canvas.width / area.width, page.canvas.height / area.height)
  page.translate(-area.left, -area.top)
  const sky = page.createLinearGradient(0, scene.top, 0, scene.bottom)
  sky.addColorStop(0, color("--high"))
  sky.addColorStop(0.42, color("--sky"))
  sky.addColorStop(0.92, color("--low"))
  page.fillStyle = sky
  page.fillRect(area.left, area.top, area.width, area.height)
  for (const cloud of hero.querySelectorAll<HTMLImageElement>(
    ".glass-behind img"
  )) {
    const { left, top, width, height } = cloud.getBoundingClientRect()
    page.globalAlpha = +getComputedStyle(cloud).opacity
    if (cloud.naturalWidth) page.drawImage(cloud, left, top, width, height)
  }
  const cleared = +getComputedStyle(hero.querySelector(".glass-veil")!).opacity
  page.globalAlpha = cleared
  page.fillStyle = color("--background")
  page.fillRect(area.left, area.top, area.width, area.height)
  page.globalAlpha = 1
  return cleared
}

/** How long a frame takes to come out, or forever if the canvas stays empty. */
function time(canvas: HTMLCanvasElement, draw: () => void) {
  const probe = document.createElement("canvas").getContext("2d")!
  const start = performance.now()
  draw()
  probe.drawImage(canvas, 0, 0, 300, 150)
  const drawn = probe.getImageData(0, 0, 300, 150).data.some(Boolean)
  return drawn ? performance.now() - start : Infinity
}

export async function stage(
  hero: HTMLElement,
  api: "webgpu" | "webgl",
  calm: boolean,
  life: AbortController
) {
  const { signal } = life
  const button = hero.querySelector("button")!
  const scene = hero.querySelector<HTMLElement>(".glass-scene")!
  const glass = await createGlass(api, bolt(svg), 0.8)
  if (signal.aborted) return glass.dispose()
  const { canvas } = glass
  canvas.ariaHidden = "true"
  button.before(canvas)
  glass.onLost(() => life.abort())
  signal.addEventListener("abort", () => {
    delete hero.dataset.live
    button.hidden = true
    canvas.remove()
    void glass.dispose()
  })

  const yaw = { at: YAW, speed: 0 }
  const pitch = { at: PITCH, speed: 0 }
  const lampX = { at: 0, speed: 0 }
  const lampY = { at: 0, speed: 0 }
  /** The front it rests at: full turns add up here. */
  let home = YAW
  /** Where the pointer is on the page, from -1 to 1. */
  let look = { x: 0, y: 0 }
  /** Where the hand wants it, while there is one. */
  let held: { yaw: number; pitch: number } | undefined
  /** How far through the pinned scene the page is, and the bolt behind it. */
  let through = 0
  let turned = 0
  let cleared = 0

  const progress = () => {
    const pin = hero.offsetHeight - scene.offsetHeight
    return pin > 0 ? Math.min(Math.max(scrollY / pin, 0), 1) : 0
  }

  // The scroll adds to what the hand and the pointer do, so they never fight.
  const draw = () =>
    glass.draw(
      yaw.at + turned * TURN,
      pitch.at + turned * SINK,
      lampX.at,
      lampY.at,
      cleared
    )

  const lookBehind = () => {
    cleared = paint(glass.page, canvas, hero)
    glass.seen()
  }

  let rays = RAYS
  const fit = () => {
    const sent = glass.resize(canvas.clientWidth, canvas.clientHeight, rays)
    through = turned = progress()
    lookBehind()
    draw()
    return sent
  }

  // Out of sight at first: a slower GPU gets fewer rays, and one that can't
  // send even one for every pixel leaves the stage to the still.
  const sent = fit()
  const cost = Math.min(...[1, 2, 3].map(() => time(canvas, draw)))
  rays = Math.min(rays, (sent * BUDGET) / cost)
  if (rays < canvas.clientWidth * canvas.clientHeight) return life.abort()
  const size = new ResizeObserver(fit)
  size.observe(canvas)
  signal.addEventListener("abort", () => size.disconnect())
  hero.dataset.live = ""
  button.hidden = false

  /** Reduced motion: no swinging back, it fades out and in again, at rest. */
  let fade: Animation | undefined
  const settle = () => {
    fade = canvas.animate({ opacity: 0 }, { duration: 200, delay: 900 })
    fade.onfinish = () => {
      yaw.at = YAW
      pitch.at = PITCH
      draw()
      canvas.animate({ opacity: [0, 1] }, 200)
    }
  }

  const push = (speed: number) => {
    if (calm) {
      const { opacity } = getComputedStyle(canvas)
      fade?.cancel()
      canvas.animate({ opacity: [opacity, "1"] }, 200)
      yaw.at += Math.sign(speed) * 0.4
      draw()
      settle()
    } else {
      yaw.speed = speed
      home = landing(yaw, YAW)
    }
  }

  /** Listens for as long as the glass is up. */
  const on = <Type extends keyof HTMLElementEventMap>(
    target: EventTarget,
    type: Type,
    callback: (event: HTMLElementEventMap[Type]) => void
  ) => target.addEventListener(type, callback as EventListener, { signal })

  // The hand. A touch that moves up or down scrolls the page instead (see
  // touch-action in glass-hero.css), and ends here as a lost capture.
  let grip = { x: 0, y: 0, yaw: 0, pitch: 0 }
  let dragged = false
  on(button, "pointerdown", (event) => {
    if (held || event.button || event.ctrlKey) return
    fade?.cancel()
    button.setPointerCapture(event.pointerId)
    held = { yaw: yaw.at, pitch: pitch.at }
    grip = { x: event.clientX, y: event.clientY, ...held }
    dragged = false
  })
  on(button, "pointermove", ({ clientX, clientY }) => {
    if (!held) return
    const [x, y] = [clientX - grip.x, clientY - grip.y]
    const turn = 4 / canvas.clientWidth
    held.yaw = grip.yaw + x * turn
    held.pitch = PITCH + resist(grip.pitch - PITCH + y * turn, 0.35)
    dragged ||= Math.hypot(x, y) > 6
    if (!calm) return
    yaw.at = held.yaw
    pitch.at = held.pitch
    draw()
  })
  // A swipe that turned out to scroll the page was never meant for the bolt.
  on(button, "pointercancel", () => {
    dragged = false
    if (!calm) return
    yaw.at = YAW
    pitch.at = PITCH
    draw()
  })
  on(button, "lostpointercapture", () => {
    held = undefined
    home = landing(yaw, YAW)
    if (calm && dragged) settle()
  })

  // A tap throws the side it lands on. Enter and Space (detail 0) have none.
  on(button, "click", ({ detail, offsetX }) => {
    if (dragged && detail) return
    push(detail && offsetX < button.clientWidth / 2 ? -THROW : THROW)
  })
  on(button, "keydown", ({ key }) => {
    if (key === "ArrowLeft") push(-NUDGE)
    if (key === "ArrowRight") push(NUDGE)
  })
  // Pinned, it counts as in view even with the paper over it, so whoever comes
  // back to it with Shift+Tab is taken up to where it can be seen.
  on(button, "focus", ({ relatedTarget }) => {
    if (relatedTarget && button.matches(":focus-visible") && progress() > 0.5)
      hero.scrollIntoView()
  })

  if (calm) return

  on(document.body, "pointermove", ({ pointerType, clientX, clientY }) => {
    if (pointerType === "touch") return
    look = {
      x: (clientX / innerWidth) * 2 - 1,
      y: (clientY / innerHeight) * 2 - 1,
    }
  })
  on(document.documentElement, "pointerleave", () => {
    look = { x: 0, y: 0 }
  })

  let last = 0
  let clock = 0
  let request = 0
  const step = (now: number) => {
    request = requestAnimationFrame(step)
    const reached = progress()
    if (reached !== through) {
      through = reached
      lookBehind()
    }
    // Drifting by itself it moves so slowly that 30 frames a second are plenty.
    const speeds = [yaw, pitch, lampX, lampY].map(({ speed }) => speed)
    const resting =
      !held &&
      Math.hypot(...speeds) < 0.06 &&
      Math.abs(through - turned) < 0.0005
    if (resting && now - last < 30) return
    const seconds = Math.min(Math.max(now - last, 0), 50) / 1000
    last = now
    clock += seconds
    const to = held ?? {
      yaw: home + look.x * 0.2 + Math.sin(clock * 0.5) * 0.06,
      pitch: PITCH + look.y * 0.1 + Math.sin(clock * 0.37) * 0.03,
    }
    const spring = held ? HAND : FREE
    pull(yaw, to.yaw, spring, seconds)
    pull(pitch, to.pitch, spring, seconds)
    pull(lampX, look.x, FREE, seconds)
    pull(lampY, -look.y, FREE, seconds)
    turned += (through - turned) * (1 - Math.exp(-seconds / LAG))
    draw()
  }

  // Out of sight it stops, and pinned that is once the paper has closed over
  // it. In a hidden tab the browser stops it by itself.
  const pinned = hero.offsetHeight > scene.offsetHeight
  const sight = new IntersectionObserver(
    (entries) => {
      cancelAnimationFrame(request)
      if (!entries.at(-1)!.isIntersecting) return
      last = performance.now()
      request = requestAnimationFrame(step)
    },
    { rootMargin: pinned ? "-115% 0px 200% 0px" : "0px" }
  )
  sight.observe(hero)
  signal.addEventListener("abort", () => {
    sight.disconnect()
    cancelAnimationFrame(request)
  })

  // On the first visit it turns round once, to show that it can.
  if (!opened && !("seen" in document.documentElement.dataset))
    setTimeout(() => (home += Math.PI * 2), 500)
  opened = true
}
