import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { type Column, DataTable } from "@/components/kit/data-table";
import { readListQuery, type SearchParams, toSearchParams } from "@/components/kit/list-query";
import type { Filter } from "@/components/kit/list-toolbar";
import { EmptyState } from "@/components/kit/states";
import { can } from "@/modules/auth/user";
import { formatMoney } from "@/shared/money";
import { listProducts, type Product } from "./products";

export const productFilters: Filter[] = [
  {
    name: "active",
    label: "Situação",
    options: [
      { value: "true", label: "Ativos" },
      { value: "false", label: "Inativos" },
    ],
  },
];

const columns = (canWrite: boolean): Column<Product>[] => [
  {
    header: "Nome",
    cell: ({ id, name }) =>
      canWrite ? (
        <Link href={`/products/${id}`} className="font-medium underline-offset-4 hover:underline">
          {name}
        </Link>
      ) : (
        name
      ),
  },
  {
    header: "Situação",
    cell: ({ active }) => <Badge variant={active ? "secondary" : "outline"}>{active ? "Ativo" : "Inativo"}</Badge>,
    secondary: true,
  },
  { header: "Preço", cell: ({ price }) => formatMoney(price), align: "right" },
];

export async function ProductList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = readListQuery(await searchParams, { active: ["true", "false"] });
  const [{ items, pageSize, total }, canWrite] = await Promise.all([listProducts(toSearchParams(query)), can("products:write")]);
  return (
    <DataTable
      caption="Produtos"
      columns={columns(canWrite)}
      rows={items}
      rowKey={(product) => product.id}
      query={query}
      pageSize={pageSize}
      total={total}
      empty={
        <EmptyState
          title="Nenhum produto ainda"
          description={canWrite ? "Cadastre o primeiro para começar." : "Quando alguém cadastrar, eles aparecem aqui."}
          action={canWrite && <NewProductLink />}
        />
      }
    />
  );
}

export const NewProductLink = () => (
  <Link href="/products/new" className={buttonVariants()}>
    Novo produto
  </Link>
);
