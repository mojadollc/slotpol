import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { signin as apiSignin, signup as apiSignup, signout as apiSignout } from '@/lib/api'

interface User {
  uid: number
  email: string
  sid: number
}

interface AuthStore {
  user: User | null
  cid: number
  wallet: number
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, name: string) => Promise<void>
  logout: () => Promise<void>
  setWallet: (w: number) => void
  setCid: (cid: number) => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      cid: 1,
      wallet: 0,
      login: async (email, password) => {
        const { data } = await apiSignin(email, password)
        localStorage.setItem('access_token', data.access)
        localStorage.setItem('refresh_token', data.refrsh)
        set({ user: { uid: data.uid, email: data.email, sid: data.sid } })
      },
      register: async (email, password, name) => {
        await apiSignup(email, password, name)
        // auto-login after register to get a proper session with sid
        const { data } = await apiSignin(email, password)
        localStorage.setItem('access_token', data.access)
        localStorage.setItem('refresh_token', data.refrsh)
        set({ user: { uid: data.uid, email: data.email, sid: data.sid } })
      },
      logout: async () => {
        try { await apiSignout() } catch {}
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        set({ user: null, wallet: 0 })
      },
      setWallet: (wallet) => set({ wallet }),
      setCid: (cid) => set({ cid }),
    }),
    { name: 'auth', partialize: (s) => ({ user: s.user, cid: s.cid }) }
  )
)
