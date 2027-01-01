import { type NextRequest, NextResponse } from "next/server";

/**
 * Sends who has no session to the login, and back to the page they asked for.
 * It only looks for the cookie. Who checks the session, on every request, is the API.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has("session")) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  const page = request.nextUrl.pathname + request.nextUrl.search;
  if (page !== "/") url.searchParams.set("next", page);
  return NextResponse.redirect(url);
}

// Every page, except the login, the API and files.
export const config = { matcher: "/((?!login$|api/|_next/|.*\\.[\\w]+$).*)" };
