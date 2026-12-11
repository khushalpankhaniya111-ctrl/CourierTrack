import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { RoleBadge } from '../auth/RoleBadge'

export function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="navbar-left">
          <NavLink to="/dashboard" className="brand-link">
            <span className="brand-mark">CT</span>
            <span className="brand-name">CourierTrack</span>
          </NavLink>

          <nav className="nav-links" aria-label="Main navigation">
            <NavLink
              to="/dashboard"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Dashboard
            </NavLink>
            <NavLink
              to="/profile"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Profile &amp; Token
            </NavLink>
            {user?.role === 'admin' && (
              <NavLink
                to="/admin/users"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Manage Users
              </NavLink>
            )}
          </nav>
        </div>

        {user && (
          <div className="navbar-user">
            <div className="user-identity">
              <span className="user-name">{user.full_name}</span>
              <RoleBadge role={user.role} size="sm" />
            </div>
            <button type="button" className="btn btn-sm" onClick={() => void handleLogout()}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
