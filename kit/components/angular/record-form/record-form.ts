import { Component, computed, input, signal, type WritableSignal } from '@angular/core';
import { type FieldTree, form, submit, validateStandardSchema } from '@angular/forms/signals';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import * as z from 'zod';
import ptBR from 'zod/v4/locales/pt-BR.js';

z.config(ptBR());

/** What went wrong: `form` for the whole form, `fields` by the name of the field. */
export interface FormErrors {
  form?: string;
  fields: Record<string, string>;
}

/** The fields of a form, validated with Zod. The schema may change the type of a field, such as text to number. */
export function zodForm<T extends object, R>(model: WritableSignal<T>, schema: z.ZodType<R, T>) {
  // Angular only uses the errors, but its types ask for a schema that changes nothing.
  return form(model, (path) => validateStandardSchema(path as never, schema as never));
}

/**
 * Create and edit with one form. Its content are the fields of `zodForm`, and
 * what has `actions` goes next to the save button.
 */
@Component({
  selector: 'app-record-form',
  imports: [HlmButtonImports],
  template: `
    <!-- post, so that the fields never go to the URL if the script does not load. -->
    <form method="post" novalidate class="flex flex-col gap-5" (submit)="save($event)">
      <ng-content />
      @if (error(); as text) {
        <p role="alert" class="text-sm text-destructive">{{ text }}</p>
      }
      <div class="flex flex-wrap items-center gap-2">
        <button hlmBtn type="submit" [disabled]="saving()">
          {{ saving() ? savingLabel() : submitLabel() }}
        </button>
        <ng-content select="[actions]" />
      </div>
    </form>
  `,
})
export class RecordForm<T extends object, R> {
  readonly fields = input.required<FieldTree<T>>();
  /** The same of the fields. Gives what `send` needs. */
  readonly schema = input.required<z.ZodType<R, T>>();
  /** Returns what went wrong, or null when it worked. */
  readonly send = input.required<(data: R) => Promise<FormErrors | null>>();
  /** If it opens another page, return its promise: it keeps saying "Salvando" until then. */
  readonly onSaved = input<() => unknown>();
  readonly submitLabel = input('Salvar');
  readonly savingLabel = input('Salvando…');

  /** The errors only appear after the first try, and not while the person fills the form. */
  readonly tried = signal(false);
  protected readonly saving = computed(() => this.fields()().submitting());
  private readonly refused = signal<string | undefined>(undefined);
  protected readonly error = computed(
    () => this.refused() ?? (this.tried() ? this.fields()().errors()[0]?.message : undefined),
  );

  protected async save(event: Event) {
    event.preventDefault();
    if (this.saving()) return;
    this.tried.set(true);
    this.refused.set(undefined);
    const fields = this.fields();
    await submit(fields, async () => {
      const failed = await this.send()(this.schema().parse(fields().value()));
      if (!failed) {
        await this.onSaved()?.();
        return undefined;
      }
      this.refused.set(failed.form);
      return Object.entries(failed.fields).map(([name, message]) => ({
        kind: 'api',
        message,
        fieldTree: (fields as Record<string, FieldTree<unknown>>)[name] ?? fields,
      }));
    });
    fields()
      .errorSummary()
      .find((error) => error.fieldTree !== fields)
      ?.fieldTree()
      .focusBoundControl();
  }
}
