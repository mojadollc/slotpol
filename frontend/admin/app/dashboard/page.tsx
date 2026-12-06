'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAdminStore } from '@/store/auth'
import Sidebar from '@/components/Sidebar'
import { getServInfo, getMemUsage, getDiskUsage, getGameList, getClubs } from '@/lib/api'
import { Cpu, HardDrive, MemoryStick, Gamepad2, Building2, Activity, Clock } from 'lucide-react'

interface ServInfo {
  buildvers: string; os: string; arch: string; cpubrand: string
  cpuphys: number; cpulogic: number; started: string; govers: string
}
interface MemInfo {
  heapalloc: number; heapsys: number; numgc: number; running: string
}
interface DiskInfo { size: number; used: number; free: number; usage: number }

function fmt(bytes: number) {
  if (bytes > 1e9) return (bytes / 1e9).toFixed(1) + ' GB'
  if (bytes > 1e6) return (bytes / 1e6).toFixed(1) + ' MB'
  return (bytes / 1e3).toFixed(1) + ' KB'
}

function StatCard({ title, value, sub, icon, color }: {
  title: string; value: string; sub?: string; icon: React.ReactNode; color: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="stat-card rounded-2xl p-5"
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2 rounded-xl ${color}`}>{icon}</div>
      </div>
      <div className="text-2xl font-bold text-white mb-1">{value}</div>
      <div className="text-sm text-gray-400">{title}</div>
      {sub && <div className="text-xs text-gray-600 mt-1">{sub}</div>}
    </motion.div>
  )
}

export default function Dashboard() {
  const { admin } = useAdminStore()
  const router = useRouter()
  const [serv, setServ] = useState<ServInfo | null>(null)
  const [mem, setMem] = useState<MemInfo | null>(null)
  const [disk, setDisk] = useState<DiskInfo | null>(null)
  const [gameCount, setGameCount] = useState(0)
  const [clubCount, setClubCount] = useState(0)

  useEffect(() => {
    if (!admin) { router.replace('/login'); return }
    Promise.all([
      getServInfo().then(r => setServ(r.data)),
      getMemUsage().then(r => setMem(r.data)),
      getDiskUsage().then(r => setDisk(r.data)),
      getGameList().then(r => setGameCount(r.data.list?.length || 0)),
      getClubs().then(r => setClubCount(r.data.list?.length || 0)),
    ]).catch(() => {})
  }, [admin, router])

  const diskPct = disk ? Math.round(disk.usage * 100) : 0
  const memPct = mem && mem.heapsys ? Math.round((mem.heapalloc / mem.heapsys) * 100) : 0

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-60 flex-1 p-6">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white">Dashboard</h1>
            <p className="text-gray-500 text-sm mt-1">Server overview & system health</p>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard
              title="Games Available"
              value={gameCount.toString()}
              sub="353 total"
              icon={<Gamepad2 size={18} className="text-indigo-400" />}
              color="bg-indigo-900/30"
            />
            <StatCard
              title="Active Clubs"
              value={clubCount.toString()}
              icon={<Building2 size={18} className="text-purple-400" />}
              color="bg-purple-900/30"
            />
            <StatCard
              title="Heap Memory"
              value={mem ? fmt(mem.heapalloc) : '—'}
              sub={`${memPct}% of ${mem ? fmt(mem.heapsys) : '—'}`}
              icon={<MemoryStick size={18} className="text-green-400" />}
              color="bg-green-900/30"
            />
            <StatCard
              title="Disk Used"
              value={disk ? fmt(disk.used) : '—'}
              sub={`${diskPct}% of ${disk ? fmt(disk.size) : '—'}`}
              icon={<HardDrive size={18} className="text-yellow-400" />}
              color="bg-yellow-900/30"
            />
          </div>

          {/* Server info + resource bars */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Server info */}
            <div className="stat-card rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Cpu size={18} className="text-indigo-400" />
                <h2 className="text-sm font-semibold text-white">Server Info</h2>
              </div>
              {serv ? (
                <div className="space-y-2 text-sm">
                  {[
                    ['Version', serv.buildvers],
                    ['OS', `${serv.os} / ${serv.arch}`],
                    ['Go', serv.govers],
                    ['CPU', serv.cpubrand],
                    ['Cores', `${serv.cpuphys} physical / ${serv.cpulogic} logical`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-gray-500">{k}</span>
                      <span className="text-gray-200 text-right max-w-[200px] truncate">{v}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-gray-600 text-sm">Loading...</div>
              )}
            </div>

            {/* Resource bars */}
            <div className="stat-card rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Activity size={18} className="text-indigo-400" />
                <h2 className="text-sm font-semibold text-white">Resources</h2>
              </div>
              <div className="space-y-4">
                {[
                  { label: 'Memory', pct: memPct, color: 'bg-green-500', detail: mem ? `${fmt(mem.heapalloc)} / ${fmt(mem.heapsys)}` : '' },
                  { label: 'Disk', pct: diskPct, color: diskPct > 80 ? 'bg-red-500' : 'bg-indigo-500', detail: disk ? `${fmt(disk.used)} / ${fmt(disk.size)}` : '' },
                ].map(({ label, pct, color, detail }) => (
                  <div key={label}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-gray-400">{label}</span>
                      <span className="text-gray-300">{detail} ({pct}%)</span>
                    </div>
                    <div className="h-2 bg-[#080810] rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                        className={`h-full rounded-full ${color}`}
                      />
                    </div>
                  </div>
                ))}

                {mem && (
                  <div className="pt-2 border-t border-indigo-900/20 flex items-center gap-2 text-xs text-gray-500">
                    <Clock size={12} />
                    <span>Uptime: {mem.running}</span>
                    <span className="ml-auto">GC runs: {mem.numgc}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  )
}
