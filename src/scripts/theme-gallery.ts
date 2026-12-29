import { left, settled, step, type Row, type Shape } from "@/lib/gallery"

import { currentLang } from "./language"

/*
  The theme gallery. While the stage is pinned, the page's own scroll moves
  the row; the only wheel taken is a sideways one, which the page has no use
  for. A card is a still until it is opened, because a shop from another
  origin keeps every wheel event over it. Opening brings the card to the
  centre while the shop loads, unseen, under its still. Closing it, Escape, or
  scrolling the page outside it lets go.

  One bar serves whichever card is in the middle. It stands still over the row,
  and only the name beside it changes. In a sheet it joins a copy of the card's
  own head.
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
  const banner = find("banner")
  const map = find("map")
  const view = find("view")
  const status = find("status")
  const sheet = find<HTMLDialogElement>("sheet")
  const [word, bar, progress] = find<HTMLTemplateElement>("parts").content
    .children as Iterable<Element> as HTMLElement[]
  const toggle = bar.querySelector("button")!
  const cards = [...row.children] as HTMLElement[]
  const heads = cards.map((card) => card.querySelector(".theme-head")!)
  const names = heads.map(
    (head) => head.firstElementChild!.cloneNode(true) as Element
  )
  banner.firstElementChild!.append(...names)
  const links = cards.map((card) => card.querySelector("a")!)

  /** Null while the row is a plain scroller. */
  let shape: Shape | null = null
  let state: Row
  /** The card the bar speaks for, in the pinned row. */
  let current = -1
  let open: {
    index: number
    shop: HTMLIFrameElement
    loaded: boolean
    /** Where focus was, to go back to. */
    from: Element | null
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
      pass(-1)
      bar.remove()
      return
    }
    // Moving it for nothing would take focus off its button.
    if (bar.parentElement !== banner) banner.append(bar)
    const card = cards[0].offsetWidth
    shape = {
      card,
      pitch: (track.offsetHeight - stage.offsetHeight) / (cards.length - 1),
      count: cards.length,
      rest: parseFloat(getComputedStyle(banner).maxWidth) / card,
    }
    state ??= settled(scrolled(), shape)
    place = ""
    row.style.setProperty("--shrink", String(card / SHOP))
  }

  /** Points the bar at a theme, and follows its name with how it is doing. */
  function point(index: number, name: Element) {
    const { store } = cards[index].dataset
    for (const to of bar.querySelectorAll("a"))
      to.href = to.dataset.to === "store" ? store! : links[index].href
    name.append(word)
  }
  function pass(index: number) {
    if (index === current) return
    names[current]?.removeAttribute("data-on")
    current = index
    names[current]?.setAttribute("data-on", "")
    if (index >= 0) point(index, names[index])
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
      reveal()
      return
    }
    wake()

    /** The card in the middle of the stage, in fractions of a card. */
    const at = ((shape.card / 2 - x) / zoom - shape.card / 2) / shape.pitch
    banner.style.setProperty("--zoom", String(zoom))
    view.style.setProperty("--at", String(at))
    // A little past half way, so that stopping there doesn't flip it to and fro.
    if (!open && Math.abs(at - current) > 0.55)
      pass(Math.min(cards.length - 1, Math.max(0, Math.round(at))))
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

  /**
    Shows the shop once it has loaded and its card has arrived. Until then it
    is hidden: a shop that draws itself inside the zoom costs it frames.
  */
  function reveal() {
    if (!open?.loaded || (shape && frame)) return
    root!.dataset.live = ""
    const { name } = cards[open.index].dataset
    say(`${name} açıldı.`, `${name} is open.`)
  }

  function show(index: number) {
    const from = document.activeElement
    close()
    const { name } = cards[index].dataset
    const shop = document.createElement("iframe")
    shop.title = name!
    shop.sandbox.add("allow-scripts", "allow-same-origin", "allow-forms")
    shop.src = links[index].href
    shop.addEventListener(
      "load",
      () => {
        if (open?.shop !== shop) return
        open.loaded = true
        reveal()
      },
      { once: true }
    )

    open = { index, shop, loaded: false, from, nearest: Infinity }
    if (shape) {
      pass(index)
      cards[index].lastElementChild!.append(shop, progress)
      glide(index)
      wake()
    } else {
      const head = heads[index].cloneNode(true) as Element
      point(index, head.firstElementChild!)
      head.append(bar)
      sheet.replaceChildren(head, shop, progress)
      sheet.ariaLabel = name!
      sheet.showModal()
    }
    root!.dataset.open = ""
    cards[index].dataset.on = ""
    links[index].inert = true
    toggle.focus({ preventScroll: true })
    say(`${name} açılıyor.`, `Opening ${name}.`)
  }

  function close() {
    if (!open) return
    const { index, shop } = open
    open = null
    delete root!.dataset.open
    delete root!.dataset.live
    delete cards[index].dataset.on
    links[index].inert = false
    progress.remove()
    sheet.close()
    status.textContent = ""
    setTimeout(() => {
      shop.remove()
      if (shape && !open) state.aim = 1
      wake()
    }, FADE)
  }

  /** Closed on purpose, not by scrolling away, so focus goes back too. */
  function dismiss() {
    if (!open) return
    const { from } = open
    close()
    if (from instanceof HTMLElement) from.focus({ preventScroll: true })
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
    if (index < 0 || !(target as Element).matches(":focus-visible")) return
    if (shape) glide(index)
    else cards[index].scrollIntoView({ block: "nearest", inline: "start" })
  })

  toggle.addEventListener("click", () => (open ? dismiss() : show(current)))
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
  // A click can slip a pixel or two without meaning to drag.
  const dragged = ({ clientX }: PointerEvent) => Math.abs(clientX - pressed) > 3
  map.addEventListener("pointerdown", (event) => {
    map.setPointerCapture(event.pointerId)
    pressed = event.clientX
    const index = Math.round(pointed(event))
    // From an open shop, straight into the next one.
    if (!open) glide(index)
    else if (index !== open.index) show(index)
  })
  map.addEventListener("pointermove", (event) => {
    if (dragged(event) && map.hasPointerCapture(event.pointerId))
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
