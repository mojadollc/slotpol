'use client'
import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '@/store/auth'
import { newGame, spin, doubleup, collect, setBet } from '@/lib/api'
import Navbar from '@/components/Navbar'
import { ArrowLeft, Zap, TrendingUp, DollarSign, RotateCcw } from 'lucide-react'

interface Win {
  line?: number
  pay?: number
  mult?: number
  gain: number
}

interface SpinResult {
  slid: number
  game: { reels?: number[][]; screen?: number[][]; gain: number; freespins?: number }
  wins: Win[]
  wallet: number
  jpfund?: number
}

const SYMBOL_EMOJIS = ['🍒', '🍋', '🍊', '🍇', '⭐', '💎', '7️⃣', '🔔', '🃏', '👑', '🌟', '🎯', '🔥', '💰', '🏆']

function ReelDisplay({ screen }: { screen: number[][] }) {
  const rows = screen[0]?.length || 3
  const cols = screen.length || 5
  return (
    <div
      className="grid gap-1 p-3 bg-[#0a0a0f] rounded-xl border border-purple-900/40"
      style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
    >
      {screen.map((col, ci) =>
        col.map((sym, ri) => (
          <motion.div
            key={`${ci}-${ri}`}
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: ci * 0.05 + ri * 0.02 }}
            className="reel-cell rounded-lg flex items-center justify-center text-2xl md:text-3xl aspect-square"
          >
            {SYMBOL_EMOJIS[sym % SYMBOL_EMOJIS.length]}
          </motion.div>
        ))
      )}
    </div>
  )
}

function GameContent() {
  const { user, cid, wallet, setWallet } = useAuthStore()
  const router = useRouter()
  const params = useSearchParams()
  const alias = params.get('alias') || ''

  const [gid, setGid] = useState<number | null>(null)
  const [bet, setBetVal] = useState(1)
  const [result, setResult] = useState<SpinResult | null>(null)
  const [spinning, setSpinning] = useState(false)
  const [error, setError] = useState('')
  const [totalWon, setTotalWon] = useState(0)
  const [spins, setSpins] = useState(0)

  useEffect(() => {
    if (!user || !alias) { router.replace('/lobby'); return }
    newGame(cid, user.uid, alias)
      .then(({ data }) => {
        setGid(data.gid)
        setWallet(data.wallet)
      })
      .catch(() => router.replace('/lobby'))
  }, [user, alias, cid, router, setWallet])

  const doSpin = async () => {
    if (!gid || spinning) return
    setSpinning(true)
    setError('')
    try {
      const { data } = await spin(gid, bet)
      setResult(data)
      setWallet(data.wallet)
      setSpins(s => s + 1)
      if (data.wins?.length) {
        const gain = data.wins.reduce((a: number, w: Win) => a + w.gain, 0)
        setTotalWon(t => t + gain)
      }
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { what?: string } } })?.response?.data?.what
      setError(msg || 'Spin failed')
    } finally {
      setSpinning(false)
    }
  }

  const doDoubleup = async () => {
    if (!gid || !result?.game?.gain) return
    try {
      const { data } = await doubleup(gid, 2, false)
      setWallet(data.wallet)
      setResult(prev => prev ? { ...prev, game: { ...prev.game, gain: data.gain } } : prev)
    } catch {}
  }

  const doCollect = async () => {
    if (!gid) return
    try {
      await collect(gid)
      setResult(prev => prev ? { ...prev, game: { ...prev.game, gain: 0 } } : prev)
    } catch {}
  }

  const screen = result?.game?.reels || result?.game?.screen
  const currentGain = result?.game?.gain || 0
  const hasWin = currentGain > 0

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => router.push('/lobby')}
            className="p-2 rounded-xl bg-[#13131f] border border-purple-900/30 text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={20} />
          </motion.button>
          <div>
            <h1 className="text-xl font-bold text-white capitalize">{alias.replace(/\//g, ' › ')}</h1>
            <p className="text-xs text-gray-500">Game ID: {gid || '...'}</p>
          </div>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          {[
            { label: 'Wallet', value: wallet.toFixed(2), icon: <DollarSign size={14} />, color: 'text-yellow-400' },
            { label: 'Total Won', value: totalWon.toFixed(2), icon: <TrendingUp size={14} />, color: 'text-green-400' },
            { label: 'Spins', value: spins, icon: <RotateCcw size={14} />, color: 'text-purple-400' },
          ].map(({ label, value, icon, color }) => (
            <div key={label} className="bg-[#13131f] rounded-xl p-3 border border-purple-900/20 text-center">
              <div className={`flex items-center justify-center gap-1 ${color} text-xs mb-1`}>
                {icon} {label}
              </div>
              <div className="text-white font-bold text-sm">{value}</div>
            </div>
          ))}
        </div>

        {/* Reel area */}
        <div className="bg-[#13131f] rounded-2xl p-4 border border-purple-900/30 mb-4 min-h-[200px] flex items-center justify-center">
          {!gid ? (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-10 h-10 border-4 border-purple-500 border-t-transparent rounded-full"
            />
          ) : screen ? (
            <div className="w-full">
              <ReelDisplay screen={screen} />
              <AnimatePresence>
                {result?.wins && result.wins.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-3 space-y-1"
                  >
                    {result.wins.map((w, i) => (
                      <motion.div
                        key={i}
                        initial={{ x: -20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: i * 0.1 }}
                        className="flex justify-between items-center bg-yellow-900/20 border border-yellow-700/30 rounded-lg px-3 py-1.5 text-sm"
                      >
                        <span className="text-gray-400">
                          {w.line !== undefined ? `Line ${w.line}` : 'Win'}
                          {w.mult && w.mult > 1 ? ` ×${w.mult}` : ''}
                        </span>
                        <span className="text-yellow-400 font-bold">+{w.gain.toFixed(2)}</span>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="text-center text-gray-500">
              <div className="text-5xl mb-3">🎰</div>
              <p>Press SPIN to play!</p>
            </div>
          )}
        </div>

        {/* Jackpot fund */}
        {result?.jpfund && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-gradient-to-r from-yellow-900/30 to-orange-900/30 border border-yellow-700/40 rounded-xl px-4 py-2 mb-4 flex items-center justify-between"
          >
            <span className="text-yellow-400 text-sm font-semibold">🏆 Jackpot Fund</span>
            <span className="text-yellow-300 font-bold">{result.jpfund.toFixed(2)}</span>
          </motion.div>
        )}

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-red-900/20 border border-red-700/40 rounded-xl px-4 py-2 mb-4 text-red-400 text-sm text-center"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Controls */}
        <div className="bg-[#13131f] rounded-2xl p-4 border border-purple-900/30">
          {/* Bet selector */}
          <div className="flex items-center gap-3 mb-4">
            <span className="text-gray-400 text-sm w-8">Bet</span>
            <div className="flex gap-2 flex-wrap">
              {[0.1, 0.5, 1, 2, 5, 10, 25, 50].map(b => (
                <button
                  key={b}
                  onClick={() => { setBetVal(b); if (gid) setBet(gid, b) }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                    bet === b
                      ? 'bg-yellow-500 border-yellow-400 text-black'
                      : 'bg-[#0a0a0f] border-purple-900/30 text-gray-400 hover:border-purple-500 hover:text-white'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3">
            {hasWin && (
              <>
                <motion.button
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={doDoubleup}
                  className="btn-purple flex-1 py-3 rounded-xl flex items-center justify-center gap-2 text-sm"
                >
                  <TrendingUp size={16} /> Double Up
                </motion.button>
                <motion.button
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={doCollect}
                  className="flex-1 py-3 rounded-xl bg-green-700 hover:bg-green-600 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <DollarSign size={16} /> Collect {currentGain.toFixed(2)}
                </motion.button>
              </>
            )}
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={doSpin}
              disabled={spinning || !gid}
              className={`spin-btn ${hasWin ? 'flex-shrink-0 w-16 h-14' : 'flex-1 py-4'} rounded-xl text-black font-black text-lg flex items-center justify-center gap-2`}
            >
              {spinning ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.5, repeat: Infinity, ease: 'linear' }}
                >
                  <Zap size={22} />
                </motion.div>
              ) : (
                <>
                  <Zap size={20} />
                  {!hasWin && 'SPIN'}
                </>
              )}
            </motion.button>
          </div>

          {/* Free spins indicator */}
          {result?.game?.freespins !== undefined && result.game.freespins > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-3 text-center text-purple-400 text-sm font-semibold"
            >
              ✨ {result.game.freespins} Free Spins remaining
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function GamePage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-12 h-12 border-4 border-yellow-400 border-t-transparent rounded-full"
        />
      </div>
    }>
      <GameContent />
    </Suspense>
  )
}
