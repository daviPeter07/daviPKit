<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { buttonVariants } from '@/components/ui/button'
</script>

<template>
  <div class="flex flex-col items-start gap-4">
    <h1 class="text-2xl font-semibold">__NAME__</h1>
    <p class="text-muted-foreground">
      O projeto está no ar. Produtos é o módulo de exemplo: use como modelo e depois apague.
    </p>
    <RouterLink to="/products" :class="buttonVariants()">Ver produtos</RouterLink>
  </div>
</template>
