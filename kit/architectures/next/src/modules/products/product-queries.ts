import { queryOptions } from "@tanstack/react-query";
import { type Filter, listParams, type ListQuery, listUrl } from "@/components/kit/list-params";
import type { Page } from "@/shared/page";
import { getJson } from "@/shared/problem";

/** Used on both sides: the server loads the first page, and the browser the next ones. */

export type Product = { id: string; name: string; price: string; active: boolean; createdAt: string; updatedAt: string };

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

export const productParams = listParams(productFilters);

export const productsUrl = (query: ListQuery) => listUrl("/api/products", productParams, query);

/** Every query of products starts with it. Invalidate it after a change. */
export const productsKey = ["products"];

export const productsQuery = (query: ListQuery) =>
  queryOptions({
    queryKey: [...productsKey, "list", query],
    queryFn: ({ signal }) => getJson<Page<Product>>(productsUrl(query), signal),
  });
