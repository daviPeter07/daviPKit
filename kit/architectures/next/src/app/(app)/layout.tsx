import Link from "next/link";
import { Suspense } from "react";
import { UserMenu } from "@/modules/auth/user-menu";

/** Every page that needs a login. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-4 px-6">
          <nav aria-label="Principal" className="flex shrink-0 items-center gap-4 text-sm">
            <Link href="/" className="font-semibold">
              __NAME__
            </Link>
            <Link href="/products" className="text-muted-foreground hover:text-foreground">
              Produtos
            </Link>
          </nav>
          <Suspense>
            <UserMenu />
          </Suspense>
        </div>
      </header>
      {children}
    </>
  );
}
