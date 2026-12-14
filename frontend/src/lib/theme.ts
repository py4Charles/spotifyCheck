/**
 * Spoticheck design tokens.
 *
 * Direction: an indigo night base with a warm gold accent (money, and a nod to
 * kente gold). Status colours are reserved for payment state only: mint means
 * paid, coral means overdue, and unpaid stays a quiet neutral.
 */
export const colors = {
  background: '#171B33',
  surface: '#1F2443',
  surfaceElevated: '#282E54',
  surfaceMuted: '#2F3660',
  border: '#323A66',
  borderStrong: '#46508A',
  text: '#F1F2FB',
  textMuted: '#A9AED0',
  textFaint: '#767CA6',

  /** Gold: primary actions and money figures. */
  primary: '#FFC247',
  primaryPressed: '#E8AC33',
  primarySoft: '#3A3550',
  onPrimary: '#241A05',

  /** Payment states. */
  success: '#5BD3A2',
  successSoft: '#1E3F49',
  danger: '#FF8A7A',
  dangerSoft: '#46284A',
  unpaid: '#8A90BA',
  unpaidSoft: '#2A3058',

  /** System notices (offline, configuration). */
  warning: '#FFC247',
  warningSoft: '#3A3550',

  black: '#000000',
  white: '#FFFFFF',
  overlay: 'rgba(8, 10, 24, 0.72)',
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
  sm: 10,
  md: 14,
  lg: 18,
  xl: 26,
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
  },
  /** Small sentence-case label that names the value beneath it. */
  label: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    lineHeight: 16,
  },
};
