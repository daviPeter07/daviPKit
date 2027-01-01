"use client";

import { type ComponentProps, createContext, type FormEvent, type ReactNode, use, useEffect, useId, useRef, useState, useTransition } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

z.config(z.locales.ptBR());

/** What went wrong: `form` for the whole form, `fields` by the name of the field. */
export type FormErrors = { form?: string; fields: Record<string, string> };

const ErrorsContext = createContext<FormErrors["fields"]>({});

type Props<S extends z.ZodType> = {
  /** Receives the fields as text, by name, and gives what `send` needs. */
  schema: S;
  /** Returns what went wrong, or null when it worked. */
  send: (data: z.output<S>) => Promise<FormErrors | null>;
  onSaved: () => void;
  submitLabel?: string;
  savingLabel?: string;
  /** Next to the save button, such as a link to go back. */
  actions?: ReactNode;
  children: ReactNode;
};

export function RecordForm<S extends z.ZodType>({
  schema,
  send,
  onSaved,
  submitLabel = "Salvar",
  savingLabel = "Salvando…",
  actions,
  children,
}: Props<S>) {
  const form = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FormErrors>({ fields: {} });
  const [saving, startSaving] = useTransition();

  // Next keeps the last pages hidden, with what was typed. Leaving one starts
  // the form again, or "new" would open with the record that was just saved.
  const [visit, setVisit] = useState(0);
  useEffect(
    () => () => {
      setVisit((last) => last + 1);
      setErrors({ fields: {} });
    },
    [],
  );

  function show(failed: FormErrors) {
    setErrors(failed);
    const fields = [...(form.current?.elements ?? [])] as HTMLInputElement[];
    fields.find((field) => field.name in failed.fields)?.focus();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const result = schema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!result.success) return show(toErrors(result.error));
    startSaving(async () => {
      const failed = await send(result.data);
      // In a transition too, so that it keeps saying "Salvando" until the next page opens.
      startSaving(() => (failed ? show(failed) : onSaved()));
    });
  }

  function forget(event: FormEvent<HTMLFormElement>) {
    const { name } = event.target as HTMLInputElement;
    if (!(name in errors.fields)) return;
    setErrors({ ...errors, fields: Object.fromEntries(Object.entries(errors.fields).filter(([field]) => field !== name)) });
  }

  return (
    // post, so that the fields never go to the URL if the script does not load.
    <form ref={form} method="post" onSubmit={submit} onChange={forget} noValidate className="flex flex-col gap-5">
      <ErrorsContext key={visit} value={errors.fields}>{children}</ErrorsContext>
      {errors.form && (
        <p role="alert" className="text-sm text-destructive">
          {errors.form}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? savingLabel : submitLabel}
        </Button>
        {actions}
      </div>
    </form>
  );
}

function toErrors(error: z.ZodError): FormErrors {
  const errors: FormErrors = { fields: {} };
  for (const issue of error.issues) {
    const field = issue.path.join(".");
    if (field) errors.fields[field] ??= issue.message;
    else errors.form ??= issue.message;
  }
  return errors;
}

type FieldProps = { name: string; label: string; hint?: string };

/** A text field. Takes everything that an input takes. */
export function Field({ name, label, hint, ...input }: FieldProps & Omit<ComponentProps<"input">, "id">) {
  return (
    <FieldFrame name={name} label={label} hint={hint}>
      {(aria) => <Input name={name} autoComplete="off" {...aria} {...input} />}
    </FieldFrame>
  );
}

/** A choice. Its children are `<NativeSelectOption>`. */
export function SelectField({ name, label, hint, ...select }: FieldProps & Omit<ComponentProps<typeof NativeSelect>, "id">) {
  return (
    <FieldFrame name={name} label={label} hint={hint}>
      {(aria) => <NativeSelect name={name} className="w-full" {...aria} {...select} />}
    </FieldFrame>
  );
}

type Aria = { id: string; "aria-invalid": boolean; "aria-describedby"?: string };

function FieldFrame({ name, label, hint, children }: FieldProps & { children: (aria: Aria) => ReactNode }) {
  const id = useId(); // the name may repeat in a page that Next keeps hidden
  const error = use(ErrorsContext)[name];
  const note = error ?? hint;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": note && `${id}-note` })}
      {note && (
        <p id={`${id}-note`} className={`text-sm ${error ? "text-destructive" : "text-muted-foreground"}`}>
          {note}
        </p>
      )}
    </div>
  );
}
