import { createContext } from 'react'
import type {
  AuthUser,
  LoginPayload,
  RegisterPayload,
  VerificationSource,
} from '../types/auth'

export interface AuthContextValue {
  user: AuthUser | null
  sessionId: string | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  isInitializing: boolean
  verificationSource: VerificationSource
  logoutNotice: string | null
  clearLogoutNotice: () => void
  login: (payload: LoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  logout: () => Promise<void>
  refreshAccessTokenNow: () => Promise<boolean>
  verifyWithServer: () => Promise<AuthUser>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
