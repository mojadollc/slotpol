import axios from 'axios'

// Use relative /api path — Next.js rewrites /api/* → backend
// This avoids CORS issues and works in both dev and production
const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    if (err.response?.status === 401) {
      const refresh = localStorage.getItem('refresh_token')
      if (refresh) {
        try {
          const { data } = await axios.post('/api/token', { refrsh: refresh })
          localStorage.setItem('access_token', data.access)
          localStorage.setItem('refresh_token', data.refrsh)
          err.config.headers.Authorization = `Bearer ${data.access}`
          return api(err.config)
        } catch {
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
          window.location.href = '/login'
        }
      }
    }
    return Promise.reject(err)
  }
)

export default api

export const signin = (email: string, secret: string) =>
  api.post('/signin', { email, secret })
export const signup = (email: string, secret: string, name: string) =>
  api.post('/signup', { email, secret, name })
export const signout = () => api.post('/signout')

export const getGameList = () => api.get('/game/list', { params: { inc: 'all' } })
export const newGame = (cid: number, uid: number, alias: string) =>
  api.post('/game/new', { cid, uid, alias })

export const spin = (gid: number, bet?: number, sel?: number) =>
  api.post('/slot/spin', { gid, ...(bet && { bet }), ...(sel && { sel }) })
export const doubleup = (gid: number, mult: number, half: boolean) =>
  api.post('/slot/doubleup', { gid, mult, half })
export const collect = (gid: number) => api.post('/slot/collect', { gid })
export const setBet = (gid: number, bet: number) =>
  api.post('/slot/bet/set', { gid, bet })

export const kenoSpin = (gid: number, bet?: number, sel?: number[]) =>
  api.post('/keno/spin', { gid, ...(bet && { bet }), ...(sel && sel.length > 0 && { sel }) })
export const kenoBetSet = (gid: number, bet: number) =>
  api.post('/keno/bet/set', { gid, bet })

export const getWallet = (cid: number, uid: number) =>
  api.post('/prop/wallet/get', { cid, uid })
export const getClubs = () => api.post('/club/list', {})
