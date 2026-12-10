<template>
  <q-page>
    <div class="container container--narrow">
      <q-btn flat no-caps icon="arrow_back" label="Mes billets" to="/tickets" class="q-mb-md" />

      <error-banner :problem="problem" />

      <div v-if="loading" class="row justify-center q-pa-xl">
        <q-spinner color="primary" size="48px" />
      </div>

      <q-card v-else-if="ticket" flat bordered class="ticket">
        <q-card-section class="q-pa-lg">
          <div class="eyebrow text-primary">{{ formatPeriod(ticket.event.startsAt, ticket.event.endsAt) }}</div>
          <h1 class="text-h4 q-mt-sm">{{ ticket.event.title }}</h1>
          <div class="q-mt-md text-weight-bold">{{ ticket.event.venue }}</div>
          <div class="text-muted">{{ formatAddress(ticket.event.address) }}</div>
        </q-card-section>

        <div class="ticket__cut" />

        <q-card-section class="q-pa-lg text-center">
          <div class="eyebrow">Titulaire</div>
          <div class="text-h6 q-mb-md">{{ ticket.holder.firstName }} {{ ticket.holder.lastName }}</div>
          <div class="eyebrow q-mb-sm">Code à présenter à l'entrée</div>
          <div class="ticket__code">{{ ticket.code }}</div>
        </q-card-section>
      </q-card>
    </div>
  </q-page>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ErrorBanner from '@/components/ErrorBanner.vue'
import { api } from '@/services/api.js'
import { useSessionStore } from '@/stores/session.js'
import { formatAddress, formatPeriod } from '@/utils/format.js'

const route = useRoute()
const router = useRouter()
const session = useSessionStore()

const ticket = ref(null)
const problem = ref(null)
const loading = ref(true)

async function load() {
  if (!session.isAuthenticated) {
    router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  loading.value = true
  problem.value = null
  try {
    ticket.value = await api(`/users/me/tickets/${route.params.id}`)
  } catch (error) {
    if (error.status === 401) {
      router.push({ name: 'login', query: { redirect: route.fullPath } })
      return
    }
    problem.value = error.problem
    ticket.value = null
  } finally {
    loading.value = false
  }
}

watch(() => route.params.id, load, { immediate: true })
</script>

<style scoped lang="scss">
.ticket {
  &__cut {
    border-top: 2px dashed $line-strong;
    margin: 0 20px;
  }

  &__code {
    padding: 16px;
    border-radius: $generic-border-radius;
    background: white;
    color: #111;
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    font-size: 1.05rem;
    font-weight: 700;
    word-break: break-all;
  }
}
</style>
