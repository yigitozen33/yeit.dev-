# yeit.dev

Astro, Tailwind CSS ve shadcn/ui ile kişisel site.

```bash
pnpm install
pnpm dev
```

- Yazılar: `src/content/blog/*.mdx`. Dosya adı adres olur.
- Frontmatter şeması: `src/content.config.ts`. Eksik ya da yanlış alan build'i durdurur.
- `draft: true` olan yazılar yalnızca `pnpm dev` ile görünür.
- Yeni shadcn bileşeni: `pnpm dlx shadcn@latest add dialog`
- Kontroller: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`
