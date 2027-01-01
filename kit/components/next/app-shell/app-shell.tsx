"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";

export type NavItem = { href: string; label: string; icon?: ReactNode };

type Props = {
  name: string;
  items: NavItem[];
  /** Who is signed in. May be a Server Component that arrives later. */
  user?: ReactNode;
  children: ReactNode;
};

export function AppShell({ name, items, user, children }: Props) {
  return (
    <SidebarProvider>
      <a
        href="#content"
        className="sr-only z-50 rounded-md bg-background p-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:ring-2 focus:ring-ring"
      >
        Pular para o conteúdo
      </a>
      <Sidebar>
        <SidebarHeader className="h-14 justify-center border-b px-4">
          <span className="truncate font-semibold">{name}</span>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <nav aria-label="Principal">
                {/* The address is only known on request in pages such as /products/[id]. */}
                <Suspense fallback={<Menu items={items} />}>
                  <CurrentMenu items={items} />
                </Suspense>
              </nav>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        {user && <SidebarFooter className="border-t p-4">{user}</SidebarFooter>}
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
          <SidebarTrigger aria-label="Abrir ou fechar o menu" />
          <span className="truncate font-semibold md:hidden">{name}</span>
        </header>
        <div id="content" tabIndex={-1} className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-4 outline-none sm:p-6">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

function CurrentMenu({ items }: { items: NavItem[] }) {
  return <Menu items={items} current={currentItem(items, usePathname())} />;
}

function Menu({ items, current }: { items: NavItem[]; current?: string }) {
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenu>
      {items.map((item) => (
        <SidebarMenuItem key={item.href}>
          <SidebarMenuButton
            isActive={item.href === current}
            render={
              <Link
                href={item.href}
                aria-current={item.href === current ? "page" : undefined}
                onClick={() => setOpenMobile(false)}
              />
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

/** The item of the page, or of the closest page above it: /products/new belongs to /products. */
export function currentItem(items: NavItem[], pathname: string) {
  return items
    .map((item) => item.href)
    .filter((href) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`)))
    .sort((a, b) => b.length - a.length)[0];
}
