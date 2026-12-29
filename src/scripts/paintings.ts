/*
  Paints the photos while the pointer is on their skill, from the spot where it
  came in, and dries them towards the spot where it left. Where there is no
  hover they are painted once, when they come into view. A pressed painting
  grows out of the pressed spot and goes back into it.
*/

import { currentLang } from "./language"

interface Point {
  x: number
  y: number
}

const reduced = matchMedia("(prefers-reduced-motion: reduce)")
const hover = matchMedia("(hover: hover)")

const middle = ({ left, top, width, height }: DOMRect): Point => ({
  x: left + width / 2,
  y: top + height / 2,
})

for (const box of document.querySelectorAll<HTMLElement>("[data-paintings]")) {
  const skill = box.parentElement!
  const paint = box.querySelector<HTMLElement>("[data-paint]")!
  const sheet = box.querySelector<HTMLDialogElement>("[data-sheet]")!
  // Safari takes a closed dialog out of the top layer at once, and the last of
  // it would then show inside this box. At the end of the page it is over all.
  document.body.append(sheet)

  let over = false
  let seen = false

  function sync({ x, y }: Point) {
    // Half way, the edge keeps the centre that it started from.
    if (paint.getAnimations().length === 0) {
      const { left, top, width, height } = paint.getBoundingClientRect()
      const within = (at: number, size: number) =>
        `${Math.min(size, Math.max(0, at))}px`
      paint.style.setProperty("--x", within(x - left, width))
      paint.style.setProperty("--y", within(y - top, height))
      paint.style.setProperty(
        "--full",
        `${Math.ceil(Math.hypot(width, height))}px`
      )
    }
    const focused = paint.querySelector(":focus-visible")
    const out = !!sheet.querySelector("img")
    box.toggleAttribute("data-on", over || seen || !!focused || out)
  }

  skill.addEventListener(
    "pointerenter",
    ({ pointerType, clientX, clientY }) => {
      if (pointerType === "touch") return
      over = true
      sync({ x: clientX, y: clientY })
    }
  )
  skill.addEventListener("pointerleave", ({ clientX, clientY }) => {
    over = false
    sync({ x: clientX, y: clientY })
  })
  paint.addEventListener("focusin", ({ target }) =>
    sync(middle((target as Element).getBoundingClientRect()))
  )
  paint.addEventListener("focusout", ({ target }) => {
    const at = middle((target as Element).getBoundingClientRect())
    // The next painting has no focus yet.
    requestAnimationFrame(() => sync(at))
  })

  if (!hover.matches)
    new IntersectionObserver(
      ([{ isIntersecting }], observer) => {
        if (!isIntersecting) return
        observer.disconnect()
        seen = true
        sync(middle(paint.getBoundingClientRect()))
      },
      { threshold: 0.8 }
    ).observe(box)

  /**
    The large picture of a painting, decoded before it is pressed: decoding it
    takes longer than a frame, and would cost the growth its first ones.
  */
  const larges = new Map<HTMLButtonElement, HTMLImageElement>()
  function ready(button: HTMLButtonElement) {
    let image = larges.get(button)
    if (!image) {
      image = new Image()
      image.alt = ""
      image.src = button.dataset.full!
      larges.set(button, image)
    }
    // Every time, because the browser lets go of it after a while.
    image.decode().catch(() => {})
    return image
  }

  /** Where each painting was pressed, in fractions of its large picture. */
  const spots = new Map<HTMLButtonElement, Point>()
  /** The one that is open. Others may still be on their way back. */
  let shown: HTMLButtonElement | undefined

  /** The picture over its tile, which crops it, and by how much smaller. */
  function onTile(button: HTMLButtonElement, picture: HTMLImageElement) {
    const tile = button.getBoundingClientRect()
    const { offsetWidth: width, offsetHeight: height } = picture
    const scale = Math.max(tile.width / width, tile.height / height)
    return {
      centre: middle(tile),
      width: width * scale,
      height: height * scale,
    }
  }

  /** Out of its spot or back into it, from wherever the picture is by now. */
  function move(button: HTMLButtonElement, opening: boolean) {
    const picture = larges.get(button)!
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = picture
    const { centre, width, height } = onTile(button, picture)
    const { x: u, y: v } = spots.get(button)!
    const x = centre.x + (u - 0.5) * width - offsetLeft - u * offsetWidth
    const y = centre.y + (v - 0.5) * height - offsetTop - v * offsetHeight
    const spot = `${u * 100}% ${v * 100}%`
    const reach = Math.hypot(
      Math.max(u, 1 - u) * offsetWidth,
      Math.max(v, 1 - v) * offsetHeight
    )
    const small: Keyframe = reduced.matches
      ? { opacity: 0 }
      : {
          transform: `translate(${x}px, ${y}px) scale(${width / offsetWidth})`,
          clipPath: `circle(0px at ${spot})`,
        }
    const large: Keyframe = reduced.matches
      ? { opacity: 1 }
      : {
          transform: "translate(0px, 0px) scale(1)",
          clipPath: `circle(${reach}px at ${spot})`,
        }

    const [before] = picture.getAnimations()
    const { transform, clipPath, opacity } = getComputedStyle(picture)
    const now = reduced.matches ? { opacity } : { transform, clipPath }
    const from = before ? now : opening ? small : large
    before?.cancel()
    picture.style.transformOrigin = spot
    if (opening) {
      picture.animate([from, large], {
        duration: reduced.matches ? 200 : 760,
        easing: "cubic-bezier(0.35, 0.2, 0, 1)",
      })
      return
    }
    picture.animate([from, small], {
      duration: reduced.matches ? 150 : 460,
      easing: "cubic-bezier(0.3, 0.4, 0.1, 1)",
      fill: "forwards",
    }).onfinish = () => {
      // Pressed again just as it arrived.
      if (shown === button) return
      picture.remove()
      sync(centre)
    }
  }

  function open(button: HTMLButtonElement, event: MouseEvent) {
    leave()
    const picture = ready(button)
    const back = picture.isConnected
    if (!back) {
      const thumb = button.querySelector("img")!
      const ratio = thumb.naturalWidth / thumb.naturalHeight || 3 / 4
      picture.style.setProperty("--ratio", String(ratio))
      // The small one stands in until the large one is here.
      picture.style.backgroundImage = `url("${thumb.currentSrc}")`
      sheet.lastElementChild!.before(picture)
    }
    shown = button
    sheet.ariaLabel = button
      .querySelector(`[data-name] [lang="${currentLang()}"]`)!
      .textContent!.trim()
    sheet.showModal()
    // Caught on its way back, it keeps the spot that it grew from.
    if (!back) {
      const { centre, width, height } = onTile(button, picture)
      const { x, y } = event.detail
        ? { x: event.clientX, y: event.clientY }
        : centre
      spots.set(button, {
        x: (x - centre.x) / width + 0.5,
        y: (y - centre.y) / height + 0.5,
      })
    }
    move(button, true)
  }

  /** The page is free again at once; the picture only shows where it went. */
  function leave() {
    if (!shown) return
    const button = shown
    shown = undefined
    move(button, false)
  }

  for (const button of paint.querySelectorAll("button")) {
    button.addEventListener("pointerenter", () => ready(button))
    button.addEventListener("focus", () => ready(button))
    button.addEventListener("click", (event) => open(button, event))
  }
  sheet.addEventListener("click", () => sheet.close())
  sheet.addEventListener("close", () => {
    if (!sheet.open) leave()
  })
}
