import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { type Filter, injectListQuery } from './list-query';

let nextId = 0;

/** Search and filters of a list. They live in the URL. */
@Component({
  selector: 'app-list-toolbar',
  imports: [HlmButtonImports, HlmInputImports, HlmLabelImports, HlmNativeSelectImports],
  template: `
    <div role="search" class="flex flex-wrap items-end gap-3">
      <div class="flex min-w-48 flex-1 flex-col gap-1.5">
        <label hlmLabel [for]="id + '-search'">{{ searchLabel() }}</label>
        <input
          #box
          hlmInput
          type="search"
          autocomplete="off"
          [id]="id + '-search'"
          [value]="text()"
          (input)="type(box.value)"
          (keydown.enter)="search()"
        />
      </div>
      @for (filter of filters(); track filter.name) {
        <div class="flex flex-col gap-1.5">
          <label hlmLabel [for]="id + '-' + filter.name">{{ filter.label }}</label>
          <hlm-native-select
            [selectId]="id + '-' + filter.name"
            [value]="query().filters[filter.name] ?? ''"
            (valueChange)="choose(filter.name, $event)"
          >
            <option hlmNativeSelectOption value="">Todos</option>
            @for (option of filter.options; track option.value) {
              <option hlmNativeSelectOption [value]="option.value">{{ option.label }}</option>
            }
          </hlm-native-select>
        </div>
      }
      @if (dirty()) {
        <button hlmBtn type="button" variant="ghost" (click)="clear()">Limpar</button>
      }
    </div>
  `,
})
export class ListToolbar {
  readonly searchLabel = input.required<string>();
  readonly filters = input<Filter[]>([]);

  protected readonly id = `list-toolbar-${nextId++}`;
  private readonly list = injectListQuery(this.filters);
  protected readonly query = this.list.query;
  protected readonly text = signal('');
  protected readonly dirty = computed(
    () => this.text() !== '' || Object.keys(this.query().filters).length > 0,
  );
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    // The URL changed from outside, such as with the back button.
    effect(() => {
      const { search } = this.query();
      if (search !== untracked(this.text).trim()) this.text.set(search);
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected type(text: string) {
    this.text.set(text);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.search(), 300);
  }

  protected search() {
    clearTimeout(this.timer);
    const search = this.text().trim();
    if (search !== this.query().search) this.list.change({ search });
  }

  protected choose(name: string, value: string | null | undefined) {
    const chosen = { ...this.query().filters };
    if (value) chosen[name] = value;
    else delete chosen[name];
    this.list.change({ filters: chosen });
  }

  protected clear() {
    clearTimeout(this.timer);
    this.text.set('');
    this.list.change({ search: '', filters: {} });
  }
}
