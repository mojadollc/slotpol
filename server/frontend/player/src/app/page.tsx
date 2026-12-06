'use client'
import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'
import GameCard from '@/components/GameCard'
import { getGameAlgs, newGame, getWallet } from '@/lib/api'
import { useAuthStore, useGameStore } from '@/store'

const PROVIDERS = ['All', 'NetEnt', 'Novomatic', 'CT Interactive', 'AGT', 'Aristocrat', 'BetSoft', 'IGT', 'Megajack', "Play'n GO", 'Playtech']

interface GameAlg {
  aliases: { prov: string; name: string; year: number }[]
  gt: number
  gp: number
  sx: number
  sy: number
  sn: number
  ln: number
  rtp: number[]
}

export default function LobbyPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const { setGame, setWallet } = useGameStore()
  const [games, setGames] = useState<{ name: string; prov: string; alias: string; rtp: number[]; sx: number; sy: number }[]>([])
  const [filtered, setFiltered] = useState(games)
  const [search, setSearch] = useState('')
  const [provider, setProvider] = useState('All')
  const [loading, setLoading] = useState(true)
  const [launching, setLaunching] = useState<string | null>(null)

  useEffect(() => {
    if (!user) { router.push('/login'); return }
    loadGames()
    loadWallet()
  }, [user])

  const loadGames = async () => {
    try {
      const { data } = await getGameAlgs()
      const flat: typeof games = []
      for (const alg of data as GameAlg[]) {
        for (const alias of alg.aliases) {
          flat.push({
            name: alias.name,
            prov: alias.prov,
            alias: `${alias.prov}/${alias.name}`,
            rtp: alg.rtp,
            sx: alg.sx,
            sy: alg.sy,
          })
        }
      }
      flat.sort((a, b) => a.name.localeCompare(b.name))
      setGames(flat)
      setFiltered(flat)
    } catch {}
    finally { setLoading(false) }
  }

  const loadWallet = async () => {
    if (!user) return
    try {
      const { data } = await getWallet(1, user.uid)
      setWallet(data.wallet)
    } catch {}
  }

  const applyFilters = useCallback(() => {
    let result = games
    if (provider !== 'All') result = result.filter(g => g.prov === provider)
    if (search) result = result.filter(g =>
      g.name.toLowerCase().includes(search.toLowerCase()) ||
      g.prov.toLowerCase().includes(search.toLowerCase())
    )
    setFiltered(result)
  }, [games, provider, search])

  useEffect(() => { applyFilters() }, [applyFilters])

  const handlePlay = async (alias: string) => {
    if (!user) return
    setLaunching(alias)
    try {
      const { data } = await newGame(1, user.uid, alias)
      setGame(data.gid, alias)
      setWallet(data.wallet)
      const encodedAlias = encodeURIComponent(alias.toLowerCase().replace(/\s+/g, ''))
      router.push(`/game/${data.gid}`)
    } catch (err: any) {
      alert(err.response?.data?.what || 'Failed to launch game')
    } finally {
      setLaunching(null)
    }
  }

  return (
    <div className="min-h-screen" style={{ background: '#0a0a0f' }}>
      <Header />

      {/* Hero */}
      <div className="pt-16">
        <div className="relative overflow-hidden py-16 px-4 text-center"
          style={{ background: 'radial-gradient(ellipse at 50% 0%, #2d0a4e 0%, #0a0a0f 60%)' }}>
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-7xl font-black mb-4"
            style={{ background: 'linear-gradient(135deg, #d946ef, #f59e0b, #d946ef)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundSize: '200%' }}
          >
            Play & Win
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-gray-400 text-lg"
          >
            {games.length} games from 10 premium providers
          </motion.p>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex justify-center gap-8 mt-8"
          >
            {[
              { label: 'Games', value: games.length },
              { label: 'Providers', value: 10 },
              { label: 'Max RTP', value: '110%' },
            ].map(({ label, value }) => (
              <div key={label} className="text-center">
                <p className="text-2xl font-black text-brand-400">{value}</p>
                <p className="text-xs text-gray-500">{label}</p>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Filters */}
        <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
          {/* Search */}
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
            <input
              type="text" placeholder="Search games or providers..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-dark-800 border border-gray-700 rounded-2xl pl-12 pr-4 py-4 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 transition-colors text-sm"
            />
          </div>

          {/* Provider filter */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {PROVIDERS.map((p) => (
              <motion.button
                key={p}
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                onClick={() => setProvider(p)}
                className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  provider === p
                    ? 'bg-brand-600 text-white shadow-lg glow-purple'
                    : 'bg-dark-800 text-gray-400 hover:text-white border border-gray-700'
                }`}
              >
                {p}
              </motion.button>
            ))}
          </div>

          {/* Results count */}
          <p className="text-gray-500 text-sm">{filtered.length} games found</p>
        </div>

        {/* Game Grid */}
        <div className="max-w-7xl mx-auto px-4 pb-16">
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {[...Array(24)].map((_, i) => (
                <div key={i} className="shimmer rounded-2xl h-48" />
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
                    transition={{ delay: Math.min(i * 0.02, 0.5) }}
                  >
                    <div className="relative">
                      <GameCard
                        name={game.name}
                        prov={game.prov}
                        rtp={game.rtp}
                        sx={game.sx}
                        sy={game.sy}
                        onClick={() => handlePlay(game.alias)}
                      />
                      {launching === game.alias && (
                        <div className="absolute inset-0 bg-black/60 rounded-2xl flex items-center justify-center">
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                            className="w-8 h-8 border-2 border-brand-400 border-t-transparent rounded-full"
                          />
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}
