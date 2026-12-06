'use client'
import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { motion } from 'framer-motion'
import { LogOut, Wallet, ChevronDown } from 'lucide-react'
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
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="sticky top-0 z-50 bg-[#0d0d1a]/90 backdrop-blur-xl border-b border-purple-900/30 px-4 py-3"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <button onClick={() => router.push('/lobby')} className="flex items-center gap-2">
          <span className="text-2xl">🎰</span>
          <span className="text-xl font-black gold-text tracking-wider">BEEGOO</span>
        </button>

        <div className="flex items-center gap-3">
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="flex items-center gap-2 bg-[#13131f] border border-yellow-500/30 rounded-xl px-4 py-2"
          >
            <Wallet size={16} className="text-yellow-400" />
            <span className="text-yellow-400 font-bold text-sm">
              {wallet.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className="text-gray-500 text-xs">coins</span>
          </motion.div>

          <div className="flex items-center gap-2 bg-[#13131f] border border-purple-900/30 rounded-xl px-3 py-2">
            <div className="w-7 h-7 rounded-full bg-purple-700 flex items-center justify-center text-xs font-bold">
              {user?.email?.[0]?.toUpperCase()}
            </div>
            <span className="text-sm text-gray-300 hidden sm:block max-w-[120px] truncate">
              {user?.email}
            </span>
            <ChevronDown size={14} className="text-gray-500" />
          </div>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={handleLogout}
            className="p-2 rounded-xl bg-[#13131f] border border-red-900/30 text-red-400 hover:text-red-300 hover:border-red-500/50 transition-colors"
          >
            <LogOut size={18} />
          </motion.button>
        </div>
      </div>
    </motion.nav>
  )
}
