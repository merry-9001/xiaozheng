import {
  deriveBaseDigest,
  deriveVaultSubkeys,
  stretchMasterKey,
  type VaultSubkeys,
} from '../src/utils/vaultCrypto'

/**
 * Node-only build secret holder.
 * IMPORTANT: Never import this file from anything inside `src/` so the base digest
 * never enters the browser bundle. Only `scripts/privateVaultPlugin.ts` (Node/Vite) uses it.
 */
const M0 = [0x5a, 0xc3, 0x19, 0x8e, 0x47, 0xb2, 0x6d, 0xf1]
const T0 = [
  250, 71, 120, 237, 115, 250, 17, 115, 19, 168, 27, 127, 197, 251, 130, 215, 34, 140, 137, 204,
  232, 231, 223, 99, 211, 172, 220, 71, 235, 187, 112, 178,
]

let cachedSubkeys: VaultSubkeys | null = null

function resolveDefaultBaseDigest(): Uint8Array {
  const digest = new Uint8Array(T0.length)
  for (let i = 0; i < T0.length; i++) {
    digest[i] = T0[i]! ^ M0[i % M0.length]! ^ ((i * 31) & 0xff)
  }
  return digest
}

export function resolveBuildVaultSubkeys(): VaultSubkeys {
  if (cachedSubkeys) return cachedSubkeys

  const envPasscode = process.env.VAULT_PASSCODE?.trim()
  const baseDigest = envPasscode ? deriveBaseDigest(envPasscode) : resolveDefaultBaseDigest()
  const stretchedKey = stretchMasterKey(baseDigest)
  cachedSubkeys = deriveVaultSubkeys(stretchedKey)
  return cachedSubkeys
}
