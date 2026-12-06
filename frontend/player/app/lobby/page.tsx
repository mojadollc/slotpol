'use client'
import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '@/store/auth'
import { getGameList } from '@/lib/api'
import Navbar from '@/components/Navbar'
import { Search, SlidersHorizontal, Gamepad2 } from 'lucide-react'

interface GameInfo {
  name: string
  alias: string
  prov: string
  reels: number
  rows: number
  lines?: number
}

const PROVIDERS = ['All', 'AGT', 'Aristocrat', 'BetSoft', 'CT Interactive', 'IGT', 'Megajack', 'NetEnt', 'Novomatic', "Play'n GO", 'Playtech', 'Slotopol']

const PROVIDER_COLORS: Record<string, string> = {
  'AGT': 'bg-blue-900/40 text-blue-300 border-blue-700/40',
  'NetEnt': 'bg-green-900/40 text-green-300 border-green-700/40',
  'Novomatic': 'bg-red-900/40 text-red-300 border-red-700/40',
  'CT Interactive': 'bg-orange-900/40 text-orange-300 border-orange-700/40',
  'Playtech': 'bg-cyan-900/40 text-cyan-300 border-cyan-700/40',
  "Play'n GO": 'bg-pink-900/40 text-pink-300 border-pink-700/40',
  'Megajack': 'bg-yellow-900/40 text-yellow-300 border-yellow-700/40',
  'Aristocrat': 'bg-purple-900/40 text-purple-300 border-purple-700/40',
  'BetSoft': 'bg-indigo-900/40 text-indigo-300 border-indigo-700/40',
  'IGT': 'bg-teal-900/40 text-teal-300 border-teal-700/40',
  'Slotopol': 'bg-violet-900/40 text-violet-300 border-violet-700/40',
}

const GAME_EMOJIS = ['🎰', '💎', '🃏', '🌟', '🔥', '⚡', '🍀', '👑', '🎲', '💰', '🏆', '🎯']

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

      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-b from-purple-950/30 to-transparent py-10 px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-7xl mx-auto text-center"
        >
          <h1 className="text-4xl md:text-5xl font-black gold-text mb-2">Game Lobby</h1>
          <p className="text-gray-400">
            {loading ? 'Loading...' : `${games.length} games from ${PROVIDERS.length - 1} providers`}
          </p>
        </motion.div>
      </div>

      <div className="max-w-7xl mx-auto px-4 pb-12">
        {/* Search & Filter */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col sm:flex-row gap-3 mb-6"
        >
          <div className="relative flex-1">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="Search games..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#13131f] border border-purple-900/30 rounded-xl pl-11 pr-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
            />
          </div>
          <div className="relative">
            <SlidersHorizontal size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="bg-[#13131f] border border-purple-900/30 rounded-xl pl-9 pr-4 py-3 text-white focus:outline-none focus:border-purple-500 appearance-none cursor-pointer"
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
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => setProvider(p)}
              className={`flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                provider === p
                  ? 'bg-purple-700 border-purple-500 text-white'
                  : 'bg-[#13131f] border-purple-900/30 text-gray-400 hover:border-purple-600 hover:text-white'
              }`}
            >
              {p}
            </motion.button>
          ))}
        </div>

        {/* Results count */}
        <div className="flex items-center gap-2 mb-4 text-sm text-gray-500">
          <Gamepad2 size={16} />
          <span>{filtered.length} games</span>
        </div>

        {/* Game Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {[...Array(24)].map((_, i) => (
              <div key={i} className="bg-[#13131f] rounded-2xl h-40 shimmer" />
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
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: Math.min(i * 0.02, 0.3) }}
                  whileHover={{ y: -4, scale: 1.02 }}
                  onClick={() => openGame(game.alias)}
                  className="bg-[#13131f] rounded-2xl p-4 cursor-pointer card-glow border border-purple-900/20 hover:border-purple-600/50 transition-all group"
                >
                  <div className="text-4xl mb-3 text-center group-hover:scale-110 transition-transform">
                    {GAME_EMOJIS[i % GAME_EMOJIS.length]}
                  </div>
                  <h3 className="text-white text-xs font-semibold text-center leading-tight mb-2 line-clamp-2">
                    {game.name}
                  </h3>
                  <div className={`text-center text-[10px] font-medium px-2 py-0.5 rounded-full border ${PROVIDER_COLORS[game.prov] || 'bg-gray-900/40 text-gray-400 border-gray-700/40'}`}>
                    {game.prov}
                  </div>
                  <div className="text-center text-[10px] text-gray-600 mt-1">
                    {game.reels}×{game.rows}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {!loading && filtered.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20 text-gray-500"
          >
            <div className="text-5xl mb-4">🔍</div>
            <p className="text-lg">No games found</p>
            <p className="text-sm mt-1">Try a different search or provider</p>
          </motion.div>
        )}
      </div>
    </div>
  )
}
