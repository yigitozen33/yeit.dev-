// @ts-check

import mdx from "@astrojs/mdx"
import react from "@astrojs/react"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "astro/config"

// https://astro.build/config
export default defineConfig({
  // The deploy workflow sets both for wherever the site is served.
  site: process.env.SITE || "https://yeit.dev",
  base: process.env.BASE_PATH || "/",
  prefetch: { prefetchAll: true },
  markdown: { shikiConfig: { theme: "github-light" } },
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [react(), mdx()],
})
