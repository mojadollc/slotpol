'use client'
import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { newGame, spin, doubleup, collect, setBet, kenoSpin, kenoBetSet } from '@/lib/api'
import Navbar from '@/components/Navbar'
import { ArrowLeft, Zap, TrendingUp, DollarSign, RotateCcw } from 'lucide-react'

interface Win { pay: number; mp: number; sym?: number; num?: number; li?: number; fs?: number }
interface SpinResult {
  slid: number
  game: { grid: number[][]; gain?: number; fsr?: number; fsn?: number; sel?: number; bet?: number }
  wins: Win[]
  wallet: number
  jpfund?: number
}
interface KenoWins { sel: number; num: number; pay: number }
interface KenoResult {
  slid: number
  game: { grid: number[]; bet: number; sel: number[] }
  wins: KenoWins
  wallet: number
}

const SYMBOL_EMOJIS = ['🍒', '🍋', '🍊', '🍇', '⭐', '💎', '7️⃣', '🔔', '🃏', '👑', '🌟', '🎯', '🔥', '💰', '🏆']

// Keno grid: 80 numbers in an 8×10 layout
// grid[i] is a byte: bit0=selected, bit1=hit
function KenoBoard({ grid, selected, onToggle, locked }: {
  grid: number[]   // 80 bytes from backend (0=empty,1=sel,2=hit,3=selhit)
  selected: Set<number>
  onToggle: (n: number) => void
  locked: boolean
}) {
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)',
      gap: '0.3rem', padding: '0.75rem',
      background: 'rgba(5,5,18,0.9)', borderRadius: '0.875rem',
      border: '1px solid rgba(124,58,237,0.22)',
    }}>
      {Array.from({ length: 80 }, (_, i) => {
        const n = i + 1
        const isSel = selected.has(n)
        const isHit = grid.length > 0 && (grid[i] & 2) > 0
        const isSelHit = isSel && isHit
        return (
          <button
            key={n}
            onClick={() => !locked && onToggle(n)}
            style={{
              aspectRatio: '1',
              borderRadius: '0.375rem',
              fontSize: 'clamp(0.55rem, 1.5vw, 0.75rem)',
              fontWeight: 700,
              cursor: locked ? 'default' : 'pointer',
              border: 'none',
              transition: 'all 0.15s ease',
              background: isSelHit
                ? 'linear-gradient(135deg, #f5c518, #ffd700)'
                : isHit
                  ? 'rgba(34,197,94,0.25)'
                  : isSel
                    ? 'rgba(124,58,237,0.55)'
                    : 'rgba(255,255,255,0.05)',
              color: isSelHit ? '#0a0a0f' : isHit ? '#86efac' : isSel ? 'white' : 'rgba(255,255,255,0.45)',
              outline: isSel ? '1px solid rgba(124,58,237,0.7)' : 'none',
              boxShadow: isSelHit ? '0 0 12px rgba(245,197,24,0.6)' : 'none',
            }}
          >
            {n}
          </button>
        )
      })}
    </div>
  )
}

function ReelDisplay({ grid }: { grid: number[][] }) {
  const cols = grid.length
  const rows = grid[0]?.length ?? 3
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`,
      gap: '0.375rem', padding: '0.75rem',
      background: 'rgba(5,5,18,0.9)', borderRadius: '0.875rem',
      border: '1px solid rgba(124,58,237,0.22)',
    }}>
      {Array.from({ length: rows }, (_, ri) =>
        Array.from({ length: cols }, (_, ci) => {
          const sym = grid[ci]?.[ri] ?? 0
          return (
            <div key={`${ci}-${ri}`} style={{
              borderRadius: '0.5rem',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 'clamp(1.5rem, 4vw, 2.5rem)', aspectRatio: '1',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(124,58,237,0.15)',
            }}>
              {SYMBOL_EMOJIS[(sym - 1 + SYMBOL_EMOJIS.length) % SYMBOL_EMOJIS.length]}
            </div>
          )
        })
      )}
    </div>
  )
}

function GameContent() {
  const { user, cid, wallet, setWallet } = useAuthStore()
  const router = useRouter()
  const params = useSearchParams()
  const alias = params.get('alias') || ''

  // gt=1 slot, gt=2 keno — passed from lobby via URL param
  const isKeno = params.get('gt') === '2'

  const [gid, setGid] = useState<number | null>(null)
  const [bet, setBetVal] = useState(1)
  const [result, setResult] = useState<SpinResult | null>(null)
  const [kenoResult, setKenoResult] = useState<KenoResult | null>(null)
  const [spinning, setSpinning] = useState(false)
  const [error, setError] = useState('')
  const [totalWon, setTotalWon] = useState(0)
  const [spins, setSpins] = useState(0)

  // keno state
  const [kenoSelected, setKenoSelected] = useState<Set<number>>(new Set())
  const [kenoGrid, setKenoGrid] = useState<number[]>([])

  const cardStyle = {
    background: 'rgba(13,13,32,0.85)',
    border: '1px solid rgba(124,58,237,0.18)',
    borderRadius: '1rem',
    backdropFilter: 'blur(16px)',
  }

  useEffect(() => {
    if (!user || !alias) { router.replace('/lobby'); return }
    newGame(cid, user.uid, alias)
      .then(({ data }) => { setGid(data.gid); setWallet(data.wallet) })
      .catch((err) => {
        alert('Failed to start game: ' + (err?.response?.data?.what || err.message))
        router.replace('/lobby')
      })
  }, [user, alias, cid, router, setWallet])

  const toggleKenoNumber = (n: number) => {
    setKenoSelected(prev => {
      const next = new Set(prev)
      if (next.has(n)) { next.delete(n) } else if (next.size < 10) { next.add(n) }
      return next
    })
  }

  const doSlotSpin = async () => {
    if (!gid || spinning) return
    setSpinning(true); setError('')
    try {
      const { data } = await spin(gid, bet)
      setResult(data); setWallet(data.wallet); setSpins(s => s + 1)
      const gain = data.game?.gain ?? 0
      if (gain > 0) setTotalWon(t => t + gain)
    } catch (e: unknown) {
      setError((e as { response?: { data?: { what?: string } } })?.response?.data?.what || 'Spin failed')
    } finally { setSpinning(false) }
  }

  const doKenoSpin = async () => {
    if (!gid || spinning) return
    if (kenoSelected.size === 0) { setError('Pick at least 1 number before spinning'); return }
    setSpinning(true); setError('')
    try {
      const sel = Array.from(kenoSelected)
      const { data } = await kenoSpin(gid, bet, sel)
      setKenoResult(data)
      setKenoGrid(data.game?.grid ?? [])
      setWallet(data.wallet)
      setSpins(s => s + 1)
      if (data.wins?.pay > 0) setTotalWon(t => t + data.wins.pay)
    } catch (e: unknown) {
      setError((e as { response?: { data?: { what?: string } } })?.response?.data?.what || 'Spin failed')
    } finally { setSpinning(false) }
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

  const handleBetChange = (b: number) => {
    setBetVal(b)
    if (gid) {
      if (isKeno) kenoBetSet(gid, b).catch(() => {})
      else setBet(gid, b).catch(() => {})
    }
  }

  const screen = result?.game?.grid
  const currentGain = result?.game?.gain ?? 0
  const hasWin = currentGain > 0

  return (
    <div style={{ minHeight: '100vh' }}>
      <Navbar />
      <div style={{ maxWidth: 860, margin: '0 auto', padding: '1.5rem 1.25rem' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <button onClick={() => router.push('/lobby')} style={{
            ...cardStyle, padding: '0.5rem',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', color: 'rgba(255,255,255,0.6)',
          }}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'white', textTransform: 'capitalize' }}>
              {alias.replace(/\//g, ' › ')}
            </h1>
            <p style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.3)' }}>
              {isKeno ? '🎱 Keno' : '🎰 Slot'} · Game ID: {gid || '...'}
            </p>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
          {[
            { label: 'Wallet', value: wallet.toFixed(2), icon: <DollarSign size={13} />, color: '#fbbf24' },
            { label: 'Total Won', value: totalWon.toFixed(2), icon: <TrendingUp size={13} />, color: '#4ade80' },
            { label: 'Spins', value: spins, icon: <RotateCcw size={13} />, color: '#a78bfa' },
          ].map(({ label, value, icon, color }) => (
            <div key={label} style={{ ...cardStyle, padding: '0.75rem', textAlign: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', color, fontSize: '0.7rem', marginBottom: '0.25rem' }}>
                {icon} {label}
              </div>
              <div style={{ color: 'white', fontWeight: 700, fontSize: '0.9rem' }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Game area */}
        <div style={{ ...cardStyle, padding: '1rem', marginBottom: '1rem', minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {!gid ? (
            <div style={{ width: 40, height: 40, borderRadius: '50%', border: '3px solid rgba(124,58,237,0.8)', borderTopColor: 'transparent', animation: 'spin 0.9s linear infinite' }} />
          ) : isKeno ? (
            <div style={{ width: '100%' }}>
              {/* Keno hint */}
              <div style={{ textAlign: 'center', marginBottom: '0.75rem', fontSize: '0.75rem', color: 'rgba(255,255,255,0.35)' }}>
                Pick 1–10 numbers, then DRAW
                {kenoSelected.size > 0 && (
                  <span style={{ color: '#a78bfa', marginLeft: '0.5rem', fontWeight: 700 }}>
                    · {kenoSelected.size} selected
                  </span>
                )}
              </div>
              <KenoBoard
                grid={kenoGrid}
                selected={kenoSelected}
                onToggle={toggleKenoNumber}
                locked={spinning}
              />
              {/* Keno win result */}
              {kenoResult && kenoResult.wins.pay > 0 && (
                <div style={{
                  marginTop: '0.75rem',
                  background: 'linear-gradient(135deg, rgba(245,197,24,0.12), rgba(251,146,60,0.08))',
                  border: '1px solid rgba(245,197,24,0.3)',
                  borderRadius: '0.875rem', padding: '0.75rem 1rem',
                }}>
                  <div style={{ fontSize: '0.7rem', color: '#fbbf24', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                    🎉 You Won!
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <span style={{ color: 'rgba(255,255,255,0.6)' }}>
                      {kenoResult.wins.num} of {kenoResult.wins.sel} matched
                    </span>
                    <span style={{ color: '#fbbf24', fontWeight: 800 }}>+{kenoResult.wins.pay.toFixed(2)}</span>
                  </div>
                </div>
              )}
              {kenoResult && kenoResult.wins.pay === 0 && kenoResult.slid > 0 && (
                <div style={{ marginTop: '0.75rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem' }}>
                  {kenoResult.wins.num} of {kenoResult.wins.sel} matched — no win this time
                </div>
              )}
            </div>
          ) : screen ? (
            <div style={{ width: '100%' }}>
              <ReelDisplay grid={screen} />
              {result?.wins && result.wins.length > 0 && (
                <div style={{
                  marginTop: '0.75rem',
                  background: 'linear-gradient(135deg, rgba(245,197,24,0.12), rgba(251,146,60,0.08))',
                  border: '1px solid rgba(245,197,24,0.3)',
                  borderRadius: '0.875rem', padding: '0.75rem 1rem',
                  display: 'flex', flexDirection: 'column', gap: '0.5rem',
                }}>
                  <div style={{ fontSize: '0.7rem', color: '#fbbf24', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                    🎉 You Won!
                  </div>
                  {result.wins.map((w, i) => {
                    const emoji = SYMBOL_EMOJIS[((w.sym ?? 1) - 1 + SYMBOL_EMOJIS.length) % SYMBOL_EMOJIS.length]
                    const amount = (w.pay * w.mp).toFixed(2)
                    return (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span style={{ fontSize: '1.1rem' }}>{emoji}</span>
                          <span style={{ color: 'rgba(255,255,255,0.7)' }}>
                            {w.num ?? 3}× match
                            {w.mp > 1 && <span style={{ color: '#a78bfa', marginLeft: '0.3rem' }}>×{w.mp} bonus</span>}
                            {(w.fs ?? 0) > 0 && <span style={{ color: '#4ade80', marginLeft: '0.3rem' }}>+{w.fs} free spins</span>}
                          </span>
                        </span>
                        <span style={{ color: '#fbbf24', fontWeight: 700 }}>+{amount}</span>
                      </div>
                    )
                  })}
                  <div style={{ borderTop: '1px solid rgba(245,197,24,0.2)', paddingTop: '0.5rem', display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem' }}>Total</span>
                    <span style={{ color: '#fbbf24', fontWeight: 800, fontSize: '1rem' }}>+{currentGain.toFixed(2)}</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>
              <div style={{ fontSize: '3.5rem', marginBottom: '0.75rem' }}>{isKeno ? '🎱' : '🎰'}</div>
              <p style={{ fontSize: '0.9rem' }}>{isKeno ? 'Pick numbers then press DRAW!' : 'Press SPIN to play!'}</p>
            </div>
          )}
        </div>

        {/* Jackpot */}
        {result?.jpfund && (
          <div style={{
            background: 'linear-gradient(135deg, rgba(245,197,24,0.1), rgba(251,146,60,0.1))',
            border: '1px solid rgba(245,197,24,0.28)',
            borderRadius: '0.875rem', padding: '0.625rem 1rem',
            marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <span style={{ color: '#fbbf24', fontSize: '0.85rem', fontWeight: 600 }}>🏆 Jackpot Fund</span>
            <span style={{ color: '#fde68a', fontWeight: 700 }}>{result.jpfund.toFixed(2)}</span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{
            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.28)',
            borderRadius: '0.875rem', padding: '0.625rem 1rem',
            marginBottom: '1rem', color: '#fca5a5', fontSize: '0.85rem', textAlign: 'center',
          }}>
            {error}
          </div>
        )}

        {/* Controls */}
        <div style={{ ...cardStyle, padding: '1rem' }}>
          {/* Bet selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <div>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.75rem' }}>Bet</span>
              {!isKeno && (
                <div style={{ color: '#fbbf24', fontSize: '0.7rem', fontWeight: 600 }}>
                  Total: {(bet * (result?.game?.sel ?? 1)).toFixed(2)} per spin
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap' }}>
              {[0.1, 0.5, 1, 2, 5, 10, 25, 50].map(b => (
                <button key={b} onClick={() => handleBetChange(b)} style={{
                  padding: '0.375rem 0.75rem', borderRadius: '0.5rem',
                  fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s ease',
                  background: bet === b ? '#f5c518' : 'rgba(5,5,18,0.9)',
                  border: bet === b ? '1px solid #fbbf24' : '1px solid rgba(124,58,237,0.22)',
                  color: bet === b ? '#0a0a0f' : 'rgba(255,255,255,0.5)',
                }}>
                  {b}
                </button>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            {/* Slot double-up / collect */}
            {!isKeno && hasWin && (
              <>
                <button onClick={doDoubleup} className="btn-purple" style={{
                  flex: 1, padding: '0.875rem', borderRadius: '0.875rem',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontSize: '0.875rem',
                }}>
                  <TrendingUp size={16} /> Double Up
                </button>
                <button onClick={doCollect} style={{
                  flex: 1, padding: '0.875rem', borderRadius: '0.875rem',
                  background: 'linear-gradient(135deg, #16a34a, #22c55e)',
                  border: 'none', cursor: 'pointer', color: 'white', fontWeight: 700, fontSize: '0.875rem',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                  boxShadow: '0 4px 16px rgba(34,197,94,0.3)',
                }}>
                  <DollarSign size={16} /> Collect {currentGain.toFixed(2)}
                </button>
              </>
            )}

            {/* Spin / Draw button */}
            <button
              onClick={isKeno ? doKenoSpin : doSlotSpin}
              disabled={spinning || !gid}
              className="spin-btn"
              style={{
                flex: (!isKeno && hasWin) ? '0 0 auto' : 1,
                width: (!isKeno && hasWin) ? 60 : 'auto',
                padding: (!isKeno && hasWin) ? '0' : '1rem',
                height: (!isKeno && hasWin) ? 52 : 'auto',
                borderRadius: '0.875rem', fontSize: '1.1rem',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
              }}
            >
              {spinning ? (
                <div style={{ width: 22, height: 22, borderRadius: '50%', border: '2.5px solid rgba(0,0,0,0.5)', borderTopColor: '#0a0a0f', animation: 'spin 0.5s linear infinite' }} />
              ) : (
                <>
                  <Zap size={20} />
                  {(isKeno || !hasWin) && (
                    <span style={{ fontWeight: 900, letterSpacing: '0.05em' }}>
                      {isKeno ? 'DRAW' : 'SPIN'}
                    </span>
                  )}
                </>
              )}
            </button>
          </div>

          {/* Free spins indicator (slot only) */}
          {!isKeno && result?.game?.fsr !== undefined && result.game.fsr > 0 && (
            <div style={{ marginTop: '0.875rem', textAlign: 'center', color: '#a78bfa', fontSize: '0.85rem', fontWeight: 600 }}>
              ✨ {result.game.fsr} Free Spins remaining
            </div>
          )}

          {/* Keno clear selection */}
          {isKeno && kenoSelected.size > 0 && (
            <button
              onClick={() => { setKenoSelected(new Set()); setKenoGrid([]) }}
              style={{
                marginTop: '0.75rem', width: '100%', padding: '0.5rem',
                borderRadius: '0.75rem', fontSize: '0.75rem', cursor: 'pointer',
                background: 'transparent', border: '1px solid rgba(255,255,255,0.1)',
                color: 'rgba(255,255,255,0.35)',
              }}
            >
              Clear selection
            </button>
          )}
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

export default function GamePage() {
  return (
    <Suspense fallback={
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div style={{ width: 48, height: 48, borderRadius: '50%', border: '4px solid rgba(245,197,24,0.8)', borderTopColor: 'transparent', animation: 'spin 1s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    }>
      <GameContent />
    </Suspense>
  )
}
