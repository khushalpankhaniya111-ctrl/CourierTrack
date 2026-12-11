import { ROLE_LABELS, type UserRole } from '../../types/auth'

interface RoleBadgeProps {
  role: UserRole
  size?: 'sm' | 'md' | 'lg'
}

export function RoleBadge({ role, size = 'md' }: RoleBadgeProps) {
  return <span className={`role-badge role-${role} role-badge-${size}`}>{ROLE_LABELS[role]}</span>
}
