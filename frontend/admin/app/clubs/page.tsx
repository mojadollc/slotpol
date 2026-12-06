'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAdminStore } from '@/store/auth'
import Sidebar from '@/components/Sidebar'
import { getClubs, getClubInfo, clubCashin, clubRename } from '@/lib/api'
import { Building2, DollarSign, TrendingUp, Vault, Edit2, Plus, Loader2, X } from 'lucide-react'

interface Club { cid: number; name: string }
interface ClubData { cid: number; name: string; bank: number; fund: number; depos: number; mrtp: number }

const cardBase = {
  background: 'rgba(10,10,24,0.85)',
  border: '1px solid rgba(99,102,241,0.12)',
  borderRadius: '1rem',
  backdropFilter: 'blur(16px)',
} as const

export default function ClubsPage() {
  const { admin } = useAdminStore()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [clubs, setClubs] = useState<Club[]>([])
  const [selected, setSelected] = useState<ClubData | null>(null)
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<'cashin' | 'rename' | null>(null)
  const [bankSum, setBankSum] = useState('')
  const [fundSum, setFundSum] = useState('')
  const [deposSum, setDeposSum] = useState('')
  const [newName, setNewName] = useState('')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => { setMounted(true) }, [])

  useEffect(() => {
    if (!mounted) return
    if (!admin) { router.replace('/login'); return }
    getClubs().then(r => { setClubs(r.data.list || []); setLoading(false) }).catch(() => { setLoading(false) })
  }, [mounted, admin, router])

  const selectClub = async (cid: number) => {
    try { const { data } = await getClubInfo(cid); setSelected(data) } catch {}
  }

  const handleCashin = async () => {
    if (!selected) return
    setSaving(true)
    try {
      const { data } = await clubCashin(selected.cid, parseFloat(bankSum) || 0, parseFloat(fundSum) || 0, parseFloat(deposSum) || 0)
      setSelected(prev => prev ? { ...prev, bank: data.bank, fund: data.fund, depos: data.depos } : prev)
      setMsg('Updated successfully'); setModal(null)
      setBankSum(''); setFundSum(''); setDeposSum('')
    } catch (e: unknown) {
      setMsg((e as { response?: { data?: { what?: string } } })?.response?.data?.what || 'Error')
    } finally { setSaving(false) }
  }

  const handleRename = async () => {
    if (!selected || !newName) return
    setSaving(true)
    try {
      await clubRename(selected.cid, newName)
      setSelected(prev => prev ? { ...prev, name: newName } : prev)
      setClubs(prev => prev.map(c => c.cid === selected.cid ? { ...c, name: newName } : c))
      setMsg('Renamed successfully'); setModal(null); setNewName('')
    } catch (e: unknown) {
      setMsg((e as { response?: { data?: { what?: string } } })?.response?.data?.what || 'Error')
    } finally { setSaving(false) }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ marginLeft: 240, flex: 1, padding: '1.75rem' }}>
        <div style={{ marginBottom: '1.75rem' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'white', marginBottom: '0.25rem' }}>Club Management</h1>
          <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.85rem' }}>Manage bank, fund, and deposits</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: '1rem' }}>
          {/* Club list */}
          <div className="stat-card" style={{ ...cardBase, padding: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.875rem', color: 'rgba(255,255,255,0.45)', fontSize: '0.8rem' }}>
              <Building2 size={15} /> Clubs ({clubs.length})
            </div>
            {loading ? (
              <div style={{ color: 'rgba(255,255,255,0.25)', fontSize: '0.85rem' }}>Loading...</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                {clubs.map(c => (
                  <button
                    key={c.cid}
                    onClick={() => selectClub(c.cid)}
                    style={{
                      width: '100%', textAlign: 'left',
                      padding: '0.625rem 0.875rem',
                      borderRadius: '0.75rem', fontSize: '0.85rem',
                      cursor: 'pointer', border: 'none',
                      background: selected?.cid === c.cid ? 'rgba(99,102,241,0.18)' : 'transparent',
                      color: selected?.cid === c.cid ? 'white' : 'rgba(255,255,255,0.5)',
                      outline: selected?.cid === c.cid ? '1px solid rgba(99,102,241,0.4)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ fontWeight: 500 }}>{c.name || `Club #${c.cid}`}</div>
                    <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.28)', marginTop: '0.1rem' }}>CID: {c.cid}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Club detail */}
          <div>
            {selected ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="stat-card" style={{ ...cardBase, padding: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                    <div>
                      <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'white' }}>{selected.name || `Club #${selected.cid}`}</h2>
                      <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.35)', marginTop: '0.2rem' }}>CID: {selected.cid} · RTP: {selected.mrtp}%</p>
                    </div>
                    <button
                      onClick={() => { setNewName(selected.name); setModal('rename') }}
                      style={{
                        padding: '0.5rem', borderRadius: '0.75rem',
                        background: 'rgba(99,102,241,0.12)',
                        border: '1px solid rgba(99,102,241,0.25)',
                        color: '#818cf8', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      <Edit2 size={15} />
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1.25rem' }}>
                    {[
                      { label: 'Bank', value: selected.bank, icon: <DollarSign size={15} />, color: '#4ade80' },
                      { label: 'JP Fund', value: selected.fund, icon: <TrendingUp size={15} />, color: '#fbbf24' },
                      { label: 'Deposit', value: selected.depos, icon: <Vault size={15} />, color: '#818cf8' },
                    ].map(({ label, value, icon, color }) => (
                      <div key={label} style={{
                        background: 'rgba(5,5,15,0.9)',
                        border: '1px solid rgba(99,102,241,0.1)',
                        borderRadius: '0.75rem', padding: '0.875rem', textAlign: 'center',
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', color, fontSize: '0.75rem', marginBottom: '0.375rem' }}>
                          {icon} {label}
                        </div>
                        <div style={{ color: 'white', fontWeight: 700, fontSize: '0.9rem' }}>
                          {value?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => setModal('cashin')}
                    className="btn-primary"
                    style={{ width: '100%', padding: '0.75rem', borderRadius: '0.75rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                  >
                    <Plus size={15} /> Add / Withdraw Funds
                  </button>
                </div>

                {msg && (
                  <div className="badge-green" style={{ padding: '0.625rem 1rem', borderRadius: '0.75rem', fontSize: '0.85rem', textAlign: 'center' }}>
                    {msg}
                  </div>
                )}
              </div>
            ) : (
              <div className="stat-card" style={{ ...cardBase, padding: '4rem', textAlign: 'center', color: 'rgba(255,255,255,0.25)' }}>
                <Building2 size={40} style={{ margin: '0 auto 0.875rem', opacity: 0.3 }} />
                <p style={{ fontSize: '0.9rem' }}>Select a club to manage</p>
              </div>
            )}
          </div>
        </div>

        {/* Modal */}
        {modal && (
          <div
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
            onClick={() => setModal(null)}
          >
            <div
              style={{ background: 'rgba(10,10,24,0.98)', border: '1px solid rgba(99,102,241,0.22)', borderRadius: '1.25rem', padding: '1.75rem', width: '100%', maxWidth: 360, boxShadow: '0 24px 64px rgba(0,0,0,0.6)' }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 style={{ color: 'white', fontWeight: 700, fontSize: '1rem' }}>
                  {modal === 'cashin' ? 'Adjust Funds' : 'Rename Club'}
                </h3>
                <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.4)', padding: 0 }}>
                  <X size={18} />
                </button>
              </div>

              {modal === 'cashin' ? (
                <>
                  <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.35)', marginBottom: '1rem' }}>Use negative values to withdraw</p>
                  {[
                    { label: 'Bank Amount', val: bankSum, set: setBankSum },
                    { label: 'Fund Amount', val: fundSum, set: setFundSum },
                    { label: 'Deposit Amount', val: deposSum, set: setDeposSum },
                  ].map(({ label, val, set }) => (
                    <div key={label} style={{ marginBottom: '0.875rem' }}>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)', marginBottom: '0.375rem' }}>{label}</label>
                      <input type="number" value={val} onChange={e => set(e.target.value)} placeholder="0" className="input-field"
                        style={{ width: '100%', borderRadius: '0.75rem', padding: '0.75rem 1rem', fontSize: '0.875rem' }} />
                    </div>
                  ))}
                  <button onClick={handleCashin} disabled={saving} className="btn-primary"
                    style={{ width: '100%', padding: '0.75rem', borderRadius: '0.75rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                    {saving && <Loader2 size={14} className="animate-spin" />} Apply
                  </button>
                </>
              ) : (
                <>
                  <input type="text" value={newName} onChange={e => setNewName(e.target.value)} className="input-field"
                    style={{ width: '100%', borderRadius: '0.75rem', padding: '0.75rem 1rem', fontSize: '0.875rem', marginBottom: '1rem' }} />
                  <button onClick={handleRename} disabled={saving} className="btn-primary"
                    style={{ width: '100%', padding: '0.75rem', borderRadius: '0.75rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    {saving && <Loader2 size={14} className="animate-spin" />} Save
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
