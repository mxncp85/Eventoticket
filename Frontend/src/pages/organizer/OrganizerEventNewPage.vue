<template>
  <q-page class="q-pa-lg">
    <div style="max-width: 820px">
      <h1 class="text-h3 q-mb-sm">Nouvel événement</h1>
      <p class="text-muted q-mb-lg">Il est créé en brouillon : vous le publierez ensuite.</p>

      <error-banner :problem="problem" />

      <event-form submit-label="Créer le brouillon" :loading="loading" @submit="onSubmit" />
    </div>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import ErrorBanner from '@/components/ErrorBanner.vue'
import EventForm from '@/components/form/EventForm.vue'
import { api } from '@/services/api.js'

const router = useRouter()
const loading = ref(false)
const problem = ref(null)

async function onSubmit(event) {
  loading.value = true
  problem.value = null
  try {
    const created = await api('/events', { method: 'POST', body: event })
    router.push({ name: 'organizer-event-edit', params: { id: created.id } })
  } catch (error) {
    problem.value = error.problem
  } finally {
    loading.value = false
  }
}
</script>
