/** The page to open after the login. Only pages of this site: the address comes from the URL, which anyone can write. */
export function nextPage(search: string, origin: string) {
  const next = new URLSearchParams(search).get("next") ?? "/";
  const url = URL.canParse(next, origin) ? new URL(next, origin) : null;
  return url?.origin === origin && url.pathname !== "/login" ? url.pathname + url.search : "/";
}
