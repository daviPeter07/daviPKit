import { createParser, createSerializer, type inferParserType, parseAsNumberLiteral, parseAsStringLiteral } from "nuqs/server";

/**
 * Works in the browser and on the server, so that both read the URL in the same way.
 * The result of listParams has functions: import it where you need it, because a
 * Server Component cannot pass it as a prop.
 */

export type Filter = {
  /** The name in the URL and in the API. */
  name: string;
  label: string;
  /** Without the option that shows everything, which is added first. */
  options: { value: string; label: string }[];
};

export type ListParams = ReturnType<typeof listParams>;

/** page, pageSize and search, plus each filter by its name. */
export type ListQuery = inferParserType<ListParams>;

export const PAGE_SIZES = [10, 20, 50, 100] as const;

const page = createParser({
  parse: (text) => (/^[1-9]\d{0,5}$/.test(text) ? Number(text) : null),
  serialize: String,
});
const search = createParser({ parse: (text) => text.trim(), serialize: String });

/**
 * What a list keeps in the URL. Anyone can edit the URL: what is not valid
 * becomes the default, and the default does not appear in it.
 */
export function listParams(filters: Filter[] = []) {
  return {
    page: page.withDefault(1),
    pageSize: parseAsNumberLiteral(PAGE_SIZES).withDefault(20),
    search: search.withDefault(""),
    ...Object.fromEntries(
      filters.map(({ name, options }) => [name, parseAsStringLiteral(options.map((option) => option.value))]),
    ),
  };
}

/** The address of the API for a list. Its defaults are the same as the ones above. */
export const listUrl = (path: string, params: ListParams, query: ListQuery) => createSerializer(params)(path, query);
