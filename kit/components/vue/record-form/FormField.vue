<script setup lang="ts">
import { Input } from '@/components/ui/input'
import FieldFrame from './FieldFrame.vue'

/** A text field. Takes every attribute of an input. */
defineOptions({ inheritAttrs: false })
defineProps<{ name: string; label: string; hint?: string; defaultValue?: string }>()
</script>

<template>
  <FieldFrame v-slot="{ control }" :name="name" :label="label" :hint="hint">
    <Input autocomplete="off" :default-value="defaultValue" v-bind="{ ...$attrs, ...control }" />
  </FieldFrame>
</template>
