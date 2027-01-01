import { render, screen } from '@testing-library/vue'
import { expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import AppShell from './AppShell.vue'
import { currentItem } from './nav-items'

const items = ['/', '/products', '/products/reports', '/prod'].map((to) => ({ to, label: to }))

it('marks the item of the page, also in its subpages', async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:any(.*)', component: { template: '' } }],
  })
  await router.push('/products/new')
  render(AppShell, {
    props: { name: 'Loja', items },
    slots: { default: '<h1>Novo</h1>' },
    global: { plugins: [router] },
  })
  expect(screen.getByRole('link', { current: 'page' })).toHaveAttribute('href', '/products')
  expect(screen.getByRole('heading', { name: 'Novo' })).toBeVisible()
})

it.each([
  ['/', '/'],
  ['/products', '/products'],
  ['/products/1', '/products'],
  ['/products/reports/2', '/products/reports'],
  ['/productsx', undefined],
])('in %s the current item is %s', (path, to) => {
  expect(currentItem(items, path)).toBe(to)
})
