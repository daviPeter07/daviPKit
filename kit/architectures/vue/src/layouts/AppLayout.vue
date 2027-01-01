<script setup lang="ts">
import { House, Package } from '@lucide/vue'
import { RouterView } from 'vue-router'
import AppShell from '@/components/kit/AppShell.vue'
import UserMenu from '@/modules/auth/UserMenu.vue' // dp:auth

/** Every page that needs a login. */ // dp:auth
const items = [
  { to: '/', label: 'Início', icon: House },
  { to: '/products', label: 'Produtos', icon: Package },
]
</script>

<template>
  <AppShell name="__NAME__" :items="items">
    <template #user><UserMenu /></template> <!-- dp:auth -->
    <RouterView />
  </AppShell>
</template>
