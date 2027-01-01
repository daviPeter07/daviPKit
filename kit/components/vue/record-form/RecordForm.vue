<script setup lang="ts" generic="S extends z.ZodType">
import { computed, nextTick, provide, ref, useTemplateRef } from 'vue'
import type { z } from 'zod'
import { Button } from '@/components/ui/button'
import { fieldErrors, type FormErrors, toFormErrors } from './form-errors'

const {
  schema,
  send,
  onSaved,
  submitLabel = 'Salvar',
  savingLabel = 'Salvando…',
} = defineProps<{
  /** Receives the fields as text, by name, and gives what `send` needs. */
  schema: S
  /** Returns what went wrong, or null when it worked. */
  send: (data: z.output<S>) => Promise<FormErrors | null>
  /** `@saved`. If it opens another page, return its promise: it keeps saying "Salvando" until then. */
  onSaved?: () => unknown
  submitLabel?: string
  savingLabel?: string
}>()

defineSlots<{
  /** The fields: FormField and SelectField. */
  default(): unknown
  /** Next to the save button, such as a link to go back. */
  actions?(): unknown
}>()

const form = useTemplateRef('form')
const errors = ref<FormErrors>({ fields: {} })
const saving = ref(false)
provide(
  fieldErrors,
  computed(() => errors.value.fields),
)

async function show(failed: FormErrors) {
  errors.value = failed
  await nextTick()
  const fields = [...(form.value?.elements ?? [])] as HTMLInputElement[]
  fields.find((field) => field.name in failed.fields)?.focus()
}

async function submit() {
  if (saving.value || !form.value) return
  const result = schema.safeParse(Object.fromEntries(new FormData(form.value)))
  if (!result.success) return show(toFormErrors(result.error))
  saving.value = true
  try {
    const failed = await send(result.data)
    if (failed) await show(failed)
    else await onSaved?.()
  } finally {
    saving.value = false
  }
}

/** Changing a field removes its error. */
function forget(event: Event) {
  const fields = { ...errors.value.fields }
  delete fields[(event.target as HTMLInputElement).name]
  errors.value = { ...errors.value, fields }
}
</script>

<template>
  <!-- post, so that the fields never go to the URL if the script does not load. -->
  <form
    ref="form"
    method="post"
    novalidate
    class="flex flex-col gap-5"
    @submit.prevent="submit"
    @input="forget"
  >
    <slot />
    <p v-if="errors.form" role="alert" class="text-sm text-destructive">{{ errors.form }}</p>
    <div class="flex flex-wrap items-center gap-2">
      <Button type="submit" :disabled="saving">{{ saving ? savingLabel : submitLabel }}</Button>
      <slot name="actions" />
    </div>
  </form>
</template>
