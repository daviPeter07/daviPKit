import { fireEvent, render, screen, waitFor } from '@testing-library/vue'
import { beforeEach, expect, it, vi } from 'vitest'
import ConfirmDelete from './ConfirmDelete.vue'

const remove = vi.fn<() => Promise<string | null>>()
const removed = vi.fn<() => void>()

beforeEach(async () => {
  remove.mockReset()
  removed.mockReset()
  render(ConfirmDelete, { props: { name: 'Café', remove, onRemoved: removed } })
  await fireEvent.click(screen.getByRole('button', { name: 'Excluir' }))
  await screen.findByRole('alertdialog', { name: 'Excluir “Café”?' })
})

const confirm = () => fireEvent.click(screen.getByRole('button', { name: 'Excluir' }))

it('starts on the safe choice and removes nothing until it is confirmed', async () => {
  await waitFor(() => expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus())
  await fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  expect(remove).not.toHaveBeenCalled()
})

it('removes and tells who uses it', async () => {
  remove.mockResolvedValue(null)
  await confirm()
  await waitFor(() => expect(removed).toHaveBeenCalledOnce())
})

it('cannot be closed while it removes', async () => {
  remove.mockReturnValue(new Promise(() => {}))
  await confirm()
  await fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' })
  expect(screen.getByRole('button', { name: 'Excluindo…' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled()
})

it('stays open with the reason when it fails', async () => {
  remove.mockResolvedValue('O produto tem vendas')
  await confirm()
  expect(await screen.findByRole('alert')).toHaveTextContent('O produto tem vendas')
  expect(screen.getByRole('button', { name: 'Excluir' })).toBeEnabled()
  expect(removed).not.toHaveBeenCalled()
})
