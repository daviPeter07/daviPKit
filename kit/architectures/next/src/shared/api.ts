import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

const API_URL = process.env.API_URL ?? "http://localhost:3001";

export type Page<T> = { items: T[]; page: number; pageSize: number; total: number };

/** Reads from the API on the server, as the user of the current request. */
export async function apiGet<T>(path: string): Promise<T> {
  const cookie = (await cookies()).toString();
  const response = await fetch(API_URL + path, { headers: { cookie } });
  if (response.status === 401) redirect("/login"); // the session ended
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error(`GET ${path} answered ${response.status}`);
  return response.json();
}
