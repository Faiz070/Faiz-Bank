import http from 'k6/http'
import { check, sleep } from 'k6'

const base = __ENV.BASE_URL || 'http://localhost:8080'
const email = __ENV.TEST_EMAIL
const password = __ENV.TEST_PASSWORD

export const options = {
  stages: [ { duration: '30s', target: 5 }, { duration: '1m', target: 20 }, { duration: '30s', target: 0 } ],
  thresholds: { http_req_failed: ['rate<0.02'], http_req_duration: ['p(95)<800'] },
}

export function setup() {
  if (!email || !password) return { token: null }
  const login = http.post(`${base}/api/v1/auth/login`, JSON.stringify({ email, password }), { headers: { 'Content-Type': 'application/json' } })
  check(login, { 'login succeeds': (r) => r.status === 200 })
  return { token: login.status === 200 ? login.json('accessToken') : null }
}

export default function ({ token }) {
  const health = http.get(`${base}/actuator/health`)
  check(health, { 'health is available': (r) => r.status === 200 })
  if (token) {
    const accounts = http.get(`${base}/api/v1/accounts`, { headers: { Authorization: `Bearer ${token}` } })
    check(accounts, { 'accounts are available': (r) => r.status === 200 })
  }
  sleep(1)
}
