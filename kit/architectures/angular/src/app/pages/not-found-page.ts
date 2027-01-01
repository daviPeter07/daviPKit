import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { EmptyState } from '@/components/kit/states';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink, EmptyState, HlmButtonImports],
  host: { class: 'flex flex-1' },
  template: `
    <app-empty-state
      heading="Não encontramos esta página"
      description="Ela pode ter sido excluída, ou você não tem acesso a ela." <!-- dp:auth -->
      <!-- dp:no-auth| description="Ela pode ter sido excluída ou mudado de endereço." -->
    >
      <a hlmBtn variant="outline" routerLink="/">Ir para o início</a>
    </app-empty-state>
  `,
})
export class NotFoundPage {}
