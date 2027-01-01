<script setup lang="ts" generic="T">
import { computed } from 'vue'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { Column } from './columns'
import EmptyState from './EmptyState.vue'
import { type Filter, useListQuery } from './list-query'
import ListPagination from './ListPagination.vue'

const {
  rows,
  total,
  filters = [],
  updating = false,
} = defineProps<{
  /** What the table lists, for who uses a screen reader. */
  caption: string
  columns: Column[]
  rows: T[]
  rowKey: (row: T) => string
  total: number
  /** The same filters of the toolbar. */
  filters?: Filter[]
  /** The rows are still the ones of the previous page or search. */
  updating?: boolean
}>()

defineSlots<{
  /** Shown when nothing was registered yet. */
  empty(): unknown
  /** The content of a column: `#cell-name="{ row }"`. */
  [cell: `cell-${string}`]: (props: { row: T }) => unknown
}>()

const { query, change } = useListQuery(filters)
const filtered = computed(() => query.value.search || Object.keys(query.value.filters).length > 0)
const lastPage = computed(() => Math.max(1, Math.ceil(total / query.value.pageSize)))

const style = (column: Column) => [
  column.align === 'right' && 'text-right tabular-nums',
  column.secondary && 'hidden sm:table-cell',
]
</script>

<template>
  <slot v-if="total === 0 && !filtered && !updating" name="empty" />
  <div
    v-else
    :aria-busy="updating"
    class="flex flex-col gap-4 transition-opacity"
    :class="{ 'opacity-60': updating }"
  >
    <div v-if="rows.length > 0" class="rounded-lg border">
      <Table>
        <TableCaption class="sr-only">{{ caption }}</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead
              v-for="column in columns"
              :key="column.key"
              scope="col"
              :class="style(column)"
            >
              {{ column.header }}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="row in rows" :key="rowKey(row)">
            <TableCell
              v-for="column in columns"
              :key="column.key"
              class="whitespace-normal wrap-anywhere"
              :class="style(column)"
            >
              <slot :name="`cell-${column.key}`" :row="row" />
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
    <EmptyState
      v-else-if="total > 0 && query.page > lastPage"
      title="Esta página não existe mais"
      description="A lista ficou menor."
    >
      <Button variant="outline" @click="change({ page: lastPage })">Ir para a última página</Button>
    </EmptyState>
    <EmptyState
      v-else
      title="Nada encontrado"
      description="Tente outra busca ou limpe os filtros."
    />
    <ListPagination v-if="total > 0" :total="total" :filters="filters" />
  </div>
</template>
