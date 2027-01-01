import { InjectionToken } from '@angular/core';

/** Opens a page asking everything again, so that nothing of another user is left in memory. */
export const FULL_LOAD = new InjectionToken<(page: string) => void>('full load', {
  factory: () => (page) => window.location.assign(page),
});
