<script setup lang="ts">
import { computed, inject, ref, useId } from 'vue'
import { Label } from '@/components/ui/label'
import { fieldErrors } from './form-errors'

/** The label, the hint and the error around any control. */
const { name, hint } = defineProps<{ name: string; label: string; hint?: string }>()
defineSlots<{ default(props: { control: Record<string, unknown> }): unknown }>()

const id = useId()
const errors = inject(fieldErrors, () => ref<Record<string, string>>({}), true)
const error = computed(() => errors.value[name])
const note = computed(() => error.value ?? hint)
const control = computed(() => ({
  id,
  name,
  'aria-invalid': Boolean(error.value),
  'aria-describedby': note.value && `${id}-note`,
}))
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <Label :for="id">{{ label }}</Label>
    <slot :control="control" />
    <p
      v-if="note"
      :id="`${id}-note`"
      class="text-sm"
      :class="error ? 'text-destructive' : 'text-muted-foreground'"
    >
      {{ note }}
    </p>
  </div>
</template>
