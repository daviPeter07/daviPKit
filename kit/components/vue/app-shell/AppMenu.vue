<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { currentItem, type NavItem } from './nav-items'

const { items } = defineProps<{ items: NavItem[] }>()

const route = useRoute()
const { setOpenMobile } = useSidebar()
const current = computed(() => currentItem(items, route.path))
</script>

<template>
  <nav aria-label="Principal">
    <SidebarMenu>
      <SidebarMenuItem v-for="item in items" :key="item.to">
        <SidebarMenuButton as-child :is-active="item.to === current">
          <RouterLink
            :to="item.to"
            :aria-current="item.to === current ? 'page' : undefined"
            @click="setOpenMobile(false)"
          >
            <component :is="item.icon" v-if="item.icon" />
            <span>{{ item.label }}</span>
          </RouterLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  </nav>
</template>
