/** A path on this site, wherever it is served from. */
export const url = (path: string) =>
  import.meta.env.BASE_URL.replace(/\/$/, "") + path
