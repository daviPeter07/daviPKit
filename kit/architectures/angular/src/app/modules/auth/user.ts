import { inject, Injectable } from '@angular/core';
import { injectQuery, QueryClient, queryOptions } from '@tanstack/angular-query';
import { Api } from '@/shared/api';

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  permissions: string[];
}

@Injectable({ providedIn: 'root' })
export class CurrentUser {
  private readonly api = inject(Api);
  private readonly queryClient = inject(QueryClient);
  private readonly options = queryOptions({
    queryKey: ['user'],
    queryFn: () => this.api.get<User>('/api/auth/me'),
    staleTime: 5 * 60_000,
    retry: false,
  });

  /** Who is signed in. Undefined only when the API could not be reached. */
  readonly user = injectQuery(() => this.options).data;

  /** For the guards, which wait for the answer. */
  load() {
    return this.queryClient.query(this.options);
  }

  /** To hide what the user cannot do: `@if (me.can('products:write'))`. The API refuses it anyway. */
  can(permission: string) {
    return this.user()?.permissions.includes(permission) ?? false;
  }
}
