import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/vue'
import { beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { productRoutes } from './routes'

const api = vi.fn<typeof fetch>()
beforeEach(() => {
  api.mockReset()
  vi.stubGlobal('fetch', api)
  vi.stubGlobal('scrollTo', () => {})
})

const user = { permissions: ['products:read', 'products:write'] } // dp:auth
const product = { id: '1', name: 'Café', price: '1234.50', active: false }
const list = (name: string, total = 21) =>
  Response.json({ items: [{ ...product, name }], page: 1, pageSize: 20, total })

async function open(path: string, permissions = user.permissions) { // dp:auth
// dp:no-auth| async function open(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
  })
  queryClient.setQueryData(['user'], { permissions }) // dp:auth
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', children: productRoutes },
      { path: '/home', component: { template: '' } },
    ],
  })
  await router.push(path)
  render(RouterView, { global: { plugins: [router, [VueQueryPlugin, { queryClient }]] } })
  return router
}
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const fill = (label: string, value: string) => fireEvent.update(screen.getByLabelText(label), value)
const requests = () =>
  api.mock.calls.map(([url, init]) => `${init?.method ?? 'GET'} ${String(url)}`)

it('asks the API for each page once', async () => {
  api.mockResolvedValueOnce(list('Café')).mockResolvedValueOnce(list('Chá'))
  await open('/products')
  expect(await screen.findByRole('link', { name: 'Café' })).toHaveAttribute('href', '/products/1')
  await click('Página 2')
  expect(await screen.findByText('Chá')).toBeVisible()
  await click('Página 1')
  expect(await screen.findByText('Café')).toBeVisible()
  expect(requests()).toEqual(['GET /api/products', 'GET /api/products?page=2'])
})

it('lets the person try again when the list fails', async () => {
  api.mockResolvedValueOnce(new Response(null, { status: 500 })).mockResolvedValueOnce(list('Café'))
  await open('/products')
  await fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }))
  expect(await screen.findByText('Café')).toBeVisible()
})

// dp:auth {
it('does not offer what a viewer cannot do', async () => {
  api.mockResolvedValueOnce(list('Café'))
  await open('/products', ['products:read'])
  expect(await screen.findByText('Café')).toBeVisible()
  expect(screen.queryByRole('link')).toBeNull()
})

// dp:auth }
it('creates, with the price as the API expects, and the list asks again', async () => {
  api
    .mockResolvedValueOnce(list('Café'))
    .mockResolvedValueOnce(Response.json({}, { status: 201 }))
    .mockResolvedValueOnce(list('Chá'))
  const router = await open('/products')
  await screen.findByText('Café')
  await router.push('/products/new')
  await fill('Nome', 'Chá')
  await fill('Preço', '1.234,5')
  await click('Salvar')
  expect(await screen.findByText('Chá')).toBeVisible()
  expect(requests()).toEqual(['GET /api/products', 'POST /api/products', 'GET /api/products'])
  const body = JSON.parse(String(api.mock.calls[1]?.[1]?.body))
  expect(body).toEqual({ name: 'Chá', price: '1234.5', active: true })
})

it('edits starting from what is saved', async () => {
  api
    .mockResolvedValueOnce(Response.json(product))
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(list('Café'))
  await open('/products/1')
  expect(await screen.findByLabelText('Preço')).toHaveValue('1234,50')
  expect(screen.getByLabelText('Situação')).toHaveValue('false')
  await click('Salvar')
  await waitFor(() => expect(requests()[1]).toBe('PATCH /api/products/1'))
})

it('says when the product does not exist', async () => {
  api.mockResolvedValueOnce(Response.json({}, { status: 404 }))
  await open('/products/1')
  expect(await screen.findByText('Não encontramos esta página')).toBeVisible()
})
