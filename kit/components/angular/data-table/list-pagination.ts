import { Component, computed, input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { type Filter, injectListQuery, PAGE_SIZES } from './list-query';
import { pageNumbers } from './page-numbers';

let nextId = 0;

/** "Mostrando 21 a 40 de 46", the pages and how many items each one has. */
@Component({
  selector: 'app-list-pagination',
  imports: [NgIcon, HlmButtonImports, HlmLabelImports, HlmNativeSelectImports],
  template: `
    <div
      class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm text-muted-foreground"
    >
      <p role="status">{{ shown() }}</p>
      <div class="flex items-center gap-2">
        <label hlmLabel class="font-normal" [for]="id">Itens por página</label>
        <hlm-native-select
          size="sm"
          [selectId]="id"
          [value]="query().pageSize + ''"
          (valueChange)="change({ pageSize: +($event ?? 0) })"
        >
          @for (size of sizes; track size) {
            <option hlmNativeSelectOption [value]="size">{{ size }}</option>
          }
        </hlm-native-select>
      </div>
      @if (lastPage() > 1) {
        <nav aria-label="Páginas" class="flex items-center gap-1">
          <button
            hlmBtn
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Página anterior"
            [disabled]="query().page <= 1"
            (click)="open(query().page - 1)"
          >
            <ng-icon [svg]="previousIcon" />
          </button>
          @for (item of pages(); track $index) {
            @if (item === null) {
              <span aria-hidden="true" class="w-5 text-center">…</span>
            } @else {
              <button
                hlmBtn
                type="button"
                size="sm"
                class="min-w-7 px-1.5 tabular-nums"
                [variant]="item === query().page ? 'default' : 'ghost'"
                [attr.aria-label]="'Página ' + item"
                [attr.aria-current]="item === query().page ? 'page' : null"
                (click)="open(item)"
              >
                {{ item }}
              </button>
            }
          }
          <button
            hlmBtn
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Próxima página"
            [disabled]="query().page >= lastPage()"
            (click)="open(query().page + 1)"
          >
            <ng-icon [svg]="nextIcon" />
          </button>
        </nav>
      }
    </div>
  `,
})
export class ListPagination {
  readonly total = input.required<number>();
  readonly filters = input<Filter[]>([]);

  protected readonly id = `list-page-size-${nextId++}`;
  protected readonly sizes = PAGE_SIZES;
  protected readonly previousIcon = lucideChevronLeft;
  protected readonly nextIcon = lucideChevronRight;

  private readonly list = injectListQuery(this.filters);
  protected readonly query = this.list.query;
  protected readonly change = this.list.change;
  protected readonly lastPage = computed(() =>
    Math.max(1, Math.ceil(this.total() / this.query().pageSize)),
  );
  protected readonly pages = computed(() => pageNumbers(this.query().page, this.lastPage()));

  protected readonly shown = computed(() => {
    const { page, pageSize } = this.query();
    const total = this.total();
    const number = (value: number) => value.toLocaleString('pt-BR');
    const first = (page - 1) * pageSize + 1;
    if (first > total) return `${number(total)} no total`;
    return `Mostrando ${number(first)} a ${number(Math.min(page * pageSize, total))} de ${number(total)}`;
  });

  protected async open(page: number) {
    await this.change({ page });
    window.scrollTo({ top: 0 });
  }
}
