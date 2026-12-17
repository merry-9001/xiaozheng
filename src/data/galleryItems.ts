import type { GalleryItem } from '../types/gallery'
import type { GalleryCategoryOption } from '../types/vault'

export const GALLERY_CATEGORIES: GalleryCategoryOption[] = [
  { key: 'all', label: '全部祝福' },
  { key: 'starlight', label: '喜乐常在' },
  { key: 'journey', label: '福寿安康' },
  { key: 'glow', label: '平安健康' },
  { key: 'night', label: '幸福美满' },
]

/**
 * src 路径相对于 src/private/ 目录，构建与开发服务会自动将其加密为不可直接读取的二进制资源，
 * 未输入正确口令前不会暴露任何原始文件名、图片内容或文字信息。
 */
export const DEFAULT_GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'golden-coast',
    title: '岁岁平安 · 温暖常伴',
    subtitle: '愿温暖阳光常伴左右，每天都有好心情，平安健康。',
    category: 'glow',
    categoryLabel: '平安健康',
    src: 'gallery/golden-coast.jpg',
    accentColor: '#f5c77a',
    secondaryColor: '#f29ca3',
    location: 'BLESSING · 01',
    tags: ['身体健康', '岁岁平安', '笑口常开'],
  },
  {
    id: 'aurora-peaks',
    title: '福寿安康 · 顺遂无忧',
    subtitle: '愿生活舒心顺意，身体硬朗，每一天都轻松自在。',
    category: 'journey',
    categoryLabel: '福寿安康',
    src: 'gallery/aurora-peaks.jpg',
    accentColor: '#fcd34d',
    secondaryColor: '#a78bfa',
    location: 'BLESSING · 02',
    tags: ['福寿安康', '顺遂无忧', '天天开心'],
  },
  {
    id: 'nebula-dream',
    title: '喜乐常在 · 心想事成',
    subtitle: '愿所有美好如期而至，事事顺心，笑容常在。',
    category: 'starlight',
    categoryLabel: '喜乐常在',
    src: 'gallery/nebula-dream.jpg',
    accentColor: '#f5c77a',
    secondaryColor: '#f472b6',
    location: 'BLESSING · 03',
    tags: ['心想事成', '喜乐常在', '万事胜意'],
  },
  {
    id: 'cyber-tokyo',
    title: '阖家幸福 · 喜乐安宁',
    subtitle: '愿人间烟火温暖如常，四季平安，幸福美满。',
    category: 'night',
    categoryLabel: '幸福美满',
    src: 'gallery/cyber-tokyo.jpg',
    accentColor: '#fbbf24',
    secondaryColor: '#fb7185',
    location: 'BLESSING · 04',
    tags: ['阖家幸福', '四季平安', '温馨常伴'],
  },
  {
    id: 'future-arch',
    title: '岁月静好 · 自在舒心',
    subtitle: '愿日子不慌不忙，生活安稳舒心，常伴欢声笑语。',
    category: 'glow',
    categoryLabel: '平安健康',
    src: 'gallery/future-arch.jpg',
    accentColor: '#f5c77a',
    secondaryColor: '#93c5fd',
    location: 'BLESSING · 05',
    tags: ['岁月静好', '自在舒心', '平安喜乐'],
  },
  {
    id: 'prism-glass',
    title: '万事如意 · 年年顺遂',
    subtitle: '祝妈妈天天开心，愿往后每一天都健康顺遂，万事如意。',
    category: 'starlight',
    categoryLabel: '喜乐常在',
    src: 'gallery/prism-glass.jpg',
    accentColor: '#f9a8d4',
    secondaryColor: '#f5c77a',
    location: 'BLESSING · 06',
    tags: ['天天开心', '年年如意', '健康长寿'],
  },
]
