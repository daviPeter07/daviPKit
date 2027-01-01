import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import { guard } from '@/modules/auth/guard'
import { productRoutes } from '@/modules/products/routes'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    /** Opens without a login. */
    public?: boolean
    /** To the others, the page does not exist. */
    permission?: string
  }
}

export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    component: () => import('@/modules/auth/LoginPage.vue'),
    meta: { title: 'Entrar', public: true },
  },
  {
    path: '/',
    component: AppLayout,
    children: [
      { path: '', component: () => import('@/pages/HomePage.vue') },
      ...productRoutes,
      {
        path: ':path(.*)*',
        name: 'not-found',
        component: () => import('@/pages/NotFoundPage.vue'),
        meta: { title: 'Página não encontrada' },
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  // Searching and filtering change the URL, and not the place on the page.
  scrollBehavior: (to, from, saved) => saved ?? (to.path === from.path ? undefined : { top: 0 }),
})

router.beforeEach(guard)
router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} | __NAME__` : '__NAME__'
})

export default router
