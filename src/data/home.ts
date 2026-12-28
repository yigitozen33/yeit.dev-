/*
  Everything the home page lists besides posts and notes, in order.
  Lines read "Name, note".
*/

import type { Lang } from "@/lib/blog"

export type Words = Record<Lang, string>

export interface Line {
  name: string | Words
  note?: Words
  href: string
}

export interface Place {
  name: string
  /** The Turkish ending of the name, as in "GitHub’da". */
  suffix: string
  href: string
}

export interface Skill {
  name: string
  /** On GitHub, "owner/repo". */
  repo: string
}

export const NAME = "Yiğit Özen"

export const BIO: Words = {
  tr: "ikas’ta frontend developer.",
  en: "Frontend developer at ikas.",
}

/** Under the clock. "ikas" is set as a link, with the bolt before it. */
export const ABOUT: Words = {
  tr: "Frontend developer’ım. ikas’ta tema yapıyorum, bir de insanın iki kere kaydırdığı sayfalar.",
  en: "I’m a frontend developer. At ikas I build storefront themes, and the kind of pages you scroll twice.",
}

/*
  The header's sentence, "Find me on X or GitHub". A place with no address is
  left out.
*/
export const places: Place[] = [
  { name: "X", suffix: "’te", href: "https://x.com/yigeyn" },
  { name: "GitHub", suffix: "’da", href: "https://github.com/yigitozen33" },
]

export const work: Line[] = [
  {
    name: "ikas",
    note: { tr: "Frontend Developer", en: "Frontend Developer" },
    href: "https://ikas.com",
  },
]

/** One `npx skills add` away. A skill is listed once its repo is public. */
export const skills: Skill[] = [
  { name: "ikas-pendev", repo: "yigitozen33/ikas-pendev-skill" },
]

export const elsewhere: Line[] = [
  {
    name: "X",
    note: { tr: "@yigeyn", en: "@yigeyn" },
    href: "https://x.com/yigeyn",
  },
  {
    name: "GitHub",
    note: { tr: "@yigitozen33", en: "@yigitozen33" },
    href: "https://github.com/yigitozen33",
  },
]
