import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideTanStackQuery } from '@tanstack/angular-query';
import { fireEvent, screen, waitFor } from '@testing-library/dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { Api } from '@/shared/api';
import { FULL_LOAD } from '@/shared/full-load';
import { createQueryClient } from '@/shared/query-client';
import { expiredSession } from './expired-session';
import { allow, signedIn } from './guards';
import { LoginPage } from './login-page';

const fullLoad = vi.fn<(page: string) => void>();

@Component({ template: '' })
class Page {}

@Component({ selector: 'app-not-found', template: '' })
class NotFound {}

let http: HttpTestingController;
let router: Router;

beforeEach(() => {
  vi.clearAllMocks();
  window.history.replaceState(null, '', '/');
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([expiredSession])),
      provideHttpClientTesting(),
      { provide: FULL_LOAD, useValue: fullLoad },
      provideTanStackQuery(createQueryClient),
      provideRouter([
        { path: 'login', component: Page },
        {
          path: '',
          canMatch: [signedIn],
          children: [
            { path: '', pathMatch: 'full', component: Page },
            { path: 'products', component: Page },
            { path: 'new', component: Page, canMatch: [allow('products:write')] },
            { path: '**', component: NotFound },
          ],
        },
      ]),
    ],
  });
  http = TestBed.inject(HttpTestingController);
  router = TestBed.inject(Router);
});

const request = (url: string) => vi.waitFor(() => http.expectOne(url));
const refused = { status: 401, statusText: 'Unauthorized' };
const page = () => router.routerState.snapshot.root.firstChild?.firstChild?.component;

it.each([
  ['/products?page=2&search=a', '/products?page=2&search=a'],
  ['/', undefined],
])('sends who has no session from %s to the login', async (url, next) => {
  const opened = router.navigateByUrl(url);
  (await request('/api/auth/me')).flush({}, refused);
  await opened;
  expect(router.url).toMatch(/^\/login/);
  expect(router.parseUrl(router.url).queryParams['next']).toBe(next);
  expect(fullLoad).not.toHaveBeenCalled();
});

it('opens only the pages that the user has permission for', async () => {
  const opened = router.navigateByUrl('/products');
  (await request('/api/auth/me')).flush({ permissions: ['products:read'] });
  await opened;
  expect(page()).toBe(Page);
  await router.navigateByUrl('/new'); // without asking again who the user is
  expect([router.url, page()]).toEqual(['/new', NotFound]);
});

it('opens the page when the API is down, for it to offer to try again', async () => {
  const opened = router.navigateByUrl('/products');
  (await request('/api/auth/me')).error(new ProgressEvent('error'));
  await opened;
  expect(router.url).toBe('/products');
});

it('goes to the login, and comes back, when the session ends in the middle', async () => {
  window.history.replaceState(null, '', '/products?page=2');
  const answer = TestBed.inject(Api).get('/api/products');
  (await request('/api/products')).flush({}, refused);
  await expect(answer).rejects.toThrow();
  expect(fullLoad).toHaveBeenCalledExactlyOnceWith('/login?next=%2Fproducts%3Fpage%3D2');
});

async function signIn() {
  const fixture = TestBed.createComponent(LoginPage);
  await fixture.whenStable();
  const fill = (label: string, value: string) =>
    fireEvent.input(screen.getByLabelText(label), { target: { value } });
  fill('E-mail', ' ana@example.com ');
  fill('Senha', 'secret');
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
  return request('/api/auth/login');
}

it('signs in and opens the page that the person asked for', async () => {
  window.history.replaceState(null, '', '/login?next=/products');
  const login = await signIn();
  expect(login.request.body).toEqual({ email: 'ana@example.com', password: 'secret' });
  login.flush({});
  await waitFor(() => expect(fullLoad).toHaveBeenCalledExactlyOnceWith('/products'));
});

it('shows why the login was refused and stays on the page', async () => {
  (await signIn()).flush({ detail: 'E-mail ou senha incorretos' }, refused);
  expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos');
  expect(fullLoad).not.toHaveBeenCalled();
});
