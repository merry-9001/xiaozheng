import type { GalleryItem } from '@/types/gallery'
import type { UnlockedVault, VaultAssetEntry, VaultManifest } from '@/types/vault'
import {
  base64UrlToBytes,
  bytesToBase64Url,
  decryptVaultBinary,
  deriveBaseDigest,
  deriveVaultSubkeys,
  extractPasscodeFromAccessKey,
  stretchMasterKey,
  type VaultSubkeys,
} from '@/utils/vaultCrypto'

const SESSION_TICKET_KEY = 'xz_vault_ticket_v2'
const LEGACY_SESSION_KEY = 'xz_gate_verified_v1'

const dec = new TextDecoder()

let cachedManifestPacket: Uint8Array | null = null
let capturedInitialUrlPasscode: string | null | undefined

export type UnlockAttemptResult =
  { status: 'ok'; vault: UnlockedVault } | { status: 'invalid_key' } | { status: 'network_error' }

function clearLegacySession(): void {
  try {
    sessionStorage.removeItem(LEGACY_SESSION_KEY)
  } catch {
    // Ignore storage errors
  }
}

function saveSessionTicket(stretchedKey: Uint8Array): void {
  try {
    sessionStorage.setItem(SESSION_TICKET_KEY, bytesToBase64Url(stretchedKey))
  } catch {
    // Ignore private-mode storage restrictions
  }
}

export function clearSessionTicket(): void {
  try {
    sessionStorage.removeItem(SESSION_TICKET_KEY)
    sessionStorage.removeItem(LEGACY_SESSION_KEY)
  } catch {
    // Ignore storage errors
  }
}

function readSessionTicket(): Uint8Array | null {
  try {
    const raw = sessionStorage.getItem(SESSION_TICKET_KEY)
    if (!raw) return null
    const bytes = base64UrlToBytes(raw)
    if (!bytes || bytes.length !== 32) {
      sessionStorage.removeItem(SESSION_TICKET_KEY)
      return null
    }
    return bytes
  } catch {
    return null
  }
}

function consumeInitialUrlPasscode(): string | null {
  if (capturedInitialUrlPasscode !== undefined) {
    return capturedInitialUrlPasscode
  }
  if (typeof window === 'undefined') {
    capturedInitialUrlPasscode = null
    return null
  }

  clearLegacySession()

  const params = new URLSearchParams(window.location.search)
  const keyParam = params.get('key')
  if (!keyParam) {
    capturedInitialUrlPasscode = null
    return null
  }

  // Always strip `?key=` from the address bar immediately so it never lingers in URL/DOM
  params.delete('key')
  const nextSearch = params.toString()
  const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`
  try {
    window.history.replaceState(null, '', cleanUrl)
  } catch {
    // Ignore history API restrictions
  }

  capturedInitialUrlPasscode = extractPasscodeFromAccessKey(keyParam)
  return capturedInitialUrlPasscode
}

async function fetchVaultPacket(vaultPath: string): Promise<Uint8Array> {
  const baseUrl = import.meta.env.BASE_URL || './'
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  const normalizedPath = vaultPath.replace(/^\/+/, '')
  const response = await fetch(`${normalizedBase}${normalizedPath}`, {
    credentials: 'same-origin',
  })
  if (!response.ok) {
    throw new Error(`Vault request failed: ${response.status}`)
  }
  const buffer = await response.arrayBuffer()
  return new Uint8Array(buffer)
}

async function decryptAssetToObjectUrl(
  entry: VaultAssetEntry,
  keys: VaultSubkeys,
  cache: Map<string, Promise<string>>,
  createdUrls: string[],
): Promise<string> {
  const existing = cache.get(entry.vaultPath)
  if (existing) return existing

  const task = (async () => {
    const packet = await fetchVaultPacket(entry.vaultPath)
    const plain = decryptVaultBinary(packet, keys, `asset:${entry.assetId}`)
    if (!plain) {
      throw new Error('Asset authentication failed')
    }
    const copy = new Uint8Array(plain.byteLength)
    copy.set(plain)
    const blob = new Blob([copy], { type: entry.mimeType })
    const url = URL.createObjectURL(blob)
    createdUrls.push(url)
    return url
  })()

  cache.set(entry.vaultPath, task)
  return task
}

async function decryptVaultWithStretchedKey(
  stretchedKey: Uint8Array,
): Promise<UnlockAttemptResult> {
  let manifestPacket = cachedManifestPacket
  if (!manifestPacket) {
    try {
      manifestPacket = await fetchVaultPacket('vault/manifest.bin')
      cachedManifestPacket = manifestPacket
    } catch {
      return { status: 'network_error' }
    }
  }

  const keys = deriveVaultSubkeys(stretchedKey)
  const manifestPlain = decryptVaultBinary(manifestPacket, keys, 'manifest')
  if (!manifestPlain) {
    return { status: 'invalid_key' }
  }

  let manifest: VaultManifest
  try {
    manifest = JSON.parse(dec.decode(manifestPlain)) as VaultManifest
  } catch {
    return { status: 'invalid_key' }
  }

  const createdUrls: string[] = []
  const assetPromiseCache = new Map<string, Promise<string>>()

  try {
    const itemsPromise = Promise.all(
      manifest.items.map(async (vaultItem): Promise<GalleryItem> => {
        const { assetId, vaultPath, mimeType, ...itemMeta } = vaultItem
        const objectUrl = await decryptAssetToObjectUrl(
          { assetId, vaultPath, mimeType },
          keys,
          assetPromiseCache,
          createdUrls,
        )
        return {
          ...itemMeta,
          src: objectUrl,
        }
      }),
    )

    const audioPromise = manifest.customAudio
      ? decryptAssetToObjectUrl(manifest.customAudio, keys, assetPromiseCache, createdUrls)
      : Promise.resolve(undefined)

    const [items, customAudioUrl] = await Promise.all([itemsPromise, audioPromise])

    return {
      status: 'ok',
      vault: {
        config: manifest.config,
        categories: manifest.categories,
        items,
        melodyScore: manifest.melodyScore,
        customAudioUrl,
        objectUrls: createdUrls,
      },
    }
  } catch {
    createdUrls.forEach((url) => URL.revokeObjectURL(url))
    return { status: 'network_error' }
  }
}

export async function unlockVaultWithPasscode(input: string): Promise<UnlockAttemptResult> {
  const trimmed = input.trim()
  if (!trimmed) {
    return { status: 'invalid_key' }
  }

  const stretchedKey = stretchMasterKey(deriveBaseDigest(trimmed))
  const result = await decryptVaultWithStretchedKey(stretchedKey)
  if (result.status === 'ok') {
    saveSessionTicket(stretchedKey)
  }
  return result
}

export function hasPendingInitialUnlock(): boolean {
  if (typeof window === 'undefined') return false
  const urlPasscode = consumeInitialUrlPasscode()
  if (urlPasscode) return true
  return readSessionTicket() !== null
}

export async function tryInitialVaultUnlock(): Promise<UnlockedVault | null> {
  if (typeof window === 'undefined') return null

  const urlPasscode = consumeInitialUrlPasscode()
  capturedInitialUrlPasscode = null
  if (urlPasscode) {
    const res = await unlockVaultWithPasscode(urlPasscode)
    if (res.status === 'ok') {
      return res.vault
    }
  }

  const ticket = readSessionTicket()
  if (!ticket) return null

  const res = await decryptVaultWithStretchedKey(ticket)
  if (res.status === 'ok') {
    return res.vault
  }
  if (res.status === 'invalid_key') {
    clearSessionTicket()
  }
  return null
}

export function revokeVaultUrls(vault: UnlockedVault | null | undefined): void {
  if (!vault) return
  for (const url of vault.objectUrls) {
    try {
      URL.revokeObjectURL(url)
    } catch {
      // Ignore revoke errors
    }
  }
}
