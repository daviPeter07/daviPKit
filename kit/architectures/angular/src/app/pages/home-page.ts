import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, HlmButtonImports],
  template: `
    <div class="flex flex-col items-start gap-4">
      <h1 class="text-2xl font-semibold">__NAME__</h1>
      <p class="text-muted-foreground">
        O projeto está no ar. Produtos é o módulo de exemplo: use como modelo e depois apague.
      </p>
      <a hlmBtn routerLink="/products">Ver produtos</a>
    </div>
  `,
})
export class HomePage {}
