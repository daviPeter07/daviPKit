import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { statusOf } from '@/shared/api';
import { FULL_LOAD } from '@/shared/full-load';

/** The session ended. After the login, the person comes back to this page. */
export const expiredSession: HttpInterceptorFn = (request, next) => {
  const fullLoad = inject(FULL_LOAD);
  return next(request).pipe(
    tap({
      error: (error: unknown) => {
        // The guards ask who the user is, and take care of the answer. The login
        // itself also answers 401, and there it is an error to show.
        const expected = ['/api/auth/me', '/api/auth/login'].includes(request.url);
        if (statusOf(error) !== 401 || expected) return;
        const page = window.location.pathname + window.location.search;
        fullLoad(page === '/' ? '/login' : `/login?next=${encodeURIComponent(page)}`);
      },
    }),
  );
};
