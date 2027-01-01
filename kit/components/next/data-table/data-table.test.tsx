import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { DataTable } from "./data-table";
import type { ListQuery } from "./list-query";

const show = (query: Partial<ListQuery<string>>, rows: string[], total: number) =>
  render(
    <DataTable
      caption="Itens"
      columns={[{ header: "Nome", cell: (row: string) => row }]}
      rows={rows}
      rowKey={(row) => row}
      query={{ page: 1, search: "", filters: {}, ...query }}
      pageSize={2}
      total={total}
      empty={<p>Cadastre o primeiro</p>}
    />,
  );

it("links to the other pages and keeps the search", () => {
  show({ page: 2, search: "a", filters: { active: "true" } }, ["a1"], 5);
  expect(screen.getByRole("table", { name: "Itens" })).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent("5 no total, página 2 de 3");
  expect(screen.getByRole("link", { name: "Anterior" })).toHaveAttribute("href", "?search=a&active=true");
  expect(screen.getByRole("link", { name: "Próxima" })).toHaveAttribute("href", "?search=a&active=true&page=3");
});

it("does not offer pages that do not exist", () => {
  show({}, ["a"], 1);
  expect(screen.queryByRole("link")).toBeNull();
});

it("tells an empty register from a search with no result", () => {
  const { unmount } = show({}, [], 0);
  expect(screen.getByText("Cadastre o primeiro")).toBeVisible();
  unmount();
  show({ search: "x" }, [], 0);
  expect(screen.getByText("Nada encontrado")).toBeVisible();
});

it("offers the way back from a page beyond the last", () => {
  show({ page: 9 }, [], 5);
  expect(screen.getByRole("link", { name: "Ir para a última página" })).toHaveAttribute("href", "?page=3");
});
