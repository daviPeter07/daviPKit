import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@/components/kit/states";
import { allow } from "@/modules/auth/user"; // dp:auth
import { ProductForm } from "@/modules/products/product-form";
import { getProduct } from "@/modules/products/products";

export const metadata: Metadata = { title: "Editar produto" };

export default function EditProductPage({ params }: PageProps<"/products/[id]">) {
  return (
    <div className="flex w-full max-w-lg flex-col gap-6">
      <h1 className="text-2xl font-semibold">Editar produto</h1>
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <EditProduct params={params} />
      </Suspense>
    </div>
  );
}

async function EditProduct({ params }: Pick<PageProps<"/products/[id]">, "params">) {
  await allow("products:write"); // dp:auth
  const product = await getProduct((await params).id);
  return <ProductForm key={product.updatedAt} product={product} />;
}
