import { notFound } from "next/navigation";
import { z } from "zod";
import { apiGet } from "@/shared/api";
import type { Product } from "./product-queries";

export const getProduct = (id: string) => (z.uuid().safeParse(id).success ? apiGet<Product>(`/api/products/${id}`) : notFound());
