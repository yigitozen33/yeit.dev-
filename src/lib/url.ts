/** A path on this site, wherever it is served from (GitHub Pages puts it under /yeit.dev-). */
export const url = (path: string) =>
  import.meta.env.BASE_URL.replace(/\/$/, "") + path
