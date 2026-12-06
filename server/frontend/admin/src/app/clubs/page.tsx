'use client'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import { getClubList, getClubInfo, getClubJpfund, clubCashin, clubRename } from '@/lib/api'
import { useAuthStore } from '@/store'

interface Club { cid: number; name: string; bank: number; fund: number; depos: number; rate: number; mrtp: number }

export default function ClubsPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const [clubs, setClubs] = useState<Club[]>([])
  const [jpFunds, setJpFunds] = useState<Record<number, number>>({})
  const [selected, setSelected] = useState<Club | null>(null)
  const [bankSum, setBankSum] = useState('')
  const [fundSum, setFundSum] = useState('')
  const [deposSum, setDeposSum] = useState('')
  const [newName, setNewName] = useState('')
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) { router.push('/login'); return }
    loadClubs()
  }, [user])

  const showMsg = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3000) }

  const loadClubs = async () => {
    try {
      const { data } = await getClubList()
      const details = await Promise.all(
        (data.list || []).map((c: any) => getClubInfo(c.cid).then(r => r.data).catch(() => ({ ...c })))
      )
      setClubs(details)
      const jp: Record<number, number> = {}
      for (const c of details) {
        try { const r = await getClubJpfund(c.cid); jp[c.cid] = r.data.jpfund } catch {}
      }
      setJpFunds(jp)
    } catch {}
    finally { setLoading(false) }
  }

  const handleCashin = async () => {
    if (!selected) return
    try {
      await clubCashin(selected.cid, parseFloat(bankSum || '0'), parseFloat(fundSum || '0'), parseFloat(deposSum || '0'))
      showMsg('✅ Cash in successful')
      setBankSum(''); setFundSum(''); setDeposSum('')
      loadClubs()
    } catch (e: any) { showMsg(`❌ ${e.response?.data?.what}`) }
  }

  const handleRename = async () => {
    if (!selected || !newName) return
    try {
      await clubRename(selected.cid, newName)
      showMsg(`✅ Club renamed to ${newName}`)
      setNewName('')
      loadClubs()
    } catch (e: any) { showMsg(`❌ ${e.response?.data?.what}`) }
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-64 flex-1 p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-black text-white">Clubs</h1>
          <p className="text-gray-500 text-sm mt-1">Manage club bank, fund, deposit and jackpot</p>
        </div>

        {msg && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-3 rounded-xl bg-dark-700 border border-indigo-500/30 text-sm text-white">
            {msg}
          </motion.div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(2)].map((_, i) => <div key={i} className="shimmer rounded-2xl h-48" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Club cards */}
            <div className="lg:col-span-1 space-y-4">
              {clubs.map((club) => (
                <motion.div key={club.cid} whileHover={{ scale: 1.01 }}
                  onClick={() => setSelected(club)}
                  className={`glass rounded-2xl p-5 cursor-pointer transition-all ${selected?.cid === club.cid ? 'border-brand-500' : ''}`}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-white text-lg">{club.name}</h3>
                    <span className="text-xs text-gray-500 bg-dark-800 px-2 py-1 rounded-lg">CID: {club.cid}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'Bank', value: club.bank, color: '#10b981', icon: '🏦' },
                      { label: 'Fund', value: club.fund, color: '#f59e0b', icon: '💰' },
                      { label: 'Deposit', value: club.depos, color: '#6366f1', icon: '💳' },
                      { label: 'Jackpot', value: jpFunds[club.cid] || 0, color: '#ef4444', icon: '🎰' },
                    ].map(({ label, value, color, icon }) => (
                      <div key={label} className="bg-dark-800 rounded-xl p-3">
                        <p className="text-xs text-gray-500">{icon} {label}</p>
                        <p className="font-bold text-sm mt-1" style={{ color }}>
                          {(value || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-3 text-xs text-gray-500">
                    <span>Rate: {club.rate}%</span>
                    <span>MRTP: {club.mrtp || 'Default'}%</span>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Club actions */}
            <div className="lg:col-span-2 space-y-4">
              {selected ? (
                <>
                  {/* Cash in/out */}
                  <div className="glass rounded-2xl p-5">
                    <h2 className="font-bold text-white mb-4">💰 Cash In / Out — {selected.name}</h2>
                    <p className="text-xs text-gray-500 mb-4">Use negative values to withdraw. Requires master access.</p>
                    <div className="space-y-3">
                      {[
                        { label: 'Bank Amount', value: bankSum, setter: setBankSum, placeholder: 'e.g. 10000 or -5000' },
                        { label: 'Fund Amount', value: fundSum, setter: setFundSum, placeholder: 'e.g. 1000' },
                        { label: 'Deposit Amount', value: deposSum, setter: setDeposSum, placeholder: 'e.g. 500' },
                      ].map(({ label, value, setter, placeholder }) => (
                        <div key={label}>
                          <label className="text-xs text-gray-400 mb-1 block">{label}</label>
                          <input type="number" placeholder={placeholder} value={value}
                            onChange={(e) => setter(e.target.value)}
                            className="w-full bg-dark-800 border border-gray-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-500" />
                        </div>
                      ))}
                      <button onClick={handleCashin}
                        className="w-full py-2 bg-brand-600 hover:bg-brand-500 rounded-xl text-sm font-medium text-white transition-colors">
                        Apply Transaction
                      </button>
                    </div>
                  </div>

                  {/* Rename */}
                  <div className="glass rounded-2xl p-5">
                    <h2 className="font-bold text-white mb-4">✏️ Rename Club</h2>
                    <div className="flex gap-2">
                      <input type="text" placeholder="New club name" value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        className="flex-1 bg-dark-800 border border-gray-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-500" />
                      <button onClick={handleRename}
                        className="px-4 py-2 bg-brand-600 hover:bg-brand-500 rounded-xl text-sm font-medium text-white transition-colors">
                        Rename
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="glass rounded-2xl p-8 text-center text-gray-500">
                  <p className="text-4xl mb-3">👆</p>
                  <p>Select a club to manage</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
