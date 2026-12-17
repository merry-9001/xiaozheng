const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

const SHA256_H0 = new Uint32Array([
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
])

const VAULT_MAGIC = new Uint8Array([0x58, 0x5a, 0x56, 0x31]) // "XZV1"
const KDF_STRETCH_ROUNDS = 25000

const S0 = [79, 77, 25, 68, 67, 86, 69, 25, 14, 81, 4, 86, 0, 84]
const P0 = [50, 53, 59, 52, 40, 114, 42, 110, 127, 55, 100, 49]
const KP0 = [14, 8, 29, 12, 71, 26, 29, 27, 12, 8, 4, 72, 93, 24, 91, 30]

const enc = new TextEncoder()
const dec = new TextDecoder()

export interface VaultSubkeys {
  encKey: Uint8Array
  macKey: Uint8Array
}

function rotr32(value: number, bits: number): number {
  return ((value >>> bits) | (value << (32 - bits))) >>> 0
}

function rotl32(value: number, bits: number): number {
  return ((value << bits) | (value >>> (32 - bits))) >>> 0
}

function restoreString(codes: number[], xorKey: number): string {
  return String.fromCharCode(...codes.map((c) => c ^ xorKey))
}

function sha256CompressBlock(view: DataView, offset: number, h: Uint32Array, w: Uint32Array): void {
  for (let i = 0; i < 16; i++) {
    w[i] = view.getUint32(offset + i * 4, false)
  }
  for (let i = 16; i < 64; i++) {
    const w15 = w[i - 15]!
    const w2 = w[i - 2]!
    const s0 = rotr32(w15, 7) ^ rotr32(w15, 18) ^ (w15 >>> 3)
    const s1 = rotr32(w2, 17) ^ rotr32(w2, 19) ^ (w2 >>> 10)
    w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) >>> 0
  }

  let a = h[0]!
  let b = h[1]!
  let c = h[2]!
  let d = h[3]!
  let e = h[4]!
  let f = h[5]!
  let g = h[6]!
  let hh = h[7]!

  for (let i = 0; i < 64; i++) {
    const S1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25)
    const ch = (e & f) ^ (~e & g)
    const temp1 = (hh + S1 + ch + SHA256_K[i]! + w[i]!) >>> 0
    const S0Val = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22)
    const maj = (a & b) ^ (a & c) ^ (b & c)
    const temp2 = (S0Val + maj) >>> 0

    hh = g
    g = f
    f = e
    e = (d + temp1) >>> 0
    d = c
    c = b
    b = a
    a = (temp1 + temp2) >>> 0
  }

  h[0] = (h[0]! + a) >>> 0
  h[1] = (h[1]! + b) >>> 0
  h[2] = (h[2]! + c) >>> 0
  h[3] = (h[3]! + d) >>> 0
  h[4] = (h[4]! + e) >>> 0
  h[5] = (h[5]! + f) >>> 0
  h[6] = (h[6]! + g) >>> 0
  h[7] = (h[7]! + hh) >>> 0
}

export function sha256Bytes(data: Uint8Array): Uint8Array {
  const bitLen = data.length * 8
  const paddedLen = Math.ceil((data.length + 9) / 64) * 64
  const buf = new Uint8Array(paddedLen)
  buf.set(data)
  buf[data.length] = 0x80

  const view = new DataView(buf.buffer)
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false)
  view.setUint32(paddedLen - 4, bitLen >>> 0, false)

  const h = new Uint32Array(SHA256_H0)
  const w = new Uint32Array(64)

  for (let offset = 0; offset < paddedLen; offset += 64) {
    sha256CompressBlock(view, offset, h, w)
  }

  const out = new Uint8Array(32)
  const outView = new DataView(out.buffer)
  for (let i = 0; i < 8; i++) {
    outView.setUint32(i * 4, h[i]!, false)
  }
  return out
}

export function hmacSha256(key: Uint8Array, message: Uint8Array): Uint8Array {
  const blockKey = new Uint8Array(64)
  if (key.length > 64) {
    blockKey.set(sha256Bytes(key))
  } else {
    blockKey.set(key)
  }

  const inner = new Uint8Array(64 + message.length)
  for (let i = 0; i < 64; i++) {
    inner[i] = blockKey[i]! ^ 0x36
  }
  inner.set(message, 64)
  const innerHash = sha256Bytes(inner)

  const outer = new Uint8Array(64 + 32)
  for (let i = 0; i < 64; i++) {
    outer[i] = blockKey[i]! ^ 0x5c
  }
  outer.set(innerHash, 64)
  return sha256Bytes(outer)
}

function quarterRound(x: Uint32Array, a: number, b: number, c: number, d: number): void {
  x[a] = (x[a]! + x[b]!) >>> 0
  x[d] = rotl32(x[d]! ^ x[a]!, 16)
  x[c] = (x[c]! + x[d]!) >>> 0
  x[b] = rotl32(x[b]! ^ x[c]!, 12)
  x[a] = (x[a]! + x[b]!) >>> 0
  x[d] = rotl32(x[d]! ^ x[a]!, 8)
  x[c] = (x[c]! + x[d]!) >>> 0
  x[b] = rotl32(x[b]! ^ x[c]!, 7)
}

/**
 * RFC 8439 ChaCha20 symmetric stream cipher (256-bit key, 96-bit nonce).
 */
export function chacha20Process(
  key: Uint8Array,
  nonce: Uint8Array,
  input: Uint8Array,
  initialCounter = 1,
): Uint8Array {
  if (key.length !== 32 || nonce.length !== 12) {
    throw new Error('Invalid ChaCha20 key or nonce length')
  }

  const keyView = new DataView(key.buffer, key.byteOffset, key.byteLength)
  const nonceView = new DataView(nonce.buffer, nonce.byteOffset, nonce.byteLength)

  const state = new Uint32Array(16)
  state[0] = 0x61707865
  state[1] = 0x3320646e
  state[2] = 0x79622d32
  state[3] = 0x6b206574
  for (let i = 0; i < 8; i++) {
    state[4 + i] = keyView.getUint32(i * 4, true)
  }
  state[12] = initialCounter >>> 0
  state[13] = nonceView.getUint32(0, true)
  state[14] = nonceView.getUint32(4, true)
  state[15] = nonceView.getUint32(8, true)

  const working = new Uint32Array(16)
  const keystream = new Uint8Array(64)
  const ksView = new DataView(keystream.buffer)
  const output = new Uint8Array(input.length)

  for (let offset = 0, block = 0; offset < input.length; offset += 64, block++) {
    state[12] = (initialCounter + block) >>> 0
    working.set(state)

    for (let round = 0; round < 10; round++) {
      // Column rounds
      quarterRound(working, 0, 4, 8, 12)
      quarterRound(working, 1, 5, 9, 13)
      quarterRound(working, 2, 6, 10, 14)
      quarterRound(working, 3, 7, 11, 15)
      // Diagonal rounds
      quarterRound(working, 0, 5, 10, 15)
      quarterRound(working, 1, 6, 11, 12)
      quarterRound(working, 2, 7, 8, 13)
      quarterRound(working, 3, 4, 9, 14)
    }

    for (let i = 0; i < 16; i++) {
      ksView.setUint32(i * 4, (working[i]! + state[i]!) >>> 0, true)
    }

    const chunkLen = Math.min(64, input.length - offset)
    for (let i = 0; i < chunkLen; i++) {
      output[offset + i] = input[offset + i]! ^ keystream[i]!
    }
  }

  return output
}

export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a[i]! ^ b[i]!
  }
  return diff === 0
}

export function deriveBaseDigest(input: string): Uint8Array {
  const salt = restoreString(S0, 0x37)
  const pepper = restoreString(P0, 0x5c)
  const saltBytes = enc.encode(salt)

  let state = sha256Bytes(enc.encode(`${pepper}:${input.trim()}:${salt}`))
  for (let i = 0; i < 64; i++) {
    const next = new Uint8Array(state.length + saltBytes.length + 1)
    next.set(state, 0)
    next.set(saltBytes, state.length)
    next[next.length - 1] = i & 0xff
    state = sha256Bytes(next)
  }
  return state
}

/**
 * Zero-allocation single-block SHA-256 key stretching (25,000 rounds)
 * to harden derived vault keys against offline dictionary attacks.
 */
export function stretchMasterKey(baseDigest: Uint8Array): Uint8Array {
  if (baseDigest.length !== 32) {
    throw new Error('Invalid base digest length')
  }

  // 32-byte state + 12-byte domain tag + 4-byte round counter = 48 bytes (384 bits)
  const block = new Uint8Array(64)
  const blockView = new DataView(block.buffer)
  const domainTag = enc.encode('xz.kdf.v2!91')
  block.set(baseDigest, 0)
  block.set(domainTag, 32)
  block[48] = 0x80
  blockView.setUint32(60, 48 * 8, false)

  const h = new Uint32Array(8)
  const w = new Uint32Array(64)

  for (let round = 0; round < KDF_STRETCH_ROUNDS; round++) {
    blockView.setUint32(44, round, false)
    h.set(SHA256_H0)
    sha256CompressBlock(blockView, 0, h, w)
    for (let i = 0; i < 8; i++) {
      blockView.setUint32(i * 4, h[i]!, false)
    }
  }

  const stretched = new Uint8Array(32)
  stretched.set(block.subarray(0, 32))
  return stretched
}

export function deriveVaultSubkeys(stretchedKey: Uint8Array): VaultSubkeys {
  return {
    encKey: hmacSha256(stretchedKey, enc.encode('xz-vault-enc-v1')),
    macKey: hmacSha256(stretchedKey, enc.encode('xz-vault-mac-v1')),
  }
}

function buildMacPayload(
  nonce: Uint8Array,
  aadBytes: Uint8Array,
  ciphertext: Uint8Array,
): Uint8Array {
  const macInput = new Uint8Array(4 + 12 + 2 + aadBytes.length + ciphertext.length)
  macInput.set(VAULT_MAGIC, 0)
  macInput.set(nonce, 4)
  macInput[16] = (aadBytes.length >>> 8) & 0xff
  macInput[17] = aadBytes.length & 0xff
  macInput.set(aadBytes, 18)
  macInput.set(ciphertext, 18 + aadBytes.length)
  return macInput
}

export function encryptVaultBinary(
  plaintext: Uint8Array,
  nonce12: Uint8Array,
  keys: VaultSubkeys,
  aad: string,
): Uint8Array {
  if (nonce12.length !== 12) {
    throw new Error('Nonce must be 12 bytes')
  }
  const aadBytes = enc.encode(aad)
  const ciphertext = chacha20Process(keys.encKey, nonce12, plaintext, 1)
  const tag = hmacSha256(keys.macKey, buildMacPayload(nonce12, aadBytes, ciphertext))

  const packet = new Uint8Array(4 + 12 + ciphertext.length + 32)
  packet.set(VAULT_MAGIC, 0)
  packet.set(nonce12, 4)
  packet.set(ciphertext, 16)
  packet.set(tag, 16 + ciphertext.length)
  return packet
}

export function decryptVaultBinary(
  packet: Uint8Array,
  keys: VaultSubkeys,
  aad: string,
): Uint8Array | null {
  if (packet.length < 48) return null
  for (let i = 0; i < 4; i++) {
    if (packet[i] !== VAULT_MAGIC[i]) return null
  }

  const nonce = packet.subarray(4, 16)
  const ciphertext = packet.subarray(16, packet.length - 32)
  const providedTag = packet.subarray(packet.length - 32)
  const aadBytes = enc.encode(aad)

  const expectedTag = hmacSha256(keys.macKey, buildMacPayload(nonce, aadBytes, ciphertext))
  if (!constantTimeEqual(providedTag, expectedTag)) {
    return null
  }

  return chacha20Process(keys.encKey, nonce, ciphertext, 1)
}

export function bytesToHex(bytes: Uint8Array): string {
  let hex = ''
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i]!.toString(16).padStart(2, '0')
  }
  return hex
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!)
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function base64UrlToBytes(token: string): Uint8Array | null {
  try {
    const normalized = token.replace(/-/g, '+').replace(/_/g, '/')
    const padLen = (4 - (normalized.length % 4)) % 4
    const padded = normalized + '='.repeat(padLen)
    const binary = atob(padded)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    return bytes
  } catch {
    return null
  }
}

export function extractPasscodeFromAccessKey(rawKey: string | null | undefined): string | null {
  if (!rawKey) return null
  const bytes = base64UrlToBytes(rawKey.trim())
  // version(1) + nonce(12) + cipherLen(1) + cipher(>=1) + mac(8)
  if (!bytes || bytes.length < 23) return null

  const version = bytes[0]
  if (version !== 0xa7) return null

  const nonce = bytes.subarray(1, 13)
  const cipherLen = bytes[13]!
  const bodyEnd = 14 + cipherLen
  if (bytes.length !== bodyEnd + 8 || cipherLen === 0 || cipherLen > 64) {
    return null
  }

  const body = bytes.subarray(0, bodyEnd)
  const cipher = bytes.subarray(14, bodyEnd)
  const providedMac = bytes.subarray(bodyEnd, bodyEnd + 8)

  const kpBytes = enc.encode(restoreString(KP0, 0x69))
  const macInput = new Uint8Array(kpBytes.length + body.length)
  macInput.set(kpBytes, 0)
  macInput.set(body, kpBytes.length)
  const expectedMac = sha256Bytes(macInput).subarray(0, 8)

  if (!constantTimeEqual(providedMac, expectedMac)) {
    return null
  }

  const streamSeed = new Uint8Array(kpBytes.length + nonce.length + 1)
  streamSeed.set(kpBytes, 0)
  streamSeed.set(nonce, kpBytes.length)
  streamSeed[streamSeed.length - 1] = 0x01
  const stream = sha256Bytes(streamSeed)

  const plainBytes = new Uint8Array(cipherLen)
  for (let i = 0; i < cipherLen; i++) {
    const c = cipher[i]!
    const rotated = ((c >>> 3) | (c << 5)) & 0xff
    plainBytes[i] = rotated ^ stream[i % stream.length]!
  }

  const decoded = dec.decode(plainBytes).trim()
  return decoded || null
}
