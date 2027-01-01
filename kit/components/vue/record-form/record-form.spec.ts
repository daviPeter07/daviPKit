import { fireEvent, render, screen, waitFor } from '@testing-library/vue'
import { beforeEach, expect, it, vi } from 'vitest'
import { z } from 'zod'
import type { FormErrors } from './form-errors'
import FormField from './FormField.vue'
import RecordForm from './RecordForm.vue'
import SelectField from './SelectField.vue'

const send = vi.fn<(data: unknown) => Promise<FormErrors | null>>()
const saved = vi.fn<() => void>()
const schema = z.object({
  name: z.string().trim().min(1, 'Informe o nome'),
  age: z.coerce.number().int('Use um número inteiro'),
  kind: z.string(),
})

beforeEach(() => {
  send.mockReset()
  saved.mockReset()
  render({
    components: { RecordForm, FormField, SelectField },
    setup: () => ({
      schema,
      send,
      saved,
      options: [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ],
    }),
    template: `
      <RecordForm :schema="schema" :send="send" @saved="saved">
        <FormField name="name" label="Nome" />
        <FormField name="age" label="Idade" hint="Em anos" default-value="7" />
        <SelectField name="kind" label="Tipo" :options="options" default-value="b" />
      </RecordForm>`,
  })
})

const fill = (label: string, value: string) => fireEvent.update(screen.getByLabelText(label), value)
const save = () => fireEvent.click(screen.getByRole('button'))

it('does not send what is invalid, and leads to the first error', async () => {
  await fill('Idade', '1.5')
  await save()
  await waitFor(() => expect(screen.getByLabelText('Nome')).toHaveFocus())
  expect(send).not.toHaveBeenCalled()
  expect(screen.getByLabelText('Nome')).toHaveAccessibleDescription('Informe o nome')
  expect(screen.getByLabelText('Idade')).toHaveAccessibleDescription('Use um número inteiro')

  await fill('Nome', 'Ana')
  expect(screen.getByLabelText('Nome')).toBeValid()
  expect(screen.getByLabelText('Idade')).toBeInvalid()
})

it('sends what the schema gives, starting from the default values, and says that it saved', async () => {
  send.mockResolvedValue(null)
  await fill('Nome', ' Ana ')
  await save()
  await waitFor(() => expect(saved).toHaveBeenCalledOnce())
  expect(send).toHaveBeenCalledExactlyOnceWith({ name: 'Ana', age: 7, kind: 'b' })
})

it('shows the errors of the API and keeps what was typed', async () => {
  send
    .mockResolvedValueOnce({ fields: { age: 'Muito novo' } })
    .mockResolvedValueOnce({ form: 'Já existe', fields: {} })
  await fill('Nome', 'Ana')
  await fill('Tipo', 'a')
  await save()
  await waitFor(() => expect(screen.getByLabelText('Idade')).toHaveFocus())
  expect(screen.getByLabelText('Idade')).toHaveAccessibleDescription('Muito novo')
  await save()
  expect(await screen.findByRole('alert')).toHaveTextContent('Já existe')
  expect(screen.getByLabelText('Nome')).toHaveValue('Ana')
  expect(screen.getByLabelText('Tipo')).toHaveValue('a')
  expect(saved).not.toHaveBeenCalled()
})

it('saves once, however many times Enter is pressed', async () => {
  let finish: (result: null) => void = () => {}
  send.mockReturnValue(new Promise((resolve) => (finish = resolve)))
  await fill('Nome', 'Ana')
  await save()
  expect(screen.getByRole('button', { name: 'Salvando…' })).toBeDisabled()
  await fireEvent.submit(screen.getByLabelText('Nome').closest('form')!)
  finish(null)
  await waitFor(() => expect(saved).toHaveBeenCalledOnce())
  expect(send).toHaveBeenCalledOnce()
})
