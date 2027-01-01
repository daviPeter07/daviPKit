import { expect, it } from "vitest";
import { listHref, readListQuery, toSearchParams } from "./list-query";

const filters = { active: ["true", "false"] };

it("reads what is valid and ignores the rest", () => {
  expect(readListQuery({ page: "3", search: " café ", active: "true", other: "x" }, filters)).toEqual({
    page: 3,
    search: "café",
    filters: { active: "true" },
  });
  for (const page of ["0", "-1", "1.5", "x", "", ["2", "3"], undefined]) {
    expect(readListQuery({ page }).page).toBe(1);
  }
  expect(readListQuery({ active: "maybe" }, filters).filters).toEqual({});
});

it("goes back to page 1 when anything but the page changes", () => {
  const current = new URLSearchParams("search=a&active=true&page=4");
  expect(listHref(current, { search: "b" })).toBe("?search=b&active=true");
  expect(listHref(current, { active: "" })).toBe("?search=a");
  expect(listHref(current, { page: "5" })).toBe("?search=a&active=true&page=5");
  expect(listHref(current, { page: "1" })).toBe("?search=a&active=true");
});

it("writes only what is not the default", () => {
  expect(toSearchParams({ page: 1, search: "", filters: {} }).toString()).toBe("");
  expect(toSearchParams({ page: 2, search: "a b", filters: { active: "true" } }).toString()).toBe("search=a+b&active=true&page=2");
});
