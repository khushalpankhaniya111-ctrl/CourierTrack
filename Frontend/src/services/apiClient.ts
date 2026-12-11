import type { TokenResponse } from '../types/auth'
import { isTokenValid } from '../utils/jwt'
import { clearTokens, getStoredTokens, saveTokens } from './tokenStore'

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:8000'

type UnauthorizedHandler = (reason: string) => void
type TokensUpdatedHandler = (response: TokenResponse) => void

let unauthorizedHandler: UnauthorizedHandler | null = null
let tokensUpdatedHandler: TokensUpdatedHandler | null = null
let inFlightRefreshPromise: Promise<TokenResponse | null> | null = null

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler
}

export function setTokensUpdatedHandler(handler: TokensUpdatedHandler | null): void {
  tokensUpdatedHandler = handler
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function parseErrorDetail(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown }
    if (typeof body.detail === 'string') return body.detail
    if (Array.isArray(body.detail) && body.detail.length > 0) {
      const first = body.detail[0] as { msg?: string }
      if (first?.msg) return first.msg
    }
  } catch {
    // Ignore non-JSON error body
  }
  return `Request failed with status ${response.status}`
}

export async function refreshSessionOnce(): Promise<TokenResponse | null> {
  if (inFlightRefreshPromise) {
    return inFlightRefreshPromise
  }

  inFlightRefreshPromise = (async () => {
    const { refreshToken } = getStoredTokens()
    if (!refreshToken || !isTokenValid(refreshToken, 5)) {
      return null
    }

    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })

    if (!response.ok) {
      const detail = await parseErrorDetail(response)
      clearTokens()
      unauthorizedHandler?.(detail)
      return null
    }

    const data = (await response.json()) as TokenResponse
    saveTokens(data.access_token, data.refresh_token, data.session_id)
    tokensUpdatedHandler?.(data)
    return data
  })().finally(() => {
    inFlightRefreshPromise = null
  })

  return inFlightRefreshPromise
}

interface RequestOptions extends RequestInit {
  requiresAuth?: boolean
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { requiresAuth = false, headers: customHeaders, ...rest } = options
  const headers = new Headers(customHeaders)

  if (!headers.has('Content-Type') && rest.body) {
    headers.set('Content-Type', 'application/json')
  }

  let accessToken = getStoredTokens().accessToken

  if (requiresAuth) {
    // Verify JWT locally first to avoid unnecessary /auth/me or refresh API calls
    if (!isTokenValid(accessToken, 30)) {
      const refreshed = await refreshSessionOnce()
      if (!refreshed) {
        clearTokens()
        const message = 'Your session has expired. Please log in again.'
        unauthorizedHandler?.(message)
        throw new ApiError(message, 401)
      }
      accessToken = refreshed.access_token
    }

    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`)
    }
  }

  let response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
  })

  // If the server rejected the access token, attempt one refresh unless session was invalidated
  if (response.status === 401 && requiresAuth) {
    const initialDetail = await parseErrorDetail(response)
    const isSessionSuperseded = initialDetail.toLowerCase().includes('newer login')

    if (!isSessionSuperseded) {
      const refreshed = await refreshSessionOnce()
      if (refreshed) {
        headers.set('Authorization', `Bearer ${refreshed.access_token}`)
        response = await fetch(`${API_BASE_URL}${path}`, {
          ...rest,
          headers,
        })
      }
    }

    if (response.status === 401) {
      const finalDetail = isSessionSuperseded ? initialDetail : await parseErrorDetail(response)
      clearTokens()
      unauthorizedHandler?.(finalDetail)
      throw new ApiError(finalDetail, 401)
    }
  }

  if (!response.ok) {
    const detail = await parseErrorDetail(response)
    throw new ApiError(detail, response.status)
  }

  return (await response.json()) as T
}
