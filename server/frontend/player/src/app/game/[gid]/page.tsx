'use client'
import { useEffect, useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter, useParams } from 'next/navigation'
import Header from '@/components/Header'
import { spin, doubleup, collect, setBet, setSel, getGameInfo } from '@/lib/api'
import { useAuthStore, useGameStore } from '@/store'

const SYMBOLS = ['🍒', '🍋', '🍊', '🍇', '⭐', '💎', '7️⃣', '🃏', '🔔', '🌟']

interface Win { n: number; m: number; pay: number; kind: number }
interface SpinResult {
  slid: number
  game: { grid?: number[][]; fs?: number; gain?: number; bet?: number; sel?: number }
  wins: Win[]
  wallet: number
  jpfund?: number
}

export default function GamePage() {
  const router = useRouter()
  const params = useParams()
  const gid = Number(params.gid)
  const { user } = useAuthStore()
  const { wallet, setWallet, currentAlias } = useGameStore()

  const [gameInfo, setGameInfo] = useState<any>(null)
  const [spinning, setSpinning] = useState(false)
  const [result, setResult] = useState<SpinResult | null>(null)
  const [bet, setBetVal] = useState(1)
  const [sel, setSelVal] = useState(10)
  const [gain, setGain] = useState(0)
  const [freeSpins, setFreeSpins] = useState(0)
  const [showWin, setShowWin] = useState(false)
  const [showDoubleup, setShowDoubleup] = useState(false)
  const [grid, setGrid] = useState<number[][]>([])
  const [winLines, setWinLines] = useState<number[]>([])
  const [error, setError] = useState('')
  const spinSound = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    if (!user || !gid) { router.push('/'); return }
    loadGameInfo()
  }, [gid])

  const loadGameInfo = async () => {
    try {
      const { data } = await getGameInfo(gid)
      setGameInfo(data)
      setWallet(data.wallet)
      if (data.game?.bet) setBetVal(data.game.bet)
      if (data.game?.sel) setSelVal(data.game.sel)
      if (data.game?.grid) setGrid(data.game.grid)
      if (data.game?.gain) setGain(data.game.gain)
      if (data.game?.fs) setFreeSpins(data.game.fs)
    } catch { router.push('/') }
  }

  const handleSpin = async () => {
    if (spinning) return
    setSpinning(true)
    setShowWin(false)
    setError('')
    setWinLines([])
    try {
      const { data } = await spin(gid, bet, sel)
      setResult(data)
      setWallet(data.wallet)
      if (data.game?.grid) setGrid(data.game.grid)
      if (data.game?.fs !== undefined) setFreeSpins(data.game.fs)
      const newGain = data.game?.gain || 0
      setGain(newGain)
      if (data.wins?.length > 0) {
        setWinLines(data.wins.map((w: Win) => w.n))
        setShowWin(true)
        setTimeout(() => setShowWin(false), 3000)
      }
      if (newGain > 0) setShowDoubleup(true)
    } catch (err: any) {
      setError(err.response?.data?.what || 'Spin failed')
    } finally {
      setSpinning(false)
    }
  }

  const handleDoubleup = async () => {
    try {
      const { data } = await doubleup(gid, 2)
      setWallet(data.wallet)
      setGain(data.gain)
      if (!data.win) {
        setShowDoubleup(false)
        setGain(0)
      }
    } catch (err: any) {
      setError(err.response?.data?.what || 'Double up failed')
    }
  }

  const handleCollect = async () => {
    try {
      await collect(gid)
      setGain(0)
      setShowDoubleup(false)
    } catch {}
  }

  const handleBetChange = async (newBet: number) => {
    if (newBet < 0.1) return
    setBetVal(newBet)
    try { await setBet(gid, newBet) } catch {}
  }

  const handleSelChange = async (newSel: number) => {
    if (newSel < 1) return
    setSelVal(newSel)
    try { await setSel(gid, newSel) } catch {}
  }

  const getSymbol = (val: number) => SYMBOLS[val % SYMBOLS.length] || '🎰'

  const gridCols = grid[0]?.length || 5
  const gridRows = grid.length || 3

  return (
    <div className="min-h-screen" style={{ background: 'radial-gradient(ellipse at 50% 0%, #1a0a2e 0%, #0a0a0f 60%)' }}>
      <Header />

      <div className="pt-20 pb-8 px-4 max-w-4xl mx-auto">
        {/* Game title */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
          className="text-center mb-6">
          <h1 className="text-2xl font-black text-white">
            {currentAlias?.split('/')[1] || 'Slot Game'}
          </h1>
          <p className="text-gray-500 text-sm">{currentAlias?.split('/')[0]}</p>
        </motion.div>

        {/* Main game area */}
        <div className="glass rounded-3xl p-6 mb-4">

          {/* Free spins indicator */}
          <AnimatePresence>
            {freeSpins > 0 && (
              <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                className="text-center mb-4 bg-gold-500/20 border border-gold-500/40 rounded-xl py-2 px-4">
                <span className="text-gold-400 font-bold">🎁 {freeSpins} Free Spins Remaining!</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Slot Grid */}
          <div className="relative mb-6">
            {/* Win flash overlay */}
            <AnimatePresence>
              {showWin && (
                <motion.div
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="absolute inset-0 z-10 rounded-2xl pointer-events-none"
                  style={{ background: 'radial-gradient(ellipse at center, rgba(245,158,11,0.3) 0%, transparent 70%)' }}
                />
              )}
            </AnimatePresence>

            <div
              className="grid gap-2 mx-auto"
              style={{
                gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
                maxWidth: `${gridCols * 80}px`,
              }}
            >
              {grid.length > 0 ? (
                grid.flatMap((row, ri) =>
                  row.map((cell, ci) => {
                    const isWin = winLines.length > 0
                    return (
                      <motion.div
                        key={`${ri}-${ci}`}
                        animate={spinning ? { y: [0, -10, 10, 0] } : isWin ? { scale: [1, 1.1, 1] } : {}}
                        transition={spinning ? { duration: 0.3, repeat: Infinity } : { duration: 0.5 }}
                        className="aspect-square flex items-center justify-center rounded-xl text-3xl"
                        style={{
                          background: isWin ? 'rgba(245,158,11,0.2)' : 'rgba(255,255,255,0.05)',
                          border: isWin ? '1px solid rgba(245,158,11,0.5)' : '1px solid rgba(255,255,255,0.1)',
                          minWidth: '60px', minHeight: '60px',
                        }}
                      >
                        {getSymbol(cell)}
                      </motion.div>
                    )
                  })
                )
              ) : (
                // Empty grid placeholder
                [...Array(gridRows)].map((_, ri) =>
                  [...Array(gridCols)].map((_, ci) => (
                    <div key={`${ri}-${ci}`}
                      className="aspect-square flex items-center justify-center rounded-xl text-3xl"
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', minWidth: '60px', minHeight: '60px' }}>
                      🎰
                    </div>
                  ))
                )
              )}
            </div>
          </div>

          {/* Win display */}
          <AnimatePresence>
            {showWin && result?.wins && result.wins.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="text-center mb-4 bg-gold-500/10 border border-gold-500/30 rounded-xl py-3"
              >
                <p className="text-gold-400 font-black text-xl">
                  🏆 WIN! +{result.wins.reduce((s, w) => s + w.pay, 0).toFixed(2)}
                </p>
                <p className="text-gray-400 text-xs mt-1">{result.wins.length} winning line{result.wins.length > 1 ? 's' : ''}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Error */}
          {error && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="text-red-400 text-sm text-center mb-4 bg-red-900/20 rounded-lg py-2">
              {error}
            </motion.p>
          )}

          {/* Controls */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            {/* Bet */}
            <div className="bg-dark-800 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-500 mb-1">Bet</p>
              <div className="flex items-center justify-center gap-2">
                <button onClick={() => handleBetChange(+(bet - 0.5).toFixed(1))}
                  className="w-6 h-6 rounded-full bg-dark-700 text-gray-300 hover:bg-brand-600 transition-colors text-sm">−</button>
                <span className="font-bold text-white text-sm w-10 text-center">{bet}</span>
                <button onClick={() => handleBetChange(+(bet + 0.5).toFixed(1))}
                  className="w-6 h-6 rounded-full bg-dark-700 text-gray-300 hover:bg-brand-600 transition-colors text-sm">+</button>
              </div>
            </div>

            {/* Lines */}
            <div className="bg-dark-800 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-500 mb-1">Lines</p>
              <div className="flex items-center justify-center gap-2">
                <button onClick={() => handleSelChange(sel - 1)}
                  className="w-6 h-6 rounded-full bg-dark-700 text-gray-300 hover:bg-brand-600 transition-colors text-sm">−</button>
                <span className="font-bold text-white text-sm w-10 text-center">{sel}</span>
                <button onClick={() => handleSelChange(sel + 1)}
                  className="w-6 h-6 rounded-full bg-dark-700 text-gray-300 hover:bg-brand-600 transition-colors text-sm">+</button>
              </div>
            </div>

            {/* Gain */}
            <div className="bg-dark-800 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-500 mb-1">Gain</p>
              <motion.p key={gain} initial={{ scale: 1.3, color: '#fbbf24' }} animate={{ scale: 1, color: '#ffffff' }}
                className="font-bold text-sm">{gain.toFixed(2)}</motion.p>
            </div>
          </div>

          {/* Spin button */}
          <motion.button
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            onClick={handleSpin}
            disabled={spinning}
            className="w-full py-5 rounded-2xl font-black text-xl text-white relative overflow-hidden disabled:opacity-70"
            style={{ background: spinning ? '#374151' : 'linear-gradient(135deg, #c026d3, #7c3aed, #c026d3)', backgroundSize: '200%' }}
          >
            {spinning ? (
              <span className="flex items-center justify-center gap-3">
                <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.5, repeat: Infinity, ease: 'linear' }}
                  className="inline-block w-6 h-6 border-2 border-white border-t-transparent rounded-full" />
                Spinning...
              </span>
            ) : freeSpins > 0 ? '🎁 FREE SPIN' : '🎰 SPIN'}
          </motion.button>

          {/* Double up / Collect */}
          <AnimatePresence>
            {showDoubleup && gain > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                className="mt-3 grid grid-cols-2 gap-3"
              >
                <motion.button
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  onClick={handleDoubleup}
                  className="py-3 rounded-xl font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}
                >
                  🃏 Double Up
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  onClick={handleCollect}
                  className="py-3 rounded-xl font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}
                >
                  ✅ Collect {gain.toFixed(2)}
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Back button */}
        <motion.button
          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
          onClick={() => router.push('/')}
          className="w-full py-3 rounded-xl text-gray-400 hover:text-white border border-gray-700 hover:border-gray-500 transition-all text-sm"
        >
          ← Back to Lobby
        </motion.button>
      </div>
    </div>
  )
}
