/** What every list of the API answers. */
export type Page<T> = { items: T[]; page: number; pageSize: number; total: number };
