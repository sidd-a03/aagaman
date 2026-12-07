/** Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 56. */
export const space = {
  hair: 2,
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  huge: 56,
  /** Horizontal padding of every screen. */
  screen: 20,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 24,
  full: 999,
} as const;

/** Component sizes, so components never carry magic numbers. */
export const size = {
  touch: 48,
  button: 52,
  iconButton: 44,
  icon: 24,
  iconLarge: 32,
  iconSmall: 18,
  hairline: 1,
  chip: 28,
  chipDot: 6,
  listRow: 56,
  statusRing: 3,
  statusRingThin: 1.5,
  statusGap: 2,
  avatarSm: 40,
  avatarMd: 64,
  avatarLg: 96,
  stepIcon: 72,
  handleWidth: 36,
  handleHeight: 4,
  codeBox: 48,
  codeBoxHeight: 56,
  tabBar: 64,
  edgeAccent: 4,
  switchWidth: 48,
  switchHeight: 28,
  switchThumb: 22,
  mapMarker: 40,
  homeMarker: 36,
  mapSheetCollapsed: 120,
  illustration: 120,
  tile: 104,
  readable: 320,
} as const;

/** Opacity for disabled controls and dimmed (away) rings. */
export const opacity = { disabled: 0.5, dimmed: 0.6 } as const;

/** Hit slop so small visuals still give a 48 dp target. */
export const hitSlop = { top: 8, bottom: 8, left: 8, right: 8 } as const;

/** Only sheets get a shadow (light mode). Dark mode separates by tone. */
export const elevation = {
  /** Floating cards that sit over content (toasts). */
  float: {
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  sheet: {
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -8 },
    elevation: 12,
  },
} as const;
