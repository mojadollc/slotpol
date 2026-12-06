import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    if (err.response?.status === 401) {
      const refresh = localStorage.getItem('admin_refresh')
      if (refresh) {
        try {
          const { data } = await axios.post('/api/token', { refrsh: refresh })
          localStorage.setItem('admin_token', data.access)
          localStorage.setItem('admin_refresh', data.refrsh)
          err.config.headers.Authorization = `Bearer ${data.access}`
          return api(err.config)
        } catch {
          localStorage.removeItem('admin_token')
          localStorage.removeItem('admin_refresh')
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

// System
export const getServInfo = () => api.get('/servinfo')
export const getMemUsage = () => api.get('/memusage')
export const getDiskUsage = () => api.get('/diskusage')

// Users
export const getUserIs = (list: { uid?: number; email?: string }[]) =>
  api.post('/user/is', { list })
export const getWallet = (cid: number, uid: number) =>
  api.post('/prop/wallet/get', { cid, uid })
export const addWallet = (cid: number, uid: number, sum: number) =>
  api.post('/prop/wallet/add', { cid, uid, sum })
export const setAL = (cid: number, uid: number, access: number) =>
  api.post('/prop/al/set', { cid, uid, access })
export const setRTP = (cid: number, uid: number, mrtp: number) =>
  api.post('/prop/rtp/set', { cid, uid, mrtp })
export const deleteUser = (uid: number, secret: string) =>
  api.post('/user/delete', { uid, secret })

// Clubs
export const getClubs = () => api.post('/club/list', {})
export const getClubInfo = (cid: number) => api.post('/club/info', { cid })
export const clubCashin = (cid: number, banksum: number, fundsum: number, deposum: number) =>
  api.post('/club/cashin', { cid, banksum, fundsum, deposum })
export const clubRename = (cid: number, name: string) =>
  api.post('/club/rename', { cid, name })

// Games
export const getGameList = () => api.get('/game/list', { params: { inc: 'all' } })
