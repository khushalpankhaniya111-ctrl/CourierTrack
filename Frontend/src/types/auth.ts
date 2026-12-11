export type UserRole = 'admin' | 'rider' | 'parcel_person' | 'receiver'

export const USER_ROLES: readonly UserRole[] = [
  'admin',
  'rider',
  'parcel_person',
  'receiver',
] as const

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  rider: 'Rider',
  parcel_person: 'Parcel Person',
  receiver: 'Receiver',
}

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  admin: 'Manage users, roles, operations, and monitor all platform activity.',
  rider: 'Pick up assigned parcels, follow delivery routes, and confirm drop-offs.',
  parcel_person: 'Book new parcels, scan shipments at hubs, and coordinate dispatch.',
  receiver: 'Track incoming deliveries, verify OTP/handover, and review order history.',
}

export interface AuthUser {
  id: number
  full_name: string
  email: string
  phone: string | null
  role: UserRole
  is_active?: boolean
  last_login_at: string | null
  created_at?: string
}

export interface AccessTokenPayload {
  sub: string
  name: string
  email: string
  phone?: string | null
  role: UserRole
  sid: string
  last_login_at: string | null
  type: 'access'
  iat: number
  exp: number
}

export interface RefreshTokenPayload {
  sub: string
  sid: string
  jti: string
  type: 'refresh'
  iat: number
  exp: number
}

export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
  refresh_expires_in: number
  session_id: string
  user: AuthUser
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  full_name: string
  email: string
  password: string
  phone?: string
}

export interface AdminCreateUserPayload extends RegisterPayload {
  role: UserRole
}

export interface StoredTokens {
  accessToken: string | null
  refreshToken: string | null
  sessionId: string | null
}

export type VerificationSource = 'local-jwt' | 'refreshed' | 'server-verified' | 'none'
