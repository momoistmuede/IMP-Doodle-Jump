/**
 * Chefsessel, zone 8 (docs/konzept-arcade.md, 4.19, 4.20 and 5.27–5.29): figures and budget folders to
 * collect, the golden parachute, the desk drawer and the swivel chair. The finale at its end is in
 * finale.ts. engine.ts calls in here at a few places; the drawings are in chefsesselArt.ts.
 *
 * engine.ts and this module import each other. Each uses the other's values only inside functions,
 * never at the top level, so it does not matter which of the two is loaded first.
 */
import {
  BUDGET_COUNT,
  FIGURES_TOTAL,
  HEART_BONUS,
  PLAYER_WIDTH,
  POWER_UP_SIZE,
  SPRING_VELOCITY,
  VIEW_HEIGHT,
  WORLD_WIDTH,
  type GameState,
  type Platform,
  type PowerUp,
} from './engine';
import { formatCount } from './scoreboard';
import { mixSeed } from './seed';

/** Index of Chefsessel in ZONES. */
export const CHEFSESSEL = 7;

// --- Figures and budget folders (5.27, 5.28) ---

export const FIGURES_BONUS = 50;
export const BUDGET_BONUS = 150;
/** A budget folder that left the screen: the budget is cut. */
export const BUDGET_PENALTY = 100;
/** The key figures of the reports, one from the seed for each. */
export const KPIS = [
  'UMSATZ +12 %',
  'EBIT 8,4 %',
  'MARGE 31 %',
  'CASHFLOW +2,1 MIO',
  'AUFTRAGSEINGANG +18 %',
  'KOSTEN -4 %',
  'NPS 62',
  'DSO 41 TAGE',
  'HEADCOUNT 128',
  'SLA 99,9 %',
  'LIZENZEN +240',
  'CHURN 1,8 %',
] as const;
/** Random numbers for the reports' key figures (`figureKpi`). */
const KPI_STREAM = 8;
/** Under the count of the report, and its stamp with every budget folder delivered. */
export const FIGURES_DELIVERED = 'ZAHLEN GELIEFERT';
export const FIGURES_RIGHT = 'ZAHLEN STIMMEN!';

/** What became of a report or budget folder: delivered (collected), missed (a budget: cut), or not passed yet. */
export type FigureStatus = 'delivered' | 'missed' | 'open';

/** A report or budget folder of Chefsessel, as the report shows it: a bar, or a folder. */
export interface FigureItem {
  budget: boolean;
  status: FigureStatus;
}

/**
 * The figures of Chefsessel: delivered (budget folders included) of the `total`, of which `budgets` are
 * budget folders; `items` in the order they lay, bottom up (those not placed yet are missing).
 */
export interface FiguresReport {
  delivered: number;
  total: number;
  budgets: number;
  items: FigureItem[];
}

export type FiguresState = { items: (FigureItem & { id: number; y: number })[]; final: boolean };

export function isFigure(powerUp: PowerUp): boolean {
  return powerUp.kind === 'figures' || powerUp.kind === 'budget';
}

/** The key figure of the n-th report of a world (1, 2, …), from the seed. */
export function figureKpi(seed: number, n: number): string {
  return KPIS[mixSeed(seed, KPI_STREAM, n) % KPIS.length];
}

/** A report or budget folder placed: a report gets its key figure; it goes into the report, open until delivered or missed. */
export function placeFigure(state: GameState, powerUp: PowerUp) {
  const budget = powerUp.kind === 'budget';
  if (!budget) {
    powerUp.kpi = figureKpi(state.seed, state.powerUpsPlaced.figures);
  }
  const item = { id: powerUp.id, y: powerUp.y, budget, status: 'open' as const };
  // In the order they lie, bottom up: a folder and a report of the same step can come in either order.
  const at = state.figures.items.findIndex((i) => i.y < item.y);
  state.figures.items.splice(at < 0 ? state.figures.items.length : at, 0, item);
}

/** A report or budget folder collected: points, and delivered until the report is final. */
export function deliverFigure(state: GameState, powerUp: PowerUp) {
  const x = powerUp.x + POWER_UP_SIZE / 2;
  const item = state.figures.final ? undefined : state.figures.items.find((i) => i.id === powerUp.id);
  if (item) {
    item.status = 'delivered';
  }
  if (powerUp.kind === 'budget') {
    state.bonus += BUDGET_BONUS;
    state.events.push({ type: 'budget', x, y: powerUp.y, points: BUDGET_BONUS });
  } else {
    state.bonus += FIGURES_BONUS;
    state.events.push({ type: 'figures', x, y: powerUp.y, points: FIGURES_BONUS, kpi: powerUp.kpi ?? '' });
  }
}

/**
 * Reports and folders left behind uncollected (off the screen at the bottom, or when Chefsessel is done)
 * are missed; a budget folder is cut, which costs BUDGET_PENALTY.
 */
export function leaveFigures(state: GameState, powerUps: PowerUp[]) {
  if (state.figures.final) {
    return;
  }
  for (const powerUp of powerUps) {
    const item = state.figures.items.find((i) => i.id === powerUp.id);
    if (!item || item.status !== 'open') {
      continue;
    }
    item.status = 'missed';
    if (item.budget) {
      state.bonus -= BUDGET_PENALTY;
      state.events.push({ type: 'budgetCut', points: -BUDGET_PENALTY });
    }
  }
}

/** Cheat mode: reports and folders that come back can be delivered again; a cut budget's penalty is refunded. */
export function bringBackFigures(state: GameState, returning: PowerUp[]) {
  if (state.figures.final) {
    return;
  }
  for (const item of state.figures.items) {
    if (item.status === 'missed' && returning.some((p) => p.id === item.id)) {
      state.bonus += item.budget ? BUDGET_PENALTY : 0;
      item.status = 'open';
    }
  }
}

/**
 * Chefsessel is done (at 8000 m, before the finale): what is left uncollected is missed, and the report
 * is final. Returns it, or null if none was passed or it was final already.
 */
export function finishChefsessel(state: GameState): FiguresReport | null {
  if (state.figures.final) {
    return null;
  }
  leaveFigures(state, state.powerUps.filter(isFigure));
  state.figures.final = true;
  const report = figuresReport(state.figures);
  if (report !== null) {
    state.events.push({ type: 'figuresReport', report });
  }
  return report;
}

/** The figures of Chefsessel: delivered of FIGURES_TOTAL, each placed one in the order it lay; null before the first one was passed. */
export function figuresReport(figures: FiguresState): FiguresReport | null {
  if (figures.items.every((i) => i.status === 'open')) {
    return null;
  }
  return {
    delivered: figures.items.filter((i) => i.status === 'delivered').length,
    total: FIGURES_TOTAL,
    budgets: BUDGET_COUNT,
    items: figures.items.map(({ budget, status }) => ({ budget, status })),
  };
}

/** Delivered figures so far: the count in the HUD. */
export function deliveredFigures(state: GameState): number {
  return state.figures.items.filter((i) => i.status === 'delivered').length;
}

/** "24 / 30". */
export function formatFigures(report: FiguresReport): string {
  return formatCount(report.delivered, report.total);
}

/** Every budget folder delivered: the figures are right. */
export function figuresRight(report: FiguresReport): boolean {
  return report.items.filter((i) => i.budget && i.status === 'delivered').length >= report.budgets;
}

/** Under the report: "23 GELIEFERT · 2 FEHLEN · 4/5 BUDGETS". */
export function figuresLegend(report: FiguresReport): string {
  const missing = report.items.filter((i) => i.status === 'missed').length;
  const budgets = report.items.filter((i) => i.budget && i.status === 'delivered').length;
  return `${report.delivered} GELIEFERT · ${missing} FEHLEN · ${budgets}/${report.budgets} BUDGETS`;
}

// --- The golden parachute (5.29) ---

export const MAX_GOLDEN_CHUTES = 1;
/** What the golden parachute pays when it catches a fall. */
export const SEVERANCE = 500;

/** A golden parachute collected: held for the next fall, at most MAX_GOLDEN_CHUTES; another one gives points. */
export function collectGoldenChute(state: GameState, powerUp: PowerUp) {
  const x = powerUp.x + POWER_UP_SIZE / 2;
  if (state.goldenChutes < MAX_GOLDEN_CHUTES) {
    state.goldenChutes++;
    state.events.push({ type: 'goldenChute', x, y: powerUp.y });
  } else {
    state.bonus += HEART_BONUS;
    state.events.push({ type: 'heartBonus', x, y: powerUp.y, points: HEART_BONUS });
  }
}

/**
 * Fell off the screen: with a golden parachute, it catches the fall before the "Rückruf" phone and the
 * heart. It pays the severance and opens in gold; the caller opens the parachute. False without one.
 */
export function severance(state: GameState): boolean {
  if (state.goldenChutes === 0) {
    return false;
  }
  state.goldenChutes--;
  state.bonus += SEVERANCE;
  state.goldParachute = true;
  state.events.push({ type: 'severance', points: SEVERANCE });
  return true;
}

// --- The desk drawer (4.19) ---

export const DRAWER_WIDTH = 72;
/** The desk it slides out of: fixed at its inner end, not to stand on. */
export const DRAWER_BODY = 14;
export const DRAWER_CYCLE = 4;
/** Out for this long, then it slides in, stays shut, slides out again. */
export const DRAWER_OPEN = 2;
export const DRAWER_SLIDE = 0.5;
export const DRAWER_SHUT = 1;
/** It rattles this long before it slides in. */
export const DRAWER_RATTLE = 0.5;

/** Seconds into its cycle at `time`. */
function drawerCycle(platform: Platform, time: number): number {
  return (((time + platform.phase) % DRAWER_CYCLE) + DRAWER_CYCLE) % DRAWER_CYCLE;
}

/** How far out the drawer is at `time`: 1 open, 0 shut, eased in between. */
export function drawerOut(platform: Platform, time: number): number {
  const t = drawerCycle(platform, time);
  const ease = (u: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, u)))) / 2;
  if (t < DRAWER_OPEN) {
    return 1;
  }
  if (t < DRAWER_OPEN + DRAWER_SLIDE) {
    return 1 - ease((t - DRAWER_OPEN) / DRAWER_SLIDE);
  }
  if (t < DRAWER_OPEN + DRAWER_SLIDE + DRAWER_SHUT) {
    return 0;
  }
  return ease((t - DRAWER_OPEN - DRAWER_SLIDE - DRAWER_SHUT) / DRAWER_SLIDE);
}

/** It rattles shortly before it slides in. */
export function drawerRattles(platform: Platform, time: number): boolean {
  const t = drawerCycle(platform, time);
  return t >= DRAWER_OPEN - DRAWER_RATTLE && t < DRAWER_OPEN;
}

/** A new drawer of the chain at its open place: its desk on the side towards the middle of the screen. */
export function newDrawer(platform: Platform, phase: number) {
  const side: -1 | 1 = platform.x + DRAWER_WIDTH / 2 < WORLD_WIDTH / 2 ? -1 : 1;
  platform.drawer = { side, anchor: side > 0 ? platform.x : platform.x + DRAWER_WIDTH, out: 1 };
  platform.phase = phase * DRAWER_CYCLE;
}

/**
 * The drawer slides out of its desk and back in: what sticks out carries, and whoever stands on it rides
 * along (`dx`). Shut it carries nothing (`frozen`). A click when it opens and a thud when it shuts, on screen.
 */
export function moveDrawer(state: GameState, platform: Platform) {
  const drawer = platform.drawer!;
  const out = drawerOut(platform, state.time);
  const width = out * DRAWER_WIDTH;
  platform.dx = (out - drawer.out) * DRAWER_WIDTH * drawer.side;
  platform.width = width;
  platform.x = drawer.side > 0 ? drawer.anchor : drawer.anchor - width;
  const onScreen = platform.y > state.cameraY && platform.y < state.cameraY + VIEW_HEIGHT;
  if (onScreen && drawer.out > 0 && out === 0) {
    state.events.push({ type: 'drawerClose' });
  } else if (onScreen && drawer.out === 0 && out > 0) {
    state.events.push({ type: 'drawerOpen' });
  }
  drawer.out = out;
}

/** Shut: nothing sticks out to stand on. */
export function shutDrawer(platform: Platform): boolean {
  return platform.drawer !== undefined && platform.width < 1;
}

/** Only a drawer that is all the way out is a place to jump for (team mate, Claude Code). */
export function drawerOpen(platform: Platform): boolean {
  return platform.drawer === undefined || platform.drawer.out === 1;
}

// --- The swivel chair (4.20) ---

/** Sideways speed of the throw, which dies down over SWIVEL_DRIFT; one turn of the figure in SWIVEL_SPIN. */
export const SWIVEL_THROW = 240;
export const SWIVEL_DRIFT = 0.8;
export const SWIVEL_SPIN = 0.6;
/** Random numbers for the direction of its throws (`spinOff`). */
const SWIVEL_STREAM = 9;

/** A throw off the swivel chair: sideways `speed` (px/s, signed), `time` since. */
export interface Throw {
  speed: number;
  time: number;
}

/** Left (-1) or right (1): the n-th throw of a swivel chair, from the seed. */
export function swivelDirection(seed: number, platform: Platform, n: number): number {
  return mixSeed(seed, SWIVEL_STREAM, platform.id * 64 + n) % 2 === 0 ? -1 : 1;
}

/**
 * Landed on the swivel chair: it springs like a spring, turns the figure (the player, or the team mate)
 * once and throws it to one side.
 */
export function spinOff(state: GameState, platform: Platform, who: 'player' | 'buddy') {
  const swivel = platform.swivel!;
  const direction = swivelDirection(state.seed, platform, swivel.throws);
  swivel.throws++;
  swivel.at = state.time;
  swivel.direction = direction;
  const figure = who === 'player' ? state.player : state.buddy!;
  figure.vy = -SPRING_VELOCITY;
  figure.standingOn = null;
  state.throws[who] = { speed: direction * SWIVEL_THROW, time: 0 };
  state.events.push({ type: 'swivel', x: platform.x + platform.width / 2, y: platform.y, buddy: who === 'buddy' });
}

/** How far the figure has turned (0 to 1) after a throw, or null if it is not turning. */
export function spinTurn(thrown: Throw | null): number | null {
  return thrown && thrown.time < SWIVEL_SPIN ? thrown.time / SWIVEL_SPIN : null;
}

// --- Every frame ---

/** The throws of the swivel chair drift on and die down; the golden canopy goes with the parachute. */
export function tickChefsessel(state: GameState, dt: number) {
  for (const who of ['player', 'buddy'] as const) {
    const thrown = state.throws[who];
    const figure = who === 'player' ? state.player : state.buddy;
    if (!thrown) {
      continue;
    }
    thrown.time += dt;
    if (!figure || thrown.time >= SWIVEL_DRIFT || state.parachute || state.recall) {
      state.throws[who] = null;
      continue;
    }
    figure.x += thrown.speed * (1 - thrown.time / SWIVEL_DRIFT) * dt;
    const centre = figure.x + PLAYER_WIDTH / 2;
    figure.x += centre < 0 ? WORLD_WIDTH : centre > WORLD_WIDTH ? -WORLD_WIDTH : 0; // through the edge
  }
  if (!state.parachute) {
    state.goldParachute = false;
  }
}
