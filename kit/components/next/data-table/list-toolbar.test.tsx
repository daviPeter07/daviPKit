import { act, fireEvent, render, screen } from "@testing-library/react";
import { type OnUrlUpdateFunction, NuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { type Filter, listParams } from "./list-params";
import { ListToolbar } from "./list-toolbar";

const filters: Filter[] = [{ name: "active", label: "Situação", options: [{ value: "true", label: "Ativos" }] }];
const params = listParams(filters);
const updated = vi.fn<OnUrlUpdateFunction>();
const urls = () => updated.mock.calls.map(([{ queryString, options }]) => [queryString, options.history]);

const toolbar = (url: string) => (
  <NuqsTestingAdapter searchParams={url} onUrlUpdate={updated} hasMemory rateLimitFactor={0}>
    <ListToolbar params={params} searchLabel="Buscar" filters={filters} />
  </NuqsTestingAdapter>
);
const type = (value: string) => fireEvent.change(screen.getByLabelText("Buscar"), { target: { value } });
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  updated.mockReset();
});
afterEach(() => vi.useRealTimers());

it("searches once, after the person stops typing, and goes back to page 1", async () => {
  render(toolbar("?active=true&page=3"));
  type("ca");
  await wait(200);
  type("café ");
  await wait(299);
  expect(updated).not.toHaveBeenCalled();
  await wait(50);
  expect(urls()).toEqual([["?active=true&search=café", "replace"]]);
  expect(screen.getByLabelText("Buscar")).toHaveValue("café "); // the space may be the start of another word
});

it("filters as soon as an option is chosen", async () => {
  render(toolbar("?page=3"));
  fireEvent.change(screen.getByLabelText("Situação"), { target: { value: "true" } });
  await wait(1);
  expect(urls()).toEqual([["?active=true", "replace"]]);
});

it("follows the URL when the person goes back", async () => {
  const { rerender } = render(toolbar("?search=novo"));
  rerender(toolbar("?search=antigo"));
  await wait(1);
  expect(screen.getByLabelText("Buscar")).toHaveValue("antigo");
});

it("clears everything, and only offers it when there is something to clear", async () => {
  const { unmount } = render(toolbar(""));
  expect(screen.queryByRole("button", { name: "Limpar" })).toBeNull();
  unmount();

  render(toolbar("?search=a&active=true&page=2&pageSize=50"));
  fireEvent.click(screen.getByRole("button", { name: "Limpar" }));
  await wait(1);
  expect(urls()).toEqual([["?pageSize=50", "replace"]]);
});
