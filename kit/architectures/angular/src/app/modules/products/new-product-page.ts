import { Component } from '@angular/core';
import { ProductForm } from './product-form';

@Component({
  selector: 'app-new-product-page',
  imports: [ProductForm],
  template: `
    <div class="flex w-full max-w-lg flex-col gap-6">
      <h1 class="text-2xl font-semibold">Novo produto</h1>
      <app-product-form />
    </div>
  `,
})
export class NewProductPage {}
