<script setup lang="ts">
import { Button } from '@/components/ui/button'
import EmptyState from './EmptyState.vue'

/** Say what the person can do, not what broke. */
defineProps<{ title: string; description?: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div role="alert">
    <EmptyState :title="title" :description="description">
      <Button @click="$emit('retry')">Tentar de novo</Button>
    </EmptyState>
  </div>
</template>
