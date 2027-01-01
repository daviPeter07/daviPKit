import { queryOptions, useQuery } from '@tanstack/vue-query'
import { getJson } from '@/shared/api'

export type User = {
  id: string
  name: string
  email: string
  role: string
  permissions: string[]
}

export const userQuery = queryOptions({
  queryKey: ['user'],
  queryFn: () => getJson<User>('/api/auth/me'),
  staleTime: 5 * 60_000,
  retry: false,
  meta: { guard: true },
})

/** Who is signed in. Undefined only when the API could not be reached. */
export const useUser = () => useQuery(userQuery).data

/** To hide what the user cannot do: `v-if="can('products:write')"`. The API refuses it anyway. */
export function useCan() {
  const user = useUser()
  return (permission: string) => user.value?.permissions.includes(permission) ?? false
}
