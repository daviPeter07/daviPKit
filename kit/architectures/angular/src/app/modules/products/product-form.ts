import { Component, inject, input, linkedSignal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import * as z from 'zod';
import { ConfirmDelete } from '@/components/kit/confirm-delete';
import { SelectField, TextField } from '@/components/kit/fields';
import { RecordForm, zodForm } from '@/components/kit/record-form';
import { moneyToInput, parseMoney } from '@/shared/money';
import { type Product, Products } from './products';

const schema = z.object({
  name: z.string().trim().min(1, 'Informe o nome').max(120),
  price: z
    .string()
    .transform(parseMoney)
    .pipe(z.string().regex(/^\d{1,12}(\.\d{1,2})?$/, 'Informe um valor como 10,50')),
  active: z.string().transform((value) => value === 'true'),
});

/** Creates a product or, when it receives one, edits it. */
@Component({
  selector: 'app-product-form',
  imports: [RouterLink, ConfirmDelete, RecordForm, SelectField, TextField, HlmButtonImports],
  template: `
    <app-record-form [fields]="fields" [schema]="schema" [send]="save" [onSaved]="close">
      <app-text-field label="Nome" [field]="fields.name" />
      <app-text-field label="Preço" inputmode="decimal" placeholder="0,00" [field]="fields.price" />
      <app-select-field label="Situação" [field]="fields.active" [options]="situations" />
      <ng-container ngProjectAs="[actions]">
        <a hlmBtn variant="ghost" routerLink="/products">Cancelar</a>
        @if (product(); as saved) {
          <app-confirm-delete
            class="ml-auto"
            [name]="saved.name"
            [remove]="remove"
            [onRemoved]="close"
          />
        }
      </ng-container>
    </app-record-form>
  `,
})
export class ProductForm {
  private readonly products = inject(Products);
  private readonly router = inject(Router);

  readonly product = input<Product>();

  protected readonly schema = schema;
  protected readonly situations = [
    { value: 'true', label: 'Ativo' },
    { value: 'false', label: 'Inativo' },
  ];
  private readonly model = linkedSignal(() => {
    const product = this.product();
    return {
      name: product?.name ?? '',
      price: product ? moneyToInput(product.price) : '',
      active: String(product?.active ?? true),
    };
  });
  protected readonly fields = zodForm(this.model, schema);

  protected readonly save = (data: z.output<typeof schema>) =>
    this.products.save(data, this.product()?.id);

  protected readonly remove = () => this.products.remove(this.product()?.id ?? '');

  protected readonly close = async () => {
    await this.router.navigateByUrl('/products');
    // After leaving, so that it does not load again the product of this page.
    await this.products.refresh();
  };
}
