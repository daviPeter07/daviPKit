import "server-only";
import { cookies } from "next/headers"; // dp:auth
import { notFound, redirect } from "next/navigation"; // dp:auth
// dp:no-auth| import { notFound } from "next/navigation";

const API_URL = process.env.API_URL ?? "http://localhost:3001";

/** Reads from the API on the server, as the user of the current request. */ // dp:auth
// dp:no-auth| /** Reads from the API on the server. */
export async function apiGet<T>(path: string): Promise<T> {
  // dp:auth {
  const cookie = (await cookies()).toString();
  const response = await fetch(API_URL + path, { headers: { cookie } });
  if (response.status === 401) redirect("/login"); // the session ended
  // dp:auth }
  // dp:no-auth| const response = await fetch(API_URL + path, { cache: "no-store" });
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error(`GET ${path} answered ${response.status}`);
  return response.json();
}
