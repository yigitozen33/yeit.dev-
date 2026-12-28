/*
  The gallery on the home page: themes from the ikas theme store, in order.
  To add one, put the first screen of its demo shop in src/assets/themes
  (1320x792 at 2x, saved 2400 wide) and add an entry here.
*/

import type { ImageMetadata } from "astro"

import type { Words } from "@/data/home"

export interface Theme {
  name: string
  sector: Words
  /** The demo shop, which opens inside the card. */
  demo: string
  /** The theme's page in the store. */
  store: string
  still: Promise<{ default: ImageMetadata }>
}

export const themes: Theme[] = [
  {
    name: "Sevgi",
    sector: { tr: "eczane ve sağlık", en: "pharmacy and health" },
    demo: "https://dev-sevgiikas.ikas.shop/",
    store:
      "https://themes.ikas.com/themes/dac26315-79ed-4742-ae89-8687184a3a62",
    still: import("@/assets/themes/sevgi.avif"),
  },
  {
    name: "İsmail",
    sector: { tr: "outdoor giyim", en: "outdoor clothing" },
    demo: "https://dev-ismailtheme.ikas.shop/",
    store:
      "https://themes.ikas.com/themes/03c075bc-6c92-4f4a-b291-c24819653a36",
    still: import("@/assets/themes/ismail.avif"),
  },
  {
    name: "Pirit",
    sector: { tr: "çocuk giyim", en: "children's clothing" },
    demo: "https://dev-pirit.ikas.shop/",
    store:
      "https://themes.ikas.com/themes/6e88a02a-5b08-441c-85d0-cb3774c31925",
    still: import("@/assets/themes/pirit.avif"),
  },
]
