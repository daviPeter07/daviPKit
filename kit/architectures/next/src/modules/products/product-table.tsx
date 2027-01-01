"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useQueryStates } from "nuqs";
import { type Column, DataTable } from "@/components/kit/data-table";
import { ListToolbar } from "@/components/kit/list-toolbar";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/kit/states";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatMoney } from "@/shared/money";
import { type Product, productFilters, productParams, productsQuery } from "./product-queries";

const columns = (canWrite: boolean): Column<Product>[] => [ // dp:auth
// dp:no-auth| const columns: Column<Product>[] = [
  {
    header: "Nome",
    // dp:auth {
    cell: ({ id, name }) =>
      canWrite ? (
        <Link href={`/products/${id}`} className="font-medium underline-offset-4 hover:underline">
          {name}
        </Link>
      ) : (
        name
      ),
    // dp:auth }
    // dp:no-auth| cell: ({ id, name }) => (
    // dp:no-auth|   <Link href={`/products/${id}`} className="font-medium underline-offset-4 hover:underline">
    // dp:no-auth|     {name}
    // dp:no-auth|   </Link>
    // dp:no-auth| ),
  },
  {
    header: "Situação",
    cell: ({ active }) => <Badge variant={active ? "secondary" : "outline"}>{active ? "Ativo" : "Inativo"}</Badge>,
    secondary: true,
  },
  { header: "Preço", cell: ({ price }) => formatMoney(price), align: "right" },
];

export const ProductToolbar = () => (
  <ListToolbar params={productParams} searchLabel="Buscar por nome" filters={productFilters} />
);

export function ProductTable({ canWrite }: { canWrite: boolean }) { // dp:auth
// dp:no-auth| export function ProductTable() {
  const [query] = useQueryStates(productParams);
  // The previous rows stay while the next ones arrive, so that the screen does not blink.
  const { data, isPending, isPlaceholderData, refetch } = useQuery({ ...productsQuery(query), placeholderData: keepPreviousData });

  if (isPending) return <ListSkeleton />;
  if (!data) return <ErrorState title="Não foi possível carregar os produtos" onRetry={() => refetch()} />;
  return (
    <DataTable
      caption="Produtos"
      params={productParams}
      columns={columns(canWrite)} // dp:auth
      // dp:no-auth| columns={columns}
      rows={data.items}
      rowKey={(product) => product.id}
      total={data.total}
      updating={isPlaceholderData}
      empty={
        <EmptyState
          title="Nenhum produto ainda"
          // dp:auth {
          description={canWrite ? "Cadastre o primeiro para começar." : "Quando alguém cadastrar, eles aparecem aqui."}
          action={canWrite && <NewProductLink />}
          // dp:auth }
          // dp:no-auth| description="Cadastre o primeiro para começar."
          // dp:no-auth| action={<NewProductLink />}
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
