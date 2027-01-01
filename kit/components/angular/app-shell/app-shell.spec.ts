import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { screen } from '@testing-library/dom';
import { expect, it } from 'vitest';
import { AppShell, currentItem } from './app-shell';

const items = ['/', '/products', '/products/reports', '/prod'].map((to) => ({ to, label: to }));

@Component({
  imports: [AppShell],
  template: `<app-shell name="Loja" [items]="items">
    <h1>Novo</h1>
    <p user>Ana</p>
  </app-shell>`,
})
class Page {
  protected readonly items = items;
}

it('marks the item of the page, also in its subpages', async () => {
  TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: Page }])] });
  const harness = await RouterTestingHarness.create('/products/new?page=2');
  await harness.fixture.whenStable();
  expect(screen.getByRole('link', { current: 'page' })).toHaveAttribute('href', '/products');
  expect(screen.getByRole('heading', { name: 'Novo' })).toBeVisible();
  expect(screen.getByText('Ana')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Pular para o conteúdo' })).toHaveAttribute(
    'href',
    '/products/new?page=2#content',
  );
});

it.each([
  ['/', '/'],
  ['/products', '/products'],
  ['/products/1', '/products'],
  ['/products/reports/2', '/products/reports'],
  ['/productsx', undefined],
])('in %s the current item is %s', (path, to) => {
  expect(currentItem(items, path)).toBe(to);
});
