<template>
  <q-page class="q-pa-lg">
    <div class="row items-center justify-between q-mb-lg q-gutter-sm">
      <h1 class="text-h3">Mes événements</h1>
      <q-btn unelevated color="primary" icon="add" label="Créer un événement" to="/organizer/events/new" />
    </div>

    <error-banner :problem="problem" />

    <div class="row q-col-gutter-md q-mb-lg">
      <div class="col-12 col-sm-4">
        <stat-card label="Événements" icon="event" :value="meta.total" caption="Brouillons compris" />
      </div>
      <div class="col-12 col-sm-4">
        <stat-card label="Places en vente" icon="chair" :value="totalCapacity" caption="Sur cette page" />
      </div>
      <div class="col-12 col-sm-4">
        <stat-card label="Places prises" icon="local_activity" :value="takenSeats" caption="Vendues ou réservées, sur cette page" />
      </div>
    </div>

    <div v-if="loading" class="row justify-center q-pa-xl">
      <q-spinner color="primary" size="48px" />
    </div>
    <q-card v-else-if="!events.length" flat bordered>
      <empty-state icon="event_busy" message="Vous n'avez pas encore d'événement." />
    </q-card>
    <template v-else>
      <q-markup-table flat bordered>
        <thead>
          <tr>
            <th class="text-left">Événement</th>
            <th class="text-left">Date</th>
            <th class="text-left">État</th>
            <th class="text-left">Places prises</th>
            <th class="text-right">Prix</th>
            <th class="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="event in events" :key="event.id">
            <td class="text-left">
              <div class="text-weight-bold">{{ event.title }}</div>
              <div class="text-muted">{{ event.venue }} · {{ event.address.city }}</div>
            </td>
            <td class="text-left">{{ formatDateTime(event.startsAt) }}</td>
            <td class="text-left">
              <q-badge
                :color="event.status === 'published' ? 'positive' : 'warning'"
                :label="event.status === 'published' ? 'Publié' : 'Brouillon'"
                text-color="black"
                class="q-pa-xs q-px-sm"
              />
            </td>
            <td class="text-left" style="min-width: 140px">
              <div>{{ event.capacity - event.availableSeats }} / {{ event.capacity }}</div>
              <q-linear-progress rounded :value="(event.capacity - event.availableSeats) / event.capacity" class="q-mt-xs" />
            </td>
            <td class="text-right">{{ formatPrice(event.priceInCents) }}</td>
            <td class="text-right">
              <q-btn
                v-if="event.status === 'draft'"
                flat
                no-caps
                dense
                color="primary"
                label="Publier"
                :loading="publishingId === event.id"
                @click="onPublish(event)"
              />
              <q-btn v-else flat round dense icon="visibility" aria-label="Voir la page publique" :to="`/events/${event.id}`" />
              <q-btn flat round dense icon="edit" aria-label="Modifier" :to="`/organizer/events/${event.id}/edit`" />
            </td>
          </tr>
        </tbody>
      </q-markup-table>

      <div class="row justify-center q-mt-lg">
        <q-pagination v-model="page" :max="meta.totalPages" direction-links unelevated @update:model-value="onPageChange" />
      </div>
    </template>
  </q-page>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import EmptyState from '@/components/EmptyState.vue'
import ErrorBanner from '@/components/ErrorBanner.vue'
import StatCard from '@/components/StatCard.vue'
import { api } from '@/services/api.js'
import { formatDateTime, formatPrice } from '@/utils/format.js'

const router = useRouter()
const events = ref([])
const meta = ref({ page: 1, limit: 20, total: 0, totalPages: 1 })
const loading = ref(true)
const problem = ref(null)
const publishingId = ref(null)
const page = ref(1)

const totalCapacity = computed(() => events.value.reduce((total, event) => total + event.capacity, 0))
const takenSeats = computed(() =>
  events.value.reduce((total, event) => total + event.capacity - event.availableSeats, 0),
)

async function load() {
  loading.value = true
  problem.value = null
  try {
    const body = await api(`/users/me/events?page=${page.value}`)
    events.value = body.data
    meta.value = { ...body.meta, totalPages: Math.max(body.meta.totalPages, 1) }
  } catch (error) {
    if (error.status === 401) {
      router.push({ name: 'login', query: { redirect: '/organizer/events' } })
      return
    }
    problem.value = error.problem
    events.value = []
  } finally {
    loading.value = false
  }
}

async function onPublish(event) {
  publishingId.value = event.id
  problem.value = null
  try {
    const updated = await api(`/events/${event.id}`, { method: 'PATCH', body: { status: 'published' } })
    const index = events.value.findIndex((item) => item.id === event.id)
    if (index >= 0) events.value[index] = updated
  } catch (error) {
    problem.value = error.problem
  } finally {
    publishingId.value = null
  }
}

function onPageChange() {
  load()
}

load()
</script>
