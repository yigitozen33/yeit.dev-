/*
  The strip round a phone's clock goes with what is under it: sky while the
  opening is in sight, paper after that. Android and older iPhones read the meta
  tag; since iOS 26 Safari looks at the ground of what is pinned to the top.
*/

const bar = document.querySelector<HTMLMetaElement>("[name='theme-color']")!
const scene = document.querySelector<HTMLElement>(".glass-scene")!
const sky = bar.content
const paper = getComputedStyle(scene).getPropertyValue("--background")

// The first line leaves as the clouds close over the top of the screen.
new IntersectionObserver((entries) => {
  const color = entries.at(-1)!.isIntersecting ? sky : paper
  bar.content = scene.style.backgroundColor = color
}).observe(document.querySelector(".glass-line")!)
