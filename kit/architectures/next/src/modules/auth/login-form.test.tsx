import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { LoginForm } from "./login-form";

const api = vi.fn<typeof fetch>();
beforeEach(() => {
  api.mockReset();
  vi.stubGlobal("fetch", api);
  window.history.replaceState(null, "", "/login");
});

it("shows why it was refused and lets the person try again", async () => {
  api.mockResolvedValue(Response.json({ detail: "E-mail ou senha incorretos" }, { status: 401 }));
  render(<LoginForm />);
  fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "ana@example.com" } });
  fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "errada" } });
  fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha incorretos");
  expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled();
  expect(screen.getByLabelText("E-mail")).toHaveValue("ana@example.com");
  expect(JSON.parse(String(api.mock.calls[0][1]?.body))).toEqual({ email: "ana@example.com", password: "errada" });
});
