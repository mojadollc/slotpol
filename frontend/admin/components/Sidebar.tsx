'use client'
import { useRouter, usePathname } from 'next/navigation'
import { useAdminStore } from '@/store/auth'
import { LayoutDashboard, Users, Building2, Gamepad2, LogOut, ShieldCheck } from 'lucide-react'

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/users',     label: 'Users',     icon: Users },
  { href: '/clubs',     label: 'Clubs',     icon: Building2 },
  { href: '/games',     label: 'Games',     icon: Gamepad2 },
]

export default function Sidebar() {
  const router = useRouter()
  const pathname = usePathname()
  const { admin, logout } = useAdminStore()

  const handleLogout = () => { logout(); router.push('/login') }

  return (
    <aside style={{
      width: 240,
      minHeight: '100vh',
      background: 'rgba(5,5,15,0.97)',
      borderRight: '1px solid rgba(99,102,241,0.12)',
      display: 'flex',
      flexDirection: 'column',
      position: 'fixed',
      left: 0, top: 0,
      zIndex: 40,
      backdropFilter: 'blur(24px)',
    }}>
      {/* Logo */}
      <div style={{
        padding: '1.25rem',
        borderBottom: '1px solid rgba(99,102,241,0.1)',
        display: 'flex', alignItems: 'center', gap: '0.75rem',
      }}>
        <div style={{
          width: 36, height: 36,
          background: 'rgba(99,102,241,0.18)',
          border: '1px solid rgba(99,102,241,0.35)',
          borderRadius: '0.75rem',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <ShieldCheck size={18} style={{ color: '#818cf8' }} />
        </div>
        <div style={{ overflow: 'hidden' }}>
          <div style={{ fontSize: '0.875rem', fontWeight: 700, color: 'white' }}>BeeGoo Admin</div>
          <div style={{
            fontSize: '0.7rem', color: 'rgba(255,255,255,0.35)',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {admin?.email}
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '0.75rem' }}>
        {NAV.map(({ href, label, icon: Icon }) => {
          const isActive = pathname.startsWith(href)
          return (
            <button
              key={href}
              onClick={() => router.push(href)}
              style={{
                width: '100%',
                display: 'flex', alignItems: 'center', gap: '0.75rem',
                padding: '0.625rem 0.875rem',
                borderRadius: '0.75rem',
                marginBottom: '0.25rem',
                fontSize: '0.875rem',
                fontWeight: isActive ? 600 : 400,
                cursor: 'pointer',
                border: 'none',
                borderLeft: `2px solid ${isActive ? '#6366f1' : 'transparent'}`,
                background: isActive ? 'rgba(99,102,241,0.14)' : 'transparent',
                color: isActive ? 'white' : 'rgba(255,255,255,0.45)',
                transition: 'all 0.15s ease',
                textAlign: 'left',
              }}
              onMouseEnter={e => {
                if (!isActive) {
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(99,102,241,0.08)'
                  ;(e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.75)'
                }
              }}
              onMouseLeave={e => {
                if (!isActive) {
                  (e.currentTarget as HTMLButtonElement).style.background = 'transparent'
                  ;(e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.45)'
                }
              }}
            >
              <Icon size={17} />
              {label}
            </button>
          )
        })}
      </nav>

      {/* Logout */}
      <div style={{ padding: '0.75rem', borderTop: '1px solid rgba(99,102,241,0.1)' }}>
        <button
          onClick={handleLogout}
          style={{
            width: '100%',
            display: 'flex', alignItems: 'center', gap: '0.75rem',
            padding: '0.625rem 0.875rem',
            borderRadius: '0.75rem',
            fontSize: '0.875rem',
            cursor: 'pointer',
            border: 'none',
            background: 'transparent',
            color: 'rgba(248,113,113,0.7)',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.08)'
            ;(e.currentTarget as HTMLButtonElement).style.color = '#fca5a5'
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.background = 'transparent'
            ;(e.currentTarget as HTMLButtonElement).style.color = 'rgba(248,113,113,0.7)'
          }}
        >
          <LogOut size={17} />
          Sign Out
        </button>
      </div>
    </aside>
  )
}
