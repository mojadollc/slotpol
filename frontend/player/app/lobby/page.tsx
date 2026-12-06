'use client'
import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { getGameList } from '@/lib/api'
import Navbar from '@/components/Navbar'
import { Search, Gamepad2, Flame } from 'lucide-react'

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
  'AGT': 'badge-agt', 'NetEnt': 'badge-netent', 'Novomatic': 'badge-novomatic',
  'CT Interactive': 'badge-ct', 'Playtech': 'badge-playtech', "Play'n GO": 'badge-playngo',
  'Megajack': 'badge-megajack', 'Aristocrat': 'badge-aristocrat', 'BetSoft': 'badge-betsoft',
  'IGT': 'badge-igt', 'Slotopol': 'badge-slotopol',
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
    <div style={{ minHeight: '100vh' }}>
      <Navbar />

      {/* Hero */}
      <div style={{
        padding: '2.5rem 1.25rem 1.5rem',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'linear-gradient(180deg, rgba(124,58,237,0.08) 0%, transparent 100%)',
        }} />
        <h1 className="gold-text" style={{
          fontSize: 'clamp(2rem, 5vw, 3.5rem)',
          fontWeight: 900, letterSpacing: '-0.02em',
          marginBottom: '0.5rem', position: 'relative',
        }}>
          Game Lobby
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.38)', fontSize: '0.9rem', position: 'relative' }}>
          {loading ? 'Loading games...' : (
            <>
              <span style={{ color: '#fbbf24', fontWeight: 700 }}>{games.length}</span>
              {' games from '}
              <span style={{ color: '#a78bfa', fontWeight: 700 }}>{PROVIDERS.length - 1}</span>
              {' world-class providers'}
            </>
          )}
        </p>
      </div>

      <div style={{ maxWidth: 1400, margin: '0 auto', padding: '0 1.25rem 4rem' }}>
        {/* Search bar */}
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={16} style={{
              position: 'absolute', left: '1rem', top: '50%',
              transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.3)',
            }} />
            <input
              type="text"
              placeholder="Search games..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-casino"
              style={{
                width: '100%', borderRadius: '0.875rem',
                paddingLeft: '2.75rem', paddingRight: '1rem',
                paddingTop: '0.75rem', paddingBottom: '0.75rem',
                fontSize: '0.875rem',
              }}
            />
          </div>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            className="input-casino"
            style={{
              borderRadius: '0.875rem', padding: '0.75rem 1rem',
              fontSize: '0.875rem', cursor: 'pointer', minWidth: 160,
            }}
          >
            {PROVIDERS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>

        {/* Provider pills */}
        <div style={{
          display: 'flex', gap: '0.5rem', overflowX: 'auto',
          marginBottom: '1.5rem', paddingBottom: '0.25rem',
          scrollbarWidth: 'none',
        }}>
          {PROVIDERS.map((p) => (
            <button
              key={p}
              onClick={() => setProvider(p)}
              style={{
                flexShrink: 0,
                padding: '0.375rem 0.875rem',
                borderRadius: '999px',
                fontSize: '0.75rem',
                fontWeight: 600,
                border: provider === p ? '1px solid rgba(124,58,237,0.6)' : '1px solid rgba(255,255,255,0.08)',
                background: provider === p ? 'rgba(124,58,237,0.22)' : 'rgba(0,0,0,0.3)',
                color: provider === p ? 'white' : 'rgba(255,255,255,0.4)',
                cursor: 'pointer',
                transition: 'all 0.18s ease',
              }}
            >
              {p}
            </button>
          ))}
        </div>

        {/* Count */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.5rem',
          marginBottom: '1.25rem', color: 'rgba(255,255,255,0.3)', fontSize: '0.75rem',
        }}>
          <Gamepad2 size={14} />
          <span>{filtered.length} games</span>
          {search && <span style={{ color: '#a78bfa' }}>· filtered</span>}
        </div>

        {/* Game grid */}
        {loading ? (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: '1rem',
          }}>
            {[...Array(24)].map((_, i) => (
              <div key={i} className="shimmer" style={{
                borderRadius: '1rem', height: 180,
                background: 'rgba(13,13,32,0.8)',
              }} />
            ))}
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: '1rem',
          }}>
            {filtered.map((game, i) => (
              <div
                key={game.alias}
                onClick={() => openGame(game.alias)}
                className="glass card-glow"
                style={{
                  borderRadius: '1rem',
                  padding: '1rem 0.875rem',
                  cursor: 'pointer',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'transform 0.25s ease, box-shadow 0.25s ease',
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-4px) scale(1.02)'
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0) scale(1)'
                }}
              >
                {/* Top highlight line */}
                <div style={{
                  position: 'absolute', top: 0, left: 0, right: 0, height: 1,
                  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)',
                }} />

                {/* Hot badge */}
                {i < 20 && (
                  <div style={{ position: 'absolute', top: '0.5rem', right: '0.5rem' }}>
                    <Flame size={11} style={{ color: 'rgba(251,146,60,0.65)' }} />
                  </div>
                )}

                {/* Icon */}
                <div style={{ fontSize: '2.25rem', textAlign: 'center', marginBottom: '0.625rem' }}>
                  {GAME_ICONS[i % GAME_ICONS.length]}
                </div>

                {/* Name */}
                <h3 style={{
                  color: 'white', fontSize: '0.75rem', fontWeight: 600,
                  textAlign: 'center', lineHeight: 1.35, marginBottom: '0.625rem',
                  display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                  overflow: 'hidden', minHeight: '2rem',
                }}>
                  {game.name}
                </h3>

                {/* Provider badge */}
                <div
                  className={PROV_BADGE[game.prov] || 'badge-slotopol'}
                  style={{
                    textAlign: 'center', fontSize: '0.65rem', fontWeight: 600,
                    padding: '0.2rem 0.5rem', borderRadius: '999px',
                    display: 'block',
                  }}
                >
                  {game.prov}
                </div>

                {/* Grid info */}
                <div style={{
                  textAlign: 'center', fontSize: '0.65rem',
                  color: 'rgba(255,255,255,0.25)', marginTop: '0.375rem',
                  fontFamily: 'monospace',
                }}>
                  {game.reels}×{game.rows}{game.lines ? ` · ${game.lines}L` : ''}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: '6rem 0', color: 'rgba(255,255,255,0.25)' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem', opacity: 0.4 }}>🔍</div>
            <p style={{ fontSize: '1.1rem', fontWeight: 600 }}>No games found</p>
            <p style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>Try a different search or provider</p>
          </div>
        )}
      </div>
    </div>
  )
}
