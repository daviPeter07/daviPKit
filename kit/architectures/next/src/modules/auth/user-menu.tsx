import { LogoutButton } from "./logout-button";
import { getUser } from "./user";

export async function UserMenu() {
  const user = await getUser();
  return (
    <div className="flex min-w-0 items-center gap-3 text-sm">
      <span className="truncate text-muted-foreground" title={user.email}>
        {user.name}
      </span>
      <LogoutButton />
    </div>
  );
}
