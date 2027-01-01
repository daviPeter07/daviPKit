import { fullLoad } from "./full-load";

/** The format of every error of the API (RFC 9457). */
type Problem = { detail?: string; errors?: { field: string; message: string }[] };

export type FormErrors = { form?: string; fields: Record<string, string> };

const UNAVAILABLE = "Não foi possível falar com o servidor. Tente de novo.";

/** Sends JSON from the browser. Returns what to show in the form, or null when it worked. */
export async function send(method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<FormErrors | null> {
  try {
    const response = await fetch(path, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) return null;
    // The session ended. The login itself also answers 401, and there it is an error to show.
    if (response.status === 401 && window.location.pathname !== "/login") fullLoad("/login");
    const problem: Problem = await response.json();
    const fields = Object.fromEntries((problem.errors ?? []).map((error) => [error.field, error.message]));
    return { form: problem.errors ? undefined : (problem.detail ?? UNAVAILABLE), fields };
  } catch {
    return { form: UNAVAILABLE, fields: {} };
  }
}
