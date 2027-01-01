import { Component, computed, inject, signal } from '@angular/core'; // dp:auth
// dp:no-auth| import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { injectQuery, keepPreviousData } from '@tanstack/angular-query';
import { Column, DataTable } from '@/components/kit/data-table';
import { injectListQuery } from '@/components/kit/list-query';
import { ListToolbar } from '@/components/kit/list-toolbar';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/kit/states';
import { CurrentUser } from '@/modules/auth/user'; // dp:auth
import { formatMoney } from '@/shared/money';
import { type Product, productFilters, Products } from './products';

@Component({
  selector: 'app-products-page',
  host: { class: 'contents' },
  imports: [
    RouterLink,
    Column,
    DataTable,
    EmptyState,
    ErrorState,
    ListSkeleton,
    ListToolbar,
    HlmBadgeImports,
    HlmButtonImports,
  ],
  template: `
    <div class="flex min-h-9 flex-wrap items-center justify-between gap-3">
      <h1 class="text-2xl font-semibold">Produtos</h1>
      <!-- dp:auth { -->
      @if (canWrite()) {
        <a hlmBtn routerLink="/products/new">Novo produto</a>
      }
      <!-- dp:auth } -->
      <!-- dp:no-auth| <a hlmBtn routerLink="/products/new">Novo produto</a> -->
    </div>
    <app-list-toolbar searchLabel="Buscar por nome" [filters]="filters()" />
    @if (products.data(); as page) {
      <app-data-table
        caption="Produtos"
        [rows]="page.items"
        [rowKey]="key"
        [total]="page.total"
        [filters]="filters()"
        [updating]="products.isPlaceholderData()"
      >
        <ng-template appColumn header="Nome" [of]="page.items" let-product>
          <!-- dp:auth { -->
          @if (canWrite()) {
            <a
              class="font-medium underline-offset-4 hover:underline"
              [routerLink]="['/products', product.id]"
              >{{ product.name }}</a
            >
          } @else {
            {{ product.name }}
          }
          <!-- dp:auth } -->
          <!-- dp:no-auth| <a -->
          <!-- dp:no-auth|   class="font-medium underline-offset-4 hover:underline" -->
          <!-- dp:no-auth|   [routerLink]="['/products', product.id]" -->
          <!-- dp:no-auth|   >{{ product.name }}</a -->
          <!-- dp:no-auth| > -->
        </ng-template>
        <ng-template appColumn header="Situação" secondary [of]="page.items" let-product>
          <span hlmBadge [variant]="product.active ? 'secondary' : 'outline'">
            {{ product.active ? 'Ativo' : 'Inativo' }}
          </span>
        </ng-template>
        <ng-template appColumn header="Preço" align="right" [of]="page.items" let-product>
          {{ money(product.price) }}
        </ng-template>
        <app-empty-state
          empty
          heading="Nenhum produto ainda"
          <!-- dp:auth { -->
          [description]="
            canWrite()
              ? 'Cadastre o primeiro para começar.'
              : 'Quando alguém cadastrar, eles aparecem aqui.'
          "
          <!-- dp:auth } -->
          <!-- dp:no-auth| description="Cadastre o primeiro para começar." -->
        >
          <!-- dp:auth { -->
          @if (canWrite()) {
            <a hlmBtn routerLink="/products/new">Novo produto</a>
          }
          <!-- dp:auth } -->
          <!-- dp:no-auth| <a hlmBtn routerLink="/products/new">Novo produto</a> -->
        </app-empty-state>
      </app-data-table>
    } @else if (products.isPending()) {
      <app-list-skeleton />
    } @else {
      <app-error-state
        heading="Não foi possível carregar os produtos"
        (retry)="products.refetch()"
      />
    }
  `,
})
export class ProductsPage {
  private readonly service = inject(Products);
  private readonly me = inject(CurrentUser); // dp:auth

  protected readonly filters = signal(productFilters);
  protected readonly canWrite = computed(() => this.me.can('products:write')); // dp:auth
  protected readonly money = formatMoney;
  protected readonly key = (product: Product) => product.id;

  private readonly query = injectListQuery(this.filters).query;
  // The previous rows stay while the next ones arrive, so that the screen does not blink.
  protected readonly products = injectQuery(() => ({
    ...this.service.list(this.query()),
    placeholderData: keepPreviousData,
  }));
}
