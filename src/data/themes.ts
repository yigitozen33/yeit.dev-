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
  {
    name: "Yakut",
    sector: { tr: "gözlük ve saat", en: "eyewear and watches" },
    demo: "https://dev-yakut.ikas.shop/",
    store:
      "https://themes.ikas.com/themes/a47e1071-f711-454d-9989-35e2d7530da2",
    still: import("@/assets/themes/yakut.avif"),
  },
  {
    name: "Hümeyra",
    sector: { tr: "yiyecek", en: "food" },
    demo: "https://vuu76-dev-humeyra.myikas.com/",
    store:
      "https://themes.ikas.com/themes/0f34cffe-5ba4-4fef-8c05-2f05668f936e",
    still: import("@/assets/themes/humeyra.avif"),
  },
  {
    name: "Akik",
    sector: { tr: "oyuncu ekipmanı", en: "gaming gear" },
    demo: "https://dev-akik.ikas.shop/",
    store:
      "https://themes.ikas.com/themes/2c42ae0d-0971-403b-be35-a86f2855c4cd",
    still: import("@/assets/themes/akik.avif"),
  },
  {
    name: "Zeynep Irmak",
    sector: { tr: "ev ve mobilya", en: "home and furniture" },
    demo: "https://dev-zeynepirmak.ikas.shop/",
    store:
      "https://themes.ikas.com/themes/caeead80-6d7c-4d1c-81fe-199a60ad4c10",
    still: import("@/assets/themes/zeynep-irmak.avif"),
  },
  {
    name: "Bazalt",
    sector: { tr: "spor", en: "sports" },
    demo: "https://dev-bazalt.ikas.shop/",
    store:
      "https://themes.ikas.com/themes/63040f64-5d09-4a04-8bae-5f37beace6d0",
    still: import("@/assets/themes/bazalt.avif"),
  },
  {
    name: "Elmas",
    sector: { tr: "ayakkabı ve çanta", en: "shoes and bags" },
    demo: "https://dev-elmas.ikas.shop/",
    store:
      "https://themes.ikas.com/themes/90ae73cf-5bde-4fba-9927-2f68f2f0448a",
    still: import("@/assets/themes/elmas.avif"),
  },
  {
    name: "Obsidyen",
    sector: { tr: "takı", en: "jewellery" },
    demo: "https://dev-ordu.ikas.shop/",
    store:
      "https://themes.ikas.com/themes/2a295c4f-9ab7-442c-9aa1-9744a997ac8a",
    still: import("@/assets/themes/obsidyen.avif"),
  },
  {
    name: "Oryven",
    sector: { tr: "giyim", en: "clothing" },
    demo: "https://dev-oryvenikas.ikas.shop/",
    store:
      "https://themes.ikas.com/themes/2de54125-53e2-4a35-ad06-b87826655753",
    still: import("@/assets/themes/oryven.avif"),
  },
]
