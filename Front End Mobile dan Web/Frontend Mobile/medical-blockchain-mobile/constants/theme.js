// ================================================================
// TEMA WARNA - Sistem Rekam Medis UNDIP
// Skema warna: Biru UNDIP + Teal Medis
// ================================================================

export const Colors = {
  // Primary - Biru UNDIP
  primary: '#1565C0',
  primaryLight: '#1E88E5',
  primaryDark: '#0D47A1',
  primaryBg: '#E3F2FD',

  // Secondary - Teal (Kesehatan)
  secondary: '#00897B',
  secondaryLight: '#26A69A',
  secondaryBg: '#E0F2F1',

  // Background
  background: '#F0F4F8',
  surface: '#FFFFFF',
  card: '#FFFFFF',

  // Text
  textPrimary: '#1A237E',
  textSecondary: '#546E7A',
  textMuted: '#90A4AE',
  textWhite: '#FFFFFF',

  // Status
  success: '#2E7D32',
  successBg: '#E8F5E9',
  successLight: '#66BB6A',
  warning: '#E65100',
  warningBg: '#FFF3E0',
  warningLight: '#FFA726',
  error: '#C62828',
  errorBg: '#FFEBEE',
  info: '#1565C0',
  infoBg: '#E3F2FD',

  // Border & Divider
  border: '#E0E0E0',
  divider: '#EEEEEE',

  // Blockchain indicator
  blockchain: '#7B1FA2',
  blockchainBg: '#F3E5F5',
};

export const Fonts = {
  sizes: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    xxl: 24,
    xxxl: 28,
  },
  weights: {
    regular: '400',
    medium: '500',
    semiBold: '600',
    bold: '700',
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
};

export const Shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
};
