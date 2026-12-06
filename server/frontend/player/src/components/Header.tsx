'use client'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { useAuthStore, useGameStore } from '@/store'
import { signout } from '@/lib/api'

export default function Header() {
  const router = useRouter()
  const { user, clearAuth } = useAuthStore()
  const { wallet } = useGameStore()

  const handleSignout = async () => {
    try { await signout() } catch {}
    clearAuth()
    router.push('/login')
  }

  return (
    <motion.header
      initial={{ y: -80 }}
      animate={{ y: 0 }}
      className="fixed top-0 left-0 right-0 z-50 glass border-b border-purple-900/30"
    >
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <motion.div
          whileHover={{ scale: 1.05 }}
          onClick={() => router.push('/')}
          className="flex items-center gap-2 cursor-pointer"
        >
          <span className="text-2xl">🎰</span>
          <span className="text-xl font-black"
            style={{ background: 'linear-gradient(135deg, #d946ef, #f59e0b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            SlotPol
          </span>
        </motion.div>

        {/* Right side */}
        {user && (
          <div className="flex items-center gap-4">
            {/* Wallet */}
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="flex items-center gap-2 bg-dark-700 border border-gold-500/30 rounded-xl px-4 py-2"
            >
              <span className="text-gold-400 text-lg">🪙</span>
              <div>
                <p className="text-xs text-gray-400">Balance</p>
                <motion.p
                  key={wallet}
                  initial={{ scale: 1.2, color: '#fbbf24' }}
                  animate={{ scale: 1, color: '#ffffff' }}
                  className="font-bold text-sm"
                >
                  {wallet.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </motion.p>
              </div>
            </motion.div>

            {/* User */}
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-sm font-bold">
                {user.email[0].toUpperCase()}
              </div>
              <span className="text-sm text-gray-300 hidden sm:block">{user.email}</span>
            </div>

            {/* Signout */}
            <motion.button
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={handleSignout}
              className="text-gray-400 hover:text-red-400 transition-colors text-sm"
            >
              Sign Out
            </motion.button>
          </div>
        )}
      </div>
    </motion.header>
  )
}
