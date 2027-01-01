<script setup lang="ts">
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import FieldFrame from './FieldFrame.vue'

/** A choice. */
defineProps<{
  name: string
  label: string
  hint?: string
  defaultValue?: string
  options: { value: string; label: string }[]
}>()
</script>

<template>
  <FieldFrame v-slot="{ control }" :name="name" :label="label" :hint="hint">
    <NativeSelect class="w-full" :model-value="defaultValue ?? options[0]?.value" v-bind="control">
      <NativeSelectOption v-for="option in options" :key="option.value" :value="option.value">
        {{ option.label }}
      </NativeSelectOption>
    </NativeSelect>
  </FieldFrame>
</template>
