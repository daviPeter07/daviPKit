import { computed } from 'vue'
import { type LocationQuery, useRoute, useRouter } from 'vue-router'

export type Filter = {
  /** The name in the URL and in the API. */
  name: string
  label: string
  /** Without the option that shows everything, which is added first. */
  options: { value: string; label: string }[]
}

/** What a list keeps in the URL. `filters` only has the ones that were chosen. */
export type ListQuery = {
  page: number
  pageSize: number
  search: string
  filters: Record<string, string>
}

export const PAGE_SIZES = [10, 20, 50, 100]

const DEFAULT_PAGE_SIZE = 20

/** Anyone can edit the URL: what is not valid becomes the default. */
export function readListQuery(query: LocationQuery, filters: Filter[] = []): ListQuery {
  const text = (name: string) => {
    const value = query[name]
    return typeof value === 'string' ? value.trim() : ''
  }
  const pageSize = Number(text('pageSize'))
  return {
    page: /^[1-9]\d{0,5}$/.test(text('page')) ? Number(text('page')) : 1,
    pageSize: PAGE_SIZES.includes(pageSize) ? pageSize : DEFAULT_PAGE_SIZE,
    search: text('search'),
    filters: Object.fromEntries(
      filters
        .filter(({ name, options }) => options.some(({ value }) => value === text(name)))
        .map(({ name }) => [name, text(name)]),
    ),
  }
}

/** For the URL and for the API, which use the same names and the same defaults. */
export function writeListQuery({ page, pageSize, search, filters }: ListQuery) {
  return {
    ...(page !== 1 && { page: String(page) }),
    ...(pageSize !== DEFAULT_PAGE_SIZE && { pageSize: String(pageSize) }),
    ...(search && { search }),
    ...filters,
  }
}

/** The address of the API for a list. */
export function listUrl(path: string, query: ListQuery) {
  const params = new URLSearchParams(writeListQuery(query)).toString()
  return params ? `${path}?${params}` : path
}

/** The list that the URL asks for, and how to ask for another. */
export function useListQuery(filters: Filter[] = []) {
  const route = useRoute()
  const router = useRouter()
  const query = computed(() => readListQuery(route.query, filters))

  /**
   * Everything but the page itself goes back to page 1. Only opening a page is a
   * step that the back button undoes.
   */
  function change(changes: Partial<ListQuery>) {
    const mine = ['page', 'pageSize', 'search', ...filters.map(({ name }) => name)]
    const others = Object.entries(route.query).filter(([name]) => !mine.includes(name))
    const next = writeListQuery({ ...query.value, page: 1, ...changes })
    const to = { query: { ...Object.fromEntries(others), ...next } }
    return changes.page ? router.push(to) : router.replace(to)
  }

  return { query, change }
}
