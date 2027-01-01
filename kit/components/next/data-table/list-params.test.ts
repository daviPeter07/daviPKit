import { createLoader } from "nuqs/server";
import { expect, it } from "vitest";
import { listParams, listUrl } from "./list-params";

const params = listParams([{ name: "active", label: "Situação", options: [{ value: "true", label: "Ativos" }] }]);
const load = createLoader(params);

it("reads what is valid and ignores the rest", () => {
  expect(load("?page=3&pageSize=50&search=+café+&active=true&other=x")).toEqual({
    page: 3,
    pageSize: 50,
    search: "café",
    active: "true",
  });
  for (const page of ["0", "-1", "1.5", "x", "", "9999999"]) expect(load(`?page=${page}`).page).toBe(1);
  expect(load("?pageSize=1000&active=maybe")).toEqual({ page: 1, pageSize: 20, search: "", active: null });
});

it("asks the API only for what is not the default", () => {
  expect(listUrl("/api/items", params, load(""))).toBe("/api/items");
  expect(listUrl("/api/items", params, load("?page=2&search=a%26b&active=true"))).toBe(
    "/api/items?page=2&search=a%26b&active=true",
  );
});
