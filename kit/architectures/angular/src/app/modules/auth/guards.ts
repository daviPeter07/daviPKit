import { inject } from '@angular/core';
import { type CanMatchFn, Router } from '@angular/router';
import { statusOf } from '@/shared/api';
import { CurrentUser } from './user';

// Who checks the session and the permissions, on every request, is the API.
// These only avoid showing a page that would not work.

/** Who has no session goes to the login, and back to the page they asked for. */
export const signedIn: CanMatchFn = async () => {
  const router = inject(Router);
  const url = router.currentNavigation()?.extractedUrl.toString() ?? '/';
  try {
    await inject(CurrentUser).load();
    return true;
  } catch (error) {
    // Without the API, the page itself says so and offers to try again.
    if (statusOf(error) !== 401) return true;
    return router.createUrlTree(['/login'], { queryParams: url === '/' ? {} : { next: url } });
  }
};

/** To who does not have the permission, the page does not exist. */
export const allow =
  (permission: string): CanMatchFn =>
  async () => {
    try {
      return (await inject(CurrentUser).load()).permissions.includes(permission);
    } catch {
      return true;
    }
  };
