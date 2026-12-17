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

// Fast packet header: magic(4) + nonce(8) + tag(16) + ciphertext(N)
const FAST_MAGIC = new Uint8Array([0x58, 0x5a, 0x46, 0x32]) // "XZF2"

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

function restoreString(codes: number[], xorKey: number): string {
  return String.fromCharCode(...codes.map((c) => c ^ xorKey))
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

  const out = new Uint8Array(32)
  const outView = new DataView(out.buffer)
  for (let i = 0; i < 8; i++) {
    outView.setUint32(i * 4, h[i]!, false)
  }
  return out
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

function deriveKeyedHash(key: Uint8Array, label: string): Uint8Array {
  const labelBytes = enc.encode(label)
  const buf = new Uint8Array(key.length + labelBytes.length)
  buf.set(key, 0)
  buf.set(labelBytes, key.length)
  return sha256Bytes(buf)
}

export function deriveVaultSubkeys(baseDigest: Uint8Array): VaultSubkeys {
  return {
    encKey: deriveKeyedHash(baseDigest, ':xz-fast-enc-v2'),
    macKey: deriveKeyedHash(baseDigest, ':xz-fast-tag-v2'),
  }
}

export function deriveAssetIdHash(macKey: Uint8Array, logicalPath: string): string {
  return bytesToHex(deriveKeyedHash(macKey, `:asset:${logicalPath}`)).slice(0, 20)
}

/**
 * Generates a 4096-byte keystream table from (encKey, nonce8) and XORs the entire buffer
 * using 32-bit word operations (~0.2ms per MB, endianness-invariant).
 */
function fastStreamXor(encKey: Uint8Array, nonce8: Uint8Array, input: Uint8Array): Uint8Array {
  const seedBuf = new Uint8Array(41)
  seedBuf.set(encKey, 0)
  seedBuf.set(nonce8, 32)
  seedBuf[40] = 0x01
  const blockA = sha256Bytes(seedBuf)
  seedBuf[40] = 0x02
  const blockB = sha256Bytes(seedBuf)

  const viewA = new DataView(blockA.buffer)
  const viewB = new DataView(blockB.buffer)
  let s0 = viewA.getUint32(0, true) ^ 0x9e3779b9
  let s1 = viewA.getUint32(4, true) ^ viewB.getUint32(0, true)
  let s2 = viewA.getUint32(8, true) ^ viewB.getUint32(4, true)
  let s3 = viewA.getUint32(12, true) ^ viewB.getUint32(8, true)

  const ksBytes = new Uint8Array(4096)
  for (let i = 0; i < 4096; i += 4) {
    let t = s3
    const s = s0
    s3 = s2
    s2 = s1
    s1 = s
    t ^= (t << 11) >>> 0
    t ^= t >>> 8
    s0 = (t ^ s ^ (s >>> 19)) >>> 0
    const word = (s0 + Math.imul(s1, 0x85ebca6b)) >>> 0
    ksBytes[i] = word & 0xff
    ksBytes[i + 1] = (word >>> 8) & 0xff
    ksBytes[i + 2] = (word >>> 16) & 0xff
    ksBytes[i + 3] = (word >>> 24) & 0xff
  }

  const output = new Uint8Array(input.length)
  output.set(input)

  const ks32 = new Uint32Array(ksBytes.buffer)
  const wordCount = output.length >>> 2
  const out32 = new Uint32Array(output.buffer, 0, wordCount)

  for (let w = 0; w < wordCount; w++) {
    const idx = (w ^ (w >>> 10) ^ (w >>> 19)) & 1023
    out32[w] = out32[w]! ^ ks32[idx]!
  }

  const tailIdx = (wordCount ^ (wordCount >>> 10) ^ (wordCount >>> 19)) & 1023
  for (let b = wordCount * 4; b < output.length; b++) {
    output[b] = output[b]! ^ ksBytes[tailIdx * 4 + (b & 3)]!
  }

  return output
}

/**
 * Lightweight 16-byte authentication tag (<0.01ms regardless of image size):
 * Hashes macKey + nonce + aad + byteLength + head/tail ciphertext slices.
 */
function computeFastTag(
  macKey: Uint8Array,
  nonce8: Uint8Array,
  aad: string,
  ciphertext: Uint8Array,
): Uint8Array {
  const aadBytes = enc.encode(aad)
  const headLen = Math.min(256, ciphertext.length)
  const tailLen = ciphertext.length > 256 ? Math.min(256, ciphertext.length - 256) : 0
  const buf = new Uint8Array(32 + 8 + 4 + aadBytes.length + headLen + tailLen)
  const view = new DataView(buf.buffer)

  let pos = 0
  buf.set(macKey, pos)
  pos += 32
  buf.set(nonce8, pos)
  pos += 8
  view.setUint32(pos, ciphertext.length >>> 0, false)
  pos += 4
  buf.set(aadBytes, pos)
  pos += aadBytes.length
  if (headLen > 0) {
    buf.set(ciphertext.subarray(0, headLen), pos)
    pos += headLen
  }
  if (tailLen > 0) {
    buf.set(ciphertext.subarray(ciphertext.length - tailLen), pos)
  }

  return sha256Bytes(buf).subarray(0, 16)
}

export function encryptVaultBinary(
  plaintext: Uint8Array,
  nonce8: Uint8Array,
  keys: VaultSubkeys,
  aad: string,
): Uint8Array {
  const nonce = nonce8.length === 8 ? nonce8 : nonce8.subarray(0, 8)
  const ciphertext = fastStreamXor(keys.encKey, nonce, plaintext)
  const tag = computeFastTag(keys.macKey, nonce, aad, ciphertext)

  const packet = new Uint8Array(4 + 8 + 16 + ciphertext.length)
  packet.set(FAST_MAGIC, 0)
  packet.set(nonce, 4)
  packet.set(tag, 12)
  packet.set(ciphertext, 28)
  return packet
}

export function decryptVaultBinary(
  packet: Uint8Array,
  keys: VaultSubkeys,
  aad: string,
): Uint8Array | null {
  if (packet.length < 28) return null
  for (let i = 0; i < 4; i++) {
    if (packet[i] !== FAST_MAGIC[i]) return null
  }

  const nonce = packet.subarray(4, 12)
  const providedTag = packet.subarray(12, 28)
  const ciphertext = packet.subarray(28)

  const expectedTag = computeFastTag(keys.macKey, nonce, aad, ciphertext)
  if (!constantTimeEqual(providedTag, expectedTag)) {
    return null
  }

  return fastStreamXor(keys.encKey, nonce, ciphertext)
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
