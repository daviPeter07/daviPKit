import { queryOptions } from '@tanstack/vue-query'
import { type Filter, type ListQuery, listUrl } from '@/components/kit/list-query'
import { getJson } from '@/shared/api'
import type { Page } from '@/shared/page'

export type Product = {
  id: string
  name: string
  price: string
  active: boolean
  createdAt: string
  updatedAt: string
}

export const productFilters: Filter[] = [
  {
    name: 'active',
    label: 'Situação',
    options: [
      { value: 'true', label: 'Ativos' },
      { value: 'false', label: 'Inativos' },
    ],
  },
]

/** Every query of products starts with it. Invalidate it after a change. */
export const productsKey = ['products']

export const productsQuery = (query: ListQuery) =>
  queryOptions({
    queryKey: [...productsKey, 'list', query],
    queryFn: ({ signal }) => getJson<Page<Product>>(listUrl('/api/products', query), signal),
  })

/**
 * For the form: always from the API when the page opens, and never again while
 * the person types, which would change the fields.
 */
export const productQuery = (id: string) =>
  queryOptions({
    queryKey: [...productsKey, 'detail', id],
    queryFn: ({ signal }) => getJson<Product>(`/api/products/${encodeURIComponent(id)}`, signal),
    gcTime: 0,
    staleTime: Infinity,
  })
