import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./problem";

const create = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // For this long, a page that was already seen opens without asking again.
        staleTime: 30_000,
        // Trying again helps when the server fails, not when it refuses.
        retry: (failures, error) => failures < 1 && !(error instanceof ApiError && error.status < 500),
      },
    },
  });

let browser: QueryClient | undefined;

/** One for the whole visit in the browser. On the server, a new one each time, so that users do not share data. */
export const getQueryClient = () => (typeof window === "undefined" ? create() : (browser ??= create()));
