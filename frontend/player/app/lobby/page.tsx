'use client'
import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '@/store/auth'
import { getGameList } from '@/lib/api'
import Navbar from '@/components/Navbar'
import { Search, SlidersHorizontal, Gamepad2, Flame } from 'lucide-react'

interface GameInfo {
  name: string
  alias: string
  prov: string
  reels: number
  rows: number
  lines?: number
}

const PROVIDERS = ['All', 'AGT', 'Aristocrat', 'BetSoft', 'CT Interactive', 'IGT', 'Megajack', 'NetEnt', 'Novomatic', "Play'n GO", 'Playtech', 'Slotopol']

const PROV_BADGE: Record<string, string> = {
  'AGT': 'badge-agt',
  'NetEnt': 'badge-netent',
  'Novomatic': 'badge-novomatic',
  'CT Interactive': 'badge-ct',
  'Playtech': 'badge-playtech',
  "Play'n GO": 'badge-playngo',
  'Megajack': 'badge-megajack',
  'Aristocrat': 'badge-aristocrat',
  'BetSoft': 'badge-betsoft',
  'IGT': 'badge-igt',
  'Slotopol': 'badge-slotopol',
}

const GAME_ICONS = ['🎰', '💎', '🃏', '⭐', '🔥', '⚡', '🍀', '👑', '🎲', '💰', '🏆', '🎯', '🌟', '🍒', '🎪', '🦁', '🐉', '🌊', '🏺', '🎭']

export default function LobbyPage() {
  const { user } = useAuthStore()
  const router = useRouter()
  const [games, setGames] = useState<GameInfo[]>([])
  const [filtered, setFiltered] = useState<GameInfo[]>([])
  const [search, setSearch] = useState('')
  const [provider, setProvider] = useState('All')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) { router.replace('/login'); return }
    getGameList().then(({ data }) => {
      setGames(data.list || [])
      setFiltered(data.list || [])
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [user, router])

  const applyFilters = useCallback((q: string, prov: string) => {
    let list = games
    if (prov !== 'All') list = list.filter(g => g.prov === prov)
    if (q) list = list.filter(g => g.name.toLowerCase().includes(q.toLowerCase()))
    setFiltered(list)
  }, [games])

  useEffect(() => { applyFilters(search, provider) }, [search, provider, applyFilters])

  const openGame = (alias: string) => router.push(`/game?alias=${alias}`)

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Hero banner */}
      <div className="relative overflow-hidden py-10 px-4">
        <div className="absolute inset-0 bg-gradient-to-b from-purple-950/20 via-transparent to-transparent pointer-events-none" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-7xl mx-auto text-center relative z-10"
        >
          <h1 className="text-4xl md:text-6xl font-black gold-text mb-3 tracking-tight">
            Game Lobby
          </h1>
          <p className="text-gray-500 text-base">
            {loading ? 'Loading games...' : (
              <span>
                <span className="text-yellow-400 font-bold">{games.length}</span> games from{' '}
                <span className="text-purple-400 font-bold">{PROVIDERS.length - 1}</span> world-class providers
              </span>
            )}
          </p>
        </motion.div>
      </div>

      <div className="max-w-7xl mx-auto px-4 pb-16">
        {/* Search & filter bar */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col sm:flex-row gap-3 mb-5"
        >
          <div className="relative flex-1">
            <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600" />
            <input
              type="text"
              placeholder="Search games..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-casino w-full rounded-2xl pl-11 pr-4 py-3.5 text-sm"
            />
          </div>
          <div className="relative">
            <SlidersHorizontal size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-600" />
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="input-casino rounded-2xl pl-10 pr-5 py-3.5 text-sm appearance-none cursor-pointer"
            >
              {PROVIDERS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </motion.div>

        {/* Provider pills */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-6 pb-1">
          {PROVIDERS.map((p, i) => (
            <motion.button
              key={p}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.025 }}
              onClick={() => setProvider(p)}
              className={`flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold border transition-all duration-200 ${
                provider === p
                  ? 'bg-purple-700 border-purple-500 text-white shadow-lg shadow-purple-900/30'
                  : 'bg-black/30 border-white/8 text-gray-500 hover:border-purple-700/50 hover:text-gray-300'
              }`}
            >
              {p}
            </motion.button>
          ))}
        </div>

        {/* Count */}
        <div className="flex items-center gap-2 mb-5 text-xs text-gray-600">
          <Gamepad2 size={14} />
          <span>{filtered.length} games</span>
          {search && <span className="text-purple-500">· filtered</span>}
        </div>

        {/* Game grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {[...Array(24)].map((_, i) => (
              <div key={i} className="rounded-2xl h-44 shimmer" style={{ background: 'rgba(14,14,28,0.8)' }} />
            ))}
          </div>
        ) : (
          <motion.div
            layout
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
          >
            <AnimatePresence>
              {filtered.map((game, i) => (
                <motion.div
                  key={game.alias}
                  layout
                  initial={{ opacity: 0, scale: 0.88 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.88 }}
                  transition={{ delay: Math.min(i * 0.015, 0.25), duration: 0.25 }}
                  whileHover={{ y: -5, scale: 1.03 }}
                  onClick={() => openGame(game.alias)}
                  className="glass rounded-2xl p-4 cursor-pointer card-glow group relative overflow-hidden"
                >
                  {/* Subtle top highlight */}
                  <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

                  <div className="text-4xl mb-3 text-center transition-transform duration-200 group-hover:scale-110">
                    {GAME_ICONS[i % GAME_ICONS.length]}
                  </div>

                  <h3 className="text-white text-xs font-semibold text-center leading-snug mb-2.5 line-clamp-2 min-h-[2.5rem]">
                    {game.name}
                  </h3>

                  <div className={`text-center text-[10px] font-semibold px-2 py-0.5 rounded-full ${PROV_BADGE[game.prov] || 'badge-slotopol'}`}>
                    {game.prov}
                  </div>

                  <div className="text-center text-[10px] text-gray-700 mt-1.5 font-mono">
                    {game.reels}×{game.rows}{game.lines ? ` · ${game.lines}L` : ''}
                  </div>

                  {/* Hot indicator for first 20 */}
                  {i < 20 && (
                    <div className="absolute top-2 right-2">
                      <Flame size={10} className="text-orange-400/60" />
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {!loading && filtered.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-24 text-gray-600"
          >
            <div className="text-6xl mb-4 opacity-40">🔍</div>
            <p className="text-lg font-semibold">No games found</p>
            <p className="text-sm mt-1">Try a different search or provider</p>
          </motion.div>
        )}
      </div>
    </div>
  )
}
