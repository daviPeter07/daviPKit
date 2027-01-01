import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import Home from "./page";

it("leads to the first module", () => {
  render(<Home />);
  expect(screen.getByRole("link", { name: "Ver produtos" })).toHaveAttribute("href", "/products");
});
