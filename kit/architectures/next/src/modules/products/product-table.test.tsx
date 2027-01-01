import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { beforeEach, expect, it, vi } from "vitest";
import { ProductTable } from "./product-table";

const api = vi.fn<typeof fetch>();
beforeEach(() => {
  api.mockReset();
  vi.stubGlobal("fetch", api);
});

const page = (name: string, total = 21) =>
  Response.json({ items: [{ id: name, name, price: "1.50", active: true }], page: 1, pageSize: 20, total });

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 60_000 } } })}>
      <NuqsTestingAdapter hasMemory rateLimitFactor={0}>
        <ProductTable canWrite /> {/* dp:auth */}
        {/* dp:no-auth| <ProductTable /> */}
      </NuqsTestingAdapter>
    </QueryClientProvider>,
  );
const open = (name: string) => act(async () => void fireEvent.click(screen.getByRole("button", { name })));

it("asks the API for each page once", async () => {
  api.mockResolvedValueOnce(page("Café")).mockResolvedValueOnce(page("Chá"));
  show();
  expect(await screen.findByRole("link", { name: "Café" })).toHaveAttribute("href", "/products/Café");
  await open("Página 2");
  expect(await screen.findByText("Chá")).toBeVisible();
  await open("Página 1");
  expect(await screen.findByText("Café")).toBeVisible();
  expect(api.mock.calls.map(([url]) => url)).toEqual(["/api/products", "/api/products?page=2"]);
});

it("lets the person try again when a page fails", async () => {
  api.mockResolvedValueOnce(new Response(null, { status: 500 })).mockResolvedValueOnce(page("Café"));
  show();
  fireEvent.click(await screen.findByRole("button", { name: "Tentar de novo" }));
  expect(await screen.findByText("Café")).toBeVisible();
});
