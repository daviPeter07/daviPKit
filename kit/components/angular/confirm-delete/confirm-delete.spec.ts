import { inputBinding } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fireEvent, screen, waitFor } from '@testing-library/dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmDelete } from './confirm-delete';

const remove = vi.fn<() => Promise<string | null>>();
const removed = vi.fn<() => void>();

beforeEach(async () => {
  remove.mockReset();
  removed.mockReset();
  const fixture = TestBed.createComponent(ConfirmDelete, {
    bindings: [
      inputBinding('name', () => 'Café'),
      inputBinding('remove', () => remove),
      inputBinding('onRemoved', () => removed),
    ],
  });
  await fixture.whenStable();
  fireEvent.click(screen.getByRole('button', { name: 'Excluir' }));
  await screen.findByRole('alertdialog', { name: 'Excluir “Café”?' });
});

const confirm = () => fireEvent.click(screen.getByRole('button', { name: 'Excluir' }));

it('starts on the safe choice and removes nothing until it is confirmed', async () => {
  await waitFor(() => expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus());
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  expect(remove).not.toHaveBeenCalled();
});

it('removes and tells who uses it', async () => {
  remove.mockResolvedValue(null);
  confirm();
  await waitFor(() => expect(removed).toHaveBeenCalledOnce());
});

it('cannot be closed while it removes', async () => {
  remove.mockReturnValue(new Promise(() => undefined));
  confirm();
  expect(await screen.findByRole('button', { name: 'Excluindo…' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
  fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape', keyCode: 27 });
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(screen.getByRole('alertdialog')).toBeVisible();
});

it('stays open with the reason when it fails', async () => {
  remove.mockResolvedValue('O produto tem vendas');
  confirm();
  expect(await screen.findByRole('alert')).toHaveTextContent('O produto tem vendas');
  expect(screen.getByRole('button', { name: 'Excluir' })).toBeEnabled();
  expect(removed).not.toHaveBeenCalled();
});
