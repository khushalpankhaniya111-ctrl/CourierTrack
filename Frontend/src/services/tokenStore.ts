import type { StoredTokens } from '../types/auth'

const ACCESS_TOKEN_KEY = 'couriertrack_access_token'
const REFRESH_TOKEN_KEY = 'couriertrack_refresh_token'
const SESSION_ID_KEY = 'couriertrack_session_id'

const AUTH_CHANNEL_NAME = 'couriertrack_auth_channel'
const AUTH_SYNC_STORAGE_KEY = 'couriertrack_auth_sync_event'

// Unique per-tab in-memory ID (stays unique even if a user duplicates a tab)
const CURRENT_TAB_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `tab-${Date.now()}-${Math.random().toString(36).slice(2)}`

export interface CrossTabAuthEvent {
  type: 'NEW_LOGIN' | 'LOGOUT'
  tabId: string
  sessionId: string | null
  timestamp: number
  nonce: string
}

const processedNonces = new Set<string>()

function createNonce(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function getTabId(): string {
  return CURRENT_TAB_ID
}

export function getStoredTokens(): StoredTokens {
  return {
    accessToken: sessionStorage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: sessionStorage.getItem(REFRESH_TOKEN_KEY),
    sessionId: sessionStorage.getItem(SESSION_ID_KEY),
  }
}

export function saveTokens(accessToken: string, refreshToken: string, sessionId: string): void {
  sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
  sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
  sessionStorage.setItem(SESSION_ID_KEY, sessionId)
}

export function clearTokens(): void {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY)
  sessionStorage.removeItem(REFRESH_TOKEN_KEY)
  sessionStorage.removeItem(SESSION_ID_KEY)
}

function emitCrossTabEvent(type: CrossTabAuthEvent['type'], sessionId: string | null): void {
  const event: CrossTabAuthEvent = {
    type,
    tabId: CURRENT_TAB_ID,
    sessionId,
    timestamp: Date.now(),
    nonce: createNonce(),
  }

  // Channel 1: BroadcastChannel (instant delivery across same-origin tabs)
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const channel = new BroadcastChannel(AUTH_CHANNEL_NAME)
      channel.postMessage(event)
      channel.close()
    } catch {
      // Fall back to localStorage storage event below
    }
  }

  // Channel 2: localStorage write triggers 'storage' event in every other open tab
  try {
    localStorage.setItem(AUTH_SYNC_STORAGE_KEY, JSON.stringify(event))
  } catch {
    // Ignore storage quota / private mode issues
  }
}

export function broadcastNewLogin(sessionId: string): void {
  emitCrossTabEvent('NEW_LOGIN', sessionId)
}

export function broadcastLogout(sessionId: string | null): void {
  emitCrossTabEvent('LOGOUT', sessionId)
}

export function subscribeCrossTabAuthEvents(
  onEvent: (event: CrossTabAuthEvent) => void,
): () => void {
  const handleIncoming = (raw: unknown) => {
    if (!raw || typeof raw !== 'object') return
    const event = raw as Partial<CrossTabAuthEvent>
    if (!event.type || !event.tabId || !event.nonce) return
    if (event.tabId === CURRENT_TAB_ID) return
    if (processedNonces.has(event.nonce)) return

    processedNonces.add(event.nonce)
    if (processedNonces.size > 100) {
      const first = processedNonces.values().next().value
      if (first) processedNonces.delete(first)
    }

    onEvent(event as CrossTabAuthEvent)
  }

  let channel: BroadcastChannel | null = null
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(AUTH_CHANNEL_NAME)
    channel.onmessage = (messageEvent: MessageEvent) => {
      handleIncoming(messageEvent.data)
    }
  }

  const handleStorage = (storageEvent: StorageEvent) => {
    if (storageEvent.key !== AUTH_SYNC_STORAGE_KEY || !storageEvent.newValue) return
    try {
      const parsed = JSON.parse(storageEvent.newValue) as unknown
      handleIncoming(parsed)
    } catch {
      // Ignore malformed payload
    }
  }

  window.addEventListener('storage', handleStorage)

  return () => {
    window.removeEventListener('storage', handleStorage)
    if (channel) {
      channel.close()
    }
  }
}
