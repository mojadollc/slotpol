'use client'
import { motion } from 'framer-motion'
import { useRouter, usePathname } from 'next/navigation'
import { useAuthStore } from '@/store'

const NAV = [
  { href: '/', label: 'Dashboard', icon: '📊' },
  { href: '/users', label: 'Users', icon: '👥' },
  { href: '/clubs', label: 'Clubs', icon: '🏦' },
  { href: '/games', label: 'Games', icon: '🎰' },
]

export default function Sidebar() {
  const router = useRouter()
  const pathname = usePathname()
  const { user, clearAuth } = useAuthStore()

  const handleSignout = () => { clearAuth(); router.push('/login') }

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 glass border-r border-indigo-900/30 flex flex-col z-40">
      {/* Logo */}
      <div className="p-6 border-b border-indigo-900/30">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🎰</span>
          <div>
            <h1 className="font-black text-white">SlotPol</h1>
            <p className="text-xs text-indigo-400">Admin Panel</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-4 space-y-1">
        {NAV.map(({ href, label, icon }) => {
          const active = pathname === href
          return (
            <motion.button
              key={href}
              whileHover={{ x: 4 }} whileTap={{ scale: 0.97 }}
              onClick={() => router.push(href)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-brand-600 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white hover:bg-dark-700'
              }`}
            >
              <span className="text-lg">{icon}</span>
              {label}
              {active && (
                <motion.div layoutId="active-nav"
                  className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />
              )}
            </motion.button>
          )
        })}
      </nav>

      {/* User + signout */}
      <div className="p-4 border-t border-indigo-900/30">
        {user && (
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-sm font-bold">
              {user.email[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-white font-medium truncate">{user.email}</p>
              <p className="text-xs text-gray-500">Administrator</p>
            </div>
          </div>
        )}
        <button onClick={handleSignout}
          className="w-full py-2 rounded-xl text-xs text-gray-400 hover:text-red-400 hover:bg-red-900/20 transition-all">
          Sign Out
        </button>
      </div>
    </aside>
  )
}
