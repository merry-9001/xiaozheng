export type GalleryCategory = 'all' | 'cyber' | 'nature' | 'art' | 'architecture'

export type ViewMode = 'deck' | 'grid'

export interface GalleryItem {
  id: string
  title: string
  subtitle: string
  category: Exclude<GalleryCategory, 'all'>
  categoryLabel: string
  src: string
  accentColor: string
  secondaryColor: string
  location: string
  tags: string[]
  isCustom?: boolean
}
