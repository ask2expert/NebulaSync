export const Colors = {
  // Primary brand
  primary: '#6C63FF',
  primaryDark: '#4A42D0',
  primaryLight: '#8B85FF',
  primaryGhost: 'rgba(108, 99, 255, 0.12)',

  // Semantic
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#F44336',
  info: '#2196F3',

  // Call interface
  callGreen: '#25D366',
  callRed: '#E53935',
  callYellow: '#FFB300',
  callMute: '#546E7A',

  // Backgrounds
  bgDark: '#0A0A1A',
  bgCard: '#13132A',
  bgSurface: '#1C1C3A',
  bgElevated: '#232345',

  // Text
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255,255,255,0.65)',
  textTertiary: 'rgba(255,255,255,0.35)',
  textDisabled: 'rgba(255,255,255,0.2)',

  // Borders
  border: 'rgba(255,255,255,0.08)',
  borderFocus: 'rgba(108, 99, 255, 0.6)',

  // Overlays
  overlay: 'rgba(0,0,0,0.7)',
  shimmer: 'rgba(255,255,255,0.05)',
};

export const Typography = {
  // Font sizes
  xs: 11,
  sm: 13,
  base: 15,
  md: 17,
  lg: 20,
  xl: 24,
  '2xl': 28,
  '3xl': 34,
  '4xl': 40,

  // Line heights
  lineHeightTight: 1.2,
  lineHeightNormal: 1.5,
  lineHeightRelaxed: 1.75,

  // Font weights (as string for RN)
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  extrabold: '800' as const,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
  '5xl': 64,
};

export const Radii = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  '2xl': 28,
  full: 999,
};

export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  lg: {
    shadowColor: '#6C63FF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
};
