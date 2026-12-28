import type { Lang } from "@/lib/blog"

/*
  Both languages are in the page; CSS hides the other one. A choice is
  remembered, and the script in <head> applies it before first paint.
*/

const root = document.documentElement
const CHANGED = "site:language"

export const currentLang = (): Lang =>
  root.dataset.lang === "en" ? "en" : "tr"

export function onLanguageChange(callback: () => void) {
  document.addEventListener(CHANGED, callback)
}

/** The words fade out for a beat, change together, and come back. */
export function setLanguage(lang: Lang) {
  if (lang === currentLang()) return
  try {
    localStorage.setItem("lang", lang)
  } catch {
    // Storage is blocked: the choice lasts until the next page.
  }
  root.dataset.swapping = ""
  setTimeout(() => {
    root.dataset.lang = lang
    root.lang = lang
    document.dispatchEvent(new Event(CHANGED))
    void root.offsetWidth // Paint the new words at opacity 0 first, so they fade in.
    delete root.dataset.swapping
  }, 120)
}
