import type { Metadata } from "next";
import { Suspense } from "react";
import { can } from "@/modules/auth/user";
import { ProductForm } from "@/modules/products/product-form";
import { ProductList } from "@/modules/products/product-list";

export const metadata: Metadata = { title: "Produtos" };

export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">Produtos</h1>
      <Suspense>
        <NewProduct />
      </Suspense>
      <Suspense fallback={<p className="text-muted-foreground">Carregando…</p>}>
        <ProductList query={searchParams} />
      </Suspense>
    </main>
  );
}

async function NewProduct() {
  return (await can("products:write")) && <ProductForm />;
}
