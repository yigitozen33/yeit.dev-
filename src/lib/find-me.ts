import type { Place } from "@/data/home"

import type { Lang } from "./blog"

/**
 * "Find me on X or GitHub", cut into words and places so the places can be
 * links. Turkish ends with the last place's suffix: "Beni X veya GitHub’da bul".
 */
export function findMe(places: Place[], lang: Lang): (string | Place)[] {
  const open = places.filter(({ href }) => href)
  const [start, or, end] =
    lang === "tr"
      ? ["Beni ", " veya ", `${open.at(-1)!.suffix} bul`]
      : ["Find me on ", " or ", ""]
  return [
    start,
    ...open.flatMap((place, index) => (index ? [or, place] : [place])),
    end,
  ]
}
