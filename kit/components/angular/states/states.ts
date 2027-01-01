import { Component, computed, input, output } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmEmptyImports } from '@spartan-ng/helm/empty';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';

/** While a list or a form is on its way. */
@Component({
  selector: 'app-list-skeleton',
  imports: [HlmSkeletonImports],
  template: `
    <div role="status" class="flex flex-col gap-3">
      <span class="sr-only">Carregando…</span>
      @for (row of lines(); track row) {
        <hlm-skeleton class="h-10 w-full" />
      }
    </div>
  `,
})
export class ListSkeleton {
  readonly rows = input(5);
  protected readonly lines = computed(() => Array.from({ length: this.rows() }, (_, row) => row));
}

/** Its content is what the person can do about it, such as a button. */
@Component({
  selector: 'app-empty-state',
  imports: [HlmEmptyImports],
  host: { class: 'flex flex-1' },
  template: `
    <hlm-empty class="border">
      <div hlmEmptyHeader>
        <div hlmEmptyTitle>{{ heading() }}</div>
        @if (description(); as text) {
          <div hlmEmptyDescription>{{ text }}</div>
        }
      </div>
      <div hlmEmptyContent class="empty:hidden"><ng-content /></div>
    </hlm-empty>
  `,
})
export class EmptyState {
  readonly heading = input.required<string>();
  readonly description = input<string>();
}

/** Say what the person can do, not what broke. */
@Component({
  selector: 'app-error-state',
  imports: [EmptyState, HlmButtonImports],
  template: `
    <div role="alert">
      <app-empty-state [heading]="heading()" [description]="description()">
        <button hlmBtn type="button" (click)="retry.emit()">Tentar de novo</button>
      </app-empty-state>
    </div>
  `,
})
export class ErrorState {
  readonly heading = input.required<string>();
  readonly description = input<string>();
  readonly retry = output();
}
