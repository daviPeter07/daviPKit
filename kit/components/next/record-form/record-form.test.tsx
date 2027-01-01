import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { z } from "zod";
import { Field, type FormErrors, RecordForm } from "./record-form";

const send = vi.fn<(data: { name: string; age: number }) => Promise<FormErrors | null>>();
const onSaved = vi.fn();
const schema = z.object({ name: z.string().trim().min(1, "Informe o nome"), age: z.coerce.number().int("Use um número inteiro") });

beforeEach(() => {
  send.mockReset();
  onSaved.mockReset();
  render(
    <RecordForm schema={schema} send={send} onSaved={onSaved}>
      <Field name="name" label="Nome" />
      <Field name="age" label="Idade" hint="Em anos" />
    </RecordForm>,
  );
});

const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const save = () => act(async () => void fireEvent.click(screen.getByRole("button")));

it("does not send what is invalid, and leads to the first error", async () => {
  fill("Idade", "1.5");
  await save();
  expect(send).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Nome")).toHaveFocus();
  expect(screen.getByLabelText("Nome")).toHaveAccessibleDescription("Informe o nome");
  expect(screen.getByLabelText("Idade")).toHaveAccessibleDescription("Use um número inteiro");

  fill("Nome", "Ana");
  expect(screen.getByLabelText("Nome")).toBeValid();
  expect(screen.getByLabelText("Idade")).toBeInvalid();
});

it("sends what the schema gives and says that it saved", async () => {
  send.mockResolvedValue(null);
  fill("Nome", " Ana ");
  fill("Idade", "30");
  await save();
  expect(send).toHaveBeenCalledExactlyOnceWith({ name: "Ana", age: 30 });
  expect(onSaved).toHaveBeenCalledOnce();
});

it("shows the errors of the API and keeps what was typed", async () => {
  send.mockResolvedValueOnce({ fields: { age: "Muito novo" } }).mockResolvedValueOnce({ form: "Já existe", fields: {} });
  fill("Nome", "Ana");
  fill("Idade", "3");
  await save();
  expect(screen.getByLabelText("Idade")).toHaveFocus();
  expect(screen.getByLabelText("Idade")).toHaveAccessibleDescription("Muito novo");
  await save();
  expect(screen.getByRole("alert")).toHaveTextContent("Já existe");
  expect(screen.getByLabelText("Nome")).toHaveValue("Ana");
  expect(onSaved).not.toHaveBeenCalled();
});

it("saves once, however many times Enter is pressed", async () => {
  let finish: (result: null) => void = () => {};
  send.mockReturnValue(new Promise((resolve) => (finish = resolve)));
  fill("Nome", "Ana");
  fill("Idade", "30");
  await save();
  expect(screen.getByRole("button", { name: "Salvando…" })).toBeDisabled();
  fireEvent.submit(screen.getByLabelText("Nome").closest("form")!);
  await act(async () => finish(null));
  expect(send).toHaveBeenCalledOnce();
});
