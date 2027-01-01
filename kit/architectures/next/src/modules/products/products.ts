import { notFound } from "next/navigation";
import { z } from "zod";
import { apiGet, type Page } from "@/shared/api";

export type Product = { id: string; name: string; price: string; active: boolean; createdAt: string; updatedAt: string };

export const listProducts = (query: URLSearchParams) => apiGet<Page<Product>>(`/api/products?${query}`);

export const getProduct = (id: string) => (z.uuid().safeParse(id).success ? apiGet<Product>(`/api/products/${id}`) : notFound());
