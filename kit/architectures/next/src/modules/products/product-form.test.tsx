import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { ProductForm } from "./product-form";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const api = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", api);
});

function fill(name: string, price: string) {
  render(<ProductForm />);
  fireEvent.change(screen.getByLabelText("Nome"), { target: { value: name } });
  fireEvent.change(screen.getByLabelText("Preço"), { target: { value: price } });
  fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
}

it("sends the price as the API expects and clears the form", async () => {
  api.mockResolvedValue(Response.json({}, { status: 201 }));
  fill("Café", "1.234,50");
  await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  expect(JSON.parse(String(api.mock.calls[0][1]?.body))).toEqual({ name: "Café", price: "1234.50" });
  expect(screen.getByLabelText("Nome")).toHaveValue("");
});

it("shows the error of the API next to the field and keeps what was typed", async () => {
  api.mockResolvedValue(
    Response.json({ detail: "Dados inválidos", errors: [{ field: "price", message: "Informe um valor com até 2 casas decimais" }] }, { status: 422 }),
  );
  fill("Café", "abc");
  await screen.findByText("Informe um valor com até 2 casas decimais");
  expect(screen.getByLabelText("Preço")).toBeInvalid();
  expect(screen.getByLabelText("Nome")).toHaveValue("Café");
});

it("says when the server is unreachable", async () => {
  api.mockRejectedValue(new TypeError("fetch failed"));
  fill("Café", "1");
  expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível falar com o servidor");
});
