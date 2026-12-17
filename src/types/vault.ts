import type { GalleryCategory, GalleryItem } from './gallery'

export interface NoteEvent {
  /** Beat offset from start of loop */
  beat: number
  /** Duration in beats */
  dur: number
  /** MIDI note number for melody */
  melody: number
  /** Optional soft chord accompaniment MIDI notes */
  chord?: number[]
}

export interface BirthdayConfig {
  pageTitle: string
  recipientName: string
  recipientEn: string
  dateLabel: string
  introTitle: string
  introSubtitle: string
  introButtonText: string
  heroBadge: string
  heroTitlePrefix: string
  heroTitleMain: string
  heroSubtitle: string
  albumEyebrow: string
  albumTitle: string
  albumSubtitle: string
  letterEyebrow: string
  letterTitle: string
  letterGreeting: string
  letterParagraphs: string[]
  letterSignoff: string
  music: {
    defaultTrackName: string
    /** 可选：将自定义 MP3 放到 src/private/music/ 下后填 'music/xxx.mp3'，构建时会自动加密打包 */
    customAudioSrc?: string
  }
}

export interface GalleryCategoryOption {
  key: GalleryCategory
  label: string
}

export interface VaultAssetEntry {
  assetId: string
  vaultPath: string
  mimeType: string
}

export interface VaultGalleryItem extends Omit<GalleryItem, 'src'> {
  assetId: string
  vaultPath: string
  mimeType: string
}

export interface VaultManifest {
  version: 1
  config: BirthdayConfig
  categories: GalleryCategoryOption[]
  items: VaultGalleryItem[]
  melodyScore: NoteEvent[]
  customAudio?: VaultAssetEntry
}

export interface UnlockedVault {
  config: BirthdayConfig
  categories: GalleryCategoryOption[]
  items: GalleryItem[]
  melodyScore: NoteEvent[]
  customAudioUrl?: string
  objectUrls: string[]
}
