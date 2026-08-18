/**
 * CampusHub design tokens — ported from tasarım.zip/shared/tokens.css
 * Kullanım: import { colors, spacing, radius, type } from '@/lib/tokens'
 */
export const colors = {
  // Brand
  yeditepeBlue: '#0B3D91',
  yeditepeBlueDark: '#072860',
  yeditepeBlueLight: '#1E5FD6',
  yeditepeBlue50: '#E8EFFC',
  yeditepeBlue100: '#CFDCF7',
  yeditepeBlue200: '#9AB5EC',
  yeditepeBlue300: '#5E86DC',

  // Accent
  coral: '#FF5B5B',
  lime: '#C6F24E',
  sunshine: '#FFCB3D',
  lavender: '#A78BFA',
  pink: '#FF7AB6',
  teal: '#2DD4BF',

  // Neutrals
  bg: '#FFFFFF',
  bgSubtle: '#F6F7FB',
  bgMuted: '#EDEFF5',
  surface: '#FFFFFF',
  surface2: '#FAFBFE',
  border: '#E4E7EF',
  borderStrong: '#CBD0DC',
  text: '#0A1530',
  textSecondary: '#4B5572',
  textTertiary: '#8892A8',
  textOnBrand: '#FFFFFF',

  success: '#17B26A',
  warning: '#F79009',
  danger: '#F04438',
} as const;

export const spacing = {
  s1: 4,
  s2: 8,
  s3: 12,
  s4: 16,
  s5: 20,
  s6: 24,
  s8: 32,
  s10: 40,
  s12: 48,
  s16: 64,
} as const;

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  xxl: 36,
  full: 999,
} as const;

export const type = {
  display: { fontSize: 40, fontWeight: '800' as const, letterSpacing: -1.2, lineHeight: 42 },
  h1: { fontSize: 32, fontWeight: '800' as const, letterSpacing: -0.8, lineHeight: 36 },
  h2: { fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.5, lineHeight: 30 },
  h3: { fontSize: 20, fontWeight: '700' as const, letterSpacing: -0.3, lineHeight: 26 },
  h4: { fontSize: 17, fontWeight: '700' as const, letterSpacing: -0.2, lineHeight: 22 },
  body: { fontSize: 15, fontWeight: '500' as const, lineHeight: 22 },
  bodySm: { fontSize: 14, fontWeight: '500' as const, lineHeight: 20 },
  label: { fontSize: 12, fontWeight: '700' as const, letterSpacing: 0.72, textTransform: 'uppercase' as const },
  caption: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
} as const;

export const shadow = {
  sm: {
    shadowColor: '#0A1530',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: '#0A1530',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 6,
  },
  brand: {
    shadowColor: '#0B3D91',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 28,
    elevation: 10,
  },
  coral: {
    shadowColor: '#FF5B5B',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 28,
    elevation: 10,
  },
} as const;
