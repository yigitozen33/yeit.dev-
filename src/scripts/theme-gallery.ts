import { left, settled, step, type Row, type Shape } from "@/lib/gallery"

import { currentLang } from "./language"

/*
  The theme gallery. While the stage is pinned, the page's own scroll moves
  the row; the only wheel taken is a sideways one, which the page has no use
  for. A card is a still until it is opened, because a shop from another
  origin keeps every wheel event over it. Opening brings the card to the
  centre and loads the shop under its still. Closing it, Escape, or scrolling
  the page outside it lets go.
*/

/** The shop is laid out this wide and scaled down to the card. */
const SHOP = 1320
/** Scrolling this far away from an open card closes it. */
const LET_GO = 80
/** How long a shop takes to fade away (theme-gallery.css). */
const FADE = 120

const root = document.querySelector<HTMLElement>("[data-themes]")

if (root) {
  const find = <T extends HTMLElement>(name: string) =>
    root.querySelector<T>(`[data-${name}]`)!
  const track = find("track")
  const stage = find("stage")
  const row = find("row")
  const map = find("map")
  const view = find("view")
  const status = find("status")
  const sheet = find<HTMLDialogElement>("sheet")
  const bar = find<HTMLTemplateElement>("bar").content.firstElementChild!
  const leave = bar.querySelector("button")!
  const cards = [...row.children] as HTMLElement[]
  const links = cards.map((card) => card.querySelector("a")!)

  /** Null while the row is a plain scroller. */
  let shape: Shape | null = null
  let state: Row
  let open: {
    index: number
    host: HTMLElement
    shop: HTMLIFrameElement
    /** The closest the page has been to the card since it was opened. */
    nearest: number
  } | null = null

  const scrolled = () => -track.getBoundingClientRect().top

  function measure() {
    const pinned = getComputedStyle(stage).position === "sticky"
    if (pinned !== !!shape) close()
    if (!pinned) {
      shape = null
      row.removeAttribute("style")
      return
    }
    const card = cards[0].offsetWidth
    shape = {
      card,
      pitch: (track.offsetHeight - stage.offsetHeight) / (cards.length - 1),
      count: cards.length,
      rest: cards[0].firstElementChild!.clientWidth / card,
    }
    state ??= settled(scrolled(), shape)
    place = ""
    row.style.setProperty("--shrink", String(card / SHOP))
  }

  let frame = 0
  let then = 0
  /** Where the row was last put. */
  let place = ""
  function move(now: number) {
    frame = 0
    if (!shape) return
    const y = scrolled()
    if (open) {
      const away = Math.abs(y - open.index * shape.pitch)
      open.nearest = Math.min(open.nearest, away)
      if (away - open.nearest > LET_GO) close()
    }

    const dt = Math.min((now - then) / 1000, 1 / 30)
    then = now
    // The row waits for a closed shop to fade out: every frame of a zoom would
    // wait for a live one to draw itself at the new size.
    const fading = !open && row.querySelector("iframe")
    state = step(state, y, dt, shape, fading ? state.on : open?.index)
    const x = left(state, shape)
    const zoom = state.zoom[0]

    // On its own layer only while it moves: Chrome keeps a layer at the size
    // it was first drawn, and a row that has come forward would stay soft.
    const last = place
    place = `translateX(${x}px) scale(${zoom})`
    const moving = place !== last || zoom !== state.aim || state.drift[0] !== 0
    row.style.transform = moving ? `translateZ(0) ${place}` : place
    if (!moving) {
      // Only now: a shop that loads inside the zoom costs it frames.
      if (open && !open.shop.isConnected)
        open.host.lastElementChild!.append(open.shop)
      return
    }
    wake()

    row.style.setProperty("--unzoom", String(1 / zoom))
    const scale = map.clientWidth / (shape.pitch * shape.count) / zoom
    const width = stage.clientWidth * scale
    view.style.width = `${width}px`
    view.style.height = `${stage.clientHeight * scale}px`
    view.style.translate = `${(shape.card / 2 - x) * scale - width / 2}px -50%`
  }
  function wake() {
    frame ||= requestAnimationFrame(move)
  }

  function glide(index: number, behavior: ScrollBehavior = "smooth") {
    // One short hop would not step the row back far enough to centre the card.
    if (index > 0) state.aim = 1
    scrollBy({ top: index * shape!.pitch - scrolled(), behavior })
  }

  function say(tr: string, en: string) {
    status.textContent = currentLang() === "en" ? en : tr
  }

  function show(index: number) {
    close()
    const card = cards[index]
    const { name, store } = card.dataset as Record<string, string>
    const demo = links[index].href
    for (const to of bar.querySelectorAll("a"))
      to.href = to.dataset.to === "store" ? store : demo

    const shop = document.createElement("iframe")
    shop.title = name
    shop.sandbox.add("allow-scripts", "allow-same-origin", "allow-forms")
    shop.src = demo
    shop.addEventListener(
      "load",
      () => {
        if (open?.shop !== shop) return
        host.dataset.live = ""
        say(`${name} açıldı.`, `${name} is open.`)
      },
      { once: true }
    )

    const host = shape ? card : sheet
    let head = card.querySelector(".theme-head")!
    if (shape) {
      glide(index)
      wake()
    } else {
      head = head.cloneNode(true) as Element
      sheet.replaceChildren(head, shop)
      sheet.showModal()
    }
    head.append(bar)
    host.dataset.open = ""
    links[index].inert = true
    leave.focus({ preventScroll: true })
    open = { index, host, shop, nearest: Infinity }
    say(`${name} açılıyor.`, `Opening ${name}.`)
  }

  function close() {
    if (!open) return
    const { index, host, shop } = open
    open = null
    delete host.dataset.open
    delete host.dataset.live
    links[index].inert = false
    sheet.close()
    status.textContent = ""
    const wait = shop.isConnected ? FADE : 0
    setTimeout(() => {
      shop.remove()
      if (shape && !open) state.aim = 1
      wake()
    }, wait)
  }

  /** Closed on purpose, not by scrolling away, so focus goes back too. */
  function dismiss() {
    if (!open) return
    const link = links[open.index]
    close()
    link.focus({ preventScroll: true })
  }

  links.forEach((link, index) => {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return
      event.preventDefault()
      show(index)
    })
  })

  /** The card focus is in, or was in when the window lost it. */
  let focused = -1
  document.addEventListener("focusin", ({ target }) => {
    const index = cards.findIndex((card) => card.contains(target as Node))
    // Focus also comes back to a card: from its own shop, and with the window.
    if (index === focused) return
    focused = index
    if (shape && index >= 0 && (target as Element).matches(":focus-visible"))
      glide(index)
  })

  leave.addEventListener("click", dismiss)
  sheet.addEventListener("close", dismiss)
  stage.addEventListener("click", ({ target }) => {
    if (target === stage || target === row) dismiss()
  })
  document.addEventListener("keydown", ({ key }) => {
    if (key === "Escape") dismiss()
  })

  stage.addEventListener(
    "wheel",
    (event) => {
      if (!shape || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
      event.preventDefault()
      scrollBy({ top: event.deltaX, behavior: "instant" })
    },
    { passive: false }
  )

  /** The card under the pointer on the map, in fractions of a card. */
  function pointed({ clientX }: PointerEvent) {
    const { left, width } = map.getBoundingClientRect()
    const at = ((clientX - left) / width) * cards.length - 0.5
    return Math.min(cards.length - 1, Math.max(0, at))
  }
  let pressed = 0
  map.addEventListener("pointerdown", (event) => {
    map.setPointerCapture(event.pointerId)
    pressed = event.clientX
    glide(Math.round(pointed(event)))
  })
  map.addEventListener("pointermove", (event) => {
    // A click can slip a pixel or two without meaning to drag.
    const dragged = Math.abs(event.clientX - pressed) > 3
    if (dragged && map.hasPointerCapture(event.pointerId))
      glide(pointed(event), "instant")
  })

  addEventListener("scroll", wake, { passive: true })
  new ResizeObserver(() => {
    measure()
    wake()
  }).observe(stage)

  // Clipped by the stage, a lazy image would wait until its card is on screen.
  new IntersectionObserver(
    ([entry], observer) => {
      if (!entry.isIntersecting || !shape) return
      for (const still of root.querySelectorAll("img")) still.loading = "eager"
      observer.disconnect()
    },
    { rootMargin: "100% 0px" }
  ).observe(root)
}
