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
  bytesToBase64Url,
  deriveAssetIdHash,
  encryptVaultBinary,
  type VaultSubkeys,
} from '../src/utils/vaultCrypto'
import { resolveBuildVaultSubkeys } from './vaultSecret'

const VIRTUAL_MANIFEST_ID = 'virtual:vault-manifest'
const RESOLVED_VIRTUAL_MANIFEST_ID = '\0virtual:vault-manifest'

const enc = new TextEncoder()

interface VaultSourceData {
  config: BirthdayConfig
  categories: GalleryCategoryOption[]
  items: GalleryItem[]
  melodyScore: NoteEvent[]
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

function buildAssetEntry(
  privateRoot: string,
  rawPath: string,
  keys: VaultSubkeys,
  assetFileMap: Map<string, { absPath: string; assetId: string }>,
): VaultAssetEntry {
  const normalized = normalizeRelativeAssetPath(rawPath)
  const absPath = resolvePrivateFilePath(privateRoot, normalized)
  const assetId = deriveAssetIdHash(keys.macKey, normalized)
  const vaultPath = `vault/${assetId}.bin`
  const mimeType = getMimeType(absPath)

  assetFileMap.set(vaultPath, { absPath, assetId })

  return {
    assetId,
    vaultPath,
    mimeType,
  }
}

function buildManifestPacket(
  privateRoot: string,
  source: VaultSourceData,
): {
  manifestPacket: Uint8Array
  assetFileMap: Map<string, { absPath: string; assetId: string }>
} {
  const keys = resolveBuildVaultSubkeys()
  const assetFileMap = new Map<string, { absPath: string; assetId: string }>()

  const vaultItems: VaultGalleryItem[] = source.items.map((item) => {
    const { src, ...rest } = item
    const entry = buildAssetEntry(privateRoot, src, keys, assetFileMap)
    return {
      ...rest,
      ...entry,
    }
  })

  let customAudio: VaultAssetEntry | undefined
  const rawAudioSrc = source.config.music.customAudioSrc?.trim()
  if (rawAudioSrc) {
    customAudio = buildAssetEntry(privateRoot, rawAudioSrc, keys, assetFileMap)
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
  const manifestPacket = encryptVaultBinary(
    manifestBytes,
    new Uint8Array(randomBytes(8)),
    keys,
    'manifest',
  )

  return { manifestPacket, assetFileMap }
}

export function privateVaultPlugin(): Plugin {
  let projectRoot = process.cwd()
  let devServer: import('vite').ViteDevServer | null = null

  return {
    name: 'xiaozheng-private-vault',

    configResolved(config) {
      projectRoot = config.root
    },

    resolveId(id) {
      if (id === VIRTUAL_MANIFEST_ID) {
        return RESOLVED_VIRTUAL_MANIFEST_ID
      }
      return null
    },

    async load(id) {
      if (id !== RESOLVED_VIRTUAL_MANIFEST_ID) return null
      const privateRoot = path.resolve(projectRoot, 'src/private')
      let source: VaultSourceData = {
        config: BIRTHDAY_CONFIG,
        categories: GALLERY_CATEGORIES,
        items: DEFAULT_GALLERY_ITEMS,
        melodyScore: MELODY_SCORE,
      }
      if (devServer) {
        const [cfgMod, itemsMod, melodyMod] = await Promise.all([
          devServer.ssrLoadModule('/src/data/birthdayConfig.ts'),
          devServer.ssrLoadModule('/src/data/galleryItems.ts'),
          devServer.ssrLoadModule('/src/data/melodyScore.ts'),
        ])
        source = {
          config: cfgMod.BIRTHDAY_CONFIG as BirthdayConfig,
          categories: itemsMod.GALLERY_CATEGORIES as GalleryCategoryOption[],
          items: itemsMod.DEFAULT_GALLERY_ITEMS as GalleryItem[],
          melodyScore: melodyMod.MELODY_SCORE as NoteEvent[],
        }
      }
      const { manifestPacket } = buildManifestPacket(privateRoot, source)
      const encoded = bytesToBase64Url(manifestPacket)
      return `export const ENCRYPTED_MANIFEST_B64 = ${JSON.stringify(encoded)};\n`
    },

    handleHotUpdate({ file, server }) {
      const normalized = file.replace(/\\/g, '/')
      if (normalized.includes('/src/data/')) {
        const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_MANIFEST_ID)
        if (mod) {
          server.moduleGraph.invalidateModule(mod)
          server.ws.send({ type: 'full-reload' })
        }
      }
    },

    configureServer(server) {
      devServer = server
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

        const normalizedPath = pathname.replace(/\\/g, '/').toLowerCase()
        if (
          normalizedPath.startsWith('/src/data/') ||
          normalizedPath.startsWith('/src/private/') ||
          normalizedPath.startsWith('/scripts/') ||
          (normalizedPath.includes('/@fs/') &&
            (normalizedPath.includes('/src/data/') ||
              normalizedPath.includes('/src/private/') ||
              normalizedPath.includes('/scripts/')))
        ) {
          res.statusCode = 404
          res.end('Not Found')
          return
        }

        const vaultMatch = pathname.match(/\/vault\/([a-f0-9]+)\.bin$/i)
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

          const { assetFileMap } = buildManifestPacket(privateRoot, {
            config: cfgMod.BIRTHDAY_CONFIG as BirthdayConfig,
            categories: itemsMod.GALLERY_CATEGORIES as GalleryCategoryOption[],
            items: itemsMod.DEFAULT_GALLERY_ITEMS as GalleryItem[],
            melodyScore: melodyMod.MELODY_SCORE as NoteEvent[],
          })

          const vaultPath = `vault/${vaultMatch[1]!}.bin`
          const target = assetFileMap.get(vaultPath)
          if (!target) {
            res.statusCode = 404
            res.end('Not Found')
            return
          }

          const keys = resolveBuildVaultSubkeys()
          const rawBytes = new Uint8Array(readFileSync(target.absPath))
          const encrypted = encryptVaultBinary(
            rawBytes,
            new Uint8Array(randomBytes(8)),
            keys,
            `asset:${target.assetId}`,
          )

          res.statusCode = 200
          res.setHeader('Content-Type', 'application/octet-stream')
          res.setHeader('Cache-Control', 'no-store')
          res.end(Buffer.from(encrypted))
        } catch (err) {
          server.config.logger.error(`[private-vault] ${String(err)}`)
          res.statusCode = 500
          res.end('Internal Vault Error')
        }
      })
    },

    generateBundle() {
      const privateRoot = path.resolve(projectRoot, 'src/private')
      const keys = resolveBuildVaultSubkeys()
      const { assetFileMap } = buildManifestPacket(privateRoot, {
        config: BIRTHDAY_CONFIG,
        categories: GALLERY_CATEGORIES,
        items: DEFAULT_GALLERY_ITEMS,
        melodyScore: MELODY_SCORE,
      })

      for (const [fileName, target] of assetFileMap.entries()) {
        const rawBytes = new Uint8Array(readFileSync(target.absPath))
        const encryptedBytes = encryptVaultBinary(
          rawBytes,
          new Uint8Array(randomBytes(8)),
          keys,
          `asset:${target.assetId}`,
        )
        this.emitFile({
          type: 'asset',
          fileName,
          source: encryptedBytes,
        })
      }
    },
  }
}
