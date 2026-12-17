import type { GalleryItem } from '../types/gallery'
import type { GalleryCategoryOption } from '../types/vault'

export const GALLERY_CATEGORIES: GalleryCategoryOption[] = [
  { key: 'all', label: '全部回忆' },
  { key: 'starlight', label: '星夜浪漫' },
  { key: 'journey', label: '山海同行' },
  { key: 'glow', label: '暖金时刻' },
  { key: 'night', label: '霓虹夜色' },
]

/**
 * src 路径相对于 src/private/ 目录，构建与开发服务会自动将其加密为不可直接读取的二进制资源，
 * 未输入正确口令前不会暴露任何原始文件名、图片内容或文字信息。
 */
export const DEFAULT_GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'golden-coast',
    title: '落日熔金 · 温柔暮色',
    subtitle: '把这一刻的琥珀色夕阳送给你，愿你往后的每一个黄昏都温柔而炽热。',
    category: 'glow',
    categoryLabel: '暖金时刻',
    src: 'gallery/golden-coast.jpg',
    accentColor: '#f5c77a',
    secondaryColor: '#f29ca3',
    location: 'MEMORY · 01 · GOLDEN HOUR',
    tags: ['日落浪漫', '生日祝福', '暖金光影'],
  },
  {
    id: 'aurora-peaks',
    title: '极光星河 · 赴约远方',
    subtitle: '抬头是整片会呼吸的星空与极光，愿新的一岁能陪你去看更多辽阔山海。',
    category: 'journey',
    categoryLabel: '山海同行',
    src: 'gallery/aurora-peaks.jpg',
    accentColor: '#fcd34d',
    secondaryColor: '#a78bfa',
    location: 'MEMORY · 02 · STARLIGHT',
    tags: ['星辰大海', '远方约定', '极光夜色'],
  },
  {
    id: 'nebula-dream',
    title: '深空星愿 · 宇宙浪漫',
    subtitle: '亿万星尘在夜空悄然绽放，祝你永远保有好奇心，永远向着光亮奔跑。',
    category: 'starlight',
    categoryLabel: '星夜浪漫',
    src: 'gallery/nebula-dream.jpg',
    accentColor: '#f5c77a',
    secondaryColor: '#f472b6',
    location: 'MEMORY · 03 · DEEP NIGHT',
    tags: ['满天星火', '专属星愿', '梦幻星云'],
  },
  {
    id: 'cyber-tokyo',
    title: '灯火阑珊 · 夜色漫游',
    subtitle: '穿过热闹璀璨的城市街角，烟火人间里，最想祝你永远平安喜乐。',
    category: 'night',
    categoryLabel: '霓虹夜色',
    src: 'gallery/cyber-tokyo.jpg',
    accentColor: '#fbbf24',
    secondaryColor: '#fb7185',
    location: 'MEMORY · 04 · CITY NIGHT',
    tags: ['城市灯火', '浪漫夜游', '烟火气'],
  },
  {
    id: 'future-arch',
    title: '暮蓝光束 · 岁月留白',
    subtitle: '安静的光影洒在温柔的弧线之上，愿你的新岁既有热烈惊喜，也有清欢宁静。',
    category: 'glow',
    categoryLabel: '暖金时刻',
    src: 'gallery/future-arch.jpg',
    accentColor: '#f5c77a',
    secondaryColor: '#93c5fd',
    location: 'MEMORY · 05 · SERENE LIGHT',
    tags: ['温柔光影', '岁月静好', '光阴故事'],
  },
  {
    id: 'prism-glass',
    title: '流光棱镜 · 闪耀新岁',
    subtitle: '像折射出万千色彩的星光水晶，愿你的每一面都自带光芒，独一无二。',
    category: 'starlight',
    categoryLabel: '星夜浪漫',
    src: 'gallery/prism-glass.jpg',
    accentColor: '#f9a8d4',
    secondaryColor: '#f5c77a',
    location: 'MEMORY · 06 · SHINING YEAR',
    tags: ['流光溢彩', '独一无二', '生日快乐'],
  },
]
