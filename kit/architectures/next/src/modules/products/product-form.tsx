"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseMoney } from "@/shared/money";
import { type FormErrors, send } from "@/shared/problem";

export function ProductForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<FormErrors>({ fields: {} });
  const [saving, startSaving] = useTransition();

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    startSaving(async () => {
      const failed = await send("POST", "/api/products", {
        name: data.get("name"),
        price: parseMoney(String(data.get("price"))),
      });
      setErrors(failed ?? { fields: {} });
      if (failed) return;
      form.reset();
      router.refresh();
    });
  }

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-4 rounded-lg border p-4">
      <h2 className="font-medium">Novo produto</h2>
      <Field name="name" label="Nome" error={errors.fields.name} />
      <Field name="price" label="Preço" error={errors.fields.price} inputMode="decimal" placeholder="0,00" />
      {errors.form && (
        <p role="alert" className="text-sm text-destructive">
          {errors.form}
        </p>
      )}
      <Button type="submit" disabled={saving} className="self-start">
        {saving ? "Salvando…" : "Salvar"}
      </Button>
    </form>
  );
}

type FieldProps = { name: string; label: string; error?: string } & Pick<
  React.ComponentProps<"input">,
  "inputMode" | "placeholder"
>;

function Field({ name, label, error, ...input }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        autoComplete="off"
        aria-invalid={Boolean(error)}
        aria-describedby={error && `${name}-error`}
        {...input}
      />
      {error && (
        <p id={`${name}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
