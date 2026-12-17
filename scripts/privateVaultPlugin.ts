import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

import { BIRTHDAY_CONFIG } from '../src/data/birthdayConfig'
import { DEFAULT_GALLERY_ITEMS, GALLERY_CATEGORIES } from '../src/data/galleryItems'
import { MELODY_SCORE } from '../src/data/melodyScore'
import type { GalleryItem } from '../src/types/gallery'
import type {
  BirthdayConfig,
  GalleryCategoryOption,
  NoteEvent,
  VaultAssetEntry,
  VaultGalleryItem,
  VaultManifest,
} from '../src/types/vault'
import {
  bytesToHex,
  encryptVaultBinary,
  hmacSha256,
  type VaultSubkeys,
} from '../src/utils/vaultCrypto'
import { resolveBuildVaultSubkeys } from './vaultSecret'

const enc = new TextEncoder()

interface VaultSourceData {
  config: BirthdayConfig
  categories: GalleryCategoryOption[]
  items: GalleryItem[]
  melodyScore: NoteEvent[]
}

interface EncryptedVaultBundle {
  manifestBin: Uint8Array
  assets: Map<string, Uint8Array>
}

const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
}

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase()
  return MIME_BY_EXT[ext] ?? 'application/octet-stream'
}

function normalizeRelativeAssetPath(rawPath: string): string {
  return rawPath.trim().replace(/^(\.\/|\/)+/, '')
}

function resolvePrivateFilePath(privateRoot: string, rawPath: string): string {
  const normalized = normalizeRelativeAssetPath(rawPath)
  const resolved = path.resolve(privateRoot, normalized)
  const rel = path.relative(privateRoot, resolved)
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`Invalid private asset path outside src/private: ${rawPath}`)
  }
  if (!existsSync(resolved)) {
    throw new Error(`Private asset file not found: ${resolved}`)
  }
  return resolved
}

function deriveOpaqueAssetId(keys: VaultSubkeys, logicalPath: string): string {
  const digest = hmacSha256(keys.macKey, enc.encode(`vault-asset-id-v1:${logicalPath}`))
  return bytesToHex(digest).slice(0, 20)
}

function encryptPrivateFile(
  privateRoot: string,
  rawPath: string,
  keys: VaultSubkeys,
  assets: Map<string, Uint8Array>,
): VaultAssetEntry {
  const normalized = normalizeRelativeAssetPath(rawPath)
  const absPath = resolvePrivateFilePath(privateRoot, normalized)
  const assetId = deriveOpaqueAssetId(keys, normalized)
  const vaultPath = `vault/${assetId}.bin`
  const mimeType = getMimeType(absPath)

  if (!assets.has(vaultPath)) {
    const rawBytes = new Uint8Array(readFileSync(absPath))
    const encrypted = encryptVaultBinary(
      rawBytes,
      new Uint8Array(randomBytes(12)),
      keys,
      `asset:${assetId}`,
    )
    assets.set(vaultPath, encrypted)
  }

  return {
    assetId,
    vaultPath,
    mimeType,
  }
}

function compileEncryptedVault(privateRoot: string, source: VaultSourceData): EncryptedVaultBundle {
  const keys = resolveBuildVaultSubkeys()
  const assets = new Map<string, Uint8Array>()

  const vaultItems: VaultGalleryItem[] = source.items.map((item) => {
    const { src, ...rest } = item
    const entry = encryptPrivateFile(privateRoot, src, keys, assets)
    return {
      ...rest,
      ...entry,
    }
  })

  let customAudio: VaultAssetEntry | undefined
  const rawAudioSrc = source.config.music.customAudioSrc?.trim()
  if (rawAudioSrc) {
    customAudio = encryptPrivateFile(privateRoot, rawAudioSrc, keys, assets)
  }

  const sanitizedConfig: BirthdayConfig = {
    ...source.config,
    music: {
      ...source.config.music,
      customAudioSrc: '',
    },
  }

  const manifest: VaultManifest = {
    version: 1,
    config: sanitizedConfig,
    categories: source.categories,
    items: vaultItems,
    melodyScore: source.melodyScore,
    customAudio,
  }

  const manifestBytes = enc.encode(JSON.stringify(manifest))
  const manifestBin = encryptVaultBinary(
    manifestBytes,
    new Uint8Array(randomBytes(12)),
    keys,
    'manifest',
  )

  return {
    manifestBin,
    assets,
  }
}

export function privateVaultPlugin(): Plugin {
  let projectRoot = process.cwd()

  return {
    name: 'xiaozheng-private-vault',

    configResolved(config) {
      projectRoot = config.root
    },

    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url) {
          next()
          return
        }

        let pathname = req.url.split('?')[0] ?? ''
        try {
          pathname = decodeURIComponent(pathname)
        } catch {
          res.statusCode = 400
          res.end('Bad Request')
          return
        }

        // Prevent direct access to private source files via DevTools in dev mode
        const normalizedPath = pathname.replace(/\\/g, '/').toLowerCase()
        if (
          normalizedPath.startsWith('/src/data/') ||
          normalizedPath.startsWith('/src/private/') ||
          normalizedPath.startsWith('/scripts/') ||
          normalizedPath.includes('/@fs/') &&
            (normalizedPath.includes('/src/data/') ||
              normalizedPath.includes('/src/private/') ||
              normalizedPath.includes('/scripts/'))
        ) {
          res.statusCode = 404
          res.end('Not Found')
          return
        }

        const vaultMatch = pathname.match(/\/vault\/([a-z0-9]+)\.bin$/i)
        if (!vaultMatch) {
          next()
          return
        }

        try {
          const privateRoot = path.resolve(projectRoot, 'src/private')
          const [cfgMod, itemsMod, melodyMod] = await Promise.all([
            server.ssrLoadModule('/src/data/birthdayConfig.ts'),
            server.ssrLoadModule('/src/data/galleryItems.ts'),
            server.ssrLoadModule('/src/data/melodyScore.ts'),
          ])

          const bundle = compileEncryptedVault(privateRoot, {
            config: cfgMod.BIRTHDAY_CONFIG as BirthdayConfig,
            categories: itemsMod.GALLERY_CATEGORIES as GalleryCategoryOption[],
            items: itemsMod.DEFAULT_GALLERY_ITEMS as GalleryItem[],
            melodyScore: melodyMod.MELODY_SCORE as NoteEvent[],
          })

          const targetName = vaultMatch[1]!
          const payload =
            targetName === 'manifest'
              ? bundle.manifestBin
              : bundle.assets.get(`vault/${targetName}.bin`)

          if (!payload) {
            res.statusCode = 404
            res.end('Not Found')
            return
          }

          res.statusCode = 200
          res.setHeader('Content-Type', 'application/octet-stream')
          res.setHeader('Cache-Control', 'no-store')
          res.end(Buffer.from(payload))
        } catch (err) {
          server.config.logger.error(`[private-vault] ${String(err)}`)
          res.statusCode = 500
          res.end('Internal Vault Error')
        }
      })
    },

    generateBundle() {
      const privateRoot = path.resolve(projectRoot, 'src/private')
      const bundle = compileEncryptedVault(privateRoot, {
        config: BIRTHDAY_CONFIG,
        categories: GALLERY_CATEGORIES,
        items: DEFAULT_GALLERY_ITEMS,
        melodyScore: MELODY_SCORE,
      })

      this.emitFile({
        type: 'asset',
        fileName: 'vault/manifest.bin',
        source: bundle.manifestBin,
      })

      for (const [fileName, encryptedBytes] of bundle.assets.entries()) {
        this.emitFile({
          type: 'asset',
          fileName,
          source: encryptedBytes,
        })
      }
    },
  }
}
