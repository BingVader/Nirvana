export const COLORS = {
  bg: '#0F172A',
  bgDeep: '#0B1120',
  card: '#1E293B',
  cardBorder: 'rgba(51, 65, 85, 0.7)',
  emerald: '#10B981',
  emeraldLight: '#34D399',
  emeraldSage: '#065F46',
  emeraldMid: '#059669',
  emeraldBg: 'rgba(16, 185, 129, 0.14)',
  emeraldBorder: 'rgba(52, 211, 153, 0.35)',
  amber: '#F59E0B',
  amberLight: '#FBBF24',
  amberBg: 'rgba(245, 158, 11, 0.14)',
  amberBorder: 'rgba(245, 158, 11, 0.35)',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textDim: '#64748B',
  slate800: '#1E293B',
  slate700: '#334155',
};

export interface HobbyColorTheme {
  key: string;
  label: string;
  base: string;
  light: string;
  bg: string;
  border: string;
  shades: [string, string, string, string]; // [0m, 1-15m, 16-45m, 45+m]
}

export const HOBBY_COLOR_THEMES: Record<string, HobbyColorTheme> = {
  emerald: {
    key: 'emerald',
    label: 'Emerald',
    base: '#10B981',
    light: '#34D399',
    bg: 'rgba(16, 185, 129, 0.15)',
    border: 'rgba(52, 211, 153, 0.35)',
    shades: ['#1E293B', '#065F46', '#059669', '#34D399'],
  },
  amber: {
    key: 'amber',
    label: 'Amber',
    base: '#F59E0B',
    light: '#FBBF24',
    bg: 'rgba(245, 158, 11, 0.15)',
    border: 'rgba(251, 191, 36, 0.35)',
    shades: ['#1E293B', '#78350F', '#D97706', '#FBBF24'],
  },
  sky: {
    key: 'sky',
    label: 'Sky',
    base: '#0EA5E9',
    light: '#38BDF8',
    bg: 'rgba(14, 165, 233, 0.15)',
    border: 'rgba(56, 189, 248, 0.35)',
    shades: ['#1E293B', '#0C4A6E', '#0284C7', '#38BDF8'],
  },
  violet: {
    key: 'violet',
    label: 'Violet',
    base: '#8B5CF6',
    light: '#A78BFA',
    bg: 'rgba(139, 92, 246, 0.15)',
    border: 'rgba(167, 139, 250, 0.35)',
    shades: ['#1E293B', '#4C1D95', '#7C3AED', '#A78BFA'],
  },
  rose: {
    key: 'rose',
    label: 'Rose',
    base: '#F43F5E',
    light: '#FB7185',
    bg: 'rgba(244, 63, 94, 0.15)',
    border: 'rgba(251, 113, 133, 0.35)',
    shades: ['#1E293B', '#881337', '#E11D48', '#FB7185'],
  },
  teal: {
    key: 'teal',
    label: 'Teal',
    base: '#14B8A6',
    light: '#2DD4BF',
    bg: 'rgba(20, 184, 166, 0.15)',
    border: 'rgba(45, 212, 191, 0.35)',
    shades: ['#1E293B', '#134E4A', '#0D9488', '#2DD4BF'],
  },
};

export const HOBBY_COLOR_OPTIONS = Object.values(HOBBY_COLOR_THEMES);

export function getHobbyTheme(colorKey?: string): HobbyColorTheme {
  if (colorKey && HOBBY_COLOR_THEMES[colorKey]) {
    return HOBBY_COLOR_THEMES[colorKey];
  }
  return HOBBY_COLOR_THEMES.emerald;
}
