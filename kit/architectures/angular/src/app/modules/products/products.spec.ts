import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideTanStackQuery, QueryClient } from '@tanstack/angular-query';
import { fireEvent, screen, waitFor } from '@testing-library/dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { productRoutes } from './product.routes';

let http: HttpTestingController;
beforeEach(() => vi.stubGlobal('scrollTo', () => undefined));

const product = { id: '1', name: 'Café', price: '1234.50', active: false };
const list = (name: string) => ({
  items: [{ ...product, name }],
  page: 1,
  pageSize: 20,
  total: 21,
});
const failure = { status: 500, statusText: 'Internal Server Error' };

async function open(path: string, permissions = ['products:read', 'products:write']) { // dp:auth
// dp:no-auth| async function open(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
  });
  queryClient.setQueryData(['user'], { permissions }); // dp:auth
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideTanStackQuery(() => queryClient),
      provideRouter(productRoutes, withComponentInputBinding()),
    ],
  });
  http = TestBed.inject(HttpTestingController);
  await RouterTestingHarness.create(path);
}
const request = (method: string, url: string) => vi.waitFor(() => http.expectOne({ method, url }));
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const fill = (label: string, value: string) =>
  fireEvent.input(screen.getByLabelText(label), { target: { value } });

it('asks the API for each page once', async () => {
  await open('/products');
  (await request('GET', '/api/products')).flush(list('Café'));
  expect(await screen.findByRole('link', { name: 'Café' })).toHaveAttribute('href', '/products/1');
  click('Página 2');
  (await request('GET', '/api/products?page=2')).flush(list('Chá'));
  expect(await screen.findByText('Chá')).toBeVisible();
  click('Página 1');
  expect(await screen.findByText('Café')).toBeVisible();
  http.verify();
});

it('lets the person try again when the list fails', async () => {
  await open('/products');
  (await request('GET', '/api/products')).flush(null, failure);
  fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));
  (await request('GET', '/api/products')).flush(list('Café'));
  expect(await screen.findByText('Café')).toBeVisible();
});

// dp:auth {
it('does not offer what a viewer cannot do', async () => {
  await open('/products', ['products:read']);
  (await request('GET', '/api/products')).flush(list('Café'));
  expect(await screen.findByText('Café')).toBeVisible();
  expect(screen.queryByRole('link')).toBeNull();
});

// dp:auth }
it('creates, with the price as the API expects, and the list asks again', async () => {
  await open('/products');
  (await request('GET', '/api/products')).flush(list('Café'));
  await screen.findByText('Café');
  await TestBed.inject(Router).navigateByUrl('/products/new');
  await screen.findByLabelText('Nome');
  fill('Nome', 'Chá');
  fill('Preço', '1.234,5');
  click('Salvar');
  const created = await request('POST', '/api/products');
  expect(created.request.body).toEqual({ name: 'Chá', price: '1234.5', active: true });
  created.flush({});
  (await request('GET', '/api/products')).flush(list('Chá'));
  expect(await screen.findByText('Chá')).toBeVisible();
});

it('edits starting from what is saved', async () => {
  await open('/products/1');
  (await request('GET', '/api/products/1')).flush(product);
  expect(await screen.findByLabelText('Preço')).toHaveValue('1234,50');
  await waitFor(() => expect(screen.getByLabelText('Situação')).toHaveValue('false'));
  click('Salvar');
  const changed = await request('PATCH', '/api/products/1');
  expect(changed.request.body).toEqual({ name: 'Café', price: '1234.50', active: false });
});

it('says when the product does not exist', async () => {
  await open('/products/1');
  (await request('GET', '/api/products/1')).flush({}, { status: 404, statusText: 'Not Found' });
  expect(await screen.findByText('Não encontramos esta página')).toBeVisible();
});
