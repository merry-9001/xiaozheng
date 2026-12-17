const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

const H0 = new Uint32Array([
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
])

function rotr(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits))
}

function sha256Bytes(data: Uint8Array): Uint8Array {
  const bitLen = data.length * 8
  const paddedLen = (((data.length + 9 + 63) >>> 6) << 6)
  const buf = new Uint8Array(paddedLen)
  buf.set(data)
  buf[data.length] = 0x80

  const view = new DataView(buf.buffer)
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false)
  view.setUint32(paddedLen - 4, bitLen >>> 0, false)

  const h = new Uint32Array(H0)
  const w = new Uint32Array(64)

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false)
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }

    let a = h[0]
    let b = h[1]
    let c = h[2]
    let d = h[3]
    let e = h[4]
    let f = h[5]
    let g = h[6]
    let hh = h[7]

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
      const ch = (e & f) ^ (~e & g)
      const temp1 = (hh + S1 + ch + K[i] + w[i]) >>> 0
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (S0 + maj) >>> 0

      hh = g
      g = f
      f = e
      e = (d + temp1) >>> 0
      d = c
      c = b
      b = a
      a = (temp1 + temp2) >>> 0
    }

    h[0] = (h[0] + a) >>> 0
    h[1] = (h[1] + b) >>> 0
    h[2] = (h[2] + c) >>> 0
    h[3] = (h[3] + d) >>> 0
    h[4] = (h[4] + e) >>> 0
    h[5] = (h[5] + f) >>> 0
    h[6] = (h[6] + g) >>> 0
    h[7] = (h[7] + hh) >>> 0
  }

  const out = new Uint8Array(32)
  const outView = new DataView(out.buffer)
  for (let i = 0; i < 8; i++) {
    outView.setUint32(i * 4, h[i], false)
  }
  return out
}

const enc = new TextEncoder()
const dec = new TextDecoder()

const M0 = [0x5a, 0xc3, 0x19, 0x8e, 0x47, 0xb2, 0x6d, 0xf1]
const T0 = [
  250, 71, 120, 237, 115, 250, 17, 115, 19, 168, 27, 127, 197, 251, 130, 215, 34, 140, 137, 204,
  232, 231, 223, 99, 211, 172, 220, 71, 235, 187, 112, 178,
]
const S0 = [79, 77, 25, 68, 67, 86, 69, 25, 14, 81, 4, 86, 0, 84]
const P0 = [50, 53, 59, 52, 40, 114, 42, 110, 127, 55, 100, 49]
const KP0 = [14, 8, 29, 12, 71, 26, 29, 27, 12, 8, 4, 72, 93, 24, 91, 30]

const SESSION_STORAGE_KEY = 'xz_gate_verified_v1'
const SESSION_TOKEN_VALUE = 'granted'

function restoreString(codes: number[], xorKey: number): string {
  return String.fromCharCode(...codes.map((c) => c ^ xorKey))
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i]
  }
  return diff === 0
}

function derivePasscodeHash(input: string): Uint8Array {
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

function getExpectedDigest(): Uint8Array {
  const expected = new Uint8Array(T0.length)
  for (let i = 0; i < T0.length; i++) {
    expected[i] = T0[i] ^ M0[i % M0.length] ^ ((i * 31) & 0xff)
  }
  return expected
}

function base64UrlToBytes(token: string): Uint8Array | null {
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

export function verifyPasscode(input: string): boolean {
  if (!input || !input.trim()) return false
  const digest = derivePasscodeHash(input)
  return constantTimeEqual(digest, getExpectedDigest())
}

export function verifyAccessKey(rawKey: string | null | undefined): boolean {
  if (!rawKey) return false
  const bytes = base64UrlToBytes(rawKey.trim())
  // version(1) + nonce(12) + cipherLen(1) + cipher(>=1) + mac(8)
  if (!bytes || bytes.length < 23) return false

  const version = bytes[0]
  if (version !== 0xa7) return false

  const nonce = bytes.subarray(1, 13)
  const cipherLen = bytes[13]
  const bodyEnd = 14 + cipherLen
  if (bytes.length !== bodyEnd + 8 || cipherLen === 0 || cipherLen > 64) {
    return false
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
    return false
  }

  const streamSeed = new Uint8Array(kpBytes.length + nonce.length + 1)
  streamSeed.set(kpBytes, 0)
  streamSeed.set(nonce, kpBytes.length)
  streamSeed[streamSeed.length - 1] = 0x01
  const stream = sha256Bytes(streamSeed)

  const plainBytes = new Uint8Array(cipherLen)
  for (let i = 0; i < cipherLen; i++) {
    const rotated = ((cipher[i] >>> 3) | (cipher[i] << 5)) & 0xff
    plainBytes[i] = rotated ^ stream[i % stream.length]
  }

  const decodedPasscode = dec.decode(plainBytes)
  return verifyPasscode(decodedPasscode)
}

export function markSessionUnlocked(): void {
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, SESSION_TOKEN_VALUE)
  } catch {
    // Ignore storage failures in private browsing modes
  }
}

export function isSessionUnlocked(): boolean {
  try {
    return sessionStorage.getItem(SESSION_STORAGE_KEY) === SESSION_TOKEN_VALUE
  } catch {
    return false
  }
}

export function resolveInitialAccess(): boolean {
  if (typeof window === 'undefined') return false

  const params = new URLSearchParams(window.location.search)
  const keyParam = params.get('key')

  if (keyParam && verifyAccessKey(keyParam)) {
    markSessionUnlocked()
    params.delete('key')
    const nextSearch = params.toString()
    const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`
    try {
      window.history.replaceState(null, '', cleanUrl)
    } catch {
      // Ignore history API restrictions
    }
    return true
  }

  return isSessionUnlocked()
}
