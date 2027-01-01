import type { Routes } from '@angular/router';
import { allow } from '@/modules/auth/guards';

export const productRoutes: Routes = [
  {
    path: 'products',
    pathMatch: 'full',
    title: 'Produtos',
    canMatch: [allow('products:read')],
    loadComponent: () => import('./products-page').then((m) => m.ProductsPage),
  },
  {
    path: 'products/new',
    title: 'Novo produto',
    canMatch: [allow('products:write')],
    loadComponent: () => import('./new-product-page').then((m) => m.NewProductPage),
  },
  {
    path: 'products/:id',
    title: 'Editar produto',
    canMatch: [allow('products:write')],
    loadComponent: () => import('./edit-product-page').then((m) => m.EditProductPage),
  },
];
