import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  contentChildren,
  Directive,
  inject,
  input,
  TemplateRef,
} from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { ListPagination } from './list-pagination';
import { type Filter, injectListQuery } from './list-query';
import { EmptyState } from './states';

/**
 * A column and how each cell looks. `of` are the same rows of the table, and is
 * how the template knows their type:
 *
 *     <ng-template appColumn header="Nome" [of]="products" let-product>{{ product.name }}</ng-template>
 */
@Directive({ selector: 'ng-template[appColumn]' })
export class Column<T> {
  readonly header = input.required<string>();
  readonly of = input.required<readonly T[]>();
  /** For numbers and money. */
  readonly align = input<'right'>();
  /** Hidden on narrow screens. */
  readonly secondary = input(false, { transform: booleanAttribute });

  readonly cell = inject<TemplateRef<{ $implicit: T }>>(TemplateRef);
  readonly style = computed(() =>
    [
      this.align() === 'right' && 'text-right tabular-nums',
      this.secondary() && 'hidden sm:table-cell',
    ]
      .filter(Boolean)
      .join(' '),
  );

  // Only for the compiler, which reads the types and never calls it.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard<T>(_: Column<T>, context: unknown): context is { $implicit: T } {
    return true;
  }
}

/** One page of a list, and the way to the others. Its columns are `<ng-template appColumn>`. */
@Component({
  selector: 'app-data-table',
  imports: [NgTemplateOutlet, EmptyState, ListPagination, HlmButtonImports, HlmTableImports],
  template: `
    @if (total() === 0 && !filtered() && !updating()) {
      <!-- Shown when nothing was registered yet. -->
      <ng-content select="[empty]" />
    } @else {
      <div
        class="flex flex-col gap-4 transition-opacity"
        [class.opacity-60]="updating()"
        [attr.aria-busy]="updating()"
      >
        @if (rows().length > 0) {
          <div class="rounded-lg border">
            <div hlmTableContainer>
              <table hlmTable>
                <caption hlmTableCaption class="sr-only">
                  {{
                    caption()
                  }}
                </caption>
                <thead hlmTableHeader>
                  <tr hlmTableRow>
                    @for (column of columns(); track column) {
                      <th hlmTableHead scope="col" [class]="column.style()">
                        {{ column.header() }}
                      </th>
                    }
                  </tr>
                </thead>
                <tbody hlmTableBody>
                  @for (row of rows(); track rowKey()(row)) {
                    <tr hlmTableRow>
                      @for (column of columns(); track column) {
                        <td
                          hlmTableCell
                          [class]="'whitespace-normal wrap-anywhere ' + column.style()"
                        >
                          <ng-container
                            *ngTemplateOutlet="column.cell; context: { $implicit: row }"
                          />
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        } @else if (total() > 0 && query().page > lastPage()) {
          <app-empty-state heading="Esta página não existe mais" description="A lista ficou menor.">
            <button hlmBtn type="button" variant="outline" (click)="change({ page: lastPage() })">
              Ir para a última página
            </button>
          </app-empty-state>
        } @else {
          <app-empty-state
            heading="Nada encontrado"
            description="Tente outra busca ou limpe os filtros."
          />
        }
        @if (total() > 0) {
          <app-list-pagination [total]="total()" [filters]="filters()" />
        }
      </div>
    }
  `,
})
export class DataTable<T> {
  /** What the table lists, for who uses a screen reader. */
  readonly caption = input.required<string>();
  readonly rows = input.required<readonly T[]>();
  readonly rowKey = input.required<(row: T) => string>();
  readonly total = input.required<number>();
  /** The same filters of the toolbar. */
  readonly filters = input<Filter[]>([]);
  /** The rows are still the ones of the previous page or search. */
  readonly updating = input(false);

  protected readonly columns = contentChildren<Column<T>>(Column);
  private readonly list = injectListQuery(this.filters);
  protected readonly query = this.list.query;
  protected readonly change = this.list.change;
  protected readonly filtered = computed(
    () => this.query().search !== '' || Object.keys(this.query().filters).length > 0,
  );
  protected readonly lastPage = computed(() =>
    Math.max(1, Math.ceil(this.total() / this.query().pageSize)),
  );
}
