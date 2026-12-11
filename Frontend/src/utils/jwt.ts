import { USER_ROLES, type AccessTokenPayload, type AuthUser, type UserRole } from '../types/auth'

function decodeBase64Url(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function decodeJwt<T>(token: string | null): T | null {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 3) return null

  try {
    const json = decodeBase64Url(parts[1])
    return JSON.parse(json) as T
  } catch {
    return null
  }
}

export function getTokenRemainingSeconds(token: string | null): number {
  const payload = decodeJwt<{ exp?: number }>(token)
  if (!payload || typeof payload.exp !== 'number') return 0
  return Math.max(0, Math.floor(payload.exp - Date.now() / 1000))
}

export function isTokenValid(token: string | null, bufferSeconds = 15): boolean {
  const payload = decodeJwt<{ exp?: number }>(token)
  if (!payload || typeof payload.exp !== 'number') return false
  const nowSeconds = Math.floor(Date.now() / 1000)
  return payload.exp > nowSeconds + bufferSeconds
}

export function extractUserFromAccessToken(
  token: string | null,
): { user: AuthUser; sessionId: string; exp: number; iat: number } | null {
  const payload = decodeJwt<AccessTokenPayload>(token)
  if (!payload || payload.type !== 'access') return null
  if (!payload.sub || !payload.name || !payload.email || !payload.sid) return null
  if (!USER_ROLES.includes(payload.role as UserRole)) return null

  const numericId = Number(payload.sub)
  if (!Number.isFinite(numericId)) return null

  return {
    user: {
      id: numericId,
      full_name: payload.name,
      email: payload.email,
      phone: payload.phone ?? null,
      role: payload.role,
      last_login_at: payload.last_login_at ?? null,
    },
    sessionId: payload.sid,
    exp: payload.exp,
    iat: payload.iat,
  }
}

export function formatTimestamp(isoString: string | null | undefined): string {
  if (!isoString) return 'First login'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(date)
}

export function formatDuration(seconds: number): string {
  if (seconds <= 0) return 'Expired'
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60

  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${mins}m`
  if (mins > 0) return `${mins}m ${secs}s`
  return `${secs}s`
}
