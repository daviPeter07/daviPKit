<script setup lang="ts">
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import AppMenu from './AppMenu.vue'
import type { NavItem } from './nav-items'

defineProps<{ name: string; items: NavItem[] }>()
defineSlots<{
  default(): unknown
  /** Who is signed in. */
  user?(): unknown
}>()
</script>

<template>
  <SidebarProvider>
    <a
      href="#content"
      class="sr-only z-50 rounded-md bg-background p-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:ring-2 focus:ring-ring"
    >
      Pular para o conteúdo
    </a>
    <Sidebar>
      <SidebarHeader class="h-14 justify-center border-b px-4">
        <span class="truncate font-semibold">{{ name }}</span>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <AppMenu :items="items" />
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter v-if="$slots.user" class="border-t p-4"><slot name="user" /></SidebarFooter>
    </Sidebar>
    <SidebarInset>
      <header class="flex h-14 shrink-0 items-center gap-3 border-b px-4">
        <SidebarTrigger aria-label="Abrir ou fechar o menu" />
        <span class="truncate font-semibold md:hidden">{{ name }}</span>
      </header>
      <div
        id="content"
        tabindex="-1"
        class="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-4 outline-none sm:p-6"
      >
        <slot />
      </div>
    </SidebarInset>
  </SidebarProvider>
</template>
