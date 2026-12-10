import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, getAccessToken, onAccessToken, setAccessToken } from '@/services/api.js'

export const useSessionStore = defineStore('session', () => {
  const accessToken = ref(getAccessToken())
  const user = ref(null)

  onAccessToken((token) => {
    accessToken.value = token
    if (!token) user.value = null
  })

  const isAuthenticated = computed(() => Boolean(accessToken.value))

  async function restore() {
    if (!accessToken.value) return
    try {
      user.value = await api('/users/me')
    } catch {
      setAccessToken(null)
      user.value = null
    }
  }

  async function login(credentials) {
    const { accessToken: token } = await api('/tokens', { method: 'POST', body: credentials, auth: false })
    setAccessToken(token)
    user.value = await api('/users/me')
  }

  async function register(account) {
    await api('/users', { method: 'POST', body: account, auth: false })
    await login({ email: account.email, password: account.password })
  }

  async function logout() {
    try {
      await api('/tokens', { method: 'DELETE', auth: false })
    } catch {
      // Le cookie peut déjà être absent : on efface quand même la session locale.
    }
    setAccessToken(null)
    user.value = null
  }

  return { accessToken, user, isAuthenticated, restore, login, register, logout }
})
