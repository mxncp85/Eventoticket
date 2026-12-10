<template>
  <q-page>
    <div class="container" style="max-width: 760px">
      <h1 class="text-h3 q-mb-lg">Mes billets</h1>

      <error-banner :problem="problem" />

      <q-tabs v-model="period" align="left" no-caps active-color="primary" indicator-color="primary" @update:model-value="onPeriodChange">
        <q-tab name="upcoming" label="À venir" />
        <q-tab name="past" label="Passés" />
      </q-tabs>
      <q-separator class="q-mb-lg" />

      <div v-if="loading" class="row justify-center q-pa-xl">
        <q-spinner color="primary" size="48px" />
      </div>
      <empty-state v-else-if="!tickets.length" icon="confirmation_number" message="Aucun billet ici pour le moment.">
        <q-btn unelevated color="primary" label="Explorer les événements" to="/events" />
      </empty-state>
      <div v-else class="column q-gutter-y-md">
        <ticket-card v-for="ticket in tickets" :key="ticket.id" :ticket="ticket" />

        <div class="row justify-center">
          <q-pagination v-model="page" :max="meta.totalPages" direction-links unelevated @update:model-value="onPageChange" />
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import EmptyState from '@/components/EmptyState.vue'
import ErrorBanner from '@/components/ErrorBanner.vue'
import TicketCard from '@/components/TicketCard.vue'
import { api } from '@/services/api.js'
import { useSessionStore } from '@/stores/session.js'

const session = useSessionStore()
const route = useRoute()
const router = useRouter()

const tickets = ref([])
const meta = ref({ page: 1, limit: 20, total: 0, totalPages: 1 })
const loading = ref(true)
const problem = ref(null)

const period = ref('upcoming')
const page = ref(1)

async function load() {
  if (!session.isAuthenticated) {
    router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  loading.value = true
  problem.value = null
  try {
    const body = await api(`/users/me/tickets?period=${period.value}&page=${page.value}`)
    tickets.value = body.data
    meta.value = { ...body.meta, totalPages: Math.max(body.meta.totalPages, 1) }
  } catch (error) {
    if (error.status === 401) {
      router.push({ name: 'login', query: { redirect: route.fullPath } })
      return
    }
    problem.value = error.problem
    tickets.value = []
  } finally {
    loading.value = false
  }
}

function onPeriodChange(value) {
  period.value = value
  page.value = 1
  load()
}

function onPageChange() {
  load()
}

load()
</script>
