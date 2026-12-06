'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useAdminStore } from '@/store/auth'
import Sidebar from '@/components/Sidebar'
import { getUserIs, getWallet, addWallet, setAL, setRTP, getClubs } from '@/lib/api'
import { Users, Search, Wallet, Shield, Percent, Loader2, ChevronRight } from 'lucide-react'

interface Club { cid: number; name: string }
interface UserResult { uid: number; email: string; name: string }

const AL_LABELS: Record<number, string> = {
  0: 'None', 1: 'Member', 2: 'Dealer', 4: 'Booker', 8: 'Admin', 16: 'Master'
}

export default function UsersPage() {
  const { admin } = useAdminStore()
  const router = useRouter()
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

  useEffect(() => {
    if (!admin) { router.replace('/login'); return }
    getClubs().then(r => {
      const list = r.data.list || []
      setClubs(list)
      if (list.length) setCid(list[0].cid)
    })
  }, [admin, router])

  const searchUser = async () => {
    if (!search.trim()) return
    setSearching(true)
    setUser(null)
    setWalletVal(null)
    setMsg('')
    try {
      const isEmail = search.includes('@')
      const { data } = await getUserIs([isEmail ? { email: search } : { uid: parseInt(search) }])
      const found = data.list?.[0]
      if (found?.uid) {
        setUser(found)
        const w = await getWallet(cid, found.uid)
        setWalletVal(w.data.wallet)
      } else {
        setMsg('User not found')
      }
    } catch {
      setMsg('User not found')
    } finally {
      setSearching(false)
    }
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
    } finally {
      setSaving(false)
    }
  }

  const handleAL = async () => {
    if (!user) return
    setSaving(true)
    try {
      await setAL(cid, user.uid, parseInt(inputVal))
      setMsg('Access level updated')
      setModal(null)
    } catch (e: unknown) {
      setMsg((e as { response?: { data?: { what?: string } } })?.response?.data?.what || 'Error')
    } finally {
      setSaving(false)
    }
  }

  const handleRTP = async () => {
    if (!user) return
    setSaving(true)
    try {
      await setRTP(cid, user.uid, parseFloat(inputVal))
      setMsg('RTP updated')
      setModal(null)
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
          <h1 className="text-2xl font-bold text-white">User Management</h1>
          <p className="text-gray-500 text-sm mt-1">Search users, manage wallets, access levels & RTP</p>
        </div>

        {/* Club selector */}
        <div className="flex items-center gap-3 mb-4">
          <label className="text-xs text-gray-400">Club:</label>
          <select
            value={cid}
            onChange={e => setCid(parseInt(e.target.value))}
            className="input-field rounded-xl px-3 py-2 text-sm"
          >
            {clubs.map(c => (
              <option key={c.cid} value={c.cid}>{c.name || `Club #${c.cid}`}</option>
            ))}
          </select>
        </div>

        {/* Search */}
        <div className="stat-card rounded-2xl p-5 mb-4">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                placeholder="Search by email or UID..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && searchUser()}
                className="input-field w-full rounded-xl pl-9 pr-4 py-2.5 text-sm"
              />
            </div>
            <button
              onClick={searchUser}
              disabled={searching}
              className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2"
            >
              {searching ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
              Search
            </button>
          </div>
        </div>

        {/* User card */}
        <AnimatePresence>
          {user && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="stat-card rounded-2xl p-5 mb-4"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold">
                    {user.email?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <div className="text-white font-semibold">{user.name || user.email}</div>
                    <div className="text-xs text-gray-500">{user.email} · UID: {user.uid}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-yellow-400 font-bold">{wallet?.toFixed(2) ?? '—'}</div>
                  <div className="text-xs text-gray-500">coins</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Add Coins', icon: <Wallet size={14} />, action: () => { setInputVal(''); setModal('wallet') } },
                  { label: 'Set Access', icon: <Shield size={14} />, action: () => { setInputVal('1'); setModal('al') } },
                  { label: 'Set RTP', icon: <Percent size={14} />, action: () => { setInputVal('96'); setModal('rtp') } },
                ].map(({ label, icon, action }) => (
                  <button
                    key={label}
                    onClick={action}
                    className="flex items-center justify-between gap-2 bg-[#080810] border border-indigo-900/20 rounded-xl px-3 py-2.5 text-sm text-gray-300 hover:border-indigo-500/40 hover:text-white transition-all"
                  >
                    <span className="flex items-center gap-2 text-indigo-400">{icon} {label}</span>
                    <ChevronRight size={14} className="text-gray-600" />
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {msg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="badge-green px-4 py-2 rounded-xl text-sm text-center mb-4"
          >
            {msg}
          </motion.div>
        )}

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
                {modal === 'wallet' && (
                  <>
                    <h3 className="text-white font-bold mb-1">Add / Remove Coins</h3>
                    <p className="text-xs text-gray-500 mb-4">Current: {wallet?.toFixed(2)}. Use negative to remove.</p>
                    <input type="number" value={inputVal} onChange={e => setInputVal(e.target.value)}
                      placeholder="Amount" className="input-field w-full rounded-xl px-4 py-2.5 text-sm mb-4" />
                    <button onClick={handleWallet} disabled={saving}
                      className="btn-primary w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2">
                      {saving && <Loader2 size={14} className="animate-spin" />} Apply
                    </button>
                  </>
                )}
                {modal === 'al' && (
                  <>
                    <h3 className="text-white font-bold mb-4">Set Access Level</h3>
                    <div className="grid grid-cols-2 gap-2 mb-4">
                      {Object.entries(AL_LABELS).map(([val, label]) => (
                        <button key={val} onClick={() => setInputVal(val)}
                          className={`py-2 rounded-xl text-sm border transition-all ${
                            inputVal === val ? 'bg-indigo-600/30 border-indigo-500 text-white' : 'border-indigo-900/20 text-gray-400 hover:border-indigo-600/40'
                          }`}>
                          {label}
                        </button>
                      ))}
                    </div>
                    <button onClick={handleAL} disabled={saving}
                      className="btn-primary w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2">
                      {saving && <Loader2 size={14} className="animate-spin" />} Set Access
                    </button>
                  </>
                )}
                {modal === 'rtp' && (
                  <>
                    <h3 className="text-white font-bold mb-1">Set Master RTP</h3>
                    <p className="text-xs text-gray-500 mb-4">0 = use club default</p>
                    <input type="number" value={inputVal} onChange={e => setInputVal(e.target.value)}
                      placeholder="e.g. 96" min="0" max="100" step="0.1"
                      className="input-field w-full rounded-xl px-4 py-2.5 text-sm mb-4" />
                    <button onClick={handleRTP} disabled={saving}
                      className="btn-primary w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2">
                      {saving && <Loader2 size={14} className="animate-spin" />} Set RTP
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
