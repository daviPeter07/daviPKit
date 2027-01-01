"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/shared/field";
import { fullLoad } from "@/shared/full-load";
import { type FormErrors, send } from "@/shared/problem";
import { nextPage } from "./next-page";

export function LoginForm() {
  const [errors, setErrors] = useState<FormErrors>({ fields: {} });
  const [sending, setSending] = useState(false);

  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSending(true);
    const failed = await send("POST", "/api/auth/login", { email: data.get("email"), password: data.get("password") });
    if (failed) {
      setErrors(failed);
      setSending(false);
      return;
    }
    fullLoad(nextPage(window.location.search, window.location.origin));
  }

  return (
    // post, so that the password never goes to the URL if the script does not load.
    <form method="post" onSubmit={enter} noValidate className="flex flex-col gap-4">
      <Field name="email" label="E-mail" type="email" autoComplete="username" error={errors.fields.email} autoFocus />
      <Field name="password" label="Senha" type="password" autoComplete="current-password" error={errors.fields.password} />
      {errors.form && (
        <p role="alert" className="text-sm text-destructive">
          {errors.form}
        </p>
      )}
      <Button type="submit" disabled={sending}>
        {sending ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
