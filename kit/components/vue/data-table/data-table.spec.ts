import { fireEvent, render, screen, waitFor } from '@testing-library/vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import DataTable from './DataTable.vue'
import ListToolbar from './ListToolbar.vue'
import type { Filter } from './list-query'

const filters: Filter[] = [
  { name: 'active', label: 'Situação', options: [{ value: 'true', label: 'Ativos' }] },
]

let router: Router
const push = () => vi.spyOn(router, 'push')
const url = () => router.currentRoute.value.fullPath

async function start(path: string) {
  router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '' } }],
  })
  await router.push(path)
}

const showTable = (rows: string[], total: number) =>
  render(DataTable, {
    props: {
      caption: 'Itens',
      columns: [{ key: 'name', header: 'Nome' }],
      rows,
      rowKey: (row: unknown) => String(row),
      total,
      filters,
    },
    slots: { 'cell-name': '<template #default="{ row }">{{ row }}</template>', empty: 'Cadastre' },
    global: { plugins: [router] },
  })

const button = (name: string) => screen.getByRole('button', { name })

beforeEach(() => vi.stubGlobal('scrollTo', () => {}))
afterEach(() => vi.useRealTimers())

it('shows the rows, with a name for who cannot see the table', async () => {
  await start('/')
  showTable(['a1', 'a2'], 2)
  expect(screen.getByRole('table', { name: 'Itens' })).toBeVisible()
  expect(screen.getByRole('cell', { name: 'a2' })).toBeVisible()
  expect(screen.queryByRole('navigation')).toBeNull() // there is only one page
})

it('tells an empty register from a search or filter with no result', async () => {
  for (const path of ['/?search=x', '/?active=true']) {
    await start(path)
    const { unmount } = showTable([], 0)
    expect(screen.getByText('Nada encontrado')).toBeVisible()
    unmount()
  }
  await start('/?pageSize=50')
  showTable([], 0)
  expect(screen.getByText('Cadastre')).toBeVisible()
})

it('says what is on the screen and marks the current page', async () => {
  await start('/?page=3')
  showTable(['a'], 46)
  expect(screen.getByRole('status')).toHaveTextContent('Mostrando 41 a 46 de 46')
  expect(button('Página 3')).toHaveAttribute('aria-current', 'page')
  expect(button('Próxima página')).toBeDisabled()
})

it('opens a page as a step that the back button undoes, and keeps the rest', async () => {
  await start('/?search=a&other=x')
  const pushed = push()
  showTable(['a'], 46)
  await fireEvent.click(button('Página 2'))
  await waitFor(() => expect(url()).toBe('/?other=x&page=2&search=a'))
  expect(pushed).toHaveBeenCalledOnce()
})

it('changes how many items each page has and goes back to the first', async () => {
  await start('/?page=3')
  const pushed = push()
  showTable(['a'], 46)
  await fireEvent.update(screen.getByLabelText('Itens por página'), '50')
  await waitFor(() => expect(url()).toBe('/?pageSize=50'))
  expect(pushed).not.toHaveBeenCalled()
  expect(screen.getByRole('status')).toHaveTextContent('Mostrando 1 a 46 de 46')
})

it('offers the way back from a page beyond the last', async () => {
  await start('/?page=9')
  showTable([], 45)
  expect(screen.getByRole('status')).toHaveTextContent('45 no total')
  await fireEvent.click(button('Ir para a última página'))
  await waitFor(() => expect(url()).toBe('/?page=3'))
})

const showToolbar = () =>
  render(ListToolbar, {
    props: { searchLabel: 'Buscar', filters },
    global: { plugins: [router] },
  })
const type = (value: string) => fireEvent.update(screen.getByLabelText('Buscar'), value)

it('searches once, after the person stops typing, and goes back to page 1', async () => {
  await start('/?active=true&page=3')
  vi.useFakeTimers()
  const replaced = vi.spyOn(router, 'replace')
  showToolbar()
  await type('ca')
  await vi.advanceTimersByTimeAsync(200)
  await type('café ')
  await vi.advanceTimersByTimeAsync(299)
  expect(replaced).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(replaced).toHaveBeenCalledOnce()
  expect(router.currentRoute.value.query).toEqual({ active: 'true', search: 'café' })
  expect(screen.getByLabelText('Buscar')).toHaveValue('café ') // the space may start another word
})

it('filters as soon as an option is chosen', async () => {
  await start('/?page=3')
  showToolbar()
  await fireEvent.update(screen.getByLabelText('Situação'), 'true')
  await waitFor(() => expect(url()).toBe('/?active=true'))
})

it('follows the URL when the person goes back', async () => {
  await start('/?search=antigo')
  await router.push('/?search=novo')
  showToolbar()
  router.back()
  await waitFor(() => expect(screen.getByLabelText('Buscar')).toHaveValue('antigo'))
})

it('clears everything, and only offers it when there is something to clear', async () => {
  await start('/?search=a&active=true&page=2&pageSize=50')
  showToolbar()
  await fireEvent.click(button('Limpar'))
  await waitFor(() => expect(url()).toBe('/?pageSize=50'))
  expect(screen.getByLabelText('Buscar')).toHaveValue('')
  expect(screen.queryByRole('button', { name: 'Limpar' })).toBeNull()
})
