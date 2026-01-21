// TESTOLITE Performance Tracker - Premium Design System Tokens
// Unified Montserrat typography + Dark theme

export const colors = {
  // Background (near-black foundation)
  bg: {
    primary: '#0B0B0D',     // Main background - near-black
    secondary: '#131316',   // Cards - subtle elevation
    tertiary: '#1A1A1A',    // Surface2 - elevated sections
    elevated: '#222226',    // Interactive elements
  },

  // Text
  text: {
    primary: '#F2F2F2',     // Main text - warm white
    secondary: '#9AA0A6',   // Muted text
    tertiary: '#6B7280',    // Tertiary/hints
    disabled: '#4B5563',    // Disabled state
  },

  // Accent (TESTOLITE Red)
  accent: {
    primary: '#E63946',     // Primary accent red
    hover: '#CF2F3C',       // Darker hover state
    light: '#FF4D5A',       // Lighter variant
    urgency: '#CF0606',     // Urgency red - CTAs only, 1 per screen
  },

  // Tech Accent (small UI elements only)
  tech: {
    blue: '#00AEEF',        // Tech accent - sparingly for data/charts
    blueDim: 'rgba(0, 174, 239, 0.3)', // Dimmed tech accent
  },

  // Status
  status: {
    on: '#10B981',          // Green - System ON
    warming: '#F59E0B',     // Amber - Warming
    offline: '#6B7280',     // Gray - Offline
    onGlow: 'rgba(16, 185, 129, 0.3)', // Green glow
    warmingGlow: 'rgba(245, 158, 11, 0.3)', // Amber glow
  },

  // Borders
  border: {
    default: '#2A2A2F',     // Subtle border
    focus: '#E63946',       // Focus state
    subtle: '#1F1F24',      // Very subtle
  },

  // Semantic
  success: '#10B981',
  warning: '#F59E0B',
  error: '#E63946',
};

// 8pt grid spacing system
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
};

// Premium rounded corners
export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,        // Cards - premium rounded
  xxl: 24,       // Extra rounded
  full: 9999,    // Pill shapes
};

// Font family constants - Montserrat ONLY
export const fontFamily = {
  regular: 'Montserrat_400Regular',
  medium: 'Montserrat_500Medium',
  semiBold: 'Montserrat_600SemiBold',
  bold: 'Montserrat_700Bold',
};

// Typography with Montserrat throughout
export const typography = {
  // Hero headlines
  hero: {
    fontFamily: fontFamily.bold,
    fontSize: 42,
    lineHeight: 48,
    letterSpacing: -0.5,
  },
  // Large display
  display: {
    fontFamily: fontFamily.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.3,
  },
  // Section headers
  h1: {
    fontFamily: fontFamily.bold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: 0,
  },
  // Card titles
  h2: {
    fontFamily: fontFamily.semiBold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: 0,
  },
  // Subtitles
  h3: {
    fontFamily: fontFamily.semiBold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: 0,
  },
  // Body text
  body: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
  },
  // Emphasized body
  bodyBold: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    lineHeight: 24,
  },
  // Secondary text
  small: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  // Small emphasized
  smallBold: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  // Captions/timestamps
  caption: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  // Labels (UPPERCASE)
  label: {
    fontFamily: fontFamily.semiBold,
    fontSize: 11,
    lineHeight: 14,
    textTransform: 'uppercase' as const,
    letterSpacing: 1.2,
  },
  // Metric numbers
  metric: {
    fontFamily: fontFamily.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  // Large metric numbers
  metricLarge: {
    fontFamily: fontFamily.bold,
    fontSize: 42,
    lineHeight: 48,
    letterSpacing: -0.5,
  },
};

// Shadow styles for iOS + Android elevation
export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 0,
  }),
};

// Animation timing
export const animation = {
  fast: 150,
  normal: 250,
  slow: 400,
  spring: {
    damping: 15,
    stiffness: 150,
    mass: 1,
  },
  springBouncy: {
    damping: 12,
    stiffness: 200,
    mass: 0.8,
  },
};
