<template>
  <q-page>
    <div class="container container--narrow">
      <h1 class="text-h3 q-mb-sm">Connexion</h1>
      <p class="text-muted q-mb-lg">Retrouve tes billets et tes réservations.</p>

      <error-banner :problem="problem" />

      <q-card flat bordered>
        <q-card-section class="q-pa-lg">
          <login-form :loading="loading" @submit="onSubmit" />
        </q-card-section>
      </q-card>

      <div class="text-center q-mt-md">
        Pas encore de compte ?
        <router-link to="/register" class="text-primary text-weight-bold">S'inscrire</router-link>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ErrorBanner from '@/components/ErrorBanner.vue'
import LoginForm from '@/components/form/LoginForm.vue'
import { useSessionStore } from '@/stores/session.js'

const session = useSessionStore()
const route = useRoute()
const router = useRouter()
const loading = ref(false)
const problem = ref(null)

async function onSubmit(credentials) {
  loading.value = true
  problem.value = null
  try {
    await session.login(credentials)
    const redirect = route.query.redirect
    const target = typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : '/'
    router.push(target)
  } catch (error) {
    problem.value = error.problem
  } finally {
    loading.value = false
  }
}
</script>
