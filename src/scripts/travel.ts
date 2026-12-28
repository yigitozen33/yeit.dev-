/*
  One thing travels between pages: the title of the line the reader
  clicked, into the heading of the page it opens. The heading has the name
  from the stylesheet, so it is there at first paint. Two elements with the
  same name would cancel the transition, so it moves to the clicked line.
*/

const heading = document.querySelector<HTMLElement>("[data-heading]")

function reset() {
  for (const name of document.querySelectorAll<HTMLElement>(".row .name"))
    name.style.viewTransitionName = ""
  if (heading) heading.style.viewTransitionName = ""
}

reset()
// Coming back restores the page as it was left, clicked line included.
window.addEventListener("pageshow", reset)

document.addEventListener("click", (event) => {
  const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]")
  if (!link || link.origin !== location.origin) return
  const title = link.querySelector<HTMLElement>(".name")
  if (!title || !/\/(blog|notes)\/./.test(link.pathname)) return
  if (heading) heading.style.viewTransitionName = "none"
  title.style.viewTransitionName = "title"
})

// The header holds still between pages, but only from its place at the top.
const header = document.querySelector<HTMLElement>(".site-header")!
window.addEventListener("pageswap", () => {
  header.style.viewTransitionName = scrollY > 0 ? "none" : ""
})
