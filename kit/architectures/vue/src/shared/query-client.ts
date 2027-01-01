import { QueryCache, QueryClient } from '@tanstack/vue-query' // dp:auth
import { ApiError, openLogin } from './api' // dp:auth
// dp:no-auth| import { QueryClient } from '@tanstack/vue-query'
// dp:no-auth| import { ApiError } from './api'

const status = (error: unknown) => (error instanceof ApiError ? error.status : undefined)

/** Keeps what came from the API. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // For this long, a page that was already seen opens without asking again.
      staleTime: 30_000,
      // Trying again helps when the server fails, not when it refuses.
      retry: (failures, error) => failures < 1 && (status(error) ?? 500) >= 500,
    },
  },
  // dp:auth {
  queryCache: new QueryCache({
    // The guard of the router already takes care of its own question.
    onError: (error, query) => {
      if (status(error) === 401 && !query.meta?.guard) openLogin()
    },
  }),
  // dp:auth }
})
