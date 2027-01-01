<script setup lang="ts">
import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { Column } from '@/components/kit/columns'
import DataTable from '@/components/kit/DataTable.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import ErrorState from '@/components/kit/ErrorState.vue'
import { useListQuery } from '@/components/kit/list-query'
import ListSkeleton from '@/components/kit/ListSkeleton.vue'
import ListToolbar from '@/components/kit/ListToolbar.vue'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { useCan } from '@/modules/auth/user'
import { formatMoney } from '@/shared/money'
import { productFilters, productsQuery } from './product-queries'

const columns: Column[] = [
  { key: 'name', header: 'Nome' },
  { key: 'active', header: 'Situação', secondary: true },
  { key: 'price', header: 'Preço', align: 'right' },
]

const can = useCan()
const { query } = useListQuery(productFilters)
// The previous rows stay while the next ones arrive, so that the screen does not blink.
const { data, isPending, isPlaceholderData, refetch } = useQuery(
  computed(() => ({ ...productsQuery(query.value), placeholderData: keepPreviousData })),
)
</script>

<template>
  <div class="flex min-h-9 flex-wrap items-center justify-between gap-3">
    <h1 class="text-2xl font-semibold">Produtos</h1>
    <RouterLink v-if="can('products:write')" to="/products/new" :class="buttonVariants()">
      Novo produto
    </RouterLink>
  </div>
  <ListToolbar search-label="Buscar por nome" :filters="productFilters" />
  <ListSkeleton v-if="isPending" />
  <ErrorState v-else-if="!data" title="Não foi possível carregar os produtos" @retry="refetch()" />
  <DataTable
    v-else
    caption="Produtos"
    :columns="columns"
    :rows="data.items"
    :row-key="(product) => product.id"
    :total="data.total"
    :filters="productFilters"
    :updating="isPlaceholderData"
  >
    <template #cell-name="{ row }">
      <RouterLink
        v-if="can('products:write')"
        :to="`/products/${row.id}`"
        class="font-medium underline-offset-4 hover:underline"
      >
        {{ row.name }}
      </RouterLink>
      <template v-else>{{ row.name }}</template>
    </template>
    <template #cell-active="{ row }">
      <Badge :variant="row.active ? 'secondary' : 'outline'">
        {{ row.active ? 'Ativo' : 'Inativo' }}
      </Badge>
    </template>
    <template #cell-price="{ row }">{{ formatMoney(row.price) }}</template>
    <template #empty>
      <EmptyState
        v-if="can('products:write')"
        title="Nenhum produto ainda"
        description="Cadastre o primeiro para começar."
      >
        <RouterLink to="/products/new" :class="buttonVariants()">Novo produto</RouterLink>
      </EmptyState>
      <EmptyState
        v-else
        title="Nenhum produto ainda"
        description="Quando alguém cadastrar, eles aparecem aqui."
      />
    </template>
  </DataTable>
</template>
