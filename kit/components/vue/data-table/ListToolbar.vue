<script setup lang="ts">
import { computed, onUnmounted, ref, useId, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { type Filter, useListQuery } from './list-query'

/** Search and filters of a list. They live in the URL. */
const { searchLabel, filters = [] } = defineProps<{ searchLabel: string; filters?: Filter[] }>()

const id = useId()
const { query, change } = useListQuery(filters)
const text = ref(query.value.search)
const dirty = computed(() => text.value !== '' || Object.keys(query.value.filters).length > 0)

let timer: ReturnType<typeof setTimeout> | undefined
onUnmounted(() => clearTimeout(timer))

function search() {
  clearTimeout(timer)
  if (text.value.trim() !== query.value.search) change({ search: text.value.trim() })
}

watch(text, () => {
  clearTimeout(timer)
  timer = setTimeout(search, 300)
})

// The URL changed from outside, such as with the back button.
watch(
  () => query.value.search,
  (changed) => {
    if (changed !== text.value.trim()) text.value = changed
  },
)

function choose(name: string, value: unknown) {
  const chosen = { ...query.value.filters }
  if (value) chosen[name] = String(value)
  else delete chosen[name]
  change({ filters: chosen })
}

function clear() {
  text.value = ''
  change({ search: '', filters: {} })
}
</script>

<template>
  <div role="search" class="flex flex-wrap items-end gap-3">
    <div class="flex min-w-48 flex-1 flex-col gap-1.5">
      <Label :for="`${id}-search`">{{ searchLabel }}</Label>
      <Input
        :id="`${id}-search`"
        v-model="text"
        type="search"
        autocomplete="off"
        @keydown.enter="search"
      />
    </div>
    <div v-for="filter in filters" :key="filter.name" class="flex flex-col gap-1.5">
      <Label :for="`${id}-${filter.name}`">{{ filter.label }}</Label>
      <NativeSelect
        :id="`${id}-${filter.name}`"
        :model-value="query.filters[filter.name] ?? ''"
        @update:model-value="choose(filter.name, $event)"
      >
        <NativeSelectOption value="">Todos</NativeSelectOption>
        <NativeSelectOption
          v-for="option in filter.options"
          :key="option.value"
          :value="option.value"
        >
          {{ option.label }}
        </NativeSelectOption>
      </NativeSelect>
    </div>
    <Button v-if="dirty" variant="ghost" @click="clear">Limpar</Button>
  </div>
</template>
