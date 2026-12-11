import { Link } from 'react-router-dom'
import { RoleBadge } from '../components/auth/RoleBadge'
import { SessionStatusCard } from '../components/auth/SessionStatusCard'
import { useAuth } from '../context/useAuth'
import { ROLE_DESCRIPTIONS, ROLE_LABELS, type UserRole } from '../types/auth'
import { formatTimestamp } from '../utils/jwt'

const ROLE_WORKSPACE_CARDS: Record<
  UserRole,
  Array<{ title: string; summary: string; tag: string }>
> = {
  admin: [
    {
      title: 'Role & Access Control',
      summary: 'Oversee Admin, Rider, Parcel Person, and Receiver accounts from PostgreSQL.',
      tag: 'Admin Privilege',
    },
    {
      title: 'Session Security',
      summary: 'Single-tab active JWT session tracking with refresh token rotation enabled.',
      tag: 'JWT Guard',
    },
    {
      title: 'Operations Oversight',
      summary: 'Audit login timestamps, hub activity, and rider assignments across regions.',
      tag: 'System View',
    },
  ],
  rider: [
    {
      title: 'Assigned Pickups & Drops',
      summary: 'View active delivery stops assigned to your rider profile for the current shift.',
      tag: 'On Duty',
    },
    {
      title: 'Route & Proof of Delivery',
      summary: 'Update delivery milestones and capture handover verification on arrival.',
      tag: 'Field App',
    },
    {
      title: 'Shift Summary',
      summary: 'Keep your rider session active on one device/tab at a time for secure tracking.',
      tag: 'Single Session',
    },
  ],
  parcel_person: [
    {
      title: 'Parcel Intake & Booking',
      summary: 'Register incoming shipments, verify parcel weight, and generate tracking codes.',
      tag: 'Hub Desk',
    },
    {
      title: 'Sorting & Rider Dispatch',
      summary: 'Assign verified parcels to available riders based on delivery zone.',
      tag: 'Dispatch',
    },
    {
      title: 'Manifest Handover',
      summary: 'Track hub-to-rider handover logs tied directly to your authenticated identity.',
      tag: 'Verified Staff',
    },
  ],
  receiver: [
    {
      title: 'Incoming Shipments',
      summary: 'Monitor packages headed to your address with real-time delivery status updates.',
      tag: 'Receiver Portal',
    },
    {
      title: 'Delivery Verification',
      summary: 'Confirm parcel receipt safely when your assigned rider arrives.',
      tag: 'Verified Handover',
    },
    {
      title: 'Account Activity',
      summary: 'Your last login timestamp is tracked in PostgreSQL for account security.',
      tag: 'Protected',
    },
  ],
}

export function DashboardPage() {
  const { user } = useAuth()

  if (!user) return null

  const workspaceCards = ROLE_WORKSPACE_CARDS[user.role]

  return (
    <div className="page-stack">
      <section className="hero-card">
        <div className="hero-top">
          <div>
            <p className="hero-eyebrow">Authenticated Workspace</p>
            <h1 className="hero-title">
              Welcome, <span className="accent-text">{user.full_name}</span>
            </h1>
            <p className="hero-subtitle">{ROLE_DESCRIPTIONS[user.role]}</p>
          </div>
          <RoleBadge role={user.role} size="lg" />
        </div>

        <div className="identity-strip">
          <div className="identity-item">
            <span className="identity-label">Signed-in Person</span>
            <strong>{user.full_name}</strong>
          </div>
          <div className="identity-item">
            <span className="identity-label">Assigned Role</span>
            <strong>{ROLE_LABELS[user.role]}</strong>
          </div>
          <div className="identity-item">
            <span className="identity-label">Email</span>
            <strong>{user.email}</strong>
          </div>
          <div className="identity-item">
            <span className="identity-label">Last Login Timestamp</span>
            <strong>{formatTimestamp(user.last_login_at)}</strong>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2>{ROLE_LABELS[user.role]} Workspace</h2>
            <p className="muted-text">Role-scoped modules available for {user.full_name}</p>
          </div>
        </div>

        <div className="workspace-grid">
          {workspaceCards.map((item) => (
            <article key={item.title} className="workspace-tile">
              <span className="tile-tag">{item.tag}</span>
              <h3>{item.title}</h3>
              <p>{item.summary}</p>
            </article>
          ))}
        </div>
      </section>

      {user.role === 'admin' && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2>User Management (Admin Only)</h2>
              <p className="muted-text">
                View all users, assign roles, create staff accounts, and delete users.
              </p>
            </div>
            <Link to="/admin/users" className="btn primary">
              Manage Users
            </Link>
          </div>
        </section>
      )}

      <SessionStatusCard />
    </div>
  )
}
