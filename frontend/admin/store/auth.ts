import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { signin as apiSignin } from '@/lib/api'

interface AdminUser { uid: number; email: string }

interface AdminStore {
  admin: AdminUser | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

export const useAdminStore = create<AdminStore>()(
  persist(
    (set) => ({
      admin: null,
      login: async (email, password) => {
        const { data } = await apiSignin(email, password)
        localStorage.setItem('admin_token', data.access)
        localStorage.setItem('admin_refresh', data.refrsh)
        set({ admin: { uid: data.uid, email: data.email } })
      },
      logout: () => {
        localStorage.removeItem('admin_token')
        localStorage.removeItem('admin_refresh')
        set({ admin: null })
      },
    }),
    { name: 'admin-auth', partialize: (s) => ({ admin: s.admin }) }
  )
)
