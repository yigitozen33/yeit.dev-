# yeit.dev

Astro, Tailwind CSS ve shadcn/ui ile kişisel site.

```bash
pnpm install
pnpm dev
```

- Ana sayfadaki isim, tanıtım, iş ve proje satırları, başlıktaki X ve GitHub adresleri: `src/data/home.ts`
- Yazılar: `src/content/blog/*.mdx`, notlar: `src/content/notes/*.mdx`. Dosya adı adres olur.
- Frontmatter şeması: `src/content.config.ts`. Eksik ya da yanlış alan build'i durdurur.
- `draft: true` olanlar yalnızca `pnpm dev` ile görünür. İngilizce yazıya `lang: en` eklenir.
- Renkler ve yazı boyutları: `src/styles/global.css`. Bulutlu footer: `src/styles/sky.css`
- Yeni shadcn bileşeni: `pnpm dlx shadcn@latest add dialog`
- Yayın: Cloudflare, elle: `pnpm build && npx wrangler deploy` (`wrangler.jsonc`). Push siteyi yayınlamaz. Site içi linkler `url()` ile yazılır (`src/lib/url.ts`).
- Kontroller: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`

Tasarım ve etkileşimler Onurhan Demir'in [my-website](https://github.com/onurhan1337/my-website) reposundan uyarlandı. Yazı tipi Inter (`public/fonts/OFL-inter.txt`).
