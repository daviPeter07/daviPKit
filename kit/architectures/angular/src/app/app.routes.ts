import type { Routes } from '@angular/router';
import { AppLayout } from './layouts/app-layout';
import { signedIn } from './modules/auth/guards'; // dp:auth
import { productRoutes } from './modules/products/product.routes';

const notFound = {
  title: 'Página não encontrada',
  loadComponent: () => import('./pages/not-found-page').then((m) => m.NotFoundPage),
};

export const routes: Routes = [
  // dp:auth {
  {
    path: 'login',
    title: 'Entrar',
    loadComponent: () => import('./modules/auth/login-page').then((m) => m.LoginPage),
  },
  // dp:auth }
  {
    // dp:auth {
    // Every page that needs a login.
    // dp:auth }
    path: '',
    component: AppLayout,
    canMatch: [signedIn], // dp:auth
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./pages/home-page').then((m) => m.HomePage),
      },
      ...productRoutes,
      { path: '**', ...notFound },
    ],
  },
];
