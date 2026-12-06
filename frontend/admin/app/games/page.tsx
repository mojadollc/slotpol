'use client'
import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAdminStore } from '@/store/auth'
import Sidebar from '@/components/Sidebar'
import { getGameList } from '@/lib/api'
import { Gamepad2, Search, SlidersHorizontal, AlertCircle, RefreshCw } from 'lucide-react'

interface GameInfo { name: string; alias: string; prov: string; reels: number; rows: number; lines?: number }

const PROV_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  'AGT':            { bg: 'rgba(59,130,246,0.12)',  color: '#93c5fd', border: 'rgba(59,130,246,0.28)' },
  'NetEnt':         { bg: 'rgba(34,197,94,0.12)',   color: '#86efac', border: 'rgba(34,197,94,0.28)' },
  'Novomatic':      { bg: 'rgba(239,68,68,0.12)',   color: '#fca5a5', border: 'rgba(239,68,68,0.28)' },
  'CT Interactive': { bg: 'rgba(249,115,22,0.12)',  color: '#fdba74', border: 'rgba(249,115,22,0.28)' },
  'Playtech':       { bg: 'rgba(6,182,212,0.12)',   color: '#67e8f9', border: 'rgba(6,182,212,0.28)' },
  "Play'n GO":      { bg: 'rgba(236,72,153,0.12)',  color: '#f9a8d4', border: 'rgba(236,72,153,0.28)' },
  'Megajack':       { bg: 'rgba(234,179,8,0.12)',   color: '#fde047', border: 'rgba(234,179,8,0.28)' },
  'Aristocrat':     { bg: 'rgba(168,85,247,0.12)',  color: '#d8b4fe', border: 'rgba(168,85,247,0.28)' },
  'BetSoft':        { bg: 'rgba(99,102,241,0.12)',  color: '#a5b4fc', border: 'rgba(99,102,241,0.28)' },
  'IGT':            { bg: 'rgba(20,184,166,0.12)',  color: '#5eead4', border: 'rgba(20,184,166,0.28)' },
}
const DEFAULT_BADGE = { bg: 'rgba(99,102,241,0.12)', color: '#818cf8', border: 'rgba(99,102,241,0.28)' }

export default function GamesPage() {
  const { admin } = useAdminStore()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [games, setGames] = useState<GameInfo[]>([])
  const [filtered, setFiltered] = useState<GameInfo[]>([])
  const [search, setSearch] = useState('')
  const [prov, setProv] = useState('All')
  const [providers, setProviders] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => { setMounted(true) }, [])

  const fetchGames = useCallback(() => {
    setLoading(true)
    setError('')
    getGameList()
      .then(r => {
        const list: GameInfo[] = r.data.list || []
        setGames(list)
        setFiltered(list)
        setProviders(['All', ...Array.from(new Set(list.map(g => g.prov))).sort()])
        setLoading(false)
      })
      .catch(err => {
        const msg = err?.response?.data?.what || err?.message || 'Failed to load games'
        const status = err?.response?.status
        setError(status ? `${msg} [HTTP ${status}]` : msg)
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    if (!mounted) return
    if (!admin) { router.replace('/login'); return }
    fetchGames()
  }, [mounted, admin, router, fetchGames])

  useEffect(() => {
    let list = games
    if (prov !== 'All') list = list.filter(g => g.prov === prov)
    if (search) list = list.filter(g =>
      g.name.toLowerCase().includes(search.toLowerCase()) ||
      g.alias.includes(search.toLowerCase())
    )
    setFiltered(list)
  }, [search, prov, games])

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ marginLeft: 240, flex: 1, padding: '1.75rem' }}>
        <div style={{ marginBottom: '1.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'white', marginBottom: '0.25rem' }}>Game Catalog</h1>
            <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.85rem' }}>
              {loading ? 'Loading...' : error ? 'Failed to load' : `${games.length} games across ${providers.length - 1} providers`}
            </p>
          </div>
          {error && (
            <button
              onClick={fetchGames}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.5rem 1rem', borderRadius: '0.75rem',
                background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)',
                color: '#818cf8', cursor: 'pointer', fontSize: '0.85rem',
              }}
            >
              <RefreshCw size={14} /> Retry
            </button>
          )}
        </div>

        {/* Error banner */}
        {error && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.75rem',
            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.28)',
            borderRadius: '0.875rem', padding: '0.875rem 1.25rem', marginBottom: '1.5rem',
          }}>
            <AlertCircle size={18} style={{ color: '#f87171', flexShrink: 0 }} />
            <div>
              <p style={{ color: '#fca5a5', fontWeight: 600, fontSize: '0.875rem' }}>Could not load game list</p>
              <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.78rem', marginTop: '0.2rem' }}>{error}</p>
            </div>
          </div>
        )}

        {/* Filters */}
        {!error && (
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
              <Search size={15} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.3)' }} />
              <input
                type="text"
                placeholder="Search by name or alias..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="input-field"
                style={{ width: '100%', borderRadius: '0.75rem', paddingLeft: '2.5rem', paddingRight: '1rem', paddingTop: '0.625rem', paddingBottom: '0.625rem', fontSize: '0.875rem' }}
              />
            </div>
            <div style={{ position: 'relative' }}>
              <SlidersHorizontal size={14} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.3)' }} />
              <select
                value={prov}
                onChange={e => setProv(e.target.value)}
                className="input-field"
                style={{ borderRadius: '0.75rem', paddingLeft: '2.5rem', paddingRight: '1rem', paddingTop: '0.625rem', paddingBottom: '0.625rem', fontSize: '0.875rem', cursor: 'pointer', minWidth: 160 }}
              >
                {providers.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
        )}

        {!error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.875rem', color: 'rgba(255,255,255,0.3)', fontSize: '0.75rem' }}>
            <Gamepad2 size={14} /> {loading ? '...' : `${filtered.length} games`}
          </div>
        )}

        {/* Table */}
        {!error && (
          <div style={{
            background: 'rgba(10,10,24,0.85)',
            border: '1px solid rgba(99,102,241,0.12)',
            borderRadius: '1rem', overflow: 'hidden',
            backdropFilter: 'blur(16px)',
          }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(99,102,241,0.12)' }}>
                    {['Name', 'Alias', 'Provider', 'Grid', 'Lines'].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '0.875rem 1rem', fontSize: '0.72rem', color: 'rgba(255,255,255,0.35)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    [...Array(12)].map((_, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid rgba(99,102,241,0.06)' }}>
                        {[...Array(5)].map((_, j) => (
                          <td key={j} style={{ padding: '0.875rem 1rem' }}>
                            <div style={{ height: 14, background: 'rgba(99,102,241,0.1)', borderRadius: 4, animation: 'pulse 1.5s ease-in-out infinite' }} />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : (
                    filtered.map(g => {
                      const badge = PROV_COLORS[g.prov] || DEFAULT_BADGE
                      return (
                        <tr
                          key={g.alias}
                          style={{ borderBottom: '1px solid rgba(99,102,241,0.06)', transition: 'background 0.15s ease' }}
                          onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = 'rgba(99,102,241,0.05)'}
                          onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = 'transparent'}
                        >
                          <td style={{ padding: '0.75rem 1rem', color: 'white', fontWeight: 500 }}>{g.name}</td>
                          <td style={{ padding: '0.75rem 1rem', color: 'rgba(255,255,255,0.38)', fontFamily: 'monospace', fontSize: '0.78rem' }}>{g.alias}</td>
                          <td style={{ padding: '0.75rem 1rem' }}>
                            <span style={{ padding: '0.2rem 0.625rem', borderRadius: 999, fontSize: '0.72rem', fontWeight: 600, background: badge.bg, color: badge.color, border: `1px solid ${badge.border}` }}>
                              {g.prov}
                            </span>
                          </td>
                          <td style={{ padding: '0.75rem 1rem', color: 'rgba(255,255,255,0.45)' }}>{g.reels}×{g.rows}</td>
                          <td style={{ padding: '0.75rem 1rem', color: 'rgba(255,255,255,0.45)' }}>{g.lines || '—'}</td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }`}</style>
      </main>
    </div>
  )
}
