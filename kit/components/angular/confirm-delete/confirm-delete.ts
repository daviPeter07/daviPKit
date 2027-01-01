import { Component, input, signal } from '@angular/core';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';

@Component({
  selector: 'app-confirm-delete',
  imports: [HlmAlertDialogImports, HlmButtonImports],
  template: `
    <!-- The focus starts on the safe choice. -->
    <hlm-alert-dialog
      autoFocus="[hlmAlertDialogCancel]"
      [state]="open() ? 'open' : 'closed'"
      [disableClose]="removing()"
      (stateChanged)="change($event === 'open')"
    >
      <button hlmAlertDialogTrigger hlmBtn type="button" variant="destructive">Excluir</button>
      <hlm-alert-dialog-content *hlmAlertDialogPortal>
        <hlm-alert-dialog-header>
          <h2 hlmAlertDialogTitle class="wrap-anywhere">Excluir “{{ name() }}”?</h2>
          <p hlmAlertDialogDescription>{{ consequence() }}</p>
        </hlm-alert-dialog-header>
        @if (error(); as text) {
          <p role="alert" class="text-sm text-destructive">{{ text }}</p>
        }
        <hlm-alert-dialog-footer>
          <button hlmAlertDialogCancel [disabled]="removing()">Cancelar</button>
          <button
            hlmBtn
            type="button"
            variant="destructive"
            [disabled]="removing()"
            (click)="confirm()"
          >
            {{ removing() ? 'Excluindo…' : 'Excluir' }}
          </button>
        </hlm-alert-dialog-footer>
      </hlm-alert-dialog-content>
    </hlm-alert-dialog>
  `,
})
export class ConfirmDelete {
  /** The record, as the person knows it: "Café". */
  readonly name = input.required<string>();
  /** What else happens. Change it when the record can be recovered or takes others with it. */
  readonly consequence = input('Não dá para desfazer.');
  /** Returns why it failed, or null when it worked. */
  readonly remove = input.required<() => Promise<string | null>>();
  readonly onRemoved = input<() => unknown>();

  protected readonly open = signal(false);
  protected readonly removing = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async confirm() {
    this.removing.set(true);
    this.error.set(await this.remove()());
    this.removing.set(false);
    if (this.error()) return;
    this.open.set(false);
    this.onRemoved()?.();
  }

  protected change(open: boolean) {
    this.error.set(null);
    this.open.set(open);
  }
}
