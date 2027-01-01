import { Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { HlmSidebarImports, provideHlmSidebarConfig } from '@spartan-ng/helm/sidebar';
import { filter, map } from 'rxjs';

/** `icon` is one of `@ng-icons/lucide`. */
export interface NavItem {
  to: string;
  label: string;
  icon?: string;
}

/** The content is the page, and what has `user` goes at the bottom of the menu. */
@Component({
  selector: 'app-shell',
  imports: [NgIcon, RouterLink, HlmSidebarImports],
  // On a phone, choosing a page closes the menu.
  providers: [provideHlmSidebarConfig({ closeMobileSidebarOnMenuButtonClick: true })],
  template: `
    <div hlmSidebarWrapper>
      <a
        [href]="skipTo()"
        class="sr-only z-50 rounded-md bg-background p-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:ring-2 focus:ring-ring"
      >
        Pular para o conteúdo
      </a>
      <hlm-sidebar srOnlySheetTitle="Menu" srOnlySheetDescription="Páginas do sistema.">
        <div hlmSidebarHeader class="h-14 justify-center border-b px-4">
          <span class="truncate font-semibold">{{ name() }}</span>
        </div>
        <div hlmSidebarContent>
          <div hlmSidebarGroup>
            <div hlmSidebarGroupContent>
              <nav aria-label="Principal">
                <ul hlmSidebarMenu>
                  @for (item of items(); track item.to) {
                    <li hlmSidebarMenuItem>
                      <a
                        hlmSidebarMenuButton
                        [routerLink]="item.to"
                        [isActive]="item.to === current()"
                        [attr.aria-current]="item.to === current() ? 'page' : null"
                      >
                        @if (item.icon) {
                          <ng-icon [svg]="item.icon" />
                        }
                        <span>{{ item.label }}</span>
                      </a>
                    </li>
                  }
                </ul>
              </nav>
            </div>
          </div>
        </div>
        <div hlmSidebarFooter class="border-t p-4 empty:hidden"><ng-content select="[user]" /></div>
      </hlm-sidebar>
      <main hlmSidebarInset>
        <header class="flex h-14 shrink-0 items-center gap-3 border-b px-4">
          <button hlmSidebarTrigger type="button" aria-label="Abrir ou fechar o menu"></button>
          <span class="truncate font-semibold md:hidden">{{ name() }}</span>
        </header>
        <div
          id="content"
          tabindex="-1"
          class="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-4 outline-none sm:p-6"
        >
          <ng-content />
        </div>
      </main>
    </div>
  `,
})
export class AppShell {
  readonly name = input.required<string>();
  readonly items = input.required<NavItem[]>();

  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );
  private readonly address = computed(() => this.url().split('#')[0] ?? '');
  protected readonly current = computed(() =>
    currentItem(this.items(), this.address().split('?')[0] ?? ''),
  );
  // With the address of the page, because <base> would take a plain # to the start.
  protected readonly skipTo = computed(() => `${this.address()}#content`);
}

/** The item of the page, or of the closest page above it: /products/new belongs to /products. */
export function currentItem(items: NavItem[], path: string) {
  return items
    .map((item) => item.to)
    .filter((to) => path === to || (to !== '/' && path.startsWith(`${to}/`)))
    .sort((a, b) => b.length - a.length)[0];
}
