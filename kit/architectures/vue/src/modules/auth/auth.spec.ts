import { fireEvent, render, screen, waitFor } from '@testing-library/vue'
import { beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { fullLoad } from '@/shared/full-load'
import { queryClient } from '@/shared/query-client'
import { guard } from './guard'
import LoginPage from './LoginPage.vue'

vi.mock('@/shared/full-load', () => ({ fullLoad: vi.fn<(page: string) => void>() }))

const api = vi.fn<typeof fetch>()
beforeEach(() => {
  vi.clearAllMocks()
  queryClient.clear()
  vi.stubGlobal('fetch', api)
  window.history.replaceState(null, '', '/')
})

async function open(path: string) {
  const page = { template: '' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: page },
      { path: '/products', component: page },
      { path: '/products/new', component: page, meta: { permission: 'products:write' } },
      { path: '/login', component: page, meta: { public: true } },
      { path: '/:path(.*)*', name: 'not-found', component: page },
    ],
  })
  router.beforeEach(guard)
  await router.push(path)
  return router.currentRoute.value
}

it('sends who has no session to the login, and remembers the page', async () => {
  api.mockResolvedValue(new Response(null, { status: 401 }))
  const login = await open('/products?page=2&search=a')
  expect([login.path, login.query.next]).toEqual(['/login', '/products?page=2&search=a'])
  expect((await open('/')).fullPath).toBe('/login')
  expect(fullLoad).not.toHaveBeenCalled()
})

it('opens only the pages that the user has permission for', async () => {
  api.mockResolvedValue(Response.json({ permissions: ['products:read'] }))
  expect((await open('/products')).path).toBe('/products')
  const refused = await open('/products/new')
  expect([refused.name, refused.path]).toEqual(['not-found', '/products/new'])
  expect(api).toHaveBeenCalledOnce() // it asks who the user is once, not on every page
})

it('opens the page when the API is down, for it to offer to try again', async () => {
  api.mockRejectedValue(new TypeError('failed to fetch'))
  expect((await open('/products')).path).toBe('/products')
})

it('signs in and opens the page that the person asked for', async () => {
  window.history.replaceState(null, '', '/login?next=/products')
  api.mockResolvedValue(Response.json({}))
  render(LoginPage)
  await fireEvent.update(screen.getByLabelText('E-mail'), ' ana@example.com ')
  await fireEvent.update(screen.getByLabelText('Senha'), 'secret')
  await fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  await waitFor(() => expect(fullLoad).toHaveBeenCalledExactlyOnceWith('/products'))
  expect(JSON.parse(String(api.mock.calls[0]?.[1]?.body))).toEqual({
    email: 'ana@example.com',
    password: 'secret',
  })
})

it('shows why the login was refused and stays on the page', async () => {
  window.history.replaceState(null, '', '/login')
  api.mockResolvedValue(Response.json({ detail: 'E-mail ou senha incorretos' }, { status: 401 }))
  render(LoginPage)
  await fireEvent.update(screen.getByLabelText('E-mail'), 'ana@example.com')
  await fireEvent.update(screen.getByLabelText('Senha'), 'wrong')
  await fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos')
  expect(fullLoad).not.toHaveBeenCalled()
})
