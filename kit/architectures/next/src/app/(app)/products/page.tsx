import type { Metadata } from "next";
import { Suspense } from "react";
import { ListToolbar } from "@/components/kit/list-toolbar";
import { ListSkeleton } from "@/components/kit/states";
import { can } from "@/modules/auth/user";
import { NewProductLink, ProductList, productFilters } from "@/modules/products/product-list";

export const metadata: Metadata = { title: "Produtos" };

export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <>
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Produtos</h1>
        <Suspense>
          <Actions />
        </Suspense>
      </div>
      <Suspense>
        <ListToolbar searchLabel="Buscar por nome" filters={productFilters} />
      </Suspense>
      <Suspense fallback={<ListSkeleton />}>
        <ProductList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const Actions = async () => (await can("products:write")) && <NewProductLink />;
