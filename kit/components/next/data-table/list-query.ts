/** What Next.js gives a page as `searchParams`, already awaited. */
export type SearchParams = Record<string, string | string[] | undefined>;

export type ListQuery<F extends string> = { page: number; search: string; filters: Partial<Record<F, string>> };

/**
 * Reads the list from the URL, which anyone can edit: what is not valid is ignored.
 * `filters` says which values each filter accepts.
 */
export function readListQuery<F extends string>(
  params: SearchParams,
  filters: Record<F, readonly string[]> = {} as Record<F, readonly string[]>,
): ListQuery<F> {
  const text = (name: string) => (typeof params[name] === "string" ? params[name].trim() : "");
  const page = Number(text("page"));
  const chosen: Partial<Record<F, string>> = {};
  for (const name of Object.keys(filters) as F[]) {
    if (filters[name].includes(text(name))) chosen[name] = text(name);
  }
  return { page: Number.isSafeInteger(page) && page > 0 ? page : 1, search: text("search"), filters: chosen };
}

/** The same list with something changed. Everything but the page itself goes back to page 1. */
export function listHref(current: URLSearchParams, changes: Record<string, string>) {
  const next = new URLSearchParams(current);
  if (!("page" in changes)) next.delete("page");
  for (const [name, value] of Object.entries(changes)) {
    if (value === "" || (name === "page" && value === "1")) next.delete(name);
    else next.set(name, value);
  }
  return `?${next}`;
}

/** The query of a list as the URL has it, to build links from it. */
export function toSearchParams({ page, search, filters }: ListQuery<string>) {
  const all = { search, ...filters, page: page === 1 ? "" : String(page) };
  return new URLSearchParams(Object.entries(all).flatMap(([name, value]) => (value ? [[name, value]] : [])));
}
