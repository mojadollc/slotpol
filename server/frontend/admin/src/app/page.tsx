'use client'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import { getServInfo, getMemUsage, getDiskUsage, getClubList, getClubInfo } from '@/lib/api'
import { useAuthStore } from '@/store'

function StatCard({ icon, label, value, sub, color }: { icon: string; label: string; value: string; sub?: string; color: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-2xl">{icon}</span>
        <span className="text-xs px-2 py-1 rounded-full" style={{ background: `${color}22`, color }}>{label}</span>
      </div>
      <p className="text-2xl font-black text-white">{value}</p>
      {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
    </motion.div>
  )
}

function formatBytes(bytes: number) {
  if (bytes > 1e9) return `${(bytes / 1e9).toFixed(1)} GB`
  if (bytes > 1e6) return `${(bytes / 1e6).toFixed(1)} MB`
  return `${(bytes / 1e3).toFixed(1)} KB`
}

export default function Dashboard() {
  const router = useRouter()
  const { user } = useAuthStore()
  const [servInfo, setServInfo] = useState<any>(null)
  const [memInfo, setMemInfo] = useState<any>(null)
  const [diskInfo, setDiskInfo] = useState<any>(null)
  const [clubs, setClubs] = useState<any[]>([])
  const [clubDetails, setClubDetails] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) { router.push('/login'); return }
    loadAll()
    const interval = setInterval(loadAll, 10000)
    return () => clearInterval(interval)
  }, [user])

  const loadAll = async () => {
    try {
      const [srv, mem, disk, clubList] = await Promise.all([
        getServInfo(), getMemUsage(), getDiskUsage(), getClubList()
      ])
      setServInfo(srv.data)
      setMemInfo(mem.data)
      setDiskInfo(disk.data)
      setClubs(clubList.data.list || [])

      const details = await Promise.all(
        (clubList.data.list || []).map((c: any) => getClubInfo(c.cid).then(r => r.data).catch(() => null))
      )
      setClubDetails(details.filter(Boolean))
    } catch {}
    finally { setLoading(false) }
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-64 flex-1 p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-black text-white">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">System overview & real-time stats</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => <div key={i} className="shimmer rounded-2xl h-28" />)}
          </div>
        ) : (
          <>
            {/* Server stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <StatCard icon="🖥️" label="Version" value={servInfo?.buildvers || '-'} sub={`${servInfo?.os} ${servInfo?.arch}`} color="#6366f1" />
              <StatCard icon="⚡" label="CPU" value={`${servInfo?.cpulogic || 0} cores`} sub={servInfo?.cpubrand?.slice(0, 30)} color="#f59e0b" />
              <StatCard icon="🧠" label="Heap" value={formatBytes(memInfo?.heapalloc || 0)} sub={`Total: ${formatBytes(memInfo?.totalalloc || 0)}`} color="#10b981" />
              <StatCard icon="💾" label="Disk" value={formatBytes(diskInfo?.used || 0)} sub={`Free: ${formatBytes(diskInfo?.free || 0)}`} color="#ef4444" />
            </div>

            {/* Server info */}
            <div className="glass rounded-2xl p-6 mb-8">
              <h2 className="font-bold text-white mb-4 flex items-center gap-2">
                <span>🔧</span> Server Information
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Go Version', value: servInfo?.govers },
                  { label: 'Started', value: servInfo?.started ? new Date(servInfo.started).toLocaleString() : '-' },
                  { label: 'Running', value: memInfo?.running },
                  { label: 'Max Procs', value: servInfo?.maxprocs },
                  { label: 'GC Runs', value: memInfo?.numgc },
                  { label: 'In Docker', value: servInfo?.indocker ? 'Yes' : 'No' },
                  { label: 'Heap Sys', value: formatBytes(memInfo?.heapsys || 0) },
                  { label: 'Next GC', value: formatBytes(memInfo?.nextgc || 0) },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-dark-800 rounded-xl p-3">
                    <p className="text-xs text-gray-500">{label}</p>
                    <p className="text-sm font-semibold text-white mt-1">{value || '-'}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Club overview */}
            {clubDetails.length > 0 && (
              <div className="glass rounded-2xl p-6">
                <h2 className="font-bold text-white mb-4 flex items-center gap-2">
                  <span>🏦</span> Club Overview
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {clubDetails.map((club) => (
                    <div key={club.cid} className="bg-dark-800 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-bold text-white">{club.name}</h3>
                        <span className="text-xs text-gray-500">CID: {club.cid}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: 'Bank', value: club.bank?.toLocaleString(undefined, { maximumFractionDigits: 0 }), color: '#10b981' },
                          { label: 'Fund', value: club.fund?.toLocaleString(undefined, { maximumFractionDigits: 0 }), color: '#f59e0b' },
                          { label: 'Deposit', value: club.depos?.toLocaleString(undefined, { maximumFractionDigits: 0 }), color: '#6366f1' },
                        ].map(({ label, value, color }) => (
                          <div key={label} className="text-center">
                            <p className="text-xs text-gray-500">{label}</p>
                            <p className="font-bold text-sm" style={{ color }}>{value || '0'}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
