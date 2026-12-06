import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface User { uid: number; email: string; sid: number }

interface AuthStore {
  user: User | null
  setAuth: (user: User, access: string, refresh: string) => void
  clearAuth: () => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      setAuth: (user, access, refresh) => {
        localStorage.setItem('admin_access_token', access)
        localStorage.setItem('admin_refresh_token', refresh)
        set({ user })
      },
      clearAuth: () => {
        localStorage.removeItem('admin_access_token')
        localStorage.removeItem('admin_refresh_token')
        set({ user: null })
      },
    }),
    { name: 'admin-auth' }
  )
)
