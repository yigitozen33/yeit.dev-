/*
  Paints the photos while the pointer is on their skill, from the spot where it
  came in, and dries them towards the spot where it left. Where there is no
  hover they are painted once, when they come into view. A pressed painting
  grows out of the pressed spot and goes back into it.
*/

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
    box.toggleAttribute("data-on", over || seen || !!focused || sheet.open)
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

  let picture: HTMLImageElement
  /** The pressed spot, and the frames the picture grows from and to. */
  let pressed: Point
  let small: Keyframe
  let large: Keyframe
  let motion: Animation | undefined
  let closing = false

  function open(button: HTMLButtonElement, event: MouseEvent) {
    const thumb = button.querySelector("img")!
    const tile = thumb.getBoundingClientRect()
    const ratio = thumb.naturalWidth / thumb.naturalHeight || 3 / 4
    pressed = event.detail
      ? { x: event.clientX, y: event.clientY }
      : middle(tile)

    picture = ready(button)
    picture.style.setProperty("--ratio", String(ratio))
    // The small one stands in until the large one is here.
    picture.style.backgroundImage = `url("${thumb.currentSrc}")`
    sheet.prepend(picture)
    closing = false
    sheet.showModal()

    // The whole picture where the tile, which crops it, shows it.
    const { left, top, width, height } = picture.getBoundingClientRect()
    const scale = Math.max(tile.width / width, tile.height / height)
    const centre = middle(tile)
    const u = (pressed.x - centre.x) / (width * scale) + 0.5
    const v = (pressed.y - centre.y) / (height * scale) + 0.5
    const x = pressed.x - left - u * width
    const y = pressed.y - top - v * height
    const spot = `${u * 100}% ${v * 100}%`
    const reach = Math.hypot(
      Math.max(u, 1 - u) * width,
      Math.max(v, 1 - v) * height
    )
    picture.style.transformOrigin = spot
    small = reduced.matches
      ? { opacity: 0 }
      : {
          transform: `translate(${x}px, ${y}px) scale(${scale})`,
          clipPath: `circle(0px at ${spot})`,
        }
    large = reduced.matches
      ? { opacity: 1 }
      : {
          transform: "translate(0px, 0px) scale(1)",
          clipPath: `circle(${reach}px at ${spot})`,
        }
    motion = picture.animate([small, large], {
      duration: reduced.matches ? 200 : 760,
      easing: "cubic-bezier(0.35, 0.2, 0, 1)",
    })
    sheet.dataset.on = ""
  }

  /** From wherever the picture is by now, so it can be closed half open. */
  function close() {
    if (closing) return
    closing = true
    const { transform, clipPath, opacity } = getComputedStyle(picture)
    const now = reduced.matches ? { opacity } : { transform, clipPath }
    const from = motion?.playState === "running" ? now : large
    motion?.cancel()
    motion = picture.animate([from, small], {
      duration: reduced.matches ? 150 : 460,
      easing: "cubic-bezier(0.3, 0.4, 0.1, 1)",
      fill: "forwards",
    })
    motion.onfinish = () => sheet.close()
    delete sheet.dataset.on
  }

  for (const button of paint.querySelectorAll("button")) {
    button.addEventListener("pointerenter", () => ready(button))
    button.addEventListener("focus", () => ready(button))
    button.addEventListener("click", (event) => open(button, event))
  }
  sheet.addEventListener("click", close)
  sheet.addEventListener("cancel", (event) => {
    event.preventDefault()
    close()
  })
  sheet.addEventListener("close", () => {
    motion?.cancel()
    delete sheet.dataset.on
    picture.remove()
    sync(pressed)
  })
}
