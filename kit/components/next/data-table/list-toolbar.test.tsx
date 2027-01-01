import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ListToolbar } from "./list-toolbar";

const nav = vi.hoisted(() => ({ query: "", replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/items",
  useRouter: () => ({ replace: nav.replace }),
  useSearchParams: () => new URLSearchParams(nav.query),
}));

const filters = [{ name: "active", label: "Situação", options: [{ value: "true", label: "Ativos" }] }];
const toolbar = <ListToolbar searchLabel="Buscar" filters={filters} />;
const type = (value: string) => fireEvent.change(screen.getByLabelText("Buscar"), { target: { value } });
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  nav.query = "";
  nav.replace.mockReset();
});
afterEach(() => vi.useRealTimers());

it("searches once, after the person stops typing", () => {
  nav.query = "active=true&page=3";
  render(toolbar);
  type("ca");
  wait(200);
  type("café");
  wait(299);
  expect(nav.replace).not.toHaveBeenCalled();
  wait(1);
  expect(nav.replace.mock.calls).toEqual([["?active=true&search=caf%C3%A9", { scroll: false }]]);
});

it("keeps what was typed while the previous result arrives", () => {
  const { rerender } = render(toolbar);
  type("ca");
  wait(300);
  type("caf");
  nav.query = "search=ca";
  rerender(<ListToolbar searchLabel="Buscar" filters={filters} />);
  expect(screen.getByLabelText("Buscar")).toHaveValue("caf");
});

it("follows the URL when the person goes back", () => {
  nav.query = "search=novo";
  const { rerender } = render(toolbar);
  nav.query = "search=antigo";
  rerender(<ListToolbar searchLabel="Buscar" filters={filters} />);
  expect(screen.getByLabelText("Buscar")).toHaveValue("antigo");
});

it("clears everything, and only offers it when there is something to clear", () => {
  const { unmount } = render(toolbar);
  expect(screen.queryByRole("button", { name: "Limpar" })).toBeNull();
  unmount();
  nav.query = "search=a&active=true&page=2";
  render(toolbar);
  fireEvent.click(screen.getByRole("button", { name: "Limpar" }));
  expect(nav.replace).toHaveBeenCalledWith("/items", { scroll: false });
});
