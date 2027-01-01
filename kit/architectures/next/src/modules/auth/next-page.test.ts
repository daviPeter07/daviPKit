import { expect, it } from "vitest";
import { nextPage } from "./next-page";

it.each([
  ["?next=/products?page=2%26search=a", "/products?page=2&search=a"],
  ["", "/"],
  ["?next=https://evil.example", "/"],
  ["?next=//evil.example", "/"],
  ["?next=/%5Cevil.example", "/"],
  ["?next=javascript:alert(1)", "/"],
  ["?next=/login", "/"],
])("%s leads to %s", (search, page) => {
  expect(nextPage(search, "https://app.example")).toBe(page);
});
