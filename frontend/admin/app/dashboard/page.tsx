'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAdminStore } from '@/store/auth'
import Sidebar from '@/components/Sidebar'
import { getServInfo, getMemUsage, getDiskUsage, getGameList, getClubs } from '@/lib/api'
import { Cpu, HardDrive, MemoryStick, Gamepad2, Building2, Activity, Clock } from 'lucide-react'

interface ServInfo { buildvers: string; os: string; arch: string; cpubrand: string; cpuphys: number; cpulogic: number; started: string; govers: string }
interface MemInfo { heapalloc: number; heapsys: number; numgc: number; running: string }
interface DiskInfo { size: number; used: number; free: number; usage: number }

function fmt(bytes: number) {
  if (bytes > 1e9) return (bytes / 1e9).toFixed(1) + ' GB'
  if (bytes > 1e6) return (bytes / 1e6).toFixed(1) + ' MB'
  return (bytes / 1e3).toFixed(1) + ' KB'
}

const cardBase = {
  background: 'rgba(10,10,24,0.85)',
  border: '1px solid rgba(99,102,241,0.12)',
  borderRadius: '1rem',
  backdropFilter: 'blur(16px)',
} as const

export default function Dashboard() {
  const { admin } = useAdminStore()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [serv, setServ] = useState<ServInfo | null>(null)
  const [mem, setMem] = useState<MemInfo | null>(null)
  const [disk, setDisk] = useState<DiskInfo | null>(null)
  const [gameCount, setGameCount] = useState(0)
  const [clubCount, setClubCount] = useState(0)

  useEffect(() => { setMounted(true) }, [])

  useEffect(() => {
    if (!mounted) return
    if (!admin) { router.replace('/login'); return }
    Promise.all([
      getServInfo().then(r => setServ(r.data)).catch(() => {}),
      getMemUsage().then(r => setMem(r.data)).catch(() => {}),
      getDiskUsage().then(r => setDisk(r.data)).catch(() => {}),
      getGameList().then(r => setGameCount(r.data.list?.length || 0)).catch(() => {}),
      getClubs().then(r => setClubCount(r.data.list?.length || 0)).catch(() => {}),
    ])
  }, [mounted, admin, router])

  const diskPct = disk ? Math.round(disk.usage * 100) : 0
  const memPct = mem && mem.heapsys ? Math.round((mem.heapalloc / mem.heapsys) * 100) : 0

  const stats = [
    { title: 'Games Available', value: gameCount.toString(), sub: '353 total', icon: <Gamepad2 size={18} style={{ color: '#818cf8' }} />, iconBg: 'rgba(99,102,241,0.15)' },
    { title: 'Active Clubs', value: clubCount.toString(), sub: undefined, icon: <Building2 size={18} style={{ color: '#c084fc' }} />, iconBg: 'rgba(168,85,247,0.15)' },
    { title: 'Heap Memory', value: mem ? fmt(mem.heapalloc) : '—', sub: `${memPct}% of ${mem ? fmt(mem.heapsys) : '—'}`, icon: <MemoryStick size={18} style={{ color: '#4ade80' }} />, iconBg: 'rgba(34,197,94,0.15)' },
    { title: 'Disk Used', value: disk ? fmt(disk.used) : '—', sub: `${diskPct}% of ${disk ? fmt(disk.size) : '—'}`, icon: <HardDrive size={18} style={{ color: '#fbbf24' }} />, iconBg: 'rgba(245,158,11,0.15)' },
  ]

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ marginLeft: 240, flex: 1, padding: '1.75rem' }}>
        {/* Header */}
        <div style={{ marginBottom: '1.75rem' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'white', marginBottom: '0.25rem' }}>Dashboard</h1>
          <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.85rem' }}>Server overview & system health</p>
        </div>

        {/* Stats grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          {stats.map(({ title, value, sub, icon, iconBg }) => (
            <div key={title} className="stat-card" style={{ ...cardBase, padding: '1.25rem' }}>
              <div style={{
                width: 38, height: 38, borderRadius: '0.75rem',
                background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: '0.875rem',
              }}>
                {icon}
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'white', marginBottom: '0.25rem' }}>{value}</div>
              <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.45)' }}>{title}</div>
              {sub && <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.25)', marginTop: '0.25rem' }}>{sub}</div>}
            </div>
          ))}
        </div>

        {/* Server info + resources */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1rem' }}>
          {/* Server info */}
          <div className="stat-card" style={{ ...cardBase, padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <Cpu size={17} style={{ color: '#818cf8' }} />
              <h2 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'white' }}>Server Info</h2>
            </div>
            {serv ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                {[
                  ['Version', serv.buildvers],
                  ['OS', `${serv.os} / ${serv.arch}`],
                  ['Go', serv.govers],
                  ['CPU', serv.cpubrand],
                  ['Cores', `${serv.cpuphys} physical / ${serv.cpulogic} logical`],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                    <span style={{ color: 'rgba(255,255,255,0.38)' }}>{k}</span>
                    <span style={{ color: 'rgba(255,255,255,0.75)', textAlign: 'right', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: 'rgba(255,255,255,0.25)', fontSize: '0.85rem' }}>Loading...</div>
            )}
          </div>

          {/* Resources */}
          <div className="stat-card" style={{ ...cardBase, padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <Activity size={17} style={{ color: '#818cf8' }} />
              <h2 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'white' }}>Resources</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {[
                { label: 'Memory', pct: memPct, color: '#4ade80', detail: mem ? `${fmt(mem.heapalloc)} / ${fmt(mem.heapsys)}` : '' },
                { label: 'Disk', pct: diskPct, color: diskPct > 80 ? '#f87171' : '#818cf8', detail: disk ? `${fmt(disk.used)} / ${fmt(disk.size)}` : '' },
              ].map(({ label, pct, color, detail }) => (
                <div key={label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'rgba(255,255,255,0.45)' }}>{label}</span>
                    <span style={{ color: 'rgba(255,255,255,0.65)' }}>{detail} ({pct}%)</span>
                  </div>
                  <div style={{ height: 7, background: 'rgba(5,5,15,0.9)', borderRadius: 999, overflow: 'hidden' }}>
                    <div style={{
                      height: '100%', borderRadius: 999,
                      width: `${pct}%`, background: color,
                      transition: 'width 0.8s ease',
                    }} />
                  </div>
                </div>
              ))}
              {mem && (
                <div style={{
                  paddingTop: '0.75rem',
                  borderTop: '1px solid rgba(99,102,241,0.1)',
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  fontSize: '0.72rem', color: 'rgba(255,255,255,0.3)',
                }}>
                  <Clock size={12} />
                  <span>Uptime: {mem.running}</span>
                  <span style={{ marginLeft: 'auto' }}>GC: {mem.numgc}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
