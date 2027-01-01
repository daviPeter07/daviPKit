<script setup lang="ts">
import { ref } from 'vue'
import { Button } from '@/components/ui/button'
import { send } from '@/shared/api'
import { fullLoad } from '@/shared/full-load'

const state = ref<'idle' | 'leaving' | 'failed'>('idle')

async function leave() {
  state.value = 'leaving'
  // Who leaves a shared computer has to know that the session is still open.
  if (await send('POST', '/api/auth/logout')) state.value = 'failed'
  else fullLoad('/login')
}
</script>

<template>
  <Button variant="outline" size="sm" :disabled="state === 'leaving'" @click="leave">
    {{ state === 'failed' ? 'Tentar de novo' : 'Sair' }}
  </Button>
</template>
