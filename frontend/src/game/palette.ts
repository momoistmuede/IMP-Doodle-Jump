/**
 * The fixed colour palette of imp@jump (see docs/konzept-arcade.md, "Name und Stil").
 * Backgrounds, sprites, HUD and menus only use these colours, so everything fits together.
 * Most colours come in pairs of a base tone and a darker shadow partner.
 */
export const PALETTE = {
  // Ramps: base tone and shadow.
  red: '#e63946',
  redDark: '#c30827',
  orange: '#f39c12',
  orangeDark: '#b9650f',
  yellow: '#f1c40f',
  yellowDark: '#b7950b',
  lime: '#cfe25b',
  limeDark: '#9fb53a',
  olive: '#6b7d24',
  green: '#6fbf3a',
  greenDark: '#3e7d1f',
  teal: '#2a9d8f',
  tealDark: '#1d6b62',
  blue: '#4aa3df',
  blueDark: '#1d6fa5',
  navy: '#3d5a99',
  navyDark: '#1d3557',
  violet: '#8e7cc3',
  violetDark: '#6a4c93',
  pink: '#ff77a8',
  pinkDark: '#c2457a',
  brown: '#a0703c',
  brownDark: '#6b4423',
  grey: '#9d9e9e',
  greyDark: '#5f5f5f',
  // Neutrals and backgrounds.
  black: '#1a1a1a',
  ink: '#3b3a2f',
  night: '#1e1e2e',
  slate: '#34495e',
  wood: '#4a2c1a',
  white: '#ffffff',
  paper: '#f8f4e6',
  sky: '#a8d8ea',
  /** Sky of Rentenhimmel's background picture (public/backgrounds/rentenhimmel.png). */
  heaven: '#bee3fb',
  heavenDark: '#8fcce5',
  /** Sky of the hotline's background picture (public/backgrounds/hotline.png). */
  hotlineSky: '#bfe6f6',
  /** Metal panels of Professional Service's background picture (public/backgrounds/professional-service.png). */
  servicePanel: '#454951',
  /** Paper of the Gantt chart in Projektmanagement's background picture (public/backgrounds/projektmanagement.png). */
  ganttPaper: '#f4f6f8',
  /** The dark of the server rack in Operations' background picture (public/backgrounds/operations.png). */
  rack: '#111317',
  /** Its patch panels, a little lighter (also the panel of its report). */
  rackPanel: '#24282e',
  /** The light grey of the sales dashboard in Vertrieb's background picture (public/backgrounds/vertrieb.png). */
  salesBoard: '#f1f5f9',
  /** The blues of its charts, light and strong: the bars per quarter, the sales funnel (quarter columns, the report). */
  salesBlueLight: '#cfe8fb',
  salesBlue: '#6aaee8',
  /** The walnut of the wall panelling in Chefsessel's background picture (public/backgrounds/chefsessel.png). */
  walnut: '#46332a',
  /** Its leather: the red of the boss's chair. */
  leather: '#6c1b22',
  /** Claude's orange: Claude Code's mascot and everything around it in Development (agent.svg). */
  claude: '#d97757',
  /** The squared paper of Produktmanagement's background picture, a roadmap wall (public/backgrounds/produktmanagement.png). */
  roadmapPaper: '#eef2f5',
  apricot: '#ffd6a5',
  ochre: '#e8b04a',
  gold: '#ffd700',
  neon: '#50fa7b',
  cream: '#fefae0',
} as const;

export type PaletteColor = (typeof PALETTE)[keyof typeof PALETTE];

/**
 * The branches of Development's git graph (branch curves, merge platforms, commits, the report): blue
 * is main, the others are branches, yellow the release tags; as in its background picture.
 */
export const GIT_COLORS: Readonly<Record<string, string>> = {
  blue: PALETTE.blue,
  red: PALETTE.red,
  violet: PALETTE.violet,
  green: PALETTE.green,
  yellow: PALETTE.yellow,
};

/**
 * The patch cables of Operations (collectibles, cable trampolines, the report's patch panel): the
 * colours of the copper cables in its background picture, and orange for the fibre uplinks, as fibre
 * patch cables are.
 */
export const PATCH_COLORS: Readonly<Record<string, string>> = {
  blue: PALETTE.blue,
  red: PALETTE.red,
  green: PALETTE.green,
  yellow: PALETTE.yellow,
  violet: PALETTE.violet,
  white: PALETTE.white,
  orange: PALETTE.orange,
};

/**
 * The post-its of Produktmanagement (roadmap items, the report's kanban board): the colours of the
 * post-its in its background picture, stronger so they stand out from the wall; red for the customer
 * promises.
 */
export const POSTIT_COLORS: Readonly<Record<string, string>> = {
  yellow: PALETTE.yellow,
  pink: PALETTE.pink,
  blue: PALETTE.blue,
  green: PALETTE.green,
  orange: PALETTE.orange,
  red: PALETTE.red,
};

/** Mixes two hex colours: t = 0 gives a, t = 1 gives b. */
export function mixColors(a: string, b: string, t: number): string {
  const ca = parseHex(a);
  const cb = parseHex(b);
  const mixed = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${mixed.join(',')})`;
}

export function parseHex(color: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as [number, number, number];
}
