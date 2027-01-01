import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { fireEvent, screen, waitFor } from '@testing-library/dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Column, DataTable } from './data-table';
import type { Filter } from './list-query';
import { ListToolbar } from './list-toolbar';

const filters: Filter[] = [
  { name: 'active', label: 'Situação', options: [{ value: 'true', label: 'Ativos' }] },
];
const rows = signal<string[]>([]);
const total = signal(0);

@Component({
  imports: [DataTable, Column],
  template: `
    <app-data-table
      caption="Itens"
      [rows]="rows()"
      [rowKey]="key"
      [total]="total()"
      [filters]="filters"
    >
      <ng-template appColumn header="Nome" [of]="rows()" let-row>{{ row }}</ng-template>
      <p empty>Cadastre</p>
    </app-data-table>
  `,
})
class TablePage {
  protected readonly rows = rows;
  protected readonly total = total;
  protected readonly filters = filters;
  protected readonly key = (row: string) => row;
}

@Component({
  imports: [ListToolbar],
  template: `<app-list-toolbar searchLabel="Buscar" [filters]="filters" />`,
})
class ToolbarPage {
  protected readonly filters = filters;
}

const url = () => TestBed.inject(Router).url;
const button = (name: string) => screen.getByRole('button', { name });

async function open(path: string, page: typeof TablePage | typeof ToolbarPage) {
  TestBed.configureTestingModule({ providers: [provideRouter([{ path: '', component: page }])] });
  const harness = await RouterTestingHarness.create(path);
  await harness.fixture.whenStable();
}
async function showTable(path: string, newRows: string[], newTotal: number) {
  rows.set(newRows);
  total.set(newTotal);
  await open(path, TablePage);
}
const choose = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const type = (value: string) =>
  fireEvent.input(screen.getByLabelText('Buscar'), { target: { value } });

beforeEach(() => vi.stubGlobal('scrollTo', () => undefined));
afterEach(() => vi.useRealTimers());

it('shows the rows, with a name for who cannot see the table', async () => {
  await showTable('/', ['a1', 'a2'], 2);
  expect(screen.getByRole('table', { name: 'Itens' })).toBeVisible();
  expect(screen.getByRole('cell', { name: 'a2' })).toBeVisible();
  expect(screen.queryByRole('navigation')).toBeNull(); // there is only one page
});

it.each(['/?search=x', '/?active=true'])('says that %s found nothing', async (path) => {
  await showTable(path, [], 0);
  expect(screen.getByText('Nada encontrado')).toBeVisible();
});

it('tells an empty register apart', async () => {
  await showTable('/?pageSize=50', [], 0);
  expect(screen.getByText('Cadastre')).toBeVisible();
});

it('says what is on the screen and marks the current page', async () => {
  await showTable('/?page=3', ['a'], 46);
  expect(screen.getByRole('status')).toHaveTextContent('Mostrando 41 a 46 de 46');
  expect(button('Página 3')).toHaveAttribute('aria-current', 'page');
  expect(button('Próxima página')).toBeDisabled();
});

it('opens a page as a step that the back button undoes, and keeps the rest', async () => {
  await showTable('/?search=a&other=x', ['a'], 46);
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
  fireEvent.click(button('Página 2'));
  await waitFor(() => expect(url()).toBe('/?other=x&page=2&search=a'));
  expect(navigate.mock.lastCall?.[1]?.replaceUrl).toBe(false);
});

it('changes how many items each page has and goes back to the first', async () => {
  await showTable('/?page=3', ['a'], 46);
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
  expect(screen.getByLabelText('Itens por página')).toHaveValue('20');
  choose('Itens por página', '50');
  await waitFor(() => expect(url()).toBe('/?pageSize=50'));
  expect(navigate.mock.lastCall?.[1]?.replaceUrl).toBe(true);
  await waitFor(() =>
    expect(screen.getByRole('status')).toHaveTextContent('Mostrando 1 a 46 de 46'),
  );
});

it('offers the way back from a page beyond the last', async () => {
  await showTable('/?page=9', [], 45);
  expect(screen.getByRole('status')).toHaveTextContent('45 no total');
  fireEvent.click(button('Ir para a última página'));
  await waitFor(() => expect(url()).toBe('/?page=3'));
});

it('searches once, after the person stops typing, and goes back to page 1', async () => {
  await open('/?active=true&page=3', ToolbarPage);
  vi.useFakeTimers();
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
  type('ca');
  await vi.advanceTimersByTimeAsync(200);
  type('café ');
  await vi.advanceTimersByTimeAsync(299);
  expect(navigate).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(50);
  expect(navigate).toHaveBeenCalledOnce();
  expect(url()).toBe('/?search=caf%C3%A9&active=true');
  expect(screen.getByLabelText('Buscar')).toHaveValue('café '); // the space may start another word
});

it('filters as soon as an option is chosen, and shows the one of the URL', async () => {
  await open('/?page=3', ToolbarPage);
  choose('Situação', 'true');
  await waitFor(() => expect(url()).toBe('/?active=true'));
});

it('follows the URL when it changes from outside', async () => {
  await open('/?search=novo&active=true', ToolbarPage);
  expect(screen.getByLabelText('Situação')).toHaveValue('true');
  await TestBed.inject(Router).navigateByUrl('/?search=antigo');
  await waitFor(() => expect(screen.getByLabelText('Buscar')).toHaveValue('antigo'));
});

it('clears everything, and only offers it when there is something to clear', async () => {
  await open('/?search=a&active=true&page=2&pageSize=50', ToolbarPage);
  fireEvent.click(button('Limpar'));
  await waitFor(() => expect(url()).toBe('/?pageSize=50'));
  expect(screen.getByLabelText('Buscar')).toHaveValue('');
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Limpar' })).toBeNull());
});
