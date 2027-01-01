import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { type OnUrlUpdateFunction, NuqsTestingAdapter } from "nuqs/adapters/testing";
import { beforeEach, expect, it, vi } from "vitest";
import { listParams } from "./list-params";
import { pageNumbers, Pagination } from "./pagination";

const params = listParams();
const updated = vi.fn<OnUrlUpdateFunction>();
beforeEach(() => void updated.mockReset());

const show = (url: string, total: number) =>
  render(
    <NuqsTestingAdapter searchParams={url} onUrlUpdate={updated} hasMemory rateLimitFactor={0}>
      <Pagination params={params} total={total} />
    </NuqsTestingAdapter>,
  );
const button = (name: string) => screen.getByRole("button", { name });
const lastUrl = () => waitFor(() => (expect(updated).toHaveBeenCalled(), updated.mock.lastCall![0]));

it("says what is on the screen and marks the current page", () => {
  show("?page=3", 46);
  expect(screen.getByRole("status")).toHaveTextContent("Mostrando 41 a 46 de 46");
  expect(button("Página 3")).toHaveAttribute("aria-current", "page");
  expect(button("Próxima página")).toBeDisabled();
});

it("opens a page as a step that the back button undoes", async () => {
  show("?search=a", 46);
  await act(async () => void fireEvent.click(button("Página 2")));
  const { queryString, options } = await lastUrl();
  expect([queryString, options.history]).toEqual(["?search=a&page=2", "push"]);
});

it("changes how many items each page has and goes back to the first", async () => {
  show("?page=3", 46);
  await act(async () => void fireEvent.change(screen.getByLabelText("Itens por página"), { target: { value: "50" } }));
  expect((await lastUrl()).queryString).toBe("?pageSize=50");
  expect(screen.getByRole("status")).toHaveTextContent("Mostrando 1 a 46 de 46");
  expect(screen.queryByRole("navigation")).toBeNull();
});

it("never shows more than 7 items", () => {
  expect(pageNumbers(1, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(pageNumbers(1, 20)).toEqual([1, 2, 3, 4, 5, null, 20]);
  expect(pageNumbers(4, 20)).toEqual([1, 2, 3, 4, 5, null, 20]);
  expect(pageNumbers(5, 20)).toEqual([1, null, 4, 5, 6, null, 20]);
  expect(pageNumbers(17, 20)).toEqual([1, null, 16, 17, 18, 19, 20]);
  expect(pageNumbers(99, 20)).toEqual([1, null, 16, 17, 18, 19, 20]);
});
