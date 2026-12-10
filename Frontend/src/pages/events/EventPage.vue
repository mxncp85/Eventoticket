<template>
  <q-page>
    <div class="container">
      <q-breadcrumbs class="q-mb-md text-muted" active-color="grey-5">
        <q-breadcrumbs-el label="Accueil" to="/" />
        <q-breadcrumbs-el label="Événements" to="/events" />
        <q-breadcrumbs-el :label="event?.title ?? 'Événement'" />
      </q-breadcrumbs>

      <error-banner :problem="problem" />

      <div v-if="loading && !event" class="row justify-center q-pa-xl">
        <q-spinner color="primary" size="48px" />
      </div>

      <template v-else-if="event">
      <h1 class="text-h2 q-mb-lg">{{ event.title }}</h1>

      <div class="row q-col-gutter-lg">
        <div class="col-12 col-md-8">
          <event-cover :image-url="event.imageUrl" :category="event.category" :title="event.title" />

          <q-card flat bordered class="q-mt-lg">
            <q-card-section class="q-pa-lg">
              <h2 class="text-h5 q-mb-md">Description</h2>
              <div style="white-space: pre-line">{{ event.description }}</div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-md-4">
          <div class="column q-gutter-y-md">
            <q-banner v-if="pendingBooking" class="pending-banner">
              <div class="text-weight-bold">Une réservation vous attend</div>
              <div class="text-muted">
                {{ pendingBooking.quantity }} place(s), encore
                <countdown-timer :expires-at="pendingBooking.expiresAt" @expired="onPendingExpired" />
              </div>
              <template #action>
                <q-btn flat no-caps color="primary" label="Reprendre" :to="`/bookings/${pendingBooking.id}`" />
              </template>
            </q-banner>

            <q-card flat bordered>
              <q-card-section class="q-pa-lg">
                <div class="eyebrow">Prix par place</div>
                <div class="text-h3">{{ formatPrice(event.priceInCents) }}</div>
                <div class="text-muted q-mb-md">{{ event.availableSeats }} places restantes</div>

                <div class="row items-center justify-between q-mb-md">
                  <quantity-stepper v-model="quantity" :max="Math.min(10, event.availableSeats)" />
                  <div class="text-h6">{{ formatPrice(quantity * event.priceInCents) }}</div>
                </div>

                <q-btn
                  unelevated
                  color="primary"
                  size="lg"
                  class="full-width"
                  :label="event.availableSeats ? 'Réserver' : 'Complet'"
                  :disable="!event.availableSeats"
                  :loading="loading"
                  @click="onBook"
                />
                <div class="text-muted text-caption text-center q-mt-sm">
                  Places gardées 10 minutes, le temps de payer.
                </div>
              </q-card-section>
            </q-card>

            <q-card flat bordered>
              <q-card-section class="q-pa-lg column q-gutter-y-md">
                <div>
                  <div class="eyebrow">Lieu</div>
                  <div class="text-weight-bold">{{ event.venue }}</div>
                  <div class="text-muted">{{ formatAddress(event.address) }}</div>
                </div>
                <div>
                  <div class="eyebrow">Date</div>
                  <div>{{ formatPeriod(event.startsAt, event.endsAt) }}</div>
                </div>
                <div>
                  <div class="eyebrow">Organisé par</div>
                  <div>{{ event.organizationName }}</div>
                </div>
                <div>
                  <q-chip color="secondary" :label="categoryLabel(event.category)" class="q-ma-none" />
                </div>
              </q-card-section>
            </q-card>
          </div>
        </div>
      </div>
      </template>
    </div>
  </q-page>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CountdownTimer from '@/components/CountdownTimer.vue'
import ErrorBanner from '@/components/ErrorBanner.vue'
import EventCover from '@/components/EventCover.vue'
import QuantityStepper from '@/components/QuantityStepper.vue'
import { api } from '@/services/api.js'
import { useSessionStore } from '@/stores/session.js'
import { categoryLabel } from '@/utils/categories.js'
import { formatAddress, formatPeriod, formatPrice } from '@/utils/format.js'

const route = useRoute()
const router = useRouter()
const session = useSessionStore()

const event = ref(null)
const pendingBooking = ref(null)
const loading = ref(false)
const problem = ref(null)
const quantity = ref(1)

async function loadEvent() {
  event.value = await api(`/events/${route.params.id}`, { auth: false })
  const max = Math.min(10, event.value.availableSeats)
  if (max >= 1 && quantity.value > max) quantity.value = max
}

async function loadPending() {
  if (!session.isAuthenticated) {
    pendingBooking.value = null
    return
  }
  const body = await api(`/users/me/bookings?status=pending&eventId=${route.params.id}&limit=1`)
  pendingBooking.value = body.data[0] ?? null
}

async function load() {
  loading.value = true
  problem.value = null
  event.value = null
  pendingBooking.value = null
  try {
    await loadEvent()
    await loadPending()
  } catch (error) {
    if (error.status !== 401) problem.value = error.problem
    if (!event.value) pendingBooking.value = null
  } finally {
    loading.value = false
  }
}

async function onBook() {
  if (!session.isAuthenticated) {
    router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  loading.value = true
  problem.value = null
  try {
    const booking = await api(`/events/${route.params.id}/bookings`, {
      method: 'POST',
      body: { quantity: quantity.value },
    })
    router.push({ name: 'booking', params: { id: booking.id } })
  } catch (error) {
    problem.value = error.problem
    await loadEvent().catch(() => {})
  } finally {
    loading.value = false
  }
}

async function onPendingExpired() {
  await load().catch(() => {})
}

watch(() => route.params.id, load, { immediate: true })
</script>

<style scoped lang="scss">
.pending-banner {
  background: rgba($primary, 0.14);
  border: 1px solid rgba($primary, 0.5);
  border-radius: $radius-lg;
}
</style>
