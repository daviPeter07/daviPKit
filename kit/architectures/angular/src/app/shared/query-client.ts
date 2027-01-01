import { QueryClient } from '@tanstack/angular-query';
import { statusOf } from './api';

/** Keeps what came from the API. */
export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // For this long, a page that was already seen opens without asking again.
        staleTime: 30_000,
        // Trying again helps when the server fails, not when it refuses.
        retry: (failures, error) => failures < 1 && (statusOf(error) ?? 500) >= 500,
      },
    },
  });
