<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'

/** While a list or a form is on its way. */
const { rows = 5 } = defineProps<{ rows?: number }>()
</script>

<template>
  <div role="status" class="flex flex-col gap-3">
    <span class="sr-only">Carregando…</span>
    <Skeleton v-for="row in rows" :key="row" class="h-10 w-full" />
  </div>
</template>
