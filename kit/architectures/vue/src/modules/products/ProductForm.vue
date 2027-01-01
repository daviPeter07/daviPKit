<script setup lang="ts">
import { useQueryClient } from '@tanstack/vue-query'
import { RouterLink, useRouter } from 'vue-router'
import { z } from 'zod'
import ConfirmDelete from '@/components/kit/ConfirmDelete.vue'
import FormField from '@/components/kit/FormField.vue'
import RecordForm from '@/components/kit/RecordForm.vue'
import SelectField from '@/components/kit/SelectField.vue'
import { buttonVariants } from '@/components/ui/button'
import { send } from '@/shared/api'
import { moneyToInput, parseMoney } from '@/shared/money'
import { type Product, productsKey } from './product-queries'

/** Creates a product or, when it receives one, edits it. */
const { product } = defineProps<{ product?: Product }>()

const schema = z.object({
  name: z.string().trim().min(1, 'Informe o nome').max(120),
  price: z
    .string()
    .transform(parseMoney)
    .pipe(z.string().regex(/^\d{1,12}(\.\d{1,2})?$/, 'Informe um valor como 10,50')),
  active: z.enum(['true', 'false']).transform((value) => value === 'true'),
})

const situations = [
  { value: 'true', label: 'Ativo' },
  { value: 'false', label: 'Inativo' },
]

const router = useRouter()
const queryClient = useQueryClient()
const path = product ? `/api/products/${product.id}` : '/api/products'

const save = (data: z.output<typeof schema>) => send(product ? 'PATCH' : 'POST', path, data)
const remove = async () => (await send('DELETE', path))?.form ?? null

async function close() {
  await router.push('/products')
  // After leaving, so that it does not load again the product of this page.
  await queryClient.invalidateQueries({ queryKey: productsKey })
}
</script>

<template>
  <RecordForm :schema="schema" :send="save" @saved="close">
    <FormField name="name" label="Nome" :default-value="product?.name" />
    <FormField
      name="price"
      label="Preço"
      inputmode="decimal"
      placeholder="0,00"
      :default-value="product && moneyToInput(product.price)"
    />
    <SelectField
      name="active"
      label="Situação"
      :options="situations"
      :default-value="String(product?.active ?? true)"
    />
    <template #actions>
      <RouterLink to="/products" :class="buttonVariants({ variant: 'ghost' })">Cancelar</RouterLink>
      <span v-if="product" class="ml-auto">
        <ConfirmDelete :name="product.name" :remove="remove" @removed="close" />
      </span>
    </template>
  </RecordForm>
</template>
