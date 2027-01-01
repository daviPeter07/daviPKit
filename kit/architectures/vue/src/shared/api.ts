import type { FormErrors } from '@/components/kit/form-errors'
import { fullLoad } from './full-load' // dp:auth

/** The API answered, but not with what was asked. */
export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`The API answered ${status}`)
  }
}

/** Reads from the API. For the queries of TanStack Query. */
export async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, { signal })
  if (!response.ok) throw new ApiError(response.status)
  return response.json()
}

/** The format of every error of the API (RFC 9457). */
type Problem = { detail?: string; errors?: { field: string; message: string }[] }

const UNAVAILABLE = 'Não foi possível falar com o servidor. Tente de novo.'

/** Sends JSON. Returns what to show in the form, or null when it worked. */
export async function send(
  method: 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<FormErrors | null> {
  try {
    const response = await fetch(path, {
      method,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (response.ok) return null
    // dp:auth {
    // The login itself also answers 401, and there it is an error to show.
    if (response.status === 401 && window.location.pathname !== '/login') openLogin()
    // dp:auth }
    const problem: Problem = await response.json()
    const fields = Object.fromEntries(
      (problem.errors ?? []).map((error) => [error.field, error.message]),
    )
    return { form: problem.errors ? undefined : (problem.detail ?? UNAVAILABLE), fields }
  } catch {
    return { form: UNAVAILABLE, fields: {} }
  }
}
// dp:auth {

/** The session ended. After the login, the person comes back to this page. */
export function openLogin() {
  const page = window.location.pathname + window.location.search
  fullLoad(page === '/' ? '/login' : `/login?next=${encodeURIComponent(page)}`)
}
// dp:auth }
