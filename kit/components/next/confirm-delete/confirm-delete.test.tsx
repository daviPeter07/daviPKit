import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { ConfirmDelete } from "./confirm-delete";

const remove = vi.fn<() => Promise<string | null>>();
const onRemoved = vi.fn();

beforeEach(async () => {
  remove.mockReset();
  onRemoved.mockReset();
  render(<ConfirmDelete name="Café" remove={remove} onRemoved={onRemoved} />);
  fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
  await screen.findByRole("alertdialog", { name: "Excluir “Café”?" });
});

const confirm = () => act(async () => void fireEvent.click(screen.getByRole("button", { name: "Excluir" })));

it("starts on the safe choice and removes nothing until it is confirmed", async () => {
  await waitFor(() => expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus());
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  expect(remove).not.toHaveBeenCalled();
});

it("removes and tells who uses it", async () => {
  remove.mockResolvedValue(null);
  await confirm();
  expect(onRemoved).toHaveBeenCalledOnce();
});

it("stays open with the reason when it fails", async () => {
  remove.mockResolvedValue("O produto tem vendas");
  await confirm();
  expect(screen.getByRole("alert")).toHaveTextContent("O produto tem vendas");
  expect(screen.getByRole("button", { name: "Excluir" })).toBeEnabled();
  expect(onRemoved).not.toHaveBeenCalled();
});
