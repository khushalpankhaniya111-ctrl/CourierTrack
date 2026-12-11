import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { AuthContext, type AuthContextValue } from './authContextState'
import {
  refreshSessionOnce,
  setTokensUpdatedHandler,
  setUnauthorizedHandler,
} from '../services/apiClient'
import { authService } from '../services/authService'
import {
  broadcastLogout,
  broadcastNewLogin,
  clearTokens,
  getStoredTokens,
  saveTokens,
  subscribeCrossTabAuthEvents,
} from '../services/tokenStore'
import type {
  AuthUser,
  LoginPayload,
  RegisterPayload,
  TokenResponse,
  VerificationSource,
} from '../types/auth'
import { extractUserFromAccessToken, isTokenValid } from '../utils/jwt'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [refreshToken, setRefreshToken] = useState<string | null>(null)
  const [isInitializing, setIsInitializing] = useState(true)
  const [verificationSource, setVerificationSource] = useState<VerificationSource>('none')
  const [logoutNotice, setLogoutNotice] = useState<string | null>(null)

  const clearAuthState = useCallback((notice: string | null = null) => {
    clearTokens()
    setUser(null)
    setSessionId(null)
    setAccessToken(null)
    setRefreshToken(null)
    setVerificationSource('none')
    if (notice) {
      setLogoutNotice(notice)
    }
  }, [])

  const applyTokenResponse = useCallback(
    (response: TokenResponse, source: VerificationSource, notifyOtherTabs: boolean) => {
      saveTokens(response.access_token, response.refresh_token, response.session_id)
      setUser(response.user)
      setSessionId(response.session_id)
      setAccessToken(response.access_token)
      setRefreshToken(response.refresh_token)
      setVerificationSource(source)
      setLogoutNotice(null)

      if (notifyOtherTabs) {
        broadcastNewLogin(response.session_id)
      }
    },
    [],
  )

  // Hydrate auth state strictly from the client JWT store first (zero redundant API calls)
  useEffect(() => {
    let active = true

    async function hydrateFromClientStore() {
      const stored = getStoredTokens()

      // 1. Access token still valid locally -> verify claims from JWT without hitting backend
      if (stored.accessToken && isTokenValid(stored.accessToken, 15)) {
        const extracted = extractUserFromAccessToken(stored.accessToken)
        if (extracted) {
          if (active) {
            setUser(extracted.user)
            setSessionId(extracted.sessionId)
            setAccessToken(stored.accessToken)
            setRefreshToken(stored.refreshToken)
            setVerificationSource('local-jwt')
            setIsInitializing(false)
          }
          return
        }
      }

      // 2. Access token expired, but refresh token is valid -> exchange once for a fresh pair
      if (stored.refreshToken && isTokenValid(stored.refreshToken, 5)) {
        try {
          const refreshed = await refreshSessionOnce()
          if (active && refreshed) {
            setUser(refreshed.user)
            setSessionId(refreshed.session_id)
            setAccessToken(refreshed.access_token)
            setRefreshToken(refreshed.refresh_token)
            setVerificationSource('refreshed')
            setIsInitializing(false)
            return
          }
        } catch {
          // Fall through to clean logout state
        }
      }

      // 3. No valid tokens in client store -> logged out (no API calls made)
      if (active) {
        clearTokens()
        setIsInitializing(false)
      }
    }

    void hydrateFromClientStore()

    return () => {
      active = false
    }
  }, [])

  // Listen for API-level forced unauthorized / silent refresh updates
  useEffect(() => {
    setUnauthorizedHandler((reason) => {
      clearAuthState(reason)
    })

    setTokensUpdatedHandler((response) => {
      setUser(response.user)
      setSessionId(response.session_id)
      setAccessToken(response.access_token)
      setRefreshToken(response.refresh_token)
      setVerificationSource('refreshed')
    })

    return () => {
      setUnauthorizedHandler(null)
      setTokensUpdatedHandler(null)
    }
  }, [clearAuthState])

  // Single active tab enforcement: if any parallel tab logs in, log out this tab immediately
  useEffect(() => {
    return subscribeCrossTabAuthEvents((event) => {
      if (event.type === 'NEW_LOGIN') {
        const currentTokens = getStoredTokens()
        if (currentTokens.accessToken || currentTokens.refreshToken) {
          clearAuthState(
            'You were logged out because a new login occurred in another browser tab.',
          )
        }
      } else if (event.type === 'LOGOUT') {
        const currentTokens = getStoredTokens()
        if (
          event.sessionId &&
          currentTokens.sessionId &&
          event.sessionId === currentTokens.sessionId
        ) {
          clearAuthState('You were logged out from another tab.')
        }
      }
    })
  }, [clearAuthState])

  const login = useCallback(
    async (payload: LoginPayload) => {
      const response = await authService.login(payload)
      applyTokenResponse(response, 'server-verified', true)
    },
    [applyTokenResponse],
  )

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const response = await authService.register(payload)
      applyTokenResponse(response, 'server-verified', true)
    },
    [applyTokenResponse],
  )

  const logout = useCallback(async () => {
    const { accessToken: currentAccess, refreshToken: currentRefresh, sessionId: currentSid } =
      getStoredTokens()
    clearAuthState(null)
    broadcastLogout(currentSid)

    if (currentAccess || currentRefresh) {
      try {
        await authService.logout(currentAccess, currentRefresh)
      } catch {
        // Client store is already cleared; ignore network errors during logout
      }
    }
  }, [clearAuthState])

  const refreshAccessTokenNow = useCallback(async (): Promise<boolean> => {
    const refreshed = await refreshSessionOnce()
    if (!refreshed) {
      clearAuthState('Refresh token is invalid or expired. Please log in again.')
      return false
    }
    return true
  }, [clearAuthState])

  const verifyWithServer = useCallback(async (): Promise<AuthUser> => {
    const freshUser = await authService.getMe()
    setUser(freshUser)
    setVerificationSource('server-verified')
    return freshUser
  }, [])

  const clearLogoutNotice = useCallback(() => {
    setLogoutNotice(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      sessionId,
      accessToken,
      refreshToken,
      isAuthenticated: Boolean(user && accessToken),
      isInitializing,
      verificationSource,
      logoutNotice,
      clearLogoutNotice,
      login,
      register,
      logout,
      refreshAccessTokenNow,
      verifyWithServer,
    }),
    [
      user,
      sessionId,
      accessToken,
      refreshToken,
      isInitializing,
      verificationSource,
      logoutNotice,
      clearLogoutNotice,
      login,
      register,
      logout,
      refreshAccessTokenNow,
      verifyWithServer,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
