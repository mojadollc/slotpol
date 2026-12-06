import axios from 'axios'

const API = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'https://slot.beegoo.app',
  headers: { 'Content-Type': 'application/json' },
})

API.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('admin_access_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

API.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      const refresh = localStorage.getItem('admin_refresh_token')
      if (refresh) {
        try {
          const { data } = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/token`, { refrsh: refresh })
          localStorage.setItem('admin_access_token', data.access)
          localStorage.setItem('admin_refresh_token', data.refrsh)
          err.config.headers.Authorization = `Bearer ${data.access}`
          return API(err.config)
        } catch {
          localStorage.clear()
          window.location.href = '/login'
        }
      }
    }
    return Promise.reject(err)
  }
)

export const signin = (email: string, secret: string) => API.post('/signin', { email, secret })
export const getServInfo = () => API.get('/servinfo')
export const getMemUsage = () => API.get('/memusage')
export const getDiskUsage = () => API.get('/diskusage')
export const getClubList = () => API.post('/club/list', {})
export const getClubInfo = (cid: number) => API.post('/club/info', { cid })
export const getClubJpfund = (cid: number) => API.post('/club/jpfund', { cid })
export const clubCashin = (cid: number, banksum: number, fundsum: number, deposum: number) =>
  API.post('/club/cashin', { cid, banksum, fundsum, deposum })
export const clubRename = (cid: number, name: string) => API.post('/club/rename', { cid, name })
export const getGameList = () => API.get('/game/list?inc=all')
export const getWallet = (cid: number, uid: number) => API.post('/prop/wallet/get', { cid, uid })
export const addWallet = (cid: number, uid: number, sum: number) => API.post('/prop/wallet/add', { cid, uid, sum })
export const getRtp = (cid: number, uid: number) => API.post('/prop/rtp/get', { cid, uid })
export const setRtp = (cid: number, uid: number, mrtp: number) => API.post('/prop/rtp/set', { cid, uid, mrtp })
export const getAL = (cid: number, uid: number) => API.post('/prop/al/get', { cid, uid })
export const setAL = (cid: number, uid: number, access: number) => API.post('/prop/al/set', { cid, uid, access })
export const userRename = (uid: number, name: string) => API.post('/user/rename', { uid, name })
export const userDelete = (uid: number, secret: string) => API.post('/user/delete', { uid, secret })
export const signup = (email: string, secret: string, name: string) => API.post('/signup', { email, secret, name })

export default API
