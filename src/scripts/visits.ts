import { currentLang, onLanguageChange } from "./language"

/*
  Çetele: a notch cut into a stick for each one counted. The stick is the
  line under the clock, and each visit is a notch; every fifth crosses the
  four before it. The count lives in the reader's browser only.
*/

const MAX = 25

const read = (storage: "localStorage" | "sessionStorage", key: string) => {
  try {
    return Number(window[storage].getItem(key)) || 0
  } catch {
    return 0
  }
}

function notch(index: number): string {
  const x0 = Math.floor(index / 5) * 15 + 1
  const slot = index % 5
  if (slot === 4) return `M${x0 - 1.5} 7L${x0 + 10.5} 1.75`
  const x = x0 + slot * 3
  const lean = Math.sin(index * 12.9898) * 0.45
  return `M${(x + lean).toFixed(2)} 0.75L${x} 8.25`
}

const visits = read("localStorage", "visits") || 1
const svg = document.querySelector<SVGSVGElement>("[data-tally]")

if (svg) {
  const count = Math.min(visits, MAX)
  const width = Math.ceil(count / 5) * 15
  const fresh = !("seen" in document.documentElement.dataset)
  svg.setAttribute("viewBox", `0 0 ${width} 9`)
  svg.setAttribute("width", String(width))
  svg.innerHTML =
    "<title></title>" +
    Array.from({ length: count }, (_, i) => {
      const isNew = fresh && i === count - 1
      return `<path d="${notch(i)}" pathLength="1"${isNew ? " data-fresh" : ""} />`
    }).join("")

  const label = () => {
    const text =
      currentLang() === "en"
        ? `Visit ${visits}. One notch for each.`
        : `${visits}. ziyaretin. Her ziyarete bir çentik.`
    svg.setAttribute("aria-label", text)
    svg.querySelector("title")!.textContent = text
  }
  label()
  onLanguageChange(label)
}

// A dot beside anything published since the previous visit.
const previous = read("sessionStorage", "previousVisit")
if (previous) {
  for (const row of document.querySelectorAll<HTMLElement>("[data-published]"))
    if (Date.parse(row.dataset.published!) > previous) row.dataset.new = ""
}
