import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { FormErrors } from '@/components/kit/record-form';

/** The format of every error of the API (RFC 9457). */
interface Problem {
  detail?: string;
  errors?: { field: string; message: string }[];
}

const UNAVAILABLE = 'Não foi possível falar com o servidor. Tente de novo.';

/** The status that the API answered. Undefined when it did not answer. */
export const statusOf = (error: unknown) =>
  error instanceof HttpErrorResponse && error.status > 0 ? error.status : undefined;

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  /** For the queries of TanStack Query. */
  get<T>(path: string): Promise<T> {
    return firstValueFrom(this.http.get<T>(path));
  }

  /** Sends JSON. Returns what to show in the form, or null when it worked. */
  async send(
    method: 'POST' | 'PATCH' | 'DELETE',
    path: string,
    body?: unknown,
  ): Promise<FormErrors | null> {
    try {
      await firstValueFrom(this.http.request(method, path, { body }));
      return null;
    } catch (error) {
      const problem: Problem | null =
        error instanceof HttpErrorResponse && typeof error.error === 'object' ? error.error : null;
      const fields = Object.fromEntries(
        (problem?.errors ?? []).map(({ field, message }) => [field, message]),
      );
      return { form: problem?.errors ? undefined : (problem?.detail ?? UNAVAILABLE), fields };
    }
  }
}
