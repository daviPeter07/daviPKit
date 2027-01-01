import { unstable_rethrow } from "next/navigation";
import { LogoutButton } from "./logout-button";
import { getUser } from "./user";

export async function UserMenu() {
  const user = await getUser().catch((error) => {
    unstable_rethrow(error); // what Next uses to redirect to the login
    return null; // without the API there is no name, but the menu stays
  });
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <div className="min-w-0">
        <p className="truncate font-medium">{user?.name}</p>
        <p className="truncate text-muted-foreground">{user?.email}</p>
      </div>
      <LogoutButton />
    </div>
  );
}
