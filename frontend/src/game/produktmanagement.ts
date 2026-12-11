/**
 * Produktmanagement, zone 7 (docs/konzept-arcade.md, 4.16–4.18 and 5.23–5.26): roadmap items and
 * customer promises to collect, customer praise (a shield) and the post-it pad, and the platforms
 * "Schnell weiter", scope creep and "Kommt in Q3". engine.ts calls in here at a few places; the report
 * and the platforms are drawn by produktmanagementArt.ts.
 *
 * engine.ts and this module import each other. Each uses the other's values only inside functions,
 * never at the top level, so it does not matter which of the two is loaded first.
 */
import {
  agentPlays,
  newPlatform,
  PLATFORM_HEIGHT,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  POWER_UP_SIZE,
  PROMISE_COUNT,
  ROADMAP_TOTAL,
  WORLD_WIDTH,
  type GameState,
  type Platform,
  type PowerUp,
} from './engine';
import { formatCount } from './scoreboard';
import { mixSeed } from './seed';

/** Index of Produktmanagement in ZONES. */
export const PRODUKTMANAGEMENT = 6;

// --- Roadmap items and customer promises (5.23, 5.24) ---

export const ROADMAP_BONUS = 50;
export const PROMISE_BONUS = 150;
/** A customer promise that left the screen uncollected: the promise is broken. */
export const PROMISE_PENALTY = 100;
/** The post-its of the background picture, each in its colour there: a roadmap item is one of them. */
export const ROADMAP_FEATURES = [
  { name: 'ETIKETTEN GRÖSSER', color: 'orange' },
  { name: 'HPLC-IMPORT', color: 'blue' },
  { name: 'MOBILE SCAN', color: 'green' },
  { name: '21 CFR PART 11', color: 'green' },
  { name: 'ISO 17025', color: 'green' },
  { name: 'AUDIT-TRAIL', color: 'orange' },
  { name: 'ANWENDERTREFFEN', color: 'yellow' },
  { name: 'KUNDENPORTAL', color: 'pink' },
  { name: 'SCHULUNG', color: 'green' },
  { name: 'PDF-BEFUND', color: 'yellow' },
  { name: 'FAVORITEN', color: 'pink' },
  { name: 'DARK MODE', color: 'blue' },
] as const;
/** The colours of the roadmap items (sprites `roadmap-<colour>`); a customer promise is red. */
export const ROADMAP_COLORS = ['yellow', 'pink', 'blue', 'green', 'orange'] as const;
export type RoadmapColor = (typeof ROADMAP_COLORS)[number];
export const PROMISE_COLOR = 'red';
/** Random numbers for the roadmap items' features (`roadmapFeature`). */
const FEATURE_STREAM = 7;
/** Under the count of the report, and its stamp with every customer promise kept. */
export const ROADMAP_DONE = 'UMGESETZTE ROADMAP-ITEMS';
export const PROMISES_KEPT = 'ZUSAGEN GEHALTEN!';
/** The columns of the report's kanban board. */
export const KANBAN_COLUMNS = ['BACKLOG', 'IN ARBEIT', 'DONE'] as const;

/** What became of a roadmap item: done (collected), left in the backlog (missed), or not passed yet. */
export type RoadmapStatus = 'done' | 'backlog' | 'open';

/** A roadmap item or customer promise, as the report's kanban board shows it. */
export interface RoadmapItem {
  promise: boolean;
  /** Its post-it's colour: one of ROADMAP_COLORS, PROMISE_COLOR for a customer promise. */
  color: string;
  status: RoadmapStatus;
}

/**
 * The roadmap of Produktmanagement: done (promises included) of the `total`, of which `promises` are
 * customer promises; `items` in the order they lay, bottom up (those not placed yet are missing).
 */
export interface RoadmapReport {
  done: number;
  total: number;
  promises: number;
  items: RoadmapItem[];
}

export type RoadmapState = { items: (RoadmapItem & { id: number; y: number })[]; final: boolean };

export function isRoadmap(powerUp: PowerUp): boolean {
  return powerUp.kind === 'roadmap' || powerUp.kind === 'promise';
}

/** The feature of the n-th roadmap item of a world (1, 2, …), from the seed: one of the post-its of the picture. */
export function roadmapFeature(seed: number, n: number): (typeof ROADMAP_FEATURES)[number] {
  return ROADMAP_FEATURES[mixSeed(seed, FEATURE_STREAM, n) % ROADMAP_FEATURES.length];
}

/**
 * A roadmap item or customer promise placed: an item gets its feature and that post-it's colour; it
 * goes into the report, open until it is done or left in the backlog.
 */
export function placeRoadmap(state: GameState, powerUp: PowerUp) {
  const promise = powerUp.kind === 'promise';
  if (!promise) {
    const feature = roadmapFeature(state.seed, state.powerUpsPlaced.roadmap);
    powerUp.feature = feature.name;
    powerUp.skin = feature.color;
  }
  const item = { id: powerUp.id, y: powerUp.y, promise, color: promise ? PROMISE_COLOR : powerUp.skin!, status: 'open' as const };
  // In the order they lie, bottom up: a promise and an item of the same step can come in either order.
  const at = state.roadmap.items.findIndex((i) => i.y < item.y);
  state.roadmap.items.splice(at < 0 ? state.roadmap.items.length : at, 0, item);
}

/** A roadmap item or customer promise collected: points, and done until the report is final. */
export function collectRoadmap(state: GameState, powerUp: PowerUp) {
  const x = powerUp.x + POWER_UP_SIZE / 2;
  const item = state.roadmap.final ? undefined : state.roadmap.items.find((i) => i.id === powerUp.id);
  if (item) {
    item.status = 'done';
  }
  if (powerUp.kind === 'promise') {
    state.bonus += PROMISE_BONUS;
    state.events.push({ type: 'promise', x, y: powerUp.y, points: PROMISE_BONUS });
  } else {
    state.bonus += ROADMAP_BONUS;
    state.events.push({ type: 'roadmap', x, y: powerUp.y, points: ROADMAP_BONUS, feature: powerUp.feature ?? '' });
  }
}

/**
 * Roadmap items left behind uncollected (off the screen at the bottom, or when Produktmanagement is
 * done) stay in the backlog; a customer promise is broken, which costs PROMISE_PENALTY.
 */
export function leaveRoadmap(state: GameState, powerUps: PowerUp[]) {
  if (state.roadmap.final) {
    return;
  }
  for (const powerUp of powerUps) {
    const item = state.roadmap.items.find((i) => i.id === powerUp.id);
    if (!item || item.status !== 'open') {
      continue;
    }
    item.status = 'backlog';
    if (item.promise) {
      state.bonus -= PROMISE_PENALTY;
      state.events.push({ type: 'promiseBroken', points: -PROMISE_PENALTY });
    }
  }
}

/** Cheat mode: roadmap items that come back can be done again; a broken promise's penalty is refunded. */
export function bringBackRoadmap(state: GameState, returning: PowerUp[]) {
  if (state.roadmap.final) {
    return;
  }
  for (const item of state.roadmap.items) {
    if (item.status === 'backlog' && returning.some((p) => p.id === item.id)) {
      state.bonus += item.promise ? PROMISE_PENALTY : 0;
      item.status = 'open';
    }
  }
}

/**
 * Produktmanagement is done (at the zone change after it): items still left uncollected stay in the
 * backlog, and the report is final. Returns it, or null if none was passed or it was final already.
 */
export function finishProduktmanagement(state: GameState): RoadmapReport | null {
  if (state.roadmap.final) {
    return null;
  }
  leaveRoadmap(state, state.powerUps.filter(isRoadmap));
  state.roadmap.final = true;
  const report = roadmapReport(state.roadmap);
  if (report !== null) {
    state.events.push({ type: 'roadmapReport', report });
  }
  return report;
}

/** The roadmap of Produktmanagement: done of ROADMAP_TOTAL, each placed one in the order it lay; null before the first one was passed. */
export function roadmapReport(roadmap: RoadmapState): RoadmapReport | null {
  if (roadmap.items.every((i) => i.status === 'open')) {
    return null;
  }
  return {
    done: roadmap.items.filter((i) => i.status === 'done').length,
    total: ROADMAP_TOTAL,
    promises: PROMISE_COUNT,
    items: roadmap.items.map(({ promise, color, status }) => ({ promise, color, status })),
  };
}

/** Roadmap items done so far: the count in the HUD. */
export function doneItems(state: GameState): number {
  return state.roadmap.items.filter((i) => i.status === 'done').length;
}

/** "24 / 30". */
export function formatRoadmap(report: RoadmapReport): string {
  return formatCount(report.done, report.total);
}

/** Customer promises kept (collected). */
export function keptPromises(report: RoadmapReport): number {
  return report.items.filter((i) => i.promise && i.status === 'done').length;
}

/** Every customer promise kept. */
export function promisesKept(report: RoadmapReport): boolean {
  return keptPromises(report) >= report.promises;
}

/** Under the board: "24 UMGESETZT · 6 IM BACKLOG · 4/5 ZUSAGEN". */
export function roadmapLegend(report: RoadmapReport): string {
  const backlog = report.items.filter((i) => i.status === 'backlog').length;
  return `${report.done} UMGESETZT · ${backlog} IM BACKLOG · ${keptPromises(report)}/${report.promises} ZUSAGEN`;
}

// --- Customer praise (5.25) ---

export const PRAISE_DURATION = 10;
export const PRAISE_WARNING = 3;
/** A blocked hit shows its popup at most this often (s): touching an imp blocks in several frames. */
const PRAISE_POPUP = 0.5;

/** Collected customer praise: for PRAISE_DURATION no hit costs a heart (`praiseBlocks`); another one fills it up again. */
export function startPraise(state: GameState, powerUp: PowerUp) {
  state.praise = PRAISE_DURATION;
  state.events.push({ type: 'praise', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y });
}

/**
 * A hit (an imp, an exception, spikes) while the praise lasts: it bounces off, no heart lost, no
 * blinking; a UPS the player holds stays. Returns whether it did. The knockback from an imp stays, so
 * the player does not get stuck in it.
 */
export function praiseBlocks(state: GameState): boolean {
  if (state.praise <= 0) {
    return false;
  }
  const player = state.player;
  player.standingOn = null;
  if (state.time - state.praiseBlock >= PRAISE_POPUP) {
    state.praiseBlock = state.time;
    state.events.push({ type: 'praiseBlock', x: player.x + PLAYER_WIDTH / 2, y: player.y });
  }
  return true;
}

// --- Post-it pad (5.26) ---

export const NOTES_DURATION = 15;
export const NOTES_WARNING = 3;
export const POSTIT_WIDTH = 44;
/** At most one post-it per this many seconds; each one holds this long, and flutters in its last second. */
export const POSTIT_COOLDOWN = 1;
export const POSTIT_LIFETIME = 3;
export const POSTIT_FLUTTER = 1;

/** Collected a post-it pad: for NOTES_DURATION a new press of ↓ or S sticks a post-it under the feet (`stickNote`). */
export function startNotes(state: GameState, powerUp: PowerUp) {
  state.notes = NOTES_DURATION;
  state.events.push({ type: 'notes', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y });
}

/**
 * ↓ or S is held (`down`): a new press with the post-it pad sticks a post-it under the feet of the
 * player in the air, at most one per POSTIT_COOLDOWN. Not in cheat mode (↓ flies down there), not
 * under Claude Code, not on the jetpack, the parachute or the "Rückruf" cord.
 */
function stickNote(state: GameState, down: boolean) {
  const pressed = down && !state.noteKey;
  state.noteKey = down;
  const player = state.player;
  if (
    !pressed ||
    state.notes <= 0 ||
    state.cheat ||
    agentPlays(state) ||
    player.hit ||
    player.standingOn !== null ||
    state.jetpack > 0 ||
    state.parachute ||
    state.recall ||
    state.time - state.lastNote < POSTIT_COOLDOWN
  ) {
    return;
  }
  const x = Math.min(WORLD_WIDTH - POSTIT_WIDTH, Math.max(0, player.x + (PLAYER_WIDTH - POSTIT_WIDTH) / 2));
  const postit = newPlatform(state, x, player.y + PLAYER_HEIGHT, 'postit', POSTIT_WIDTH);
  postit.postit = state.time + POSTIT_LIFETIME;
  state.platforms.push(postit);
  state.lastNote = state.time;
  state.events.push({ type: 'postit', x: x + POSTIT_WIDTH / 2, y: postit.y });
}

/** Post-its whose time is up come off and fall like a broken platform. */
function peelNotes(state: GameState) {
  for (const platform of state.platforms) {
    if (platform.postit !== undefined && !platform.broken && state.time >= platform.postit) {
      platform.broken = true;
      state.events.push({ type: 'postitOff' });
    }
  }
}

// --- "Schnell weiter" (4.16) ---

/** Standing on it costs HURRY_PENALTY points after HURRY_INTERVAL seconds, and again every HURRY_INTERVAL. */
export const HURRY_INTERVAL = 0.5;
export const HURRY_PENALTY = 10;

/** The player stands on a "Schnell weiter" platform: it costs points every HURRY_INTERVAL; the others start over. */
function hurry(state: GameState, dt: number) {
  const player = state.player;
  for (const platform of state.platforms) {
    if (platform.kind !== 'hurry') {
      continue;
    }
    if (player.standingOn !== platform.id || player.hit) {
      platform.hurry = 0;
      continue;
    }
    const before = platform.hurry ?? 0;
    platform.hurry = before + dt;
    if (Math.floor(platform.hurry / HURRY_INTERVAL) > Math.floor(before / HURRY_INTERVAL)) {
      state.bonus -= HURRY_PENALTY;
      state.events.push({ type: 'hurry', x: player.x + PLAYER_WIDTH / 2, y: player.y, points: -HURRY_PENALTY });
    }
  }
}

/** Whether a "Schnell weiter" platform blinks: someone (the player or the team mate) stands on it. */
export function hurried(state: GameState, platform: Platform): boolean {
  return state.player.standingOn === platform.id || state.buddy?.standingOn === platform.id;
}

// --- Scope creep (4.17) ---

/** Every jump off it makes it this much narrower (px, evenly on both sides); narrower than SCOPE_MIN it is gone. */
export const SCOPE_SHRINK = 12;
export const SCOPE_MIN = 30;
/** Its speech bubble shows this long after it shrank. */
export const SCOPE_BUBBLE = 1.5;
export const SCOPE_SAYS = ['NUR NOCH EIN', 'KLEINES FEATURE …'] as const;

/** Someone jumped off a scope creep platform: "Nur noch ein kleines Feature …", it is narrower, or gone. */
export function shrinkScope(state: GameState, platform: Platform) {
  if (platform.width - SCOPE_SHRINK < SCOPE_MIN) {
    state.platforms = state.platforms.filter((p) => p !== platform);
    state.events.push({ type: 'vanish' });
    return;
  }
  platform.width -= SCOPE_SHRINK;
  platform.x += SCOPE_SHRINK / 2;
  platform.scope = state.time;
  state.events.push({ type: 'scopeShrink', x: platform.x + platform.width / 2, y: platform.y });
}

// --- "Kommt in Q3" (4.18) ---

/** It dodges someone coming up from below, their head at most this far under it (px). */
export const LATER_NOTICE = 100;
/** How far it dodges up (px), in how many seconds. */
export const LATER_DODGE = 60;
export const LATER_TIME = 0.3;

/**
 * A "Kommt in Q3" platform: someone comes up from below (the player or the team mate, rising, under
 * it): it dodges up by LATER_DODGE, Q3 becomes Q4. Only once; after the first landing on it not at all.
 */
export function dodge(state: GameState, platform: Platform) {
  const later = platform.later!;
  if (later.at === null && !later.done && [state.player, state.buddy].some((figure) => figure && approaches(figure, platform))) {
    later.at = state.time;
    later.done = true;
    state.events.push({ type: 'later', x: platform.x + platform.width / 2, y: platform.baseY - LATER_DODGE });
  }
  if (later.at !== null) {
    const progress = Math.min(1, (state.time - later.at) / LATER_TIME);
    platform.y = platform.baseY - LATER_DODGE * (1 - (1 - progress) ** 2);
  }
}

/** Rising right under the platform, the head at most LATER_NOTICE below it. */
function approaches(figure: { x: number; y: number; vy: number }, platform: Platform): boolean {
  const below = figure.y - (platform.y + PLATFORM_HEIGHT);
  return figure.vy < 0 && below >= 0 && below <= LATER_NOTICE && figure.x + PLAYER_WIDTH > platform.x && figure.x < platform.x + platform.width;
}

/** Someone landed on a "Kommt in Q3" platform before it dodged: it stays where it is. */
export function settle(platform: Platform) {
  if (platform.later) {
    platform.later.done = true;
  }
}

/** The quarter written on it: Q3, after it dodged Q4. */
export function laterQuarter(platform: Platform): string {
  return platform.later && platform.later.at !== null ? 'Q4' : 'Q3';
}

// --- Every frame ---

/** The clocks of praise and the post-it pad, the post-its (stuck and peeling off), and "Schnell weiter". */
export function tickProduktmanagement(state: GameState, down: boolean, dt: number) {
  if (state.praise > 0) {
    state.praise = Math.max(0, state.praise - dt);
    if (state.praise === 0) {
      state.events.push({ type: 'praiseEnd' });
    }
  }
  if (state.notes > 0) {
    state.notes = Math.max(0, state.notes - dt);
    if (state.notes === 0) {
      state.events.push({ type: 'notesEnd' });
    }
  }
  stickNote(state, down);
  peelNotes(state);
  hurry(state, dt);
}
