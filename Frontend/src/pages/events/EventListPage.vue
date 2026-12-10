<template>
  <q-page>
    <div class="container">
      <h1 class="text-h2 q-mb-lg">Les événements</h1>

      <q-form class="row items-end q-col-gutter-md q-mb-lg" @submit="onFilter">
        <app-input v-model="filters.city" class="col-12 col-sm-4" label-top="Ville" placeholder="Toutes les villes" />
        <app-select
          v-model="filters.category"
          class="col-12 col-sm-4"
          label-top="Catégorie"
          :options="categoryOptions"
        />
        <div class="col-12 col-sm-auto row q-gutter-sm">
          <q-btn type="submit" unelevated color="primary" class="filter-btn" label="Filtrer" />
          <q-btn flat no-caps class="filter-btn" label="Réinitialiser" @click="onReset" />
        </div>
      </q-form>

      <error-banner :problem="problem" />

      <div v-if="loading" class="row justify-center q-pa-xl">
        <q-spinner color="primary" size="48px" />
      </div>
      <empty-state v-else-if="!events.length" message="Aucun événement ne correspond à votre recherche." />
      <template v-else>
        <div class="grid-events">
          <event-card v-for="event in events" :key="event.id" :event="event" />
        </div>

        <div class="row justify-center q-mt-xl">
          <q-pagination v-model="page" :max="meta.totalPages" direction-links unelevated @update:model-value="onPageChange" />
        </div>
      </template>
    </div>
  </q-page>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorBanner from '@/components/ErrorBanner.vue'
import EventCard from '@/components/EventCard.vue'
import AppInput from '@/components/form/AppInput.vue'
import AppSelect from '@/components/form/AppSelect.vue'
import { api } from '@/services/api.js'
import { CATEGORIES } from '@/utils/categories.js'

const events = ref([])
const meta = ref({ page: 1, limit: 20, total: 0, totalPages: 1 })
const loading = ref(true)
const problem = ref(null)

const categoryOptions = [{ value: null, label: 'Toutes les catégories' }, ...CATEGORIES]
const filters = reactive({ city: '', category: null })
const page = ref(1)

async function load() {
  loading.value = true
  problem.value = null
  const params = new URLSearchParams({ page: String(page.value), limit: '20' })
  if (filters.city.trim()) params.set('city', filters.city.trim())
  if (filters.category) params.set('category', filters.category)
  try {
    const body = await api(`/events?${params}`, { auth: false })
    events.value = body.data
    meta.value = { ...body.meta, totalPages: Math.max(body.meta.totalPages, 1) }
  } catch (error) {
    problem.value = error.problem
    events.value = []
  } finally {
    loading.value = false
  }
}

function onFilter() {
  page.value = 1
  load()
}

function onReset() {
  Object.assign(filters, { city: '', category: null })
  page.value = 1
  load()
}

function onPageChange() {
  load()
}

onMounted(load)
</script>

<style scoped>
.filter-btn {
  height: 56px;
}
</style>
