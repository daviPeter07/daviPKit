import { Component, computed, inject, input } from '@angular/core';
import { injectQuery } from '@tanstack/angular-query';
import { ErrorState, ListSkeleton } from '@/components/kit/states';
import { NotFoundPage } from '@/pages/not-found-page';
import { statusOf } from '@/shared/api';
import { ProductForm } from './product-form';
import { Products } from './products';

@Component({
  selector: 'app-edit-product-page',
  host: { class: 'contents' },
  imports: [ErrorState, ListSkeleton, NotFoundPage, ProductForm],
  template: `
    @if (missing()) {
      <app-not-found-page />
    } @else {
      <div class="flex w-full max-w-lg flex-col gap-6">
        <h1 class="text-2xl font-semibold">Editar produto</h1>
        @if (product.data(); as saved) {
          <app-product-form [product]="saved" />
        } @else if (product.isError()) {
          <app-error-state heading="Não foi possível abrir o produto" (retry)="product.refetch()" />
        } @else {
          <app-list-skeleton [rows]="3" />
        }
      </div>
    }
  `,
})
export class EditProductPage {
  private readonly products = inject(Products);

  /** From the address of the page. */
  readonly id = input.required<string>();
  protected readonly product = injectQuery(() => this.products.detail(this.id()));
  // An id that nobody has answers 404, and one that is not even an id answers 422.
  protected readonly missing = computed(() =>
    [404, 422].includes(statusOf(this.product.error()) ?? 0),
  );
}
