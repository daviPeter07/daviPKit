import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { ProductForm } from "./product-form";
import { productsKey } from "./product-queries";

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const api = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", api);
});

const queryClient = new QueryClient();
const show = (form: ReactNode) => render(<QueryClientProvider client={queryClient}>{form}</QueryClientProvider>);

const product = { id: "1", name: "Café", price: "1234.50", active: false, createdAt: "", updatedAt: "" };
const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const save = () => act(async () => void fireEvent.click(screen.getByRole("button", { name: "Salvar" })));
const sent = () => ({ url: api.mock.calls[0][0], method: api.mock.calls[0][1]?.method, body: JSON.parse(String(api.mock.calls[0][1]?.body)) });

it("creates, with the price as the API expects, and goes back to the list", async () => {
  queryClient.setQueryData([...productsKey, "list"], {});
  api.mockResolvedValue(Response.json({}, { status: 201 }));
  show(<ProductForm />);
  fill("Nome", "Chá");
  fill("Preço", "1.234,5");
  await save();
  expect(sent()).toEqual({ url: "/api/products", method: "POST", body: { name: "Chá", price: "1234.5", active: true } });
  expect(router.push).toHaveBeenCalledWith("/products");
  expect(queryClient.getQueryState([...productsKey, "list"])?.isInvalidated).toBe(true); // the list will ask again
});

it("edits starting from what is saved", async () => {
  api.mockResolvedValue(Response.json({}));
  show(<ProductForm product={product} />);
  expect(screen.getByLabelText("Preço")).toHaveValue("1234,50");
  await save();
  expect(sent()).toEqual({ url: "/api/products/1", method: "PATCH", body: { name: "Café", price: "1234.50", active: false } });
});

it("shows what the API refused", async () => {
  api.mockResolvedValue(Response.json({ detail: "Já existe um produto com este nome" }, { status: 409 }));
  show(<ProductForm product={product} />);
  await save();
  expect(screen.getByRole("alert")).toHaveTextContent("Já existe um produto com este nome");
  expect(router.push).not.toHaveBeenCalled();
});

it("says when the server is unreachable", async () => {
  api.mockRejectedValue(new TypeError("fetch failed"));
  show(<ProductForm product={product} />);
  await save();
  expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível falar com o servidor");
});
