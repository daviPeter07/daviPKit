"use client";

import { z } from "zod";
import { Field, RecordForm } from "@/components/kit/record-form";
import { fullLoad } from "@/shared/full-load";
import { send } from "@/shared/problem";
import { nextPage } from "./next-page";

const schema = z.object({
  email: z.string().trim().pipe(z.email("Informe um e-mail válido")),
  password: z.string().min(1, "Informe a senha"),
});

export function LoginForm() {
  return (
    <RecordForm
      schema={schema}
      send={(data) => send("POST", "/api/auth/login", data)}
      onSaved={() => fullLoad(nextPage(window.location.search, window.location.origin))}
      submitLabel="Entrar"
      savingLabel="Entrando…"
    >
      <Field name="email" label="E-mail" type="email" autoComplete="username" autoFocus />
      <Field name="password" label="Senha" type="password" autoComplete="current-password" />
    </RecordForm>
  );
}
