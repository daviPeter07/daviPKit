"use client";

import { useQueryStates } from "nuqs";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ListParams } from "./list-params";
import { Pagination } from "./pagination";
import { EmptyState } from "./states";

export type Column<T> = {
  header: string;
  cell: (row: T) => ReactNode;
  /** For numbers and money. */
  align?: "right";
  /** Hidden on narrow screens. */
  secondary?: boolean;
};

type Props<T> = {
  /** What the table lists, for who uses a screen reader. */
  caption: string;
  params: ListParams;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  total: number;
  /** The rows are still the ones of the previous page or search. */
  updating?: boolean;
  /** Shown when nothing was registered yet. */
  empty: ReactNode;
};

/** One page of a list, and the way to the others. */
export function DataTable<T>({ caption, params, columns, rows, rowKey, total, updating = false, empty }: Props<T>) {
  const [{ page, pageSize, ...rest }, setQuery] = useQueryStates(params);
  const filtered = Object.values(rest).some(Boolean);
  if (total === 0 && !filtered && !updating) return empty;

  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const className = (column: Column<T>) =>
    [column.align === "right" && "text-right tabular-nums", column.secondary && "hidden sm:table-cell"].filter(Boolean).join(" ");

  return (
    <div aria-busy={updating} className={`flex flex-col gap-4 transition-opacity ${updating ? "opacity-60" : ""}`}>
      {rows.length > 0 ? (
        <div className="rounded-lg border">
          <Table>
            <TableCaption className="sr-only">{caption}</TableCaption>
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column.header} scope="col" className={className(column)}>
                    {column.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={rowKey(row)}>
                  {columns.map((column) => (
                    <TableCell key={column.header} className={`whitespace-normal wrap-anywhere ${className(column)}`}>
                      {column.cell(row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : total > 0 && page > lastPage ? (
        <EmptyState
          title="Esta página não existe mais"
          description="A lista ficou menor."
          action={
            <Button variant="outline" onClick={() => setQuery({ page: lastPage })}>
              Ir para a última página
            </Button>
          }
        />
      ) : (
        <EmptyState title="Nada encontrado" description="Tente outra busca ou limpe os filtros." />
      )}
      {total > 0 && <Pagination params={params} total={total} />}
    </div>
  );
}
