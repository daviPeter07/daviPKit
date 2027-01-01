import { apiGet, type Page } from "@/shared/api";

export type Product = { id: string; name: string; price: string; createdAt: string; updatedAt: string };

export const listProducts = (query: { page: number; search: string }) =>
  apiGet<Page<Product>>(`/api/products?${new URLSearchParams({ page: String(query.page), search: query.search })}`);
