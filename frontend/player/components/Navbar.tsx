'use client'
import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { motion } from 'framer-motion'
import { LogOut, Coins } from 'lucide-react'
import { getWallet } from '@/lib/api'

export default function Navbar() {
  const { user, wallet, setWallet, cid, logout } = useAuthStore()
  const router = useRouter()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!user) return
    const fetch = async () => {
      try {
        const { data } = await getWallet(cid, user.uid)
        setWallet(data.wallet)
      } catch {}
    }
    fetch()
    intervalRef.current = setInterval(fetch, 10000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [user, cid, setWallet])

  const handleLogout = async () => {
    await logout()
    router.push('/login')
  }

  return (
    <motion.nav
      initial={{ y: -64, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="navbar sticky top-0 z-50 px-4 py-3"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Logo */}
        <button
          onClick={() => router.push('/lobby')}
          className="flex items-center gap-2.5 group"
        >
          <span className="text-2xl group-hover:scale-110 transition-transform duration-200">🎰</span>
          <span className="text-xl font-black gold-text tracking-widest">BEEGOO</span>
        </button>

        {/* Right side */}
        <div className="flex items-center gap-2.5">
          {/* Wallet */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="flex items-center gap-2 bg-black/40 border border-yellow-500/20 rounded-2xl px-4 py-2 backdrop-blur-sm"
          >
            <Coins size={15} className="text-yellow-400" />
            <span className="text-yellow-400 font-bold text-sm tabular-nums">
              {wallet.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className="text-gray-600 text-xs hidden sm:block">coins</span>
          </motion.div>

          {/* Avatar */}
          <div className="flex items-center gap-2 bg-black/40 border border-purple-900/30 rounded-2xl px-3 py-2 backdrop-blur-sm">
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-600 to-purple-800 flex items-center justify-center text-xs font-bold text-white">
              {user?.email?.[0]?.toUpperCase()}
            </div>
            <span className="text-sm text-gray-300 hidden sm:block max-w-[110px] truncate">
              {user?.email}
            </span>
          </div>

          {/* Logout */}
          <motion.button
            whileTap={{ scale: 0.93 }}
            onClick={handleLogout}
            className="p-2.5 rounded-2xl bg-black/40 border border-red-900/25 text-red-500 hover:text-red-400 hover:border-red-600/40 transition-colors backdrop-blur-sm"
          >
            <LogOut size={17} />
          </motion.button>
        </div>
      </div>
    </motion.nav>
  )
}
