import type { RouteRecordRaw } from 'vue-router'

export const productRoutes: RouteRecordRaw[] = [
  {
    path: 'products',
    component: () => import('./ProductsPage.vue'),
    meta: { title: 'Produtos', permission: 'products:read' },
  },
  {
    path: 'products/new',
    component: () => import('./NewProductPage.vue'),
    meta: { title: 'Novo produto', permission: 'products:write' },
  },
  {
    path: 'products/:id',
    component: () => import('./EditProductPage.vue'),
    props: true,
    meta: { title: 'Editar produto', permission: 'products:write' },
  },
]
