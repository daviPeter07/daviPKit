<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { computed, useId } from 'vue'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { type Filter, PAGE_SIZES, useListQuery } from './list-query'
import { pageNumbers } from './page-numbers'

/** "Mostrando 21 a 40 de 46", the pages and how many items each one has. */
const { total, filters = [] } = defineProps<{ total: number; filters?: Filter[] }>()

const id = useId()
const { query, change } = useListQuery(filters)
const lastPage = computed(() => Math.max(1, Math.ceil(total / query.value.pageSize)))

const shown = computed(() => {
  const { page, pageSize } = query.value
  const number = (value: number) => value.toLocaleString('pt-BR')
  const first = (page - 1) * pageSize + 1
  if (first > total) return `${number(total)} no total`
  return `Mostrando ${number(first)} a ${number(Math.min(page * pageSize, total))} de ${number(total)}`
})

async function open(page: number) {
  await change({ page })
  window.scrollTo({ top: 0 })
}
</script>

<template>
  <div
    class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm text-muted-foreground"
  >
    <p role="status">{{ shown }}</p>
    <div class="flex items-center gap-2">
      <Label :for="`${id}-size`" class="font-normal">Itens por página</Label>
      <NativeSelect
        :id="`${id}-size`"
        size="sm"
        :model-value="query.pageSize"
        @update:model-value="change({ pageSize: Number($event) })"
      >
        <NativeSelectOption v-for="size in PAGE_SIZES" :key="size" :value="size">
          {{ size }}
        </NativeSelectOption>
      </NativeSelect>
    </div>
    <nav v-if="lastPage > 1" aria-label="Páginas" class="flex items-center gap-1">
      <Button
        variant="outline"
        size="icon-sm"
        aria-label="Página anterior"
        :disabled="query.page <= 1"
        @click="open(query.page - 1)"
      >
        <ChevronLeft />
      </Button>
      <template v-for="(item, index) in pageNumbers(query.page, lastPage)" :key="index">
        <span v-if="item === null" aria-hidden="true" class="w-5 text-center">…</span>
        <Button
          v-else
          :variant="item === query.page ? 'default' : 'ghost'"
          size="sm"
          class="min-w-7 px-1.5 tabular-nums"
          :aria-label="`Página ${item}`"
          :aria-current="item === query.page ? 'page' : undefined"
          @click="open(item)"
        >
          {{ item }}
        </Button>
      </template>
      <Button
        variant="outline"
        size="icon-sm"
        aria-label="Próxima página"
        :disabled="query.page >= lastPage"
        @click="open(query.page + 1)"
      >
        <ChevronRight />
      </Button>
    </nav>
  </div>
</template>
