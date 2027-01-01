<script setup lang="ts">
import { RouterLink } from 'vue-router'
import EmptyState from '@/components/kit/EmptyState.vue'
import { buttonVariants } from '@/components/ui/button'
</script>

<template>
  <EmptyState
    title="Não encontramos esta página"
    description="Ela pode ter sido excluída, ou você não tem acesso a ela." <!-- dp:auth -->
    <!-- dp:no-auth| description="Ela pode ter sido excluída ou mudado de endereço." -->
  >
    <RouterLink to="/" :class="buttonVariants({ variant: 'outline' })">Ir para o início</RouterLink>
  </EmptyState>
</template>
