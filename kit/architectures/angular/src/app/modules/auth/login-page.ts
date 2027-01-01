import { Component, inject, signal } from '@angular/core';
import * as z from 'zod';
import { TextField } from '@/components/kit/fields';
import { RecordForm, zodForm } from '@/components/kit/record-form';
import { Api } from '@/shared/api';
import { FULL_LOAD } from '@/shared/full-load';
import { nextPage } from './next-page';

const schema = z.object({
  email: z.string().trim().pipe(z.email('Informe um e-mail válido')),
  password: z.string().min(1, 'Informe a senha'),
});

@Component({
  selector: 'app-login-page',
  imports: [RecordForm, TextField],
  template: `
    <main class="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center gap-6 p-6">
      <h1 class="text-2xl font-semibold">Entrar em __NAME__</h1>
      <app-record-form
        submitLabel="Entrar"
        savingLabel="Entrando…"
        [fields]="fields"
        [schema]="schema"
        [send]="login"
        [onSaved]="open"
      >
        <app-text-field
          label="E-mail"
          type="email"
          autocomplete="username"
          autofocus
          [field]="fields.email"
        />
        <app-text-field
          label="Senha"
          type="password"
          autocomplete="current-password"
          [field]="fields.password"
        />
      </app-record-form>
    </main>
  `,
})
export class LoginPage {
  private readonly api = inject(Api);
  private readonly fullLoad = inject(FULL_LOAD);
  protected readonly schema = schema;
  protected readonly fields = zodForm(signal({ email: '', password: '' }), schema);

  protected readonly login = (data: z.output<typeof schema>) =>
    this.api.send('POST', '/api/auth/login', data);

  protected readonly open = () =>
    this.fullLoad(nextPage(window.location.search, window.location.origin));
}
