import { Component, inject, signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { Api } from '@/shared/api';
import { FULL_LOAD } from '@/shared/full-load';
import { CurrentUser } from './user';

@Component({
  selector: 'app-user-menu',
  imports: [HlmButtonImports],
  template: `
    <div class="flex items-center justify-between gap-3 text-sm">
      <div class="min-w-0">
        <p class="truncate font-medium">{{ user()?.name }}</p>
        <p class="truncate text-muted-foreground">{{ user()?.email }}</p>
      </div>
      <button
        hlmBtn
        type="button"
        variant="outline"
        size="sm"
        [disabled]="state() === 'leaving'"
        (click)="leave()"
      >
        {{ state() === 'failed' ? 'Tentar de novo' : 'Sair' }}
      </button>
    </div>
  `,
})
export class UserMenu {
  private readonly api = inject(Api);
  private readonly fullLoad = inject(FULL_LOAD);
  protected readonly user = inject(CurrentUser).user;
  protected readonly state = signal<'idle' | 'leaving' | 'failed'>('idle');

  protected async leave() {
    this.state.set('leaving');
    // Who leaves a shared computer has to know that the session is still open.
    if (await this.api.send('POST', '/api/auth/logout')) this.state.set('failed');
    else this.fullLoad('/login');
  }
}
