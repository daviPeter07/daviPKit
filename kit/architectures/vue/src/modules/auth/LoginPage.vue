<script setup lang="ts">
import { z } from 'zod'
import FormField from '@/components/kit/FormField.vue'
import RecordForm from '@/components/kit/RecordForm.vue'
import { send } from '@/shared/api'
import { fullLoad } from '@/shared/full-load'
import { nextPage } from './next-page'

const schema = z.object({
  email: z.string().trim().pipe(z.email('Informe um e-mail válido')),
  password: z.string().min(1, 'Informe a senha'),
})

const login = (data: z.output<typeof schema>) => send('POST', '/api/auth/login', data)
const open = () => fullLoad(nextPage(window.location.search, window.location.origin))
</script>

<template>
  <main class="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center gap-6 p-6">
    <h1 class="text-2xl font-semibold">Entrar em __NAME__</h1>
    <RecordForm
      :schema="schema"
      :send="login"
      submit-label="Entrar"
      saving-label="Entrando…"
      @saved="open"
    >
      <FormField name="email" label="E-mail" type="email" autocomplete="username" autofocus />
      <FormField name="password" label="Senha" type="password" autocomplete="current-password" />
    </RecordForm>
  </main>
</template>
