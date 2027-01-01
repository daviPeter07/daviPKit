import { act, fireEvent, render, screen } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { expect, it } from "vitest";
import { DataTable } from "./data-table";
import { listParams } from "./list-params";

const params = listParams([{ name: "active", label: "Situação", options: [{ value: "true", label: "Ativos" }] }]);

const show = (url: string, rows: string[], total: number) =>
  render(
    <NuqsTestingAdapter searchParams={url} hasMemory rateLimitFactor={0}>
      <DataTable
        caption="Itens"
        params={params}
        columns={[{ header: "Nome", cell: (row) => row }]}
        rows={rows}
        rowKey={(row) => row}
        total={total}
        empty={<p>Cadastre o primeiro</p>}
      />
    </NuqsTestingAdapter>,
  );

it("shows the rows, with a name for who cannot see the table", () => {
  show("", ["a1", "a2"], 2);
  expect(screen.getByRole("table", { name: "Itens" })).toBeVisible();
  expect(screen.getByRole("cell", { name: "a2" })).toBeVisible();
  expect(screen.queryByRole("navigation")).toBeNull(); // there is only one page
});

it("tells an empty register from a search or filter with no result", () => {
  show("", [], 0).unmount();
  for (const url of ["?search=x", "?active=true"]) {
    const { unmount } = show(url, [], 0);
    expect(screen.getByText("Nada encontrado")).toBeVisible();
    unmount();
  }
  show("?pageSize=50", [], 0);
  expect(screen.getByText("Cadastre o primeiro")).toBeVisible();
});

it("offers the way back from a page beyond the last", async () => {
  show("?page=9", [], 45);
  expect(screen.getByRole("status")).toHaveTextContent("45 no total");
  await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Ir para a última página" })));
  expect(screen.getByRole("button", { name: "Página 3" })).toHaveAttribute("aria-current", "page");
});
