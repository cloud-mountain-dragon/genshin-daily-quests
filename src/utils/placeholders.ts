import { PhotoCard, PlaceholderTheme, TeyvatRegionId } from '../types';

export interface TeyvatRegionInfo {
  id: TeyvatRegionId;
  name: string;
  subtitle: string;
  elementLabel: string;
  gradient: string;
  accent: string;
}

export const TEYVAT_REGIONS: TeyvatRegionInfo[] = [
  {
    id: 'mondstadt',
    name: '蒙德',
    subtitle: '风起地 · 自由之城',
    elementLabel: '风',
    gradient: 'from-[#2A5C5A] via-[#2F4E5B] to-[#28364A]',
    accent: '#63D6B3',
  },
  {
    id: 'liyue',
    name: '璃月',
    subtitle: '绝云间 · 契约之港',
    elementLabel: '岩',
    gradient: 'from-[#6B532B] via-[#53422D] to-[#2E2D3C]',
    accent: '#F2C15A',
  },
  {
    id: 'inazuma',
    name: '稻妻',
    subtitle: '鸣神岛 · 永恒雷鸣',
    elementLabel: '雷',
    gradient: 'from-[#4F317A] via-[#3F2E61] to-[#24243D]',
    accent: '#B978F6',
  },
  {
    id: 'sumeru',
    name: '须弥',
    subtitle: '道成林 · 智慧之国',
    elementLabel: '草',
    gradient: 'from-[#2D6242] via-[#2A4D3E] to-[#22343A]',
    accent: '#8CD95C',
  },
  {
    id: 'fontaine',
    name: '枫丹',
    subtitle: '枫丹廷 · 正义之水',
    elementLabel: '水',
    gradient: 'from-[#235482] via-[#28436A] to-[#202B45]',
    accent: '#59C7F8',
  },
];

export interface DefaultCompanion {
  id: string;
  name: string;
  title: string;
  accent: string;
  bg: string;
  initial: string;
}

export const DEFAULT_COMPANIONS: DefaultCompanion[] = [
  { id: 'default-furina', name: '芙宁娜', title: '不休独舞', accent: '#59C7F8', bg: '#1E3C66', initial: '芙' },
  { id: 'default-keqing', name: '刻晴', title: '霆霓快雨', accent: '#B978F6', bg: '#3B285C', initial: '刻' },
  { id: 'default-ganyu', name: '甘雨', title: '循循守月', accent: '#8CE0F8', bg: '#24455E', initial: '甘' },
  { id: 'default-fischl', name: '菲谢尔', title: '断罪皇女', accent: '#A678F0', bg: '#2C234B', initial: '菲' },
  { id: 'default-raiden', name: '雷电将军', title: '一心净土', accent: '#C684FF', bg: '#372159', initial: '雷' },
  { id: 'default-nahida', name: '纳西妲', title: '白草净华', accent: '#8FE06C', bg: '#234C38', initial: '纳' },
  { id: 'default-hutao', name: '胡桃', title: '雪霁梅香', accent: '#FF7D66', bg: '#5C2528', initial: '胡' },
  { id: 'default-nilou', name: '妮露', title: '莲光落舞筵', accent: '#5BD4E8', bg: '#1E4A5C', initial: '妮' },
];

export function createDefaultPlaceholderCards(): PhotoCard[] {
  const now = Date.now();
  const defs: Array<{
    id: string;
    characterName: string;
    title: string;
    rarity: 4 | 5;
    theme: PlaceholderTheme;
  }> = [
    {
      id: 'placeholder-furina-5',
      characterName: '芙宁娜',
      title: '孤心沙龙的幕间曲',
      rarity: 5,
      theme: {
        element: 'Hydro',
        primary: '#163A6B',
        secondary: '#2B6CB0',
        accent: '#63D6FF',
        subtitle: 'FONTANA · 众水、众方、众民与众律法的女王',
        constellation: '司颂座',
      },
    },
    {
      id: 'placeholder-raiden-5',
      characterName: '雷电将军',
      title: '一心净土的永恒雷光',
      rarity: 5,
      theme: {
        element: 'Electro',
        primary: '#2A184D',
        secondary: '#5B2C91',
        accent: '#D59BFF',
        subtitle: 'INAZUMA · 雷鸣寂灭，影照永恒',
        constellation: '天下人座',
      },
    },
    {
      id: 'placeholder-ganyu-5',
      characterName: '甘雨',
      title: '绝云间月下清露',
      rarity: 5,
      theme: {
        element: 'Cryo',
        primary: '#1A3B54',
        secondary: '#2E678A',
        accent: '#A8ECFF',
        subtitle: 'LIYUE · 循循守月，霜华满天',
        constellation: '仙麟座',
      },
    },
    {
      id: 'placeholder-keqing-4',
      characterName: '刻晴',
      title: '玉衡星的璃月夜巡',
      rarity: 4,
      theme: {
        element: 'Electro',
        primary: '#312154',
        secondary: '#62429A',
        accent: '#CE9BFF',
        subtitle: 'LIYUE · 剑光如我，斩尽芜杂',
        constellation: '金紫定垂座',
      },
    },
    {
      id: 'placeholder-hutao-4',
      characterName: '胡桃',
      title: '往生堂的蝶火微光',
      rarity: 4,
      theme: {
        element: 'Pyro',
        primary: '#4E1C22',
        secondary: '#8F3234',
        accent: '#FF987A',
        subtitle: 'LIYUE · 蝶引来生，幽炎漫舞',
        constellation: '引蝶座',
      },
    },
    {
      id: 'placeholder-nahida-4',
      characterName: '纳西妲',
      title: '净善宫的梦境初芽',
      rarity: 4,
      theme: {
        element: 'Dendro',
        primary: '#1C4432',
        secondary: '#327550',
        accent: '#A7F279',
        subtitle: 'SUMERU · 智慧之殿，万叶知心',
        constellation: '智慧主座',
      },
    },
    {
      id: 'placeholder-fischl-4',
      characterName: '菲谢尔',
      title: '断罪皇女的幽夜咏叹',
      rarity: 4,
      theme: {
        element: 'Electro',
        primary: '#231D46',
        secondary: '#4B3A86',
        accent: '#BDA1FF',
        subtitle: 'MONDSTADT · 幽夜净土的断罪之眼',
        constellation: '幻鸦座',
      },
    },
    {
      id: 'placeholder-nilou-4',
      characterName: '妮露',
      title: '祖拜尔剧场的莲舞',
      rarity: 4,
      theme: {
        element: 'Hydro',
        primary: '#194557',
        secondary: '#2A7A8C',
        accent: '#7EE8F5',
        subtitle: 'SUMERU · 莲光落舞筵，清波映柔情',
        constellation: '睡莲座',
      },
    },
  ];

  return defs.map((d, idx) => ({
    id: d.id,
    characterName: d.characterName,
    title: d.title,
    rarity: d.rarity,
    unlocked: false,
    isPlaceholder: true,
    placeholderTheme: d.theme,
    createdAt: now - (defs.length - idx) * 1000,
  }));
}

/**
 * 为纯色/矢量占位卡片动态生成离线可下载的高清 SVG Data URL
 */
export function buildPlaceholderSvgDataUrl(card: PhotoCard): string {
  const theme = card.placeholderTheme ?? {
    element: 'Hydro',
    primary: '#243554',
    secondary: '#3C588A',
    accent: '#D3BC8E',
    subtitle: 'TEYVAT ARCHIVE',
    constellation: '旅人座',
  };
  const starColor = card.rarity === 5 ? '#FFB13F' : '#A256E1';
  const stars = '★'.repeat(card.rarity);
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 840" width="600" height="840">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${theme.primary}"/>
      <stop offset="55%" stop-color="${theme.secondary}"/>
      <stop offset="100%" stop-color="#1A1E2D"/>
    </linearGradient>
    <radialGradient id="halo" cx="50%" cy="38%" r="48%">
      <stop offset="0%" stop-color="${theme.accent}" stop-opacity="0.45"/>
      <stop offset="65%" stop-color="${starColor}" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="goldBorder" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F6E3B4"/>
      <stop offset="50%" stop-color="${starColor}"/>
      <stop offset="100%" stop-color="#D3BC8E"/>
    </linearGradient>
  </defs>
  <rect width="600" height="840" fill="url(#bg)"/>
  <rect width="600" height="840" fill="url(#halo)"/>
  <!-- Celestial rings -->
  <circle cx="300" cy="330" r="195" fill="none" stroke="${theme.accent}" stroke-opacity="0.22" stroke-width="1.5" stroke-dasharray="6 8"/>
  <circle cx="300" cy="330" r="150" fill="none" stroke="#ECE5D8" stroke-opacity="0.2" stroke-width="1"/>
  <polygon points="300,145 322,308 485,330 322,352 300,515 278,352 115,330 278,308" fill="${theme.accent}" fill-opacity="0.16"/>
  <polygon points="300,205 316,314 425,330 316,346 300,455 284,346 175,330 284,314" fill="#FFFDF6" fill-opacity="0.22"/>
  <!-- Outer frame -->
  <rect x="24" y="24" width="552" height="792" rx="22" fill="none" stroke="url(#goldBorder)" stroke-width="3" stroke-opacity="0.85"/>
  <rect x="36" y="36" width="528" height="768" rx="14" fill="none" stroke="#ECE5D8" stroke-width="1" stroke-opacity="0.35"/>
  <!-- Emblem Circle -->
  <circle cx="300" cy="330" r="88" fill="#1D2233" fill-opacity="0.58" stroke="url(#goldBorder)" stroke-width="2.5"/>
  <text x="300" y="362" text-anchor="middle" font-size="88" font-family="Georgia, 'Noto Serif SC', serif" fill="#F8F2E4" font-weight="700">${esc(card.characterName.slice(0, 1))}</text>
  <!-- Top Badge -->
  <text x="300" y="88" text-anchor="middle" font-size="22" letter-spacing="6" fill="${starColor}" font-family="sans-serif">${stars}</text>
  <text x="300" y="118" text-anchor="middle" font-size="14" letter-spacing="4" fill="#ECE5D8" fill-opacity="0.72" font-family="sans-serif">${esc(theme.constellation)} · 示例收藏卡</text>
  <!-- Bottom Plate -->
  <rect x="52" y="592" width="496" height="176" rx="16" fill="#1E2333" fill-opacity="0.76" stroke="#D3BC8E" stroke-opacity="0.45" stroke-width="1.5"/>
  <text x="300" y="650" text-anchor="middle" font-size="40" font-weight="700" fill="#F7F1E3" font-family="'Noto Serif SC', 'PingFang SC', serif">${esc(card.characterName)}</text>
  <text x="300" y="694" text-anchor="middle" font-size="22" fill="#D3BC8E" font-family="'PingFang SC', sans-serif">「${esc(card.title)}」</text>
  <text x="300" y="738" text-anchor="middle" font-size="13" letter-spacing="1.5" fill="#C7CFDF" font-family="sans-serif">${esc(theme.subtitle)}</text>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
