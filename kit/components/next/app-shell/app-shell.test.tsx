import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { AppShell, currentItem } from "./app-shell";

vi.mock("next/navigation", () => ({ usePathname: () => "/products/new" }));
beforeEach(() => vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} })));

const items = ["/", "/products", "/products/reports", "/prod"].map((href) => ({ href, label: href }));

it("marks the item of the page, also in its subpages", () => {
  render(
    <AppShell name="Loja" items={items}>
      <h1>Novo</h1>
    </AppShell>,
  );
  expect(screen.getByRole("link", { current: "page" })).toHaveAttribute("href", "/products");
});

it.each([
  ["/", "/"],
  ["/products", "/products"],
  ["/products/1", "/products"],
  ["/products/reports/2", "/products/reports"],
  ["/productsx", undefined],
])("in %s the current item is %s", (pathname, href) => {
  expect(currentItem(items, pathname)).toBe(href);
});
