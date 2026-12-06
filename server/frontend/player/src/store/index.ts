import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface User {
  uid: number
  email: string
  sid: number
}

interface AuthStore {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  setAuth: (user: User, access: string, refresh: string) => void
  clearAuth: () => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      setAuth: (user, accessToken, refreshToken) => {
        localStorage.setItem('access_token', accessToken)
        localStorage.setItem('refresh_token', refreshToken)
        set({ user, accessToken, refreshToken })
      },
      clearAuth: () => {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        set({ user: null, accessToken: null, refreshToken: null })
      },
    }),
    { name: 'auth-store' }
  )
)

interface GameStore {
  currentGid: number | null
  wallet: number
  currentAlias: string | null
  setGame: (gid: number, alias: string) => void
  setWallet: (wallet: number) => void
  clearGame: () => void
}

export const useGameStore = create<GameStore>((set) => ({
  currentGid: null,
  wallet: 0,
  currentAlias: null,
  setGame: (gid, alias) => set({ currentGid: gid, currentAlias: alias }),
  setWallet: (wallet) => set({ wallet }),
  clearGame: () => set({ currentGid: null, currentAlias: null }),
}))
