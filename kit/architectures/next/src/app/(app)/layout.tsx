import { House, Package } from "lucide-react";
import { Suspense } from "react"; // dp:auth
import { AppShell } from "@/components/kit/app-shell";
import { UserMenu } from "@/modules/auth/user-menu"; // dp:auth
import { Providers } from "./providers";

const items = [
  { href: "/", label: "Início", icon: <House /> },
  { href: "/products", label: "Produtos", icon: <Package /> },
];

/** Every page that needs a login. */ // dp:auth
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    // dp:auth {
    <AppShell
      name="__NAME__"
      items={items}
      user={
        <Suspense>
          <UserMenu />
        </Suspense>
      }
    >
    // dp:auth }
    // dp:no-auth| <AppShell name="__NAME__" items={items}>
      <Providers>{children}</Providers>
    </AppShell>
  );
}
