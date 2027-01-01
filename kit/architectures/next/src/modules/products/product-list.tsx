import Form from "next/form";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoney } from "@/shared/money";
import { listProducts } from "./products";

export type ProductQuery = { page?: string | string[]; search?: string | string[] };

export async function ProductList({ query }: { query: Promise<ProductQuery> }) {
  const params = await query;
  const search = typeof params.search === "string" ? params.search : "";
  const { items, page, pageSize, total } = await listProducts({ page: toPage(params.page), search });
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const href = (to: number) => `/products?${new URLSearchParams({ ...(search && { search }), page: String(to) })}`;

  return (
    <section className="flex flex-col gap-4">
      <Form action="/products" role="search" className="flex gap-2">
        <Input key={search} name="search" defaultValue={search} placeholder="Buscar por nome" aria-label="Buscar por nome" />
        <Button type="submit" variant="outline">
          Buscar
        </Button>
      </Form>

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
          {search ? `Nenhum produto com “${search}”.` : "Nenhum produto cadastrado ainda."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead className="text-right">Preço</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((product) => (
              <TableRow key={product.id}>
                <TableCell className="whitespace-normal wrap-anywhere">{product.name}</TableCell>
                <TableCell className="text-right tabular-nums">{formatMoney(product.price)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <nav aria-label="Páginas" className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {total} {total === 1 ? "produto" : "produtos"}, página {page} de {lastPage}
        </span>
        <span className="flex gap-2">
          {page > 1 && (
            <Link href={href(Math.min(page - 1, lastPage))} className={buttonVariants({ variant: "outline", size: "sm" })}>
              Anterior
            </Link>
          )}
          {page < lastPage && (
            <Link href={href(page + 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>
              Próxima
            </Link>
          )}
        </span>
      </nav>
    </section>
  );
}

const toPage = (value: unknown) => {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
};
