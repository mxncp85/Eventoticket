<template>
  <q-page>
    <div class="container container--narrow">
      <h1 class="text-h3 q-mb-sm">Créer un compte</h1>
      <p class="text-muted q-mb-lg">Quelques informations et la soirée commence.</p>

      <error-banner :problem="problem" />

      <q-card flat bordered>
        <q-card-section class="q-pa-lg">
          <register-form :loading="loading" @submit="onSubmit" />
        </q-card-section>
      </q-card>

      <div class="text-center q-mt-md">
        Déjà inscrit ?
        <router-link to="/login" class="text-primary text-weight-bold">Se connecter</router-link>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import ErrorBanner from '@/components/ErrorBanner.vue'
import RegisterForm from '@/components/form/RegisterForm.vue'
import { useSessionStore } from '@/stores/session.js'

const session = useSessionStore()
const router = useRouter()
const loading = ref(false)
const problem = ref(null)

async function onSubmit(account) {
  loading.value = true
  problem.value = null
  try {
    await session.register(account)
    router.push('/events')
  } catch (error) {
    problem.value = error.problem
  } finally {
    loading.value = false
  }
}
</script>
