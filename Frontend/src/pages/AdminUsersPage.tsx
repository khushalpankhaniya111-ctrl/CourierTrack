import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { RoleBadge } from '../components/auth/RoleBadge'
import { AlertBanner } from '../components/common/AlertBanner'
import { useAuth } from '../context/useAuth'
import { authService } from '../services/authService'
import { ROLE_LABELS, USER_ROLES, type AuthUser, type UserRole } from '../types/auth'
import { formatTimestamp } from '../utils/jwt'

const EMPTY_FORM = {
  full_name: '',
  email: '',
  phone: '',
  password: '',
  role: 'rider' as UserRole,
}

export function AdminUsersPage() {
  const { user: currentUser } = useAuth()

  const [users, setUsers] = useState<AuthUser[]>([])
  const [loading, setLoading] = useState(true)
  const [busyUserId, setBusyUserId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [creating, setCreating] = useState(false)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setUsers(await authService.getUsers())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadUsers()
  }, [loadUsers])

  async function handleRoleChange(target: AuthUser, role: UserRole) {
    if (role === target.role) return
    setBusyUserId(target.id)
    setError(null)
    setSuccess(null)
    try {
      const updated = await authService.updateUserRole(target.id, role)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      setSuccess(
        `${updated.full_name} is now ${ROLE_LABELS[updated.role]}. They will need to sign in again.`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update role.')
    } finally {
      setBusyUserId(null)
    }
  }

  async function handleDelete(target: AuthUser) {
    if (!window.confirm(`Delete ${target.full_name} (${target.email})? This cannot be undone.`)) {
      return
    }
    setBusyUserId(target.id)
    setError(null)
    setSuccess(null)
    try {
      const res = await authService.deleteUser(target.id)
      setUsers((prev) => prev.filter((u) => u.id !== target.id))
      setSuccess(res.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user.')
    } finally {
      setBusyUserId(null)
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setCreating(true)
    setError(null)
    setSuccess(null)
    try {
      const created = await authService.createUser({
        full_name: form.full_name,
        email: form.email,
        password: form.password,
        role: form.role,
        phone: form.phone.trim() || undefined,
      })
      setUsers((prev) => [created, ...prev])
      setSuccess(`Created ${created.full_name} as ${ROLE_LABELS[created.role]}.`)
      setForm(EMPTY_FORM)
      setShowCreate(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create user.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="page-stack">
      <section className="card">
        <div className="card-header">
          <div>
            <h2>Manage Users</h2>
            <p className="muted-text">
              View all registered users, assign roles, create staff accounts, or remove users.
            </p>
          </div>
          <div className="action-row">
            <button type="button" className="btn" onClick={() => void loadUsers()} disabled={loading}>
              {loading ? 'Loading...' : 'Refresh'}
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => setShowCreate((v) => !v)}
            >
              {showCreate ? 'Cancel' : '+ Create User'}
            </button>
          </div>
        </div>

        {error && <AlertBanner variant="error" message={error} onDismiss={() => setError(null)} />}
        {success && (
          <AlertBanner variant="success" message={success} onDismiss={() => setSuccess(null)} />
        )}

        {showCreate && (
          <form className="auth-form admin-create-form" onSubmit={handleCreate}>
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="new-name">Full Name</label>
                <input
                  id="new-name"
                  type="text"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  minLength={2}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="new-email">Email Address</label>
                <input
                  id="new-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="new-phone">Phone (optional)</label>
                <input
                  id="new-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="new-password">Temporary Password</label>
                <input
                  id="new-password"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  minLength={6}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="new-role">Role</label>
              <select
                id="new-role"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
              >
                {USER_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn primary" disabled={creating}>
              {creating ? 'Creating...' : 'Create User'}
            </button>
          </form>
        )}

        {loading && users.length === 0 ? (
          <p className="empty-state">Loading users...</p>
        ) : users.length === 0 ? (
          <p className="empty-state">No users found.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Last Login</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((entry) => {
                  const isSelf = entry.id === currentUser?.id
                  const busy = busyUserId === entry.id
                  return (
                    <tr key={entry.id}>
                      <td className="mono">#{entry.id}</td>
                      <td>
                        <strong>{entry.full_name}</strong>
                        {isSelf && <span className="muted-text"> (you)</span>}
                      </td>
                      <td>{entry.email}</td>
                      <td>{entry.phone || '—'}</td>
                      <td>
                        {isSelf ? (
                          <RoleBadge role={entry.role} size="sm" />
                        ) : (
                          <select
                            className="role-select"
                            value={entry.role}
                            disabled={busy}
                            onChange={(e) =>
                              void handleRoleChange(entry, e.target.value as UserRole)
                            }
                          >
                            {USER_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABELS[r]}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td>{formatTimestamp(entry.last_login_at)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm danger"
                          disabled={isSelf || busy}
                          title={isSelf ? 'You cannot delete your own account' : 'Delete user'}
                          onClick={() => void handleDelete(entry)}
                        >
                          {busy ? '...' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
