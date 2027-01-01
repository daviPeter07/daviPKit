import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { createLoader, type SearchParams } from "nuqs/server";
import { can } from "@/modules/auth/user";
import { apiGet } from "@/shared/api";
import type { Page } from "@/shared/page";
import { getQueryClient } from "@/shared/query-client";
import { type Product, productParams, productsQuery, productsUrl } from "./product-queries";
import { ProductTable } from "./product-table";

const loadQuery = createLoader(productParams);

/** Loads what the URL asks for, so that the page arrives ready. From there on, the browser takes over. */
export async function ProductList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await loadQuery(searchParams);
  const client = getQueryClient();
  const [canWrite] = await Promise.all([
    can("products:write"),
    client.query({ ...productsQuery(query), queryFn: () => apiGet<Page<Product>>(productsUrl(query)) }),
  ]);
  return (
    <HydrationBoundary state={dehydrate(client)}>
      <ProductTable canWrite={canWrite} />
    </HydrationBoundary>
  );
}
