import { House, Package } from "lucide-react";
import { Suspense } from "react";
import { AppShell } from "@/components/kit/app-shell";
import { UserMenu } from "@/modules/auth/user-menu";
import { Providers } from "./providers";

const items = [
  { href: "/", label: "Início", icon: <House /> },
  { href: "/products", label: "Produtos", icon: <Package /> },
];

/** Every page that needs a login. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      name="__NAME__"
      items={items}
      user={
        <Suspense>
          <UserMenu />
        </Suspense>
      }
    >
      <Providers>{children}</Providers>
    </AppShell>
  );
}
