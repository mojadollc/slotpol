import axios from 'axios'

const API = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'https://slot.beegoo.app',
  headers: { 'Content-Type': 'application/json' },
})

// Attach token to every request
API.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Auto refresh token on 401
API.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      const refresh = localStorage.getItem('refresh_token')
      if (refresh) {
        try {
          const { data } = await axios.post(
            `${process.env.NEXT_PUBLIC_API_URL}/token`,
            { refrsh: refresh }
          )
          localStorage.setItem('access_token', data.access)
          localStorage.setItem('refresh_token', data.refrsh)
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

// Auth
export const signin = (email: string, secret: string) =>
  API.post('/signin', { email, secret })

export const signup = (email: string, secret: string, name: string) =>
  API.post('/signup', { email, secret, name })

export const signout = () => API.post('/signout')

// Games
export const getGameAlgs = () => API.get('/game/algs')
export const getGameList = (inc = 'all') => API.get(`/game/list?inc=${inc}`)
export const newGame = (cid: number, uid: number, alias: string) =>
  API.post('/game/new', { cid, uid, alias })
export const getGameInfo = (gid: number) => API.post('/game/info', { gid })
export const getGameRtp = (gid: number) => API.post('/game/rtp/get', { gid })

// Slot actions
export const spin = (gid: number, bet?: number, sel?: number) =>
  API.post('/slot/spin', { gid, ...(bet && { bet }), ...(sel && { sel }) })
export const doubleup = (gid: number, mult: number) =>
  API.post('/slot/doubleup', { gid, mult })
export const collect = (gid: number) => API.post('/slot/collect', { gid })
export const setBet = (gid: number, bet: number) =>
  API.post('/slot/bet/set', { gid, bet })
export const setSel = (gid: number, sel: number) =>
  API.post('/slot/sel/set', { gid, sel })
export const getBet = (gid: number) => API.post('/slot/bet/get', { gid })
export const getSel = (gid: number) => API.post('/slot/sel/get', { gid })

// Props
export const getProps = (cid: number, uid: number) =>
  API.post('/prop/get', { cid, uid })
export const getWallet = (cid: number, uid: number) =>
  API.post('/prop/wallet/get', { cid, uid })
export const addWallet = (cid: number, uid: number, sum: number) =>
  API.post('/prop/wallet/add', { cid, uid, sum })
export const getRtp = (cid: number, uid: number) =>
  API.post('/prop/rtp/get', { cid, uid })
export const setRtp = (cid: number, uid: number, mrtp: number) =>
  API.post('/prop/rtp/set', { cid, uid, mrtp })
export const getAL = (cid: number, uid: number) =>
  API.post('/prop/al/get', { cid, uid })
export const setAL = (cid: number, uid: number, access: number) =>
  API.post('/prop/al/set', { cid, uid, access })

// Club
export const getClubList = () => API.post('/club/list', {})
export const getClubInfo = (cid: number) => API.post('/club/info', { cid })
export const getClubJpfund = (cid: number) => API.post('/club/jpfund', { cid })
export const clubCashin = (cid: number, banksum: number, fundsum: number, deposum: number) =>
  API.post('/club/cashin', { cid, banksum, fundsum, deposum })
export const clubRename = (cid: number, name: string) =>
  API.post('/club/rename', { cid, name })

// User
export const userRename = (uid: number, name: string) =>
  API.post('/user/rename', { uid, name })
export const userSecret = (uid: number, oldsecret: string, newsecret: string) =>
  API.post('/user/secret', { uid, oldsecret, newsecret })
export const userDelete = (uid: number, secret: string) =>
  API.post('/user/delete', { uid, secret })

// System
export const getServInfo = () => API.get('/servinfo')
export const getMemUsage = () => API.get('/memusage')
export const getDiskUsage = () => API.get('/diskusage')

export default API
