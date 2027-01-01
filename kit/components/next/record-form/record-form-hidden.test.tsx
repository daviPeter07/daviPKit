import { fireEvent, render, screen } from "@testing-library/react";
import { Activity } from "react";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { Field, RecordForm } from "./record-form";

// Next keeps the last pages hidden instead of removing them.
describe("a page that Next keeps hidden", () => {
  const page = (mode: "visible" | "hidden") => (
    <>
      <Activity mode={mode}>
        <RecordForm schema={z.object({ name: z.string().min(1, "Informe o nome") })} send={async () => null} onSaved={() => {}}>
          <Field name="name" label="Nome" defaultValue="Café" />
        </RecordForm>
      </Activity>
      <RecordForm schema={z.object({})} send={async () => null} onSaved={() => {}}>
        <Field name="name" label="Nome do outro" />
      </RecordForm>
    </>
  );

  it("starts again when the person comes back", () => {
    const { rerender } = render(page("visible"));
    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Salvar" })[0]);
    expect(screen.getByText("Informe o nome")).toBeTruthy();
    rerender(page("hidden"));
    rerender(page("visible"));
    expect((screen.getByLabelText("Nome") as HTMLInputElement).value).toBe("Café");
    expect(screen.queryByText("Informe o nome")).toBeNull();
  });

  it("does not take the label of a field with the same name", () => {
    render(page("hidden"));
    const ids = [...document.querySelectorAll("input")].map((input) => input.id);
    expect(new Set(ids).size).toBe(2);
  });
});
