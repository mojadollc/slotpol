'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAdminStore } from '@/store/auth'
import Sidebar from '@/components/Sidebar'
import { getUserIs, getWallet, addWallet, setAL, setRTP, getClubs } from '@/lib/api'
import { Search, Wallet, Shield, Percent, Loader2, ChevronRight, X } from 'lucide-react'

interface Club { cid: number; name: string }
interface UserResult { uid: number; email: string; name: string }

const AL_LABELS: Record<number, string> = {
  0: 'None', 1: 'Member', 2: 'Dealer', 4: 'Booker', 8: 'Admin', 16: 'Master'
}

const cardBase = {
  background: 'rgba(10,10,24,0.85)',
  border: '1px solid rgba(99,102,241,0.12)',
  borderRadius: '1rem',
  backdropFilter: 'blur(16px)',
} as const

export default function UsersPage() {
  const { admin } = useAdminStore()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [clubs, setClubs] = useState<Club[]>([])
  const [cid, setCid] = useState(1)
  const [search, setSearch] = useState('')
  const [user, setUser] = useState<UserResult | null>(null)
  const [wallet, setWalletVal] = useState<number | null>(null)
  const [searching, setSearching] = useState(false)
  const [modal, setModal] = useState<'wallet' | 'al' | 'rtp' | null>(null)
  const [inputVal, setInputVal] = useState('')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => { setMounted(true) }, [])

  useEffect(() => {
    if (!mounted) return
    if (!admin) { router.replace('/login'); return }
    getClubs().then(r => {
      const list = r.data.list || []
      setClubs(list)
      if (list.length) setCid(list[0].cid)
    }).catch(() => {})
  }, [mounted, admin, router])

  const searchUser = async () => {
    if (!search.trim()) return
    setSearching(true); setUser(null); setWalletVal(null); setMsg('')
    try {
      const isEmail = search.includes('@')
      const { data } = await getUserIs([isEmail ? { email: search } : { uid: parseInt(search) }])
      const found = data.list?.[0]
      if (found?.uid) {
        setUser(found)
        const w = await getWallet(cid, found.uid)
        setWalletVal(w.data.wallet)
      } else { setMsg('User not found') }
    } catch { setMsg('User not found') }
    finally { setSearching(false) }
  }

  const handleWallet = async () => {
    if (!user) return
    setSaving(true)
    try {
      const { data } = await addWallet(cid, user.uid, parseFloat(inputVal))
      setWalletVal(data.wallet)
      setMsg(`Wallet updated: ${data.wallet.toFixed(2)}`)
      setModal(null)
    } catch (e: unknown) {
      setMsg((e as { response?: { data?: { what?: string } } })?.response?.data?.what || 'Error')
    } finally { setSaving(false) }
  }

  const handleAL = async () => {
    if (!user) return
    setSaving(true)
    try {
      await setAL(cid, user.uid, parseInt(inputVal))
      setMsg('Access level updated'); setModal(null)
    } catch (e: unknown) {
      setMsg((e as { response?: { data?: { what?: string } } })?.response?.data?.what || 'Error')
    } finally { setSaving(false) }
  }

  const handleRTP = async () => {
    if (!user) return
    setSaving(true)
    try {
      await setRTP(cid, user.uid, parseFloat(inputVal))
      setMsg('RTP updated'); setModal(null)
    } catch (e: unknown) {
      setMsg((e as { response?: { data?: { what?: string } } })?.response?.data?.what || 'Error')
    } finally { setSaving(false) }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ marginLeft: 240, flex: 1, padding: '1.75rem' }}>
        <div style={{ marginBottom: '1.75rem' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'white', marginBottom: '0.25rem' }}>User Management</h1>
          <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.85rem' }}>Search users, manage wallets, access levels & RTP</p>
        </div>

        {/* Club selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <label style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)' }}>Club:</label>
          <select
            value={cid}
            onChange={e => setCid(parseInt(e.target.value))}
            className="input-field"
            style={{ borderRadius: '0.75rem', padding: '0.5rem 0.875rem', fontSize: '0.85rem', cursor: 'pointer' }}
          >
            {clubs.map(c => <option key={c.cid} value={c.cid}>{c.name || `Club #${c.cid}`}</option>)}
          </select>
        </div>

        {/* Search */}
        <div className="stat-card" style={{ ...cardBase, padding: '1.25rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search size={15} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.3)' }} />
              <input
                type="text"
                placeholder="Search by email or UID..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && searchUser()}
                className="input-field"
                style={{ width: '100%', borderRadius: '0.75rem', paddingLeft: '2.5rem', paddingRight: '1rem', paddingTop: '0.625rem', paddingBottom: '0.625rem', fontSize: '0.875rem' }}
              />
            </div>
            <button
              onClick={searchUser}
              disabled={searching}
              className="btn-primary"
              style={{ padding: '0.625rem 1.25rem', borderRadius: '0.75rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              {searching ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
              Search
            </button>
          </div>
        </div>

        {/* User card */}
        {user && (
          <div className="stat-card" style={{ ...cardBase, padding: '1.25rem', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: 42, height: 42, borderRadius: '0.75rem',
                  background: 'rgba(99,102,241,0.18)', border: '1px solid rgba(99,102,241,0.3)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#818cf8', fontWeight: 700, fontSize: '1rem',
                }}>
                  {user.email?.[0]?.toUpperCase()}
                </div>
                <div>
                  <div style={{ color: 'white', fontWeight: 600, fontSize: '0.9rem' }}>{user.name || user.email}</div>
                  <div style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.75rem' }}>{user.email} · UID: {user.uid}</div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ color: '#fbbf24', fontWeight: 700, fontSize: '1rem' }}>{wallet?.toFixed(2) ?? '—'}</div>
                <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.7rem' }}>coins</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.625rem' }}>
              {[
                { label: 'Add Coins', icon: <Wallet size={14} />, action: () => { setInputVal(''); setModal('wallet') } },
                { label: 'Set Access', icon: <Shield size={14} />, action: () => { setInputVal('1'); setModal('al') } },
                { label: 'Set RTP', icon: <Percent size={14} />, action: () => { setInputVal('96'); setModal('rtp') } },
              ].map(({ label, icon, action }) => (
                <button
                  key={label}
                  onClick={action}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '0.625rem 0.875rem',
                    background: 'rgba(5,5,15,0.9)',
                    border: '1px solid rgba(99,102,241,0.15)',
                    borderRadius: '0.75rem',
                    fontSize: '0.8rem', cursor: 'pointer',
                    color: 'rgba(255,255,255,0.6)',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(99,102,241,0.4)'
                    ;(e.currentTarget as HTMLButtonElement).style.color = 'white'
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(99,102,241,0.15)'
                    ;(e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.6)'
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#818cf8' }}>{icon} {label}</span>
                  <ChevronRight size={13} style={{ color: 'rgba(255,255,255,0.25)' }} />
                </button>
              ))}
            </div>
          </div>
        )}

        {msg && (
          <div className="badge-green" style={{ padding: '0.625rem 1rem', borderRadius: '0.75rem', fontSize: '0.85rem', textAlign: 'center', marginBottom: '1rem' }}>
            {msg}
          </div>
        )}

        {/* Modal */}
        {modal && (
          <div
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)',
              backdropFilter: 'blur(6px)', zIndex: 50,
              display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
            }}
            onClick={() => setModal(null)}
          >
            <div
              style={{
                background: 'rgba(10,10,24,0.98)',
                border: '1px solid rgba(99,102,241,0.22)',
                borderRadius: '1.25rem',
                padding: '1.75rem',
                width: '100%', maxWidth: 360,
                boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
              }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 style={{ color: 'white', fontWeight: 700, fontSize: '1rem' }}>
                  {modal === 'wallet' ? 'Add / Remove Coins' : modal === 'al' ? 'Set Access Level' : 'Set Master RTP'}
                </h3>
                <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.4)', padding: 0 }}>
                  <X size={18} />
                </button>
              </div>

              {modal === 'wallet' && (
                <>
                  <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.35)', marginBottom: '1rem' }}>
                    Current: {wallet?.toFixed(2)}. Use negative to remove.
                  </p>
                  <input type="number" value={inputVal} onChange={e => setInputVal(e.target.value)}
                    placeholder="Amount" className="input-field"
                    style={{ width: '100%', borderRadius: '0.75rem', padding: '0.75rem 1rem', fontSize: '0.875rem', marginBottom: '1rem' }} />
                  <button onClick={handleWallet} disabled={saving} className="btn-primary"
                    style={{ width: '100%', padding: '0.75rem', borderRadius: '0.75rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    {saving && <Loader2 size={14} className="animate-spin" />} Apply
                  </button>
                </>
              )}

              {modal === 'al' && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem', marginBottom: '1rem' }}>
                    {Object.entries(AL_LABELS).map(([val, label]) => (
                      <button key={val} onClick={() => setInputVal(val)}
                        style={{
                          padding: '0.625rem', borderRadius: '0.75rem', fontSize: '0.85rem',
                          cursor: 'pointer', transition: 'all 0.15s ease',
                          background: inputVal === val ? 'rgba(99,102,241,0.25)' : 'transparent',
                          border: inputVal === val ? '1px solid rgba(99,102,241,0.6)' : '1px solid rgba(99,102,241,0.15)',
                          color: inputVal === val ? 'white' : 'rgba(255,255,255,0.5)',
                        }}>
                        {label}
                      </button>
                    ))}
                  </div>
                  <button onClick={handleAL} disabled={saving} className="btn-primary"
                    style={{ width: '100%', padding: '0.75rem', borderRadius: '0.75rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    {saving && <Loader2 size={14} className="animate-spin" />} Set Access
                  </button>
                </>
              )}

              {modal === 'rtp' && (
                <>
                  <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.35)', marginBottom: '1rem' }}>0 = use club default</p>
                  <input type="number" value={inputVal} onChange={e => setInputVal(e.target.value)}
                    placeholder="e.g. 96" min="0" max="100" step="0.1" className="input-field"
                    style={{ width: '100%', borderRadius: '0.75rem', padding: '0.75rem 1rem', fontSize: '0.875rem', marginBottom: '1rem' }} />
                  <button onClick={handleRTP} disabled={saving} className="btn-primary"
                    style={{ width: '100%', padding: '0.75rem', borderRadius: '0.75rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    {saving && <Loader2 size={14} className="animate-spin" />} Set RTP
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
