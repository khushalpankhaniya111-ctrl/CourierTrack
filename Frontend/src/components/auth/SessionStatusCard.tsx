import { useEffect, useState } from 'react'
import { useAuth } from '../../context/useAuth'
import { formatDuration, getTokenRemainingSeconds } from '../../utils/jwt'
import { AlertBanner } from '../common/AlertBanner'

export function SessionStatusCard() {
  const {
    accessToken,
    refreshToken,
    sessionId,
    verificationSource,
    refreshAccessTokenNow,
    verifyWithServer,
  } = useAuth()

  const [accessTtl, setAccessTtl] = useState(() => getTokenRemainingSeconds(accessToken))
  const [refreshTtl, setRefreshTtl] = useState(() => getTokenRemainingSeconds(refreshToken))
  const [busyAction, setBusyAction] = useState<'refresh' | 'verify' | null>(null)
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'error'
    message: string
  } | null>(null)

  useEffect(() => {
    const updateTimers = () => {
      setAccessTtl(getTokenRemainingSeconds(accessToken))
      setRefreshTtl(getTokenRemainingSeconds(refreshToken))
    }

    updateTimers()
    const interval = window.setInterval(updateTimers, 1000)
    return () => window.clearInterval(interval)
  }, [accessToken, refreshToken])

  const verificationLabel: Record<typeof verificationSource, string> = {
    'local-jwt': 'Verified locally from Client JWT Store (0 API calls)',
    refreshed: 'Auto-refreshed via Refresh Token',
    'server-verified': 'Verified via Backend JWT Auth',
    none: 'Not verified',
  }

  async function handleRefreshToken() {
    setBusyAction('refresh')
    setFeedback(null)
    try {
      const ok = await refreshAccessTokenNow()
      if (ok) {
        setFeedback({
          variant: 'success',
          message: 'Access & Refresh tokens rotated successfully via POST /auth/refresh.',
        })
      }
    } catch (err) {
      setFeedback({
        variant: 'error',
        message: err instanceof Error ? err.message : 'Failed to refresh token.',
      })
    } finally {
      setBusyAction(null)
    }
  }

  async function handleServerVerify() {
    setBusyAction('verify')
    setFeedback(null)
    try {
      const verifiedUser = await verifyWithServer()
      setFeedback({
        variant: 'success',
        message: `Backend verified JWT signature & active session for ${verifiedUser.full_name}.`,
      })
    } catch (err) {
      setFeedback({
        variant: 'error',
        message: err instanceof Error ? err.message : 'Server verification failed.',
      })
    } finally {
      setBusyAction(null)
    }
  }

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2>JWT Client Store &amp; Token Security</h2>
          <p className="muted-text">
            Auth state is hydrated from client-stored JWT claims without redundant API calls.
          </p>
        </div>
        <span className="status-pill status-ok">Single-Tab Guard Active</span>
      </div>

      {feedback && (
        <AlertBanner
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="metrics-grid">
        <div className="metric-box">
          <span className="metric-label">Verification Mode</span>
          <strong className="metric-value">{verificationLabel[verificationSource]}</strong>
        </div>
        <div className="metric-box">
          <span className="metric-label">Access Token Expires In</span>
          <strong className="metric-value mono">{formatDuration(accessTtl)}</strong>
        </div>
        <div className="metric-box">
          <span className="metric-label">Refresh Token Expires In</span>
          <strong className="metric-value mono">{formatDuration(refreshTtl)}</strong>
        </div>
        <div className="metric-box">
          <span className="metric-label">Active Session ID</span>
          <strong className="metric-value mono">
            {sessionId ? `${sessionId.slice(0, 12)}...` : 'N/A'}
          </strong>
        </div>
      </div>

      <div className="action-row">
        <button
          type="button"
          className="btn primary"
          onClick={() => void handleRefreshToken()}
          disabled={busyAction !== null}
        >
          {busyAction === 'refresh' ? 'Rotating Tokens...' : 'Rotate via Refresh Token'}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => void handleServerVerify()}
          disabled={busyAction !== null}
        >
          {busyAction === 'verify' ? 'Verifying...' : 'Verify with Backend (/auth/me)'}
        </button>
      </div>
    </section>
  )
}
