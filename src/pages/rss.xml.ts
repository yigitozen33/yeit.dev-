import { getCollection } from "astro:content"
import rss from "@astrojs/rss"
import type { APIContext } from "astro"

import { BIO, NAME } from "@/data/home"
import { visiblePosts } from "@/lib/blog"

export async function GET({ site }: APIContext) {
  const posts = visiblePosts(await getCollection("blog"), false)
  return rss({
    title: NAME,
    description: BIO.tr,
    site: site!,
    items: posts.map(({ id, data }) => ({
      title: data.title,
      description: data.description,
      pubDate: data.pubDate,
      link: `/blog/${id}`,
    })),
  })
}
