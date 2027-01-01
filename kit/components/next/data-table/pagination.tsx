"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useQueryStates } from "nuqs";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { type ListParams, PAGE_SIZES } from "./list-params";

const number = (value: number) => value.toLocaleString("pt-BR");

/** "Mostrando 21 a 40 de 46", the pages and how many items each one has. */
export function Pagination({ params, total }: { params: ListParams; total: number }) {
  const id = useId();
  const [{ page, pageSize }, setQuery] = useQueryStates(params);
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const first = (page - 1) * pageSize + 1;

  // Unlike search and filters, each page is a step that the back button undoes.
  const open = (next: number) => setQuery({ page: next }, { history: "push", scroll: true });

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm text-muted-foreground">
      <p role="status">
        {first > total
          ? `${number(total)} no total`
          : `Mostrando ${number(first)} a ${number(Math.min(page * pageSize, total))} de ${number(total)}`}
      </p>
      <div className="flex items-center gap-2">
        <Label htmlFor={`${id}-size`} className="font-normal">
          Itens por página
        </Label>
        <NativeSelect
          id={`${id}-size`}
          size="sm"
          value={pageSize}
          onChange={(event) => setQuery({ pageSize: Number(event.target.value) as typeof pageSize, page: null })}
        >
          {PAGE_SIZES.map((size) => (
            <NativeSelectOption key={size} value={size}>
              {size}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      {lastPage > 1 && (
        <nav aria-label="Páginas" className="flex items-center gap-1">
          <Button variant="outline" size="icon-sm" aria-label="Página anterior" disabled={page <= 1} onClick={() => open(page - 1)}>
            <ChevronLeft />
          </Button>
          {pageNumbers(page, lastPage).map((item, index) =>
            item === null ? (
              <span key={`gap-${index}`} aria-hidden className="w-5 text-center">
                …
              </span>
            ) : (
              <Button
                key={item}
                variant={item === page ? "default" : "ghost"}
                size="sm"
                className="min-w-7 px-1.5 tabular-nums"
                aria-label={`Página ${item}`}
                aria-current={item === page ? "page" : undefined}
                onClick={() => open(item)}
              >
                {item}
              </Button>
            ),
          )}
          <Button variant="outline" size="icon-sm" aria-label="Próxima página" disabled={page >= lastPage} onClick={() => open(page + 1)}>
            <ChevronRight />
          </Button>
        </nav>
      )}
    </div>
  );
}

/** Up to 7 items: the first, the last and the ones around the current. null is a gap. */
export function pageNumbers(page: number, lastPage: number): (number | null)[] {
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
  if (lastPage <= 7) return range(1, lastPage);
  if (page <= 4) return [...range(1, 5), null, lastPage];
  if (page >= lastPage - 3) return [1, null, ...range(lastPage - 4, lastPage)];
  return [1, null, page - 1, page, page + 1, null, lastPage];
}
