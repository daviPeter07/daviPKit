<script setup lang="ts">
import LogoutButton from './LogoutButton.vue'
import { useUser } from './user'

const user = useUser()
</script>

<template>
  <div class="flex items-center justify-between gap-3 text-sm">
    <div class="min-w-0">
      <p class="truncate font-medium">{{ user?.name }}</p>
      <p class="truncate text-muted-foreground">{{ user?.email }}</p>
    </div>
    <LogoutButton />
  </div>
</template>
