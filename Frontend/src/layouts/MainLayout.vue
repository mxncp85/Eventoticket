<template>
  <q-layout view="hHh lpR fFf">
    <app-header :user="user" @logout="onLogout" />

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import { useSessionStore } from '@/stores/session.js'

const session = useSessionStore()
const user = computed(() => session.user)
const route = useRoute()
const router = useRouter()

onMounted(() => session.restore())

async function onLogout() {
  await session.logout()
  if (['booking', 'tickets', 'ticket'].includes(route.name)) router.push('/')
}
</script>
