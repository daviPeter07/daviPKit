import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type ListQuery, listHref, toSearchParams } from "./list-query";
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
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  query: ListQuery<string>;
  pageSize: number;
  total: number;
  /** Shown when nothing was registered yet. */
  empty: ReactNode;
};

/** One page of a list, with the links to the others. Renders on the server. */
export function DataTable<T>({ caption, columns, rows, rowKey, query, pageSize, total, empty }: Props<T>) {
  const filtered = query.search !== "" || Object.keys(query.filters).length > 0;
  if (total === 0 && !filtered) return empty;

  const params = toSearchParams(query);
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const className = (column: Column<T>) =>
    [column.align === "right" && "text-right tabular-nums", column.secondary && "hidden sm:table-cell"].filter(Boolean).join(" ");

  return (
    <div className="flex flex-col gap-4">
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
      ) : total > 0 ? (
        <EmptyState
          title="Esta página não existe mais"
          description="A lista ficou menor."
          action={
            <Link href={listHref(params, { page: String(lastPage) })} className={buttonVariants({ variant: "outline" })}>
              Ir para a última página
            </Link>
          }
        />
      ) : (
        <EmptyState title="Nada encontrado" description="Tente outra busca ou limpe os filtros." />
      )}

      {total > 0 && (
        <nav aria-label="Páginas" className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
          <p role="status">
            {total.toLocaleString("pt-BR")} no total, página {query.page} de {lastPage}
          </p>
          <div className="flex gap-2">
            <PageLink params={params} page={query.page - 1} lastPage={lastPage} label="Anterior" />
            <PageLink params={params} page={query.page + 1} lastPage={lastPage} label="Próxima" />
          </div>
        </nav>
      )}
    </div>
  );
}

function PageLink({ params, page, lastPage, label }: { params: URLSearchParams; page: number; lastPage: number; label: string }) {
  if (page < 1 || page > lastPage) return null;
  return (
    <Link href={listHref(params, { page: String(page) })} className={buttonVariants({ variant: "outline", size: "sm" })}>
      {label}
    </Link>
  );
}
