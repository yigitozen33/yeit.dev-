/*
  Everything the home page lists besides posts and notes, in order.
  Lines read "Name, note"; `when` sits on the right.
*/

import type { Lang } from "@/lib/blog"

export type Words = Record<Lang, string>

export interface Line {
  name: string | Words
  note?: Words
  href: string
  when?: string
}

export interface Place {
  name: string
  /** The Turkish ending of the name, as in "GitHub’da". */
  suffix: string
  href: string
}

export const NAME = "Yiğit Özen"

export const BIO: Words = {
  tr: "ikas’ta frontend developer.",
  en: "Frontend developer at ikas.",
}

/*
  The header's sentence, "Find me on X or GitHub". A place with no address is
  left out, so filling in X's is all it takes to add it.
*/
export const places: Place[] = [
  { name: "X", suffix: "’te", href: "" },
  { name: "GitHub", suffix: "’da", href: "https://github.com/yigitozen33" },
]

export const work: Line[] = [
  {
    name: "ikas",
    note: { tr: "Frontend Developer", en: "Frontend Developer" },
    href: "https://ikas.com",
  },
]

export const software: Line[] = [
  {
    name: "proxykit",
    note: {
      tr: "sunucudaki her IPv4 için ayrı bir SOCKS5 proxy",
      en: "a SOCKS5 proxy for every IPv4 on your server",
    },
    href: "https://github.com/yigitozen33/proxykit",
  },
  {
    name: "ikas-pendev",
    note: {
      tr: "ekran görüntüsünden ikas teması tasarlayan skill",
      en: "a skill that designs ikas themes from screenshots",
    },
    href: "https://github.com/yigitozen33/ikas-pendev-skill",
  },
  {
    name: { tr: "Bu site", en: "This site" },
    note: { tr: "açık kaynak", en: "open source" },
    href: "https://github.com/yigitozen33/yeit.dev-",
  },
]

export const elsewhere: Line[] = [
  {
    name: "GitHub",
    note: { tr: "@yigitozen33", en: "@yigitozen33" },
    href: "https://github.com/yigitozen33",
  },
  {
    name: "RSS",
    note: { tr: "yeni yazılar", en: "new posts" },
    href: "/rss.xml",
  },
]
