import type { NavigationGuard } from 'vue-router'
import { ApiError } from '@/shared/api'
import { queryClient } from '@/shared/query-client'
import { userQuery } from './user'

/**
 * Before each page: who has no session goes to the login, and back to the page
 * they asked for. Who checks the session and the permissions, on every request,
 * is the API. This only avoids showing a page that would not work.
 */
export const guard: NavigationGuard = async (to) => {
  if (to.meta.public) return true
  try {
    const user = await queryClient.query(userQuery)
    const { permission } = to.meta
    if (!permission || user.permissions.includes(permission)) return true
    const path = to.path.split('/').slice(1)
    return { name: 'not-found', params: { path }, query: to.query, replace: true }
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return { path: '/login', query: to.fullPath === '/' ? {} : { next: to.fullPath } }
    }
    return true // without the API, the page itself says so and offers to try again
  }
}
