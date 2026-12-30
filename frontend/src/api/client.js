import axios from 'axios'

export const api = axios.create({ baseURL: '/api/v1', timeout: 10000, withCredentials: true })

let token = null
let pending = null
export const setToken = (value) => { token = value }

// one refresh at a time, because reusing a rotated token ends the session
export function refresh() {
  pending ??= api.post('/auth/refresh')
    .then((res) => { token = res.data.accessToken; return res.data })
    .finally(() => { pending = null })
  return pending
}

api.interceptors.request.use((config) => {
  if (token && !config.url.startsWith('/auth/')) config.headers.Authorization = `Bearer ${token}`
  return config
})
api.interceptors.response.use(undefined, async (error) => {
  const { config, response } = error
  if (response?.status !== 401 || config.retried || config.url.startsWith('/auth/')) throw error
  config.retried = true
  await refresh()
  return api(config)
})
