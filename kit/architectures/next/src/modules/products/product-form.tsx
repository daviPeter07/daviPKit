"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { ConfirmDelete } from "@/components/kit/confirm-delete";
import { Field, RecordForm, SelectField } from "@/components/kit/record-form";
import { buttonVariants } from "@/components/ui/button";
import { NativeSelectOption } from "@/components/ui/native-select";
import { moneyToInput, parseMoney } from "@/shared/money";
import { send } from "@/shared/problem";
import { type Product, productsKey } from "./product-queries";

const schema = z.object({
  name: z.string().trim().min(1, "Informe o nome").max(120),
  price: z
    .string()
    .transform(parseMoney)
    .pipe(z.string().regex(/^\d{1,12}(\.\d{1,2})?$/, "Informe um valor como 10,50")),
  active: z.enum(["true", "false"]).transform((value) => value === "true"),
});

/** Creates a product or, when it receives one, edits it. */
export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const path = product ? `/api/products/${product.id}` : "/api/products";

  function close() {
    queryClient.invalidateQueries({ queryKey: productsKey });
    router.push("/products");
    router.refresh(); // the edit page was read on the server and may be in memory
  }

  return (
    <RecordForm
      schema={schema}
      send={(data) => send(product ? "PATCH" : "POST", path, data)}
      onSaved={close}
      actions={
        <>
          <Link href="/products" className={buttonVariants({ variant: "ghost" })}>
            Cancelar
          </Link>
          {product && (
            <span className="ml-auto">
              <ConfirmDelete
                name={product.name}
                remove={async () => (await send("DELETE", path))?.form ?? null}
                onRemoved={close}
              />
            </span>
          )}
        </>
      }
    >
      <Field name="name" label="Nome" defaultValue={product?.name} />
      <Field
        name="price"
        label="Preço"
        inputMode="decimal"
        placeholder="0,00"
        defaultValue={product && moneyToInput(product.price)}
      />
      <SelectField name="active" label="Situação" defaultValue={String(product?.active ?? true)}>
        <NativeSelectOption value="true">Ativo</NativeSelectOption>
        <NativeSelectOption value="false">Inativo</NativeSelectOption>
      </SelectField>
    </RecordForm>
  );
}
