import { API_URL } from '@/config.js'

const listeners = new Set()

function readToken() {
  try {
    return sessionStorage.getItem('accessToken')
  } catch {
    return null
  }
}

export function getAccessToken() {
  return readToken()
}

export function onAccessToken(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setAccessToken(token) {
  try {
    if (token) sessionStorage.setItem('accessToken', token)
    else sessionStorage.removeItem('accessToken')
  } catch {
    // sessionStorage indisponible : le jeton reste en mémoire le temps de l'appel
  }
  for (const listener of listeners) listener(token)
}

export class ApiError extends Error {
  constructor(problem) {
    super(problem.detail || problem.title || 'Erreur')
    this.problem = problem
    this.status = problem.status
  }
}

async function send(path, { method, body, token, auth }) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth && token) headers.Authorization = `Bearer ${token}`
  return fetch(`${API_URL}${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
}

async function refreshAccessToken() {
  const response = await send('/access-tokens', { method: 'POST', auth: false })
  if (!response.ok) {
    setAccessToken(null)
    return false
  }
  const data = await response.json()
  setAccessToken(data.accessToken)
  return true
}

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  let response
  try {
    response = await send(path, { method, body, token: readToken(), auth })
    if (response.status === 401 && auth) {
      const refreshed = await refreshAccessToken()
      if (refreshed) response = await send(path, { method, body, token: readToken(), auth })
    }
  } catch {
    throw new ApiError({ status: 0, title: 'Réseau', detail: 'Impossible de joindre le serveur.' })
  }

  if (response.status === 204) return null
  const text = await response.text()
  const data = text ? JSON.parse(text) : null
  if (!response.ok) {
    throw new ApiError(data?.status ? data : { status: response.status, title: response.statusText })
  }
  return data
}
