'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAdminStore } from '@/store/auth'
import Sidebar from '@/components/Sidebar'
import { getGameList } from '@/lib/api'
import { Gamepad2, Search, SlidersHorizontal } from 'lucide-react'

interface GameInfo {
  name: string; alias: string; prov: string; reels: number; rows: number; lines?: number
}

const PROV_COLORS: Record<string, string> = {
  'AGT': 'badge-blue', 'NetEnt': 'badge-green', 'Novomatic': 'badge-red',
  'CT Interactive': 'badge-yellow', 'Playtech': 'badge-blue', "Play'n GO": 'badge-red',
}

export default function GamesPage() {
  const { admin } = useAdminStore()
  const router = useRouter()
  const [games, setGames] = useState<GameInfo[]>([])
  const [filtered, setFiltered] = useState<GameInfo[]>([])
  const [search, setSearch] = useState('')
  const [prov, setProv] = useState('All')
  const [providers, setProviders] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!admin) { router.replace('/login'); return }
    getGameList().then(r => {
      const list: GameInfo[] = r.data.list || []
      setGames(list)
      setFiltered(list)
      setProviders(['All', ...Array.from(new Set(list.map(g => g.prov))).sort()])
      setLoading(false)
    })
  }, [admin, router])

  useEffect(() => {
    let list = games
    if (prov !== 'All') list = list.filter(g => g.prov === prov)
    if (search) list = list.filter(g => g.name.toLowerCase().includes(search.toLowerCase()) || g.alias.includes(search.toLowerCase()))
    setFiltered(list)
  }, [search, prov, games])

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-60 flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Game Catalog</h1>
          <p className="text-gray-500 text-sm mt-1">{games.length} games across {providers.length - 1} providers</p>
        </div>

        {/* Filters */}
        <div className="flex gap-3 mb-4">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="Search by name or alias..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-field w-full rounded-xl pl-9 pr-4 py-2.5 text-sm"
            />
          </div>
          <div className="relative">
            <SlidersHorizontal size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <select
              value={prov}
              onChange={e => setProv(e.target.value)}
              className="input-field rounded-xl pl-9 pr-4 py-2.5 text-sm appearance-none cursor-pointer"
            >
              {providers.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>

        <div className="text-xs text-gray-500 mb-3 flex items-center gap-2">
          <Gamepad2 size={14} /> {filtered.length} games
        </div>

        {/* Table */}
        <div className="stat-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-indigo-900/20">
                  <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Name</th>
                  <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Alias</th>
                  <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Provider</th>
                  <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Grid</th>
                  <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Lines</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [...Array(10)].map((_, i) => (
                    <tr key={i} className="border-b border-indigo-900/10">
                      {[...Array(5)].map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <div className="h-4 bg-indigo-900/20 rounded animate-pulse" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : (
                  filtered.map((g, i) => (
                    <motion.tr
                      key={g.alias}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: Math.min(i * 0.01, 0.2) }}
                      className="table-row border-b border-indigo-900/10 transition-colors"
                    >
                      <td className="px-4 py-3 text-white font-medium">{g.name}</td>
                      <td className="px-4 py-3 text-gray-500 font-mono text-xs">{g.alias}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs ${PROV_COLORS[g.prov] || 'badge-blue'}`}>
                          {g.prov}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-400">{g.reels}×{g.rows}</td>
                      <td className="px-4 py-3 text-gray-400">{g.lines || '—'}</td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  )
}
