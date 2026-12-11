import { RoleBadge } from '../components/auth/RoleBadge'
import { useAuth } from '../context/useAuth'
import { ROLE_LABELS, type AccessTokenPayload } from '../types/auth'
import { decodeJwt, formatTimestamp } from '../utils/jwt'

export function ProfilePage() {
  const { user, accessToken, sessionId } = useAuth()
  if (!user) return null

  const decodedPayload = decodeJwt<AccessTokenPayload>(accessToken)

  return (
    <div className="page-stack">
      <section className="card">
        <div className="card-header">
          <div>
            <h2>User Profile</h2>
            <p className="muted-text">
              Loaded directly from your client-stored JWT access token (0 API calls).
            </p>
          </div>
          <RoleBadge role={user.role} size="md" />
        </div>

        <dl className="profile-list">
          <div className="profile-row">
            <dt>Full Name</dt>
            <dd>{user.full_name}</dd>
          </div>
          <div className="profile-row">
            <dt>Role</dt>
            <dd>{ROLE_LABELS[user.role]}</dd>
          </div>
          <div className="profile-row">
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div className="profile-row">
            <dt>Phone</dt>
            <dd>{user.phone || 'Not provided'}</dd>
          </div>
          <div className="profile-row">
            <dt>Last Login Timestamp</dt>
            <dd>{formatTimestamp(user.last_login_at)}</dd>
          </div>
          <div className="profile-row">
            <dt>Active Session ID</dt>
            <dd className="mono">{sessionId || 'N/A'}</dd>
          </div>
        </dl>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Decoded Access Token Claims</h2>
            <p className="muted-text">
              Signed by FastAPI with HS256 using <code>JWT_SECRET_KEY</code> from{' '}
              <code>Backend/.env</code>.
            </p>
          </div>
        </div>

        <pre className="json-preview">{JSON.stringify(decodedPayload, null, 2)}</pre>
      </section>
    </div>
  )
}
