import type { Routes } from '@angular/router';
import { allow } from '@/modules/auth/guards'; // dp:auth

export const productRoutes: Routes = [
  {
    path: 'products',
    pathMatch: 'full',
    title: 'Produtos',
    canMatch: [allow('products:read')], // dp:auth
    loadComponent: () => import('./products-page').then((m) => m.ProductsPage),
  },
  {
    path: 'products/new',
    title: 'Novo produto',
    canMatch: [allow('products:write')], // dp:auth
    loadComponent: () => import('./new-product-page').then((m) => m.NewProductPage),
  },
  {
    path: 'products/:id',
    title: 'Editar produto',
    canMatch: [allow('products:write')], // dp:auth
    loadComponent: () => import('./edit-product-page').then((m) => m.EditProductPage),
  },
];
