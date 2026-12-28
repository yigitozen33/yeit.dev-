/*
  Swaps the still picture of the logo for the glass itself: after the page has
  loaded, once the logo is in sight, and only where a GPU can draw it. If
  anything fails on the way, the still is already in its place.
*/

const hero = document.querySelector<HTMLElement>("[data-glass]")!
const narrow = matchMedia("(max-width: 639px)")
const calm = matchMedia("(prefers-reduced-motion: reduce)")

/** WebGPU, else WebGL 2. Imitations of either on the CPU don't count. */
async function api() {
  const adapter = await navigator.gpu?.requestAdapter()
  if (adapter && !adapter.info?.isFallbackAdapter) return "webgpu"
  const gl = document
    .createElement("canvas")
    .getContext("webgl2", { failIfMajorPerformanceCaveat: true })
  gl?.getExtension("WEBGL_lose_context")?.loseContext()
  return gl && "webgl"
}

let life = new AbortController()

function watch() {
  life.abort()
  const current = (life = new AbortController())
  const sight = new IntersectionObserver(async (entries) => {
    if (!entries.at(-1)!.isIntersecting) return
    sight.disconnect()
    try {
      const kind = await api()
      if (!kind || current.signal.aborted) return
      const { stage } = await import("./stage")
      await stage(hero, kind, narrow.matches, calm.matches, current)
    } catch {
      current.abort() // The still stays.
    }
  })
  sight.observe(hero)
  current.signal.addEventListener("abort", () => sight.disconnect())
}

// Fires after the first load, and again when "back" brings the page back.
addEventListener("pageshow", watch)
addEventListener("pagehide", () => life.abort())
narrow.addEventListener("change", watch)
calm.addEventListener("change", watch)
