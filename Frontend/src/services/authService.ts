import type {
  AdminCreateUserPayload,
  AuthUser,
  LoginPayload,
  RegisterPayload,
  TokenResponse,
  UserRole,
} from '../types/auth'
import { apiRequest } from './apiClient'

export interface HealthStatus {
  status: string
  database: 'connected' | 'disconnected'
  detail?: string
}

export const authService = {
  login(payload: LoginPayload): Promise<TokenResponse> {
    return apiRequest<TokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  register(payload: RegisterPayload): Promise<TokenResponse> {
    return apiRequest<TokenResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  logout(accessToken: string | null, refreshToken: string | null): Promise<{ message: string }> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`
    }

    return apiRequest<{ message: string }>('/auth/logout', {
      method: 'POST',
      headers,
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
  },

  getMe(): Promise<AuthUser> {
    return apiRequest<AuthUser>('/auth/me', {
      method: 'GET',
      requiresAuth: true,
    })
  },

  // ---- Admin-only user management ----
  getUsers(): Promise<AuthUser[]> {
    return apiRequest<AuthUser[]>('/admin/users', {
      method: 'GET',
      requiresAuth: true,
    })
  },

  createUser(payload: AdminCreateUserPayload): Promise<AuthUser> {
    return apiRequest<AuthUser>('/admin/users', {
      method: 'POST',
      requiresAuth: true,
      body: JSON.stringify(payload),
    })
  },

  updateUserRole(userId: number, role: UserRole): Promise<AuthUser> {
    return apiRequest<AuthUser>(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      requiresAuth: true,
      body: JSON.stringify({ role }),
    })
  },

  deleteUser(userId: number): Promise<{ message: string }> {
    return apiRequest<{ message: string }>(`/admin/users/${userId}`, {
      method: 'DELETE',
      requiresAuth: true,
    })
  },

  getHealth(): Promise<HealthStatus> {
    return apiRequest<HealthStatus>('/health', {
      method: 'GET',
    })
  },
}
