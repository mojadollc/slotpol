'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { Eye, EyeOff, Loader2 } from 'lucide-react'

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login, register } = useAuthStore()
  const router = useRouter()

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'login') {
        await login(email, password)
      } else {
        await register(email, password, name)
      }
      router.push('/lobby')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { what?: string } } })?.response?.data?.what
      setError(msg || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1rem',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Background orbs */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', width: 700, height: 700, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(124,58,237,0.13) 0%, transparent 70%)',
          top: '-20%', left: '-15%',
        }} />
        <div style={{
          position: 'absolute', width: 500, height: 500, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(245,197,24,0.08) 0%, transparent 70%)',
          bottom: '-15%', right: '-10%',
        }} />
      </div>

      <div style={{ width: '100%', maxWidth: 420, position: 'relative', zIndex: 10 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ fontSize: '4rem', marginBottom: '0.5rem', display: 'block' }}>🎰</div>
          <h1 className="gold-text" style={{
            fontSize: '3rem', fontWeight: 900, letterSpacing: '0.12em',
            marginBottom: '0.25rem', lineHeight: 1,
          }}>
            BEEGOO
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.8rem', marginTop: '0.4rem' }}>
            353 Premium Casino Games
          </p>
        </div>

        {/* Card */}
        <div className="glass" style={{
          borderRadius: '1.5rem',
          padding: '2rem',
          boxShadow: '0 0 0 1px rgba(124,58,237,0.15), 0 24px 64px rgba(0,0,0,0.6)',
        }}>
          {/* Tab switcher */}
          <div style={{
            display: 'flex',
            background: 'rgba(0,0,0,0.35)',
            borderRadius: '0.875rem',
            padding: '0.25rem',
            marginBottom: '1.75rem',
            border: '1px solid rgba(255,255,255,0.05)',
          }}>
            {(['login', 'register'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => { setMode(tab); setError('') }}
                style={{
                  flex: 1,
                  padding: '0.625rem',
                  borderRadius: '0.625rem',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  background: mode === tab
                    ? 'linear-gradient(135deg, #7c3aed, #6d28d9)'
                    : 'transparent',
                  color: mode === tab ? 'white' : 'rgba(255,255,255,0.38)',
                  boxShadow: mode === tab ? '0 4px 16px rgba(124,58,237,0.35)' : 'none',
                }}
              >
                {tab === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          <form onSubmit={submit}>
            {/* Name field (register only) */}
            {mode === 'register' && (
              <div style={{ marginBottom: '0.875rem' }}>
                <input
                  type="text"
                  placeholder="Display Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-casino"
                  style={{
                    width: '100%', borderRadius: '0.875rem',
                    padding: '0.875rem 1rem', fontSize: '0.875rem',
                  }}
                />
              </div>
            )}

            {/* Email */}
            <div style={{ marginBottom: '0.875rem' }}>
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="input-casino"
                style={{
                  width: '100%', borderRadius: '0.875rem',
                  padding: '0.875rem 1rem', fontSize: '0.875rem',
                }}
              />
            </div>

            {/* Password */}
            <div style={{ marginBottom: '1rem', position: 'relative' }}>
              <input
                type={showPass ? 'text' : 'password'}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="input-casino"
                style={{
                  width: '100%', borderRadius: '0.875rem',
                  padding: '0.875rem 3rem 0.875rem 1rem', fontSize: '0.875rem',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                style={{
                  position: 'absolute', right: '1rem', top: '50%',
                  transform: 'translateY(-50%)', background: 'none', border: 'none',
                  cursor: 'pointer', color: 'rgba(255,255,255,0.35)', padding: 0,
                }}
              >
                {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>

            {/* Error */}
            {error && (
              <div style={{
                background: 'rgba(239,68,68,0.1)',
                border: '1px solid rgba(239,68,68,0.3)',
                borderRadius: '0.75rem',
                padding: '0.625rem 1rem',
                marginBottom: '1rem',
                color: '#fca5a5',
                fontSize: '0.8rem',
                textAlign: 'center',
              }}>
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn-gold"
              style={{
                width: '100%', padding: '1rem',
                borderRadius: '0.875rem', fontSize: '1rem',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
              }}
            >
              {loading
                ? <Loader2 size={20} className="animate-spin" />
                : <span>{mode === 'login' ? '🎲 Play Now' : '🚀 Create Account'}</span>
              }
            </button>
          </form>

          <p style={{
            textAlign: 'center', fontSize: '0.7rem',
            color: 'rgba(255,255,255,0.2)', marginTop: '1.25rem',
          }}>
            By playing you agree to our terms of service
          </p>
        </div>
      </div>
    </div>
  )
}
