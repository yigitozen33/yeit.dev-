import { getCollection } from "astro:content"
import rss from "@astrojs/rss"
import type { APIContext } from "astro"

import { BIO, NAME } from "@/data/home"
import { visiblePosts } from "@/lib/blog"
import { url } from "@/lib/url"

export async function GET({ site }: APIContext) {
  const posts = visiblePosts(await getCollection("blog"), false)
  return rss({
    title: NAME,
    description: BIO.en,
    site: new URL(url("/"), site),
    items: posts.map(({ id, data }) => ({
      title: data.title,
      description: data.description,
      pubDate: data.pubDate,
      link: url(`/blog/${id}`),
    })),
  })
}
