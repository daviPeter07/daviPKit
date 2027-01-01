import { expect, it } from "vitest";
import { formatMoney, parseMoney } from "./money";

it("formats without losing cents", () => {
  expect(formatMoney("999999999999.99")).toBe("R$\u00a0999.999.999.999,99");
});

it.each([
  ["1.234,50", "1234.50"],
  ["R$ 10,5", "10.5"],
  ["10.50", "10.50"],
  ["abc", "abc"],
])("reads %s as %s", (typed, sent) => {
  expect(parseMoney(typed)).toBe(sent);
});
