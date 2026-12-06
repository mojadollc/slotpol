'use client'
import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { LogOut, Coins } from 'lucide-react'
import { getWallet } from '@/lib/api'

export default function Navbar() {
  const { user, wallet, setWallet, cid, logout } = useAuthStore()
  const router = useRouter()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!user) return
    const fetch = async () => {
      try {
        const { data } = await getWallet(cid, user.uid)
        setWallet(data.wallet)
      } catch {}
    }
    fetch()
    intervalRef.current = setInterval(fetch, 10000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [user, cid, setWallet])

  const handleLogout = async () => {
    await logout()
    router.push('/login')
  }

  return (
    <nav className="navbar" style={{
      position: 'sticky', top: 0, zIndex: 50,
      padding: '0.75rem 1.25rem',
    }}>
      <div style={{
        maxWidth: 1280, margin: '0 auto',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        {/* Logo */}
        <button
          onClick={() => router.push('/lobby')}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.625rem',
            background: 'none', border: 'none', cursor: 'pointer', padding: 0,
          }}
        >
          <span style={{ fontSize: '1.5rem' }}>🎰</span>
          <span className="gold-text" style={{ fontSize: '1.25rem', fontWeight: 900, letterSpacing: '0.1em' }}>
            BEEGOO
          </span>
        </button>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          {/* Wallet */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            background: 'rgba(0,0,0,0.45)',
            border: '1px solid rgba(245,197,24,0.22)',
            borderRadius: '1rem',
            padding: '0.5rem 0.875rem',
          }}>
            <Coins size={15} style={{ color: '#fbbf24' }} />
            <span style={{ color: '#fbbf24', fontWeight: 700, fontSize: '0.875rem', fontVariantNumeric: 'tabular-nums' }}>
              {wallet.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.7rem' }}>coins</span>
          </div>

          {/* Avatar */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            background: 'rgba(0,0,0,0.45)',
            border: '1px solid rgba(124,58,237,0.22)',
            borderRadius: '1rem',
            padding: '0.5rem 0.75rem',
          }}>
            <div style={{
              width: 26, height: 26, borderRadius: '50%',
              background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.7rem', fontWeight: 700, color: 'white',
              flexShrink: 0,
            }}>
              {user?.email?.[0]?.toUpperCase()}
            </div>
            <span style={{
              fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)',
              maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {user?.email}
            </span>
          </div>

          {/* Logout */}
          <button
            onClick={handleLogout}
            style={{
              padding: '0.5rem 0.625rem',
              borderRadius: '0.875rem',
              background: 'rgba(0,0,0,0.45)',
              border: '1px solid rgba(239,68,68,0.2)',
              color: '#f87171',
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(239,68,68,0.5)'
              ;(e.currentTarget as HTMLButtonElement).style.color = '#fca5a5'
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(239,68,68,0.2)'
              ;(e.currentTarget as HTMLButtonElement).style.color = '#f87171'
            }}
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </nav>
  )
}
