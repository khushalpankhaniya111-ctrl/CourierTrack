import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AlertBanner } from '../components/common/AlertBanner'
import { RoleBadge } from '../components/auth/RoleBadge'
import { useAuth } from '../context/useAuth'
import type { UserRole } from '../types/auth'

interface DemoCredential {
  role: UserRole
  name: string
  email: string
  password: string
}

const DEMO_ACCOUNTS: DemoCredential[] = [
  { role: 'admin', name: 'Aarav Mehta', email: 'admin@couriertrack.com', password: 'Password@123' },
  { role: 'rider', name: 'Vikram Rao', email: 'rider@couriertrack.com', password: 'Password@123' },
  {
    role: 'parcel_person',
    name: 'Priya Nair',
    email: 'parcel@couriertrack.com',
    password: 'Password@123',
  },
  {
    role: 'receiver',
    name: 'Neha Kapoor',
    email: 'receiver@couriertrack.com',
    password: 'Password@123',
  },
]

export function LoginPage() {
  const { isAuthenticated, isInitializing, login, logoutNotice, clearLogoutNotice } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isInitializing && isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    clearLogoutNotice()

    try {
      await login({ email, password })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Please check your credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  function fillDemoAccount(account: DemoCredential) {
    setEmail(account.email)
    setPassword(account.password)
    setError(null)
  }

  return (
    <div className="auth-layout">
      <div className="auth-card">
        <div className="auth-header">
          <span className="brand-mark large">CT</span>
          <h1>Sign in to CourierTrack</h1>
          <p className="muted-text">
            JWT Access &amp; Refresh authentication. Signing in here logs out any parallel tab.
          </p>
        </div>

        {logoutNotice && (
          <AlertBanner variant="warning" message={logoutNotice} onDismiss={clearLogoutNotice} />
        )}
        {error && <AlertBanner variant="error" message={error} onDismiss={() => setError(null)} />}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              placeholder="name@couriertrack.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <button type="submit" className="btn primary full-width" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="demo-section">
          <span className="demo-title">Quick-fill demo roles (Password: Password@123)</span>
          <div className="demo-grid">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.role}
                type="button"
                className="demo-btn"
                onClick={() => fillDemoAccount(account)}
              >
                <RoleBadge role={account.role} size="sm" />
                <span className="demo-name">{account.name}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="auth-footer">
          Don&apos;t have an account? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  )
}
