/**
 * Spoticheck design tokens.
 *
 * Direction: flat dark fintech. A cool slate canvas, surfaces separated by
 * hairline borders rather than elevation, and a single saturated amber reserved
 * for money and primary actions. Status colours stay reserved for payment
 * state only: green means paid, red means overdue, unpaid is a quiet neutral.
 *
 * Contrast floors (WCAG AA, measured against `background`): text 17.1, muted
 * 7.0, amber 8.3, green 10.3, red 6.5, muted-on-soft 5.5. Keep those floors when
 * changing a value.
 */
export const colors = {
  background: '#0F172A',
  surface: '#1C2540',
  surfaceElevated: '#232E48',
  surfaceMuted: '#2A3654',
  border: '#33415F',
  borderStrong: '#4B5B78',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textFaint: '#8899B0',

  /** Amber: primary actions and money figures. */
  primary: '#F59E0B',
  primaryPressed: '#D97706',
  primarySoft: '#3A2C11',
  onPrimary: '#0F172A',
  /** Faded ink that sits on the amber tile (logo mark's empty segment). */
  onPrimarySoft: 'rgba(15, 23, 42, 0.28)',

  /** Payment states. */
  success: '#4ADE80',
  successSoft: '#123122',
  danger: '#F87171',
  dangerSoft: '#3B1E1E',
  unpaid: '#8A94A8',
  unpaidSoft: '#232C3F',

  /** System notices (offline, configuration). */
  warning: '#F59E0B',
  warningSoft: '#3A2C11',

  /** Deep band and amber light for the "at scale" landing section. */
  band: '#070B16',
  glowStrong: 'rgba(245, 158, 11, 0.3)',
  glowMedium: 'rgba(245, 158, 11, 0.14)',
  glowSoft: 'rgba(245, 158, 11, 0.06)',
  glowClear: 'rgba(245, 158, 11, 0)',
  spotlight: 'rgba(245, 158, 11, 0.14)',
  spotlightCore: 'rgba(245, 158, 11, 0.28)',
  spotlightFaint: 'rgba(245, 158, 11, 0.05)',
  shimmer: 'rgba(248, 250, 252, 0.9)',

  black: '#000000',
  white: '#FFFFFF',
  overlay: 'rgba(2, 6, 23, 0.72)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  huge: 48,
};

/** Two radii carry hierarchy: `xl` for the hero surface, `lg` for grouped lists. */
export const radii = {
  sm: 8,
  md: 10,
  lg: 14,
  xl: 18,
  pill: 999,
};

export const fonts = {
  display: 'BricolageGrotesque_700Bold',
  displayHeavy: 'BricolageGrotesque_800ExtraBold',
  displayMedium: 'BricolageGrotesque_600SemiBold',
  body: 'Figtree_400Regular',
  bodyMedium: 'Figtree_500Medium',
  bodySemiBold: 'Figtree_600SemiBold',
  bodyBold: 'Figtree_700Bold',
};

/**
 * Custom fonts ignore `fontWeight` on Android, so every variant names its exact face.
 */
export const typography = {
  /** Money figures and the single headline per screen. */
  hero: {
    fontFamily: fonts.displayHeavy,
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.2,
  },
  /** Large stat figures on the "at scale" landing band. */
  stat: {
    fontFamily: fonts.displayHeavy,
    fontSize: 64,
    lineHeight: 70,
    letterSpacing: -1.28,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 33,
    letterSpacing: -0.6,
  },
  heading: {
    fontFamily: fonts.displayMedium,
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
  },
  bodyStrong: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    lineHeight: 22,
  },
  caption: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
    fontVariantNumeric: 'tabular-nums',
  },
  /** Small sentence-case label that names the value beneath it. */
  label: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    lineHeight: 16,
  },
};
