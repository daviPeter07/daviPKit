<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import { computed } from 'vue'
import ErrorState from '@/components/kit/ErrorState.vue'
import ListSkeleton from '@/components/kit/ListSkeleton.vue'
import NotFoundPage from '@/pages/NotFoundPage.vue'
import { ApiError } from '@/shared/api'
import ProductForm from './ProductForm.vue'
import { productQuery } from './product-queries'

const { id } = defineProps<{ id: string }>()

const { data: product, error, refetch } = useQuery(computed(() => productQuery(id)))
// An id that nobody has answers 404, and one that is not even an id answers 422.
const missing = computed(() => error.value instanceof ApiError && error.value.status < 500)
</script>

<template>
  <NotFoundPage v-if="missing" />
  <div v-else class="flex w-full max-w-lg flex-col gap-6">
    <h1 class="text-2xl font-semibold">Editar produto</h1>
    <ProductForm v-if="product" :key="product.id" :product="product" />
    <ErrorState v-else-if="error" title="Não foi possível abrir o produto" @retry="refetch()" />
    <ListSkeleton v-else :rows="3" />
  </div>
</template>
