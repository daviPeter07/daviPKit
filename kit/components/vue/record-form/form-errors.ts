import type { InjectionKey, Ref } from 'vue'
import { z } from 'zod'

/** What went wrong: `form` for the whole form, `fields` by the name of the field. */
export type FormErrors = { form?: string; fields: Record<string, string> }

/** How the form tells each field its error. */
export const fieldErrors: InjectionKey<Ref<FormErrors['fields']>> = Symbol('fieldErrors')

z.config(z.locales.ptBR())

export function toFormErrors(error: z.ZodError): FormErrors {
  const errors: FormErrors = { fields: {} }
  for (const issue of error.issues) {
    const field = issue.path.join('.')
    if (field) errors.fields[field] ??= issue.message
    else errors.form ??= issue.message
  }
  return errors
}
