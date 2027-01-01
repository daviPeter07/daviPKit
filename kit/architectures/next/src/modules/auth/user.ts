import { cache } from "react";
import { apiGet } from "@/shared/api";

export type User = { id: string; name: string; email: string; role: string; permissions: string[] };

/** Who is signed in. Asks the API once per request, however many components call it. */
export const getUser = cache(() => apiGet<User>("/api/auth/me"));

/** To hide what the user cannot do. The API refuses it anyway. */
export const can = async (permission: string) => (await getUser()).permissions.includes(permission);
