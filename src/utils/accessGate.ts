import { reactive } from 'vue'
import { ENCRYPTED_MANIFEST_B64 } from 'virtual:vault-manifest'
import type { UnlockedVault, VaultAssetEntry, VaultManifest } from '@/types/vault'
import {
  base64UrlToBytes,
  bytesToBase64Url,
  decryptVaultBinary,
  deriveBaseDigest,
  deriveVaultSubkeys,
  extractPasscodeFromAccessKey,
  type VaultSubkeys,
} from '@/utils/vaultCrypto'

const SESSION_TICKET_KEY = 'xz_vault_ticket_v2'
const LEGACY_SESSION_KEY = 'xz_gate_verified_v1'

const dec = new TextDecoder()

let decodedManifestPacket: Uint8Array | null = null

function getManifestPacket(): Uint8Array | null {
  if (!decodedManifestPacket) {
    decodedManifestPacket = base64UrlToBytes(ENCRYPTED_MANIFEST_B64)
  }
  return decodedManifestPacket
}

function saveSessionTicket(baseDigest: Uint8Array): void {
  try {
    sessionStorage.setItem(SESSION_TICKET_KEY, bytesToBase64Url(baseDigest))
    sessionStorage.removeItem(LEGACY_SESSION_KEY)
  } catch {
    // Ignore storage restrictions in private mode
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
    sessionStorage.removeItem(LEGACY_SESSION_KEY)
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

async function fetchAndDecryptAsset(entry: VaultAssetEntry, keys: VaultSubkeys): Promise<string> {
  const baseUrl = import.meta.env.BASE_URL || './'
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  const normalizedPath = entry.vaultPath.replace(/^\/+/, '')

  const response = await fetch(`${normalizedBase}${normalizedPath}`, {
    credentials: 'same-origin',
  })
  if (!response.ok) {
    throw new Error(`Vault asset HTTP ${response.status}`)
  }

  const packet = new Uint8Array(await response.arrayBuffer())
  const plain = decryptVaultBinary(packet, keys, `asset:${entry.assetId}`)
  if (!plain) {
    throw new Error('Asset verification failed')
  }

  const copy = new Uint8Array(plain.byteLength)
  copy.set(plain)
  return URL.createObjectURL(new Blob([copy], { type: entry.mimeType }))
}

function buildCoverflowPriorityOrder(total: number): number[] {
  if (total <= 0) return []
  const order: number[] = [0]
  for (let step = 1; order.length < total; step++) {
    const right = step
    const left = total - step
    if (right < total && !order.includes(right)) {
      order.push(right)
    }
    if (left > 0 && left < total && !order.includes(left)) {
      order.push(left)
    }
  }
  return order
}

/**
 * Loads encrypted gallery images progressively in the background without blocking first paint:
 * 1) Center active card (#0) gets full bandwidth first
 * 2) Adjacent left/right 3D cards (#1, #last) load next
 * 3) Remaining cards & optional custom audio load afterwards
 */
async function loadVaultAssetsProgressively(
  manifest: VaultManifest,
  keys: VaultSubkeys,
  targetVault: UnlockedVault,
): Promise<void> {
  const inflight = new Map<string, Promise<string>>()

  const loadEntry = (entry: VaultAssetEntry): Promise<string> => {
    const cached = inflight.get(entry.vaultPath)
    if (cached) return cached
    const promise = fetchAndDecryptAsset(entry, keys).then((url) => {
      targetVault.objectUrls.push(url)
      return url
    })
    inflight.set(entry.vaultPath, promise)
    return promise
  }

  const loadItemAtIndex = async (idx: number): Promise<void> => {
    const srcMeta = manifest.items[idx]
    const dstItem = targetVault.items[idx]
    if (!srcMeta || !dstItem || dstItem.src) return
    try {
      dstItem.src = await loadEntry(srcMeta)
    } catch {
      // Keep graceful card placeholder if individual network request fails
    }
  }

  const order = buildCoverflowPriorityOrder(manifest.items.length)
  if (order.length > 0) {
    // Give 100% bandwidth to the primary center card first
    await loadItemAtIndex(order[0]!)
  }

  if (order.length > 1) {
    const neighbors = order.slice(1, 3)
    await Promise.all(neighbors.map((idx) => loadItemAtIndex(idx)))
  }

  const restTasks: Promise<void>[] = order.slice(3).map((idx) => loadItemAtIndex(idx))
  if (manifest.customAudio) {
    const audioEntry = manifest.customAudio
    restTasks.push(
      loadEntry(audioEntry)
        .then((url) => {
          targetVault.customAudioUrl = url
        })
        .catch(() => {}),
    )
  }

  if (restTasks.length > 0) {
    await Promise.all(restTasks)
  }
}

function unlockFromBaseDigestSync(baseDigest: Uint8Array): UnlockedVault | null {
  const manifestPacket = getManifestPacket()
  if (!manifestPacket) return null

  const keys = deriveVaultSubkeys(baseDigest)
  const manifestPlain = decryptVaultBinary(manifestPacket, keys, 'manifest')
  if (!manifestPlain) return null

  let manifest: VaultManifest
  try {
    manifest = JSON.parse(dec.decode(manifestPlain)) as VaultManifest
  } catch {
    return null
  }

  const unlockedVault = reactive<UnlockedVault>({
    config: manifest.config,
    categories: manifest.categories,
    items: manifest.items.map((item) => ({
      id: item.id,
      date: item.date,
      title: item.title,
      subtitle: item.subtitle,
      category: item.category,
      categoryLabel: item.categoryLabel,
      src: '',
      accentColor: item.accentColor,
      secondaryColor: item.secondaryColor,
      location: item.location,
      tags: item.tags,
      isCustom: item.isCustom,
    })),
    melodyScore: manifest.melodyScore,
    customAudioUrl: undefined,
    objectUrls: [],
  })

  // Kick off non-blocking progressive image decryption in the background
  void loadVaultAssetsProgressively(manifest, keys, unlockedVault)

  return unlockedVault
}

export function unlockVaultWithPasscode(input: string): UnlockedVault | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  const baseDigest = deriveBaseDigest(trimmed)
  const vault = unlockFromBaseDigestSync(baseDigest)
  if (vault) {
    saveSessionTicket(baseDigest)
  }
  return vault
}

export function resolveInitialVaultSync(): UnlockedVault | null {
  if (typeof window === 'undefined') return null

  const params = new URLSearchParams(window.location.search)
  const keyParam = params.get('key')

  if (keyParam) {
    params.delete('key')
    const nextSearch = params.toString()
    const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`
    try {
      window.history.replaceState(null, '', cleanUrl)
    } catch {
      // Ignore history API restrictions
    }

    const decodedPasscode = extractPasscodeFromAccessKey(keyParam)
    if (decodedPasscode) {
      const vault = unlockVaultWithPasscode(decodedPasscode)
      if (vault) return vault
    }
  }

  const ticket = readSessionTicket()
  if (!ticket) return null

  const vault = unlockFromBaseDigestSync(ticket)
  if (!vault) {
    clearSessionTicket()
    return null
  }
  return vault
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
