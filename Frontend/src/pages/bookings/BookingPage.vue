<template>
  <q-page>
    <div class="container">
      <h1 class="text-h3 q-mb-lg">Votre réservation</h1>

      <error-banner :problem="problem" />

      <div v-if="pageLoading && !booking" class="row justify-center q-pa-xl">
        <q-spinner color="primary" size="48px" />
      </div>

      <div v-else-if="booking" class="row q-col-gutter-lg reverse-wrap">
        <div class="col-12 col-md-8">
          <template v-if="booking.status === 'pending'">
            <q-banner class="timer-banner q-mb-md">
              <template #avatar><q-icon name="timer" color="primary" /></template>
              Vos places sont gardées encore
              <countdown-timer :expires-at="booking.expiresAt" class="text-h6" @expired="onExpired" />
            </q-banner>

            <q-banner v-if="paymentRefused" class="refused-banner q-mb-md" role="alert">
              <template #avatar><q-icon name="credit_card_off" color="negative" /></template>
              Paiement refusé. Vos places restent réservées : vous pouvez réessayer.
            </q-banner>

            <payment-form :amount-in-cents="booking.totalInCents" :loading="paying" @submit="onPay" />
          </template>

          <q-card v-else flat bordered>
            <empty-state :icon="states[booking.status].icon" :message="states[booking.status].message">
              <q-btn
                unelevated
                color="primary"
                :label="states[booking.status].action"
                :to="booking.status === 'paid' ? '/tickets' : `/events/${booking.event.id}`"
              />
            </empty-state>
          </q-card>
        </div>

        <div class="col-12 col-md-4">
          <q-card flat bordered>
            <q-card-section class="q-pa-lg">
              <div class="eyebrow">Résumé de la commande</div>
              <div class="text-h5 q-mt-sm">{{ booking.event.title }}</div>
              <div class="text-muted">{{ formatPeriod(booking.event.startsAt, booking.event.endsAt) }}</div>
              <div class="text-muted">{{ booking.event.venue }}, {{ formatAddress(booking.event.address) }}</div>

              <q-separator class="q-my-md" />

              <div class="row justify-between">
                <span>{{ booking.quantity }} × {{ formatPrice(booking.unitPriceInCents) }}</span>
                <span class="text-h6">{{ formatPrice(booking.totalInCents) }}</span>
              </div>
            </q-card-section>

            <q-card-actions v-if="booking.status === 'pending'" class="q-px-lg q-pb-lg">
              <q-btn
                flat
                no-caps
                color="negative"
                class="full-width"
                label="Abandonner la réservation"
                :loading="releasing"
                @click="onRelease"
              />
            </q-card-actions>
          </q-card>
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CountdownTimer from '@/components/CountdownTimer.vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorBanner from '@/components/ErrorBanner.vue'
import PaymentForm from '@/components/form/PaymentForm.vue'
import { api } from '@/services/api.js'
import { useSessionStore } from '@/stores/session.js'
import { formatAddress, formatPeriod, formatPrice } from '@/utils/format.js'

const route = useRoute()
const router = useRouter()
const session = useSessionStore()

const booking = ref(null)
const paymentRefused = ref(false)
const pageLoading = ref(false)
const paying = ref(false)
const releasing = ref(false)
const problem = ref(null)

const states = {
  paid: { icon: 'check_circle', message: 'Paiement accepté, vos billets sont prêts.', action: 'Voir mes billets' },
  released: { icon: 'undo', message: 'Réservation abandonnée, les places ont été rendues.', action: "Revoir l'événement" },
  expired: { icon: 'timer_off', message: 'Délai dépassé, les places ont été rendues.', action: "Revoir l'événement" },
}

async function load() {
  if (!session.isAuthenticated) {
    router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  pageLoading.value = true
  problem.value = null
  try {
    booking.value = await api(`/bookings/${route.params.id}`)
  } catch (error) {
    if (error.status === 401) {
      router.push({ name: 'login', query: { redirect: route.fullPath } })
      return
    }
    problem.value = error.problem
  } finally {
    pageLoading.value = false
  }
}

async function onPay(payment) {
  paying.value = true
  paymentRefused.value = false
  problem.value = null
  try {
    booking.value = await api(`/bookings/${route.params.id}/payments`, { method: 'POST', body: payment })
  } catch (error) {
    if (error.status === 402) paymentRefused.value = true
    else problem.value = error.problem
    if (error.status === 409) await load()
  } finally {
    paying.value = false
  }
}

async function onRelease() {
  releasing.value = true
  problem.value = null
  try {
    booking.value = await api(`/bookings/${route.params.id}`, { method: 'DELETE' })
  } catch (error) {
    problem.value = error.problem
    if (error.status === 409) await load()
  } finally {
    releasing.value = false
  }
}

async function onExpired() {
  await load()
}

watch(() => route.params.id, load, { immediate: true })
</script>

<style scoped lang="scss">
.timer-banner {
  background: rgba($primary, 0.14);
  border: 1px solid rgba($primary, 0.5);
  border-radius: $generic-border-radius;
}

.refused-banner {
  background: rgba($negative, 0.12);
  border: 1px solid rgba($negative, 0.4);
  border-radius: $generic-border-radius;
}
</style>
