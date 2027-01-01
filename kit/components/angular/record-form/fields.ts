import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { type FieldTree, FormField } from '@angular/forms/signals';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { RecordForm } from './record-form';

let nextId = 0;

/** The label, the hint and the error around any control. */
@Component({
  selector: 'app-field-frame',
  imports: [HlmLabelImports],
  template: `
    <div class="flex flex-col gap-1.5">
      <label hlmLabel [for]="id()">{{ label() }}</label>
      <ng-content />
      @if (note(); as text) {
        <p
          class="text-sm"
          [id]="id() + '-note'"
          [class]="error() ? 'text-destructive' : 'text-muted-foreground'"
        >
          {{ text }}
        </p>
      }
    </div>
  `,
})
class FieldFrame {
  readonly id = input.required<string>();
  readonly label = input.required<string>();
  readonly error = input<string>();
  readonly hint = input<string>();
  protected readonly note = computed(() => this.error() ?? this.hint());
}

/** What every field has. */
function injectField(field: () => FieldTree<string>, hint: () => string | undefined) {
  const form = inject(RecordForm, { optional: true });
  const id = `field-${nextId++}`;
  const error = computed(() =>
    !form || form.tried() ? field()().errors()[0]?.message : undefined,
  );
  const note = computed(() => (error() || hint() ? `${id}-note` : null));
  return { id, error, note };
}

/** A text field. */
@Component({
  selector: 'app-text-field',
  imports: [FieldFrame, FormField, HlmInputImports],
  template: `
    <app-field-frame [id]="my.id" [label]="label()" [error]="my.error()" [hint]="hint()">
      <input
        hlmInput
        [id]="my.id"
        [formField]="field()"
        [type]="type()"
        [attr.autocomplete]="autocomplete()"
        [attr.inputmode]="inputmode()"
        [attr.placeholder]="placeholder()"
        [forceInvalid]="!!my.error()"
        [aria-describedby]="my.note()"
        [aria-invalid]="!!my.error()"
      />
    </app-field-frame>
  `,
})
export class TextField {
  readonly field = input.required<FieldTree<string>>();
  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly type = input<'text' | 'email' | 'password'>('text');
  readonly autocomplete = input('off');
  readonly inputmode = input<'decimal' | 'numeric' | 'tel'>();
  readonly placeholder = input<string>();
  /** Starts with the focus when the page opens. */
  readonly autofocus = input(false, { transform: booleanAttribute });
  protected readonly my = injectField(this.field, this.hint);

  constructor() {
    afterNextRender(() => {
      if (this.autofocus()) this.field()().focusBoundControl();
    });
  }
}

/** A choice. */
@Component({
  selector: 'app-select-field',
  imports: [FieldFrame, FormField, HlmNativeSelectImports],
  template: `
    <app-field-frame [id]="my.id" [label]="label()" [error]="my.error()" [hint]="hint()">
      <hlm-native-select
        class="w-full"
        [selectId]="my.id"
        [formField]="field()"
        [forceInvalid]="!!my.error()"
      >
        @for (option of options(); track option.value) {
          <option hlmNativeSelectOption [value]="option.value">{{ option.label }}</option>
        }
      </hlm-native-select>
    </app-field-frame>
  `,
})
export class SelectField {
  readonly field = input.required<FieldTree<string>>();
  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly options = input.required<{ value: string; label: string }[]>();
  protected readonly my = injectField(this.field, this.hint);

  constructor() {
    // spartan has no input for the description of the select inside it.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      const note = this.my.note();
      const select = host.querySelector('select');
      if (note) select?.setAttribute('aria-describedby', note);
      else select?.removeAttribute('aria-describedby');
    });
  }
}
