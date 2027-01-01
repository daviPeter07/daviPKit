import { inject, Injectable } from '@angular/core';
import { QueryClient, queryOptions } from '@tanstack/angular-query';
import { type Filter, type ListQuery, listUrl } from '@/components/kit/list-query';
import { Api } from '@/shared/api';
import type { Page } from '@/shared/page';

export interface Product {
  id: string;
  name: string;
  price: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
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
];

@Injectable({ providedIn: 'root' })
export class Products {
  private readonly api = inject(Api);
  private readonly queryClient = inject(QueryClient);

  list(query: ListQuery) {
    return queryOptions({
      queryKey: ['products', 'list', query],
      queryFn: () => this.api.get<Page<Product>>(listUrl('/api/products', query)),
    });
  }

  /**
   * For the form: always from the API when the page opens, and never again while
   * the person types, which would change the fields.
   */
  detail(id: string) {
    return queryOptions({
      queryKey: ['products', 'detail', id],
      queryFn: () => this.api.get<Product>(`/api/products/${encodeURIComponent(id)}`),
      gcTime: 0,
      staleTime: Infinity,
    });
  }

  /** Creates or, with an id, changes. Returns what to show in the form, or null. */
  save(data: { name: string; price: string; active: boolean }, id?: string) {
    return id
      ? this.api.send('PATCH', `/api/products/${id}`, data)
      : this.api.send('POST', '/api/products', data);
  }

  async remove(id: string) {
    return (await this.api.send('DELETE', `/api/products/${id}`))?.form ?? null;
  }

  /** After a change, every list of products asks the API again. */
  refresh() {
    return this.queryClient.invalidateQueries({ queryKey: ['products'] });
  }
}
