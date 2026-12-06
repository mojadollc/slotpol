'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useAdminStore } from '@/store/auth'
import Sidebar from '@/components/Sidebar'
import { getClubs, getClubInfo, clubCashin, clubRename } from '@/lib/api'
import { Building2, DollarSign, TrendingUp, Vault, Edit2, Plus, Loader2 } from 'lucide-react'

interface Club { cid: number; name: string }
interface ClubData {
  cid: number; name: string; bank: number; fund: number; depos: number; mrtp: number
}

export default function ClubsPage() {
  const { admin } = useAdminStore()
  const router = useRouter()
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

  useEffect(() => {
    if (!admin) { router.replace('/login'); return }
    getClubs().then(r => {
      setClubs(r.data.list || [])
      setLoading(false)
    })
  }, [admin, router])

  const selectClub = async (cid: number) => {
    try {
      const { data } = await getClubInfo(cid)
      setSelected(data)
    } catch {}
  }

  const handleCashin = async () => {
    if (!selected) return
    setSaving(true)
    try {
      const { data } = await clubCashin(
        selected.cid,
        parseFloat(bankSum) || 0,
        parseFloat(fundSum) || 0,
        parseFloat(deposSum) || 0
      )
      setSelected(prev => prev ? { ...prev, bank: data.bank, fund: data.fund, depos: data.depos } : prev)
      setMsg('Updated successfully')
      setModal(null)
      setBankSum(''); setFundSum(''); setDeposSum('')
    } catch (e: unknown) {
      setMsg((e as { response?: { data?: { what?: string } } })?.response?.data?.what || 'Error')
    } finally {
      setSaving(false)
    }
  }

  const handleRename = async () => {
    if (!selected || !newName) return
    setSaving(true)
    try {
      await clubRename(selected.cid, newName)
      setSelected(prev => prev ? { ...prev, name: newName } : prev)
      setClubs(prev => prev.map(c => c.cid === selected.cid ? { ...c, name: newName } : c))
      setMsg('Renamed successfully')
      setModal(null)
      setNewName('')
    } catch (e: unknown) {
      setMsg((e as { response?: { data?: { what?: string } } })?.response?.data?.what || 'Error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-60 flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Club Management</h1>
          <p className="text-gray-500 text-sm mt-1">Manage bank, fund, and deposits</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Club list */}
          <div className="stat-card rounded-2xl p-4">
            <h2 className="text-sm font-semibold text-gray-400 mb-3 flex items-center gap-2">
              <Building2 size={16} /> Clubs ({clubs.length})
            </h2>
            {loading ? (
              <div className="text-gray-600 text-sm">Loading...</div>
            ) : (
              <div className="space-y-1">
                {clubs.map(c => (
                  <button
                    key={c.cid}
                    onClick={() => selectClub(c.cid)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all ${
                      selected?.cid === c.cid
                        ? 'bg-indigo-600/20 text-white border border-indigo-500/40'
                        : 'text-gray-400 hover:bg-indigo-900/10 hover:text-white'
                    }`}
                  >
                    <div className="font-medium">{c.name || `Club #${c.cid}`}</div>
                    <div className="text-xs text-gray-600">CID: {c.cid}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Club detail */}
          <div className="lg:col-span-2">
            {selected ? (
              <motion.div
                key={selected.cid}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-4"
              >
                <div className="stat-card rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-lg font-bold text-white">{selected.name || `Club #${selected.cid}`}</h2>
                      <p className="text-xs text-gray-500">CID: {selected.cid} · RTP: {selected.mrtp}%</p>
                    </div>
                    <button
                      onClick={() => { setNewName(selected.name); setModal('rename') }}
                      className="p-2 rounded-xl bg-indigo-900/20 border border-indigo-700/30 text-indigo-400 hover:text-white transition-colors"
                    >
                      <Edit2 size={16} />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: 'Bank', value: selected.bank, icon: <DollarSign size={16} />, color: 'text-green-400' },
                      { label: 'JP Fund', value: selected.fund, icon: <TrendingUp size={16} />, color: 'text-yellow-400' },
                      { label: 'Deposit', value: selected.depos, icon: <Vault size={16} />, color: 'text-indigo-400' },
                    ].map(({ label, value, icon, color }) => (
                      <div key={label} className="bg-[#080810] rounded-xl p-3 text-center">
                        <div className={`flex items-center justify-center gap-1 ${color} text-xs mb-1`}>
                          {icon} {label}
                        </div>
                        <div className="text-white font-bold text-sm">
                          {value?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => setModal('cashin')}
                    className="btn-primary mt-4 w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2"
                  >
                    <Plus size={16} /> Add / Withdraw Funds
                  </button>
                </div>

                {msg && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="badge-green px-4 py-2 rounded-xl text-sm text-center"
                  >
                    {msg}
                  </motion.div>
                )}
              </motion.div>
            ) : (
              <div className="stat-card rounded-2xl p-10 text-center text-gray-600">
                <Building2 size={40} className="mx-auto mb-3 opacity-30" />
                <p>Select a club to manage</p>
              </div>
            )}
          </div>
        </div>

        {/* Modals */}
        <AnimatePresence>
          {modal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={() => setModal(null)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={e => e.stopPropagation()}
                className="bg-[#0f0f1a] border border-indigo-900/30 rounded-2xl p-6 w-full max-w-sm"
              >
                {modal === 'cashin' ? (
                  <>
                    <h3 className="text-white font-bold mb-4">Adjust Funds</h3>
                    <p className="text-xs text-gray-500 mb-4">Use negative values to withdraw</p>
                    {[
                      { label: 'Bank Amount', val: bankSum, set: setBankSum },
                      { label: 'Fund Amount', val: fundSum, set: setFundSum },
                      { label: 'Deposit Amount', val: deposSum, set: setDeposSum },
                    ].map(({ label, val, set }) => (
                      <div key={label} className="mb-3">
                        <label className="text-xs text-gray-400 mb-1 block">{label}</label>
                        <input
                          type="number"
                          value={val}
                          onChange={e => set(e.target.value)}
                          placeholder="0"
                          className="input-field w-full rounded-xl px-4 py-2.5 text-sm"
                        />
                      </div>
                    ))}
                    <button
                      onClick={handleCashin}
                      disabled={saving}
                      className="btn-primary w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 mt-2"
                    >
                      {saving && <Loader2 size={14} className="animate-spin" />}
                      Apply
                    </button>
                  </>
                ) : (
                  <>
                    <h3 className="text-white font-bold mb-4">Rename Club</h3>
                    <input
                      type="text"
                      value={newName}
                      onChange={e => setNewName(e.target.value)}
                      className="input-field w-full rounded-xl px-4 py-2.5 text-sm mb-4"
                    />
                    <button
                      onClick={handleRename}
                      disabled={saving}
                      className="btn-primary w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2"
                    >
                      {saving && <Loader2 size={14} className="animate-spin" />}
                      Save
                    </button>
                  </>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}
