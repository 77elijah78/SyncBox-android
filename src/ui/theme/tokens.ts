export interface ThemeColors {
  isDark: boolean;
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceRecessed: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  violet: string;
  violetSoft: string;
  dockBackground: string;
  bezelFill: string;
  bezelGrid: string;
}

export const DARK_THEME: ThemeColors = {
  isDark: true,
  background: '#090C12',
  surface: '#111621',
  surfaceElevated: '#171E2C',
  surfaceRecessed: '#0C1018',
  border: '#1F293A',
  borderStrong: '#2D3B54',
  textPrimary: '#F1F5F9',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  accent: '#00E5FF',
  accentSoft: 'rgba(0, 229, 255, 0.14)',
  accentText: '#04131A',
  success: '#10B981',
  successSoft: 'rgba(16, 185, 129, 0.15)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  danger: '#F43F5E',
  dangerSoft: 'rgba(244, 63, 94, 0.16)',
  violet: '#A855F7',
  violetSoft: 'rgba(168, 85, 247, 0.16)',
  dockBackground: '#0D121B',
  bezelFill: '#070A0F',
  bezelGrid: '#182232',
};

export const LIGHT_THEME: ThemeColors = {
  isDark: false,
  background: '#F1F5F9',
  surface: '#FFFFFF',
  surfaceElevated: '#F8FAFC',
  surfaceRecessed: '#E2E8F0',
  border: '#CBD5E1',
  borderStrong: '#94A3B8',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  accent: '#0284C7',
  accentSoft: 'rgba(2, 132, 199, 0.12)',
  accentText: '#FFFFFF',
  success: '#059669',
  successSoft: 'rgba(5, 150, 105, 0.12)',
  warning: '#D97706',
  warningSoft: 'rgba(217, 119, 6, 0.13)',
  danger: '#E11D48',
  dangerSoft: 'rgba(225, 29, 72, 0.12)',
  violet: '#7C3AED',
  violetSoft: 'rgba(124, 58, 237, 0.12)',
  dockBackground: '#FFFFFF',
  bezelFill: '#0F172A',
  bezelGrid: '#1E293B',
};

export const SPACING = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

export const RADIUS = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;
