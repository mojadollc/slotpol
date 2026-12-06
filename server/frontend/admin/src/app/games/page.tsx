'use client'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import { getGameList } from '@/lib/api'
import { useAuthStore } from '@/store'

interface GameInfo { name: string; prov: string; rtp: number[]; sx: number; sy: number; ln: number }

const PROVIDER_COLORS: Record<string, string> = {
  'NetEnt': '#00d4aa', 'Novomatic': '#ff6b35', 'CT Interactive': '#4ecdc4',
  'AGT': '#a855f7', 'Aristocrat': '#f59e0b', 'BetSoft': '#ef4444',
  'IGT': '#3b82f6', 'Megajack': '#ec4899', "Play'n GO": '#10b981', 'Playtech': '#6366f1',
}

export default function GamesPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const [games, setGames] = useState<GameInfo[]>([])
  const [filtered, setFiltered] = useState<GameInfo[]>([])
  const [search, setSearch] = useState('')
  const [provider, setProvider] = useState('All')
  const [loading, setLoading] = useState(true)
  const [providers, setProviders] = useState<string[]>([])

  useEffect(() => {
    if (!user) { router.push('/login'); return }
    loadGames()
  }, [user])

  useEffect(() => {
    let result = games
    if (provider !== 'All') result = result.filter(g => g.prov === provider)
    if (search) result = result.filter(g =>
      g.name.toLowerCase().includes(search.toLowerCase()) ||
      g.prov.toLowerCase().includes(search.toLowerCase())
    )
    setFiltered(result)
  }, [games, provider, search])

  const loadGames = async () => {
    try {
      const { data } = await getGameList()
      const list: GameInfo[] = (data.list || []).map((g: any) => ({
        name: g.name, prov: g.prov, rtp: g.rtp || [], sx: g.sx, sy: g.sy, ln: g.ln,
      }))
      list.sort((a, b) => a.name.localeCompare(b.name))
      setGames(list)
      setFiltered(list)
      setProviders(['All', ...Array.from(new Set(list.map(g => g.prov))).sort()])
    } catch {}
    finally { setLoading(false) }
  }

  const providerStats = games.reduce((acc, g) => {
    acc[g.prov] = (acc[g.prov] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-64 flex-1 p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-black text-white">Games</h1>
          <p className="text-gray-500 text-sm mt-1">{games.length} games from {providers.length - 1} providers</p>
        </div>

        {/* Provider stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          {Object.entries(providerStats).slice(0, 10).map(([prov, count]) => (
            <motion.div key={prov} whileHover={{ scale: 1.02 }}
              onClick={() => setProvider(prov === provider ? 'All' : prov)}
              className={`glass rounded-xl p-3 cursor-pointer transition-all ${provider === prov ? 'border-brand-500' : ''}`}>
              <p className="text-xs font-medium truncate" style={{ color: PROVIDER_COLORS[prov] || '#6366f1' }}>{prov}</p>
              <p className="text-xl font-black text-white">{count}</p>
              <p className="text-xs text-gray-500">games</p>
            </motion.div>
          ))}
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
          <input type="text" placeholder="Search games..." value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-dark-800 border border-gray-700 rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 text-sm" />
        </div>

        {/* Games table */}
        <div className="glass rounded-2xl overflow-hidden">
          <div className="grid grid-cols-6 gap-4 px-4 py-3 border-b border-gray-800 text-xs text-gray-500 font-medium uppercase">
            <span className="col-span-2">Game</span>
            <span>Provider</span>
            <span>Grid</span>
            <span>Lines</span>
            <span>Max RTP</span>
          </div>
          <div className="divide-y divide-gray-800/50 max-h-[600px] overflow-y-auto">
            {loading ? (
              [...Array(10)].map((_, i) => (
                <div key={i} className="grid grid-cols-6 gap-4 px-4 py-3">
                  {[...Array(6)].map((_, j) => <div key={j} className="shimmer h-4 rounded" />)}
                </div>
              ))
            ) : filtered.map((game, i) => (
              <motion.div key={`${game.prov}-${game.name}`}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i * 0.01, 0.3) }}
                className="grid grid-cols-6 gap-4 px-4 py-3 hover:bg-dark-700/50 transition-colors">
                <span className="col-span-2 text-sm font-medium text-white truncate">{game.name}</span>
                <span className="text-sm truncate" style={{ color: PROVIDER_COLORS[game.prov] || '#6366f1' }}>{game.prov}</span>
                <span className="text-sm text-gray-400">{game.sx}×{game.sy}</span>
                <span className="text-sm text-gray-400">{game.ln || '-'}</span>
                <span className="text-sm text-green-400">
                  {game.rtp?.length ? `${Math.max(...game.rtp).toFixed(1)}%` : '-'}
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
