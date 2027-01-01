import type { Metadata } from "next";
import { Suspense } from "react"; // dp:auth
import { ListSkeleton } from "@/components/kit/states"; // dp:auth
import { allow } from "@/modules/auth/user"; // dp:auth
import { ProductForm } from "@/modules/products/product-form";

export const metadata: Metadata = { title: "Novo produto" };

export default function NewProductPage() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-6">
      <h1 className="text-2xl font-semibold">Novo produto</h1>
      {/* dp:auth { */}
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <NewProduct />
      </Suspense>
      {/* dp:auth } */}
      {/* dp:no-auth| <ProductForm /> */}
    </div>
  );
}
// dp:auth {

async function NewProduct() {
  await allow("products:write");
  return <ProductForm />;
}
// dp:auth }
