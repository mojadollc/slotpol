'use client'
import { useRouter, usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAdminStore } from '@/store/auth'
import {
  LayoutDashboard, Users, Building2, Gamepad2, LogOut, ShieldCheck
} from 'lucide-react'

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/users', label: 'Users', icon: Users },
  { href: '/clubs', label: 'Clubs', icon: Building2 },
  { href: '/games', label: 'Games', icon: Gamepad2 },
]

export default function Sidebar() {
  const router = useRouter()
  const pathname = usePathname()
  const { admin, logout } = useAdminStore()

  const handleLogout = () => {
    logout()
    router.push('/login')
  }

  return (
    <motion.aside
      initial={{ x: -240 }}
      animate={{ x: 0 }}
      transition={{ duration: 0.3 }}
      className="w-60 min-h-screen bg-[#0a0a14] border-r border-indigo-900/20 flex flex-col fixed left-0 top-0 z-40"
    >
      {/* Logo */}
      <div className="p-5 border-b border-indigo-900/20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-indigo-600/20 border border-indigo-500/40 rounded-xl flex items-center justify-center">
            <ShieldCheck size={18} className="text-indigo-400" />
          </div>
          <div>
            <div className="text-sm font-bold text-white">BeeGoo Admin</div>
            <div className="text-[10px] text-gray-500 truncate max-w-[120px]">{admin?.email}</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1">
        {NAV.map(({ href, label, icon: Icon }) => (
          <button
            key={href}
            onClick={() => router.push(href)}
            className={`sidebar-item w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm border-l-[3px] ${
              pathname.startsWith(href)
                ? 'active text-white bg-indigo-600/15 border-indigo-500'
                : 'text-gray-400 border-transparent'
            }`}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-indigo-900/20">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-red-400 hover:bg-red-900/10 hover:text-red-300 transition-colors"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </motion.aside>
  )
}
