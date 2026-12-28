import { defineCollection } from "astro:content"
import { glob } from "astro/loaders"
import { z } from "astro/zod"

// Strict, so a typo like `dratf: true` fails the build instead of publishing a draft.
const entry = z.strictObject({
  title: z.string().min(1),
  pubDate: z.coerce.date(),
  draft: z.boolean().default(false),
  lang: z.enum(["tr", "en"]).default("tr"),
})

const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
  schema: entry.extend({
    description: z.string().min(1),
    updatedDate: z.coerce.date().optional(),
  }),
})

const notes = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/notes" }),
  // `author` and `source` are for borrowed notes.
  schema: entry.extend({
    author: z.string().optional(),
    source: z.url().optional(),
  }),
})

export const collections = { blog, notes }
