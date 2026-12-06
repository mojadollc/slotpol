'use client'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { signin, signup } from '@/lib/api'
import { useAuthStore } from '@/store'

export default function LoginPage() {
  const router = useRouter()
  const { setAuth } = useAuthStore()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'signin') {
        const { data } = await signin(email, password)
        setAuth({ uid: data.uid, email: data.email, sid: data.sid }, data.access, data.refrsh)
        router.push('/')
      } else {
        await signup(email, password, name)
        const { data } = await signin(email, password)
        setAuth({ uid: data.uid, email: data.email, sid: data.sid }, data.access, data.refrsh)
        router.push('/')
      }
    } catch (err: any) {
      setError(err.response?.data?.what || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ background: 'radial-gradient(ellipse at center, #1a0a2e 0%, #0a0a0f 70%)' }}>

      {/* Animated background orbs */}
      {[...Array(5)].map((_, i) => (
        <motion.div key={i}
          className="absolute rounded-full opacity-10"
          style={{
            width: Math.random() * 300 + 100,
            height: Math.random() * 300 + 100,
            background: i % 2 === 0 ? '#d946ef' : '#f59e0b',
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
          }}
          animate={{ scale: [1, 1.3, 1], x: [0, 30, 0], y: [0, -30, 0] }}
          transition={{ duration: 4 + i, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="glass rounded-2xl p-8 w-full max-w-md relative z-10"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <motion.div
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="text-5xl mb-3"
          >🎰</motion.div>
          <h1 className="text-3xl font-black text-glow"
            style={{ background: 'linear-gradient(135deg, #d946ef, #f59e0b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            SlotPol
          </h1>
          <p className="text-gray-400 text-sm mt-1">353 Premium Casino Games</p>
        </div>

        {/* Tab switcher */}
        <div className="flex rounded-xl overflow-hidden mb-6 bg-dark-800 p-1">
          {(['signin', 'signup'] as const).map((tab) => (
            <button key={tab} onClick={() => setMode(tab)}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-300 ${
                mode === tab ? 'bg-brand-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'
              }`}>
              {tab === 'signin' ? 'Sign In' : 'Register'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AnimatePresence>
            {mode === 'signup' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <input
                  type="text" placeholder="Display Name" value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-dark-700 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 transition-colors"
                />
              </motion.div>
            )}
          </AnimatePresence>

          <input
            type="email" placeholder="Email Address" value={email} required
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-dark-700 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 transition-colors"
          />
          <input
            type="password" placeholder="Password" value={password} required
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-dark-700 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 transition-colors"
          />

          {error && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="text-red-400 text-sm text-center bg-red-900/20 rounded-lg py-2 px-3">
              {error}
            </motion.p>
          )}

          <motion.button
            type="submit" disabled={loading}
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            className="w-full py-3 rounded-xl font-bold text-white transition-all duration-300 disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #c026d3, #7c3aed)' }}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                Loading...
              </span>
            ) : mode === 'signin' ? 'Sign In & Play' : 'Create Account'}
          </motion.button>
        </form>
      </motion.div>
    </div>
  )
}
