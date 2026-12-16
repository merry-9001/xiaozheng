export interface BirthdayConfig {
  recipientName: string
  recipientEn: string
  dateLabel: string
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
    /** 可选：将自定义 MP3 放到 public/music/ 下后填 `${import.meta.env.BASE_URL}music/xxx.mp3` */
    customAudioSrc?: string
  }
}

export const BIRTHDAY_CONFIG: BirthdayConfig = {
  recipientName: '小郑',
  recipientEn: 'XIAOZHENG',
  dateLabel: 'STARLIGHT BIRTHDAY EDITION',
  heroBadge: 'HAPPY BIRTHDAY',
  heroTitlePrefix: '祝小郑',
  heroTitleMain: '生日快乐',
  heroSubtitle: '愿今夜漫天星火与温柔烛光，都只为你而亮。\n新的一岁，所行皆坦途，所愿皆如期。',
  albumEyebrow: 'MEMORY ALBUM',
  albumTitle: '专属回忆',
  albumSubtitle: '左右滑动翻看光影瞬间，每一帧都是值得珍藏的星夜记忆',
  letterEyebrow: 'BIRTHDAY LETTER',
  letterTitle: '写给小郑的星夜寄语',
  letterGreeting: '亲爱的小郑：',
  letterParagraphs: [
    '愿自媒体一路长虹，作品爆款不断，收获更多喜欢与认可。',
    '愿工作顺顺利利，事事称心，前路坦荡少烦恼。',
    '愿天天开心，自在快乐，把每一天都过成喜欢的样子。',
  ],
  letterSignoff: '祝小郑生日快乐，新的一岁一切都好',
  music: {
    defaultTrackName: '星夜八音盒 · 生日快乐',
    customAudioSrc: '',
  },
}
