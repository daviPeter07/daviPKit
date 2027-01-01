import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fireEvent, screen, waitFor } from '@testing-library/dom';
import { beforeEach, expect, it, vi } from 'vitest';
import * as z from 'zod';
import { SelectField, TextField } from './fields';
import { type FormErrors, RecordForm, zodForm } from './record-form';

const send = vi.fn<(data: unknown) => Promise<FormErrors | null>>();
const saved = vi.fn<() => void>();
const schema = z.object({
  name: z.string().trim().min(1, 'Informe o nome'),
  age: z.string().transform(Number).pipe(z.number().int('Use um número inteiro')),
  kind: z.string(),
});

@Component({
  imports: [RecordForm, TextField, SelectField],
  template: `
    <app-record-form [fields]="fields" [schema]="schema" [send]="send" [onSaved]="saved">
      <app-text-field label="Nome" [field]="fields.name" />
      <app-text-field label="Idade" hint="Em anos" [field]="fields.age" />
      <app-select-field label="Tipo" hint="Um dos dois" [field]="fields.kind" [options]="options" />
      <a actions href="/">Cancelar</a>
    </app-record-form>
  `,
})
class FormPage {
  protected readonly schema = schema;
  protected readonly fields = zodForm(signal({ name: '', age: '7', kind: 'b' }), schema);
  protected readonly send = send;
  protected readonly saved = saved;
  protected readonly options = [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' },
  ];
}

beforeEach(async () => {
  send.mockReset();
  saved.mockReset();
  const fixture = TestBed.createComponent(FormPage);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
});

const field = (label: string) => screen.getByLabelText(label);
const fill = (label: string, value: string) => fireEvent.input(field(label), { target: { value } });
const save = () => fireEvent.click(screen.getByRole('button'));

it('does not send what is invalid, and leads to the first error', async () => {
  expect(field('Nome')).toBeValid(); // not before the person tries
  expect(field('Tipo')).toHaveAccessibleDescription('Um dos dois');
  fill('Idade', '1.5');
  save();
  await waitFor(() => expect(field('Nome')).toHaveFocus());
  await waitFor(() => expect(field('Nome')).toHaveAccessibleDescription('Informe o nome'));
  expect(field('Idade')).toHaveAccessibleDescription('Use um número inteiro');
  expect(send).not.toHaveBeenCalled();

  fill('Nome', 'Ana');
  await waitFor(() => expect(field('Nome')).toBeValid());
  expect(field('Idade')).toBeInvalid();
});

it('sends what the schema gives, starting from the default values, and says that it saved', async () => {
  send.mockResolvedValue(null);
  expect(field('Tipo')).toHaveValue('b');
  fill('Nome', ' Ana ');
  save();
  await waitFor(() => expect(saved).toHaveBeenCalledOnce());
  expect(send).toHaveBeenCalledExactlyOnceWith({ name: 'Ana', age: 7, kind: 'b' });
});

it('shows the errors of the API and keeps what was typed', async () => {
  send
    .mockResolvedValueOnce({ fields: { age: 'Muito novo' } })
    .mockResolvedValueOnce({ form: 'Já existe', fields: {} });
  fill('Nome', 'Ana');
  fireEvent.change(field('Tipo'), { target: { value: 'a' } });
  save();
  await waitFor(() => expect(field('Idade')).toHaveFocus());
  await waitFor(() => expect(field('Idade')).toHaveAccessibleDescription('Muito novo'));
  fill('Idade', '8');
  await waitFor(() => expect(field('Idade')).toHaveAccessibleDescription('Em anos'));
  save();
  expect(await screen.findByRole('alert')).toHaveTextContent('Já existe');
  expect(field('Nome')).toHaveValue('Ana');
  expect(field('Tipo')).toHaveValue('a');
  expect(saved).not.toHaveBeenCalled();
});

it('saves once, however many times Enter is pressed', async () => {
  let finish: (result: null) => void = () => undefined;
  send.mockReturnValue(new Promise((resolve) => (finish = resolve)));
  fill('Nome', 'Ana');
  save();
  expect(await screen.findByRole('button', { name: 'Salvando…' })).toBeDisabled();
  fireEvent.submit(field('Nome').closest('form')!);
  finish(null);
  await waitFor(() => expect(saved).toHaveBeenCalledOnce());
  expect(send).toHaveBeenCalledOnce();
});
