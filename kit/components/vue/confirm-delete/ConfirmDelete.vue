<script setup lang="ts">
import { ref } from 'vue'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

const {
  consequence = 'Não dá para desfazer.',
  remove,
  onRemoved,
} = defineProps<{
  /** The record, as the person knows it: "Café". */
  name: string
  /** What else happens. Change it when the record can be recovered or takes others with it. */
  consequence?: string
  /** Returns why it failed, or null when it worked. */
  remove: () => Promise<string | null>
  /** `@removed` */
  onRemoved?: () => unknown
}>()

const open = ref(false)
const removing = ref(false)
const error = ref<string | null>(null)

async function confirm() {
  removing.value = true
  error.value = await remove()
  removing.value = false
  if (error.value) return
  open.value = false
  onRemoved?.()
}

function change(next: boolean) {
  if (removing.value) return
  error.value = null
  open.value = next
}
</script>

<template>
  <!-- The focus starts on "Cancelar", which is what AlertDialogCancel does. -->
  <AlertDialog :open="open" @update:open="change">
    <AlertDialogTrigger as-child>
      <Button type="button" variant="destructive">Excluir</Button>
    </AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle class="wrap-anywhere">Excluir “{{ name }}”?</AlertDialogTitle>
        <AlertDialogDescription>{{ consequence }}</AlertDialogDescription>
      </AlertDialogHeader>
      <p v-if="error" role="alert" class="text-sm text-destructive">{{ error }}</p>
      <AlertDialogFooter>
        <AlertDialogCancel :disabled="removing">Cancelar</AlertDialogCancel>
        <Button variant="destructive" :disabled="removing" @click="confirm">
          {{ removing ? 'Excluindo…' : 'Excluir' }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
