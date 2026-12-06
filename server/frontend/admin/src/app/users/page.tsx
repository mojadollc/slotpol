'use client'
import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import { addWallet, getRtp, setRtp, getAL, setAL, signup, userRename } from '@/lib/api'
import { useAuthStore } from '@/store'

const AL_LABELS: Record<number, string> = { 1: 'Member', 2: 'Dealer', 4: 'Booker', 8: 'Master', 16: 'Admin', 31: 'Super Admin' }

function getALLabel(al: number) {
  return AL_LABELS[al] || `Level ${al}`
}

interface UserRow { uid: number; email: string; name: string; wallet?: number; rtp?: number; al?: number }

export default function UsersPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const [users, setUsers] = useState<UserRow[]>([
    { uid: 1, email: 'admin@example.org', name: 'admin' },
    { uid: 2, email: 'dealer@example.org', name: 'dealer' },
    { uid: 3, email: 'player@example.org', name: 'player' },
  ])
  const [selected, setSelected] = useState<UserRow | null>(null)
  const [walletAmount, setWalletAmount] = useState('')
  const [rtpValue, setRtpValue] = useState('')
  const [alValue, setAlValue] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPass, setNewPass] = useState('')
  const [newName, setNewName] = useState('')
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!user) { router.push('/login'); return }
  }, [user])

  const showMsg = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3000) }

  const handleAddWallet = async () => {
    if (!selected || !walletAmount) return
    setLoading(true)
    try {
      await addWallet(1, selected.uid, parseFloat(walletAmount))
      showMsg(`✅ Added ${walletAmount} coins to ${selected.email}`)
      setWalletAmount('')
    } catch (e: any) { showMsg(`❌ ${e.response?.data?.what}`) }
    finally { setLoading(false) }
  }

  const handleSetRtp = async () => {
    if (!selected || !rtpValue) return
    setLoading(true)
    try {
      await setRtp(1, selected.uid, parseFloat(rtpValue))
      showMsg(`✅ RTP set to ${rtpValue}% for ${selected.email}`)
      setRtpValue('')
    } catch (e: any) { showMsg(`❌ ${e.response?.data?.what}`) }
    finally { setLoading(false) }
  }

  const handleSetAL = async () => {
    if (!selected || !alValue) return
    setLoading(true)
    try {
      await setAL(1, selected.uid, parseInt(alValue))
      showMsg(`✅ Access level set to ${alValue} for ${selected.email}`)
      setAlValue('')
    } catch (e: any) { showMsg(`❌ ${e.response?.data?.what}`) }
    finally { setLoading(false) }
  }

  const handleCreateUser = async () => {
    if (!newEmail || !newPass) return
    setLoading(true)
    try {
      const { data } = await signup(newEmail, newPass, newName)
      setUsers(prev => [...prev, { uid: data.uid, email: data.email, name: newName }])
      showMsg(`✅ User ${newEmail} created (UID: ${data.uid})`)
      setNewEmail(''); setNewPass(''); setNewName('')
    } catch (e: any) { showMsg(`❌ ${e.response?.data?.what}`) }
    finally { setLoading(false) }
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-64 flex-1 p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-black text-white">Users</h1>
          <p className="text-gray-500 text-sm mt-1">Manage user accounts, wallets, RTP and access levels</p>
        </div>

        {msg && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-3 rounded-xl bg-dark-700 border border-indigo-500/30 text-sm text-white">
            {msg}
          </motion.div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* User list */}
          <div className="lg:col-span-1 glass rounded-2xl p-5">
            <h2 className="font-bold text-white mb-4">User List</h2>
            <div className="space-y-2">
              {users.map((u) => (
                <motion.button key={u.uid} whileHover={{ x: 4 }}
                  onClick={() => setSelected(u)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all ${
                    selected?.uid === u.uid ? 'bg-brand-600' : 'bg-dark-800 hover:bg-dark-700'
                  }`}>
                  <div className="w-8 h-8 rounded-full bg-brand-700 flex items-center justify-center text-sm font-bold flex-shrink-0">
                    {u.email[0].toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{u.email}</p>
                    <p className="text-xs text-gray-400">UID: {u.uid}</p>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>

          {/* User actions */}
          <div className="lg:col-span-2 space-y-4">
            {selected ? (
              <>
                <div className="glass rounded-2xl p-5">
                  <h2 className="font-bold text-white mb-1">{selected.email}</h2>
                  <p className="text-gray-500 text-sm mb-4">UID: {selected.uid}</p>

                  {/* Wallet */}
                  <div className="mb-4">
                    <label className="text-xs text-gray-400 mb-2 block">Add / Remove Coins (negative to remove)</label>
                    <div className="flex gap-2">
                      <input type="number" placeholder="Amount (e.g. 1000 or -500)" value={walletAmount}
                        onChange={(e) => setWalletAmount(e.target.value)}
                        className="flex-1 bg-dark-800 border border-gray-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-500" />
                      <button onClick={handleAddWallet} disabled={loading}
                        className="px-4 py-2 bg-brand-600 hover:bg-brand-500 rounded-xl text-sm font-medium text-white transition-colors disabled:opacity-50">
                        Apply
                      </button>
                    </div>
                  </div>

                  {/* RTP */}
                  <div className="mb-4">
                    <label className="text-xs text-gray-400 mb-2 block">Set Master RTP % (0 = use club default)</label>
                    <div className="flex gap-2">
                      <input type="number" placeholder="e.g. 95.0" value={rtpValue} min="0" max="110" step="0.1"
                        onChange={(e) => setRtpValue(e.target.value)}
                        className="flex-1 bg-dark-800 border border-gray-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-500" />
                      <button onClick={handleSetRtp} disabled={loading}
                        className="px-4 py-2 bg-yellow-600 hover:bg-yellow-500 rounded-xl text-sm font-medium text-white transition-colors disabled:opacity-50">
                        Set RTP
                      </button>
                    </div>
                  </div>

                  {/* Access Level */}
                  <div>
                    <label className="text-xs text-gray-400 mb-2 block">Set Access Level</label>
                    <div className="flex gap-2">
                      <select value={alValue} onChange={(e) => setAlValue(e.target.value)}
                        className="flex-1 bg-dark-800 border border-gray-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-500">
                        <option value="">Select level...</option>
                        {Object.entries(AL_LABELS).map(([val, label]) => (
                          <option key={val} value={val}>{label} ({val})</option>
                        ))}
                      </select>
                      <button onClick={handleSetAL} disabled={loading}
                        className="px-4 py-2 bg-green-700 hover:bg-green-600 rounded-xl text-sm font-medium text-white transition-colors disabled:opacity-50">
                        Set
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="glass rounded-2xl p-8 text-center text-gray-500">
                <p className="text-4xl mb-3">👆</p>
                <p>Select a user to manage</p>
              </div>
            )}

            {/* Create user */}
            <div className="glass rounded-2xl p-5">
              <h2 className="font-bold text-white mb-4">Create New User</h2>
              <div className="space-y-3">
                <input type="text" placeholder="Display Name" value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-dark-800 border border-gray-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-500" />
                <input type="email" placeholder="Email" value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full bg-dark-800 border border-gray-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-500" />
                <input type="password" placeholder="Password (min 6 chars)" value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  className="w-full bg-dark-800 border border-gray-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-500" />
                <button onClick={handleCreateUser} disabled={loading}
                  className="w-full py-2 bg-brand-600 hover:bg-brand-500 rounded-xl text-sm font-medium text-white transition-colors disabled:opacity-50">
                  Create User
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
