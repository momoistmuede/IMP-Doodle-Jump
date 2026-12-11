/**
 * Vertrieb, zone 6 (docs/konzept-arcade.md, 4.13–4.15 and 5.19–5.22): deals and big deals to collect,
 * the revenue curve and the business card, the price drop and the quarter column, and the rival who
 * snatches deals. engine.ts calls in here at a few places; the report is drawn by vertriebArt.ts.
 *
 * engine.ts and this module import each other. Each uses the other's values only inside functions,
 * never at the top level, so it does not matter which of the two is loaded first.
 */
import {
  BIG_DEAL_COUNT,
  BULLET_RADIUS,
  DEAL_TOTAL,
  GRAVITY,
  HUD_COVER,
  JUMP_VELOCITY,
  nearZoneEdge,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  POWER_UP_SIZE,
  steer,
  VIEW_HEIGHT,
  wrap,
  WORLD_WIDTH,
  type Bullet,
  type GameState,
  type Platform,
  type PowerUp,
} from './engine';
import { formatCount } from './scoreboard';
import { mixSeed, type Random } from './seed';
import { zoneIndexAtPx } from './zones';

/** Index of Vertrieb in ZONES. */
export const VERTRIEB = 5;

// --- Deals and big deals (5.19, 5.20) ---

export const DEAL_BONUS = 50;
export const BIG_DEAL_BONUS = 150;
/** A deal the rival snatched, or a big deal that left the screen: the deal is lost. */
export const DEAL_LOST_PENALTY = 100;
/** The customers' sectors, as often as in the donut of the background picture. */
export const DEAL_SECTORS = [
  { name: 'KLINIK-LABOR', share: 0.42 },
  { name: 'PHARMA', share: 0.28 },
  { name: 'LEBENSMITTEL', share: 0.18 },
  { name: 'UMWELT', share: 0.12 },
] as const;
/** Random numbers for the deals' sectors (`dealSector`). */
const SECTOR_STREAM = 6;
/** Under the count of the report, and its stamp with every big deal closed. */
export const DEALS_CLOSED = 'ABGESCHLOSSENE DEALS';
export const QUOTA_MET = 'QUOTE ERFÜLLT!';
/** The stages of the sales funnel, as in the background picture. */
export const FUNNEL_STAGES = ['LEADS', 'TERMINE', 'ANGEBOTE', 'DEALS'] as const;
/** The fields of the report's DEALS stage: rows of this many. */
export const FUNNEL_COLUMNS = 10;

/** What became of a deal: closed (collected), lost (snatched, or a big deal missed), missed, or not passed yet. */
export type DealStatus = 'closed' | 'lost' | 'missed' | 'open';

/** A deal or big deal of Vertrieb, as the report shows it in its funnel. */
export interface DealItem {
  big: boolean;
  status: DealStatus;
}

/**
 * The deals of Vertrieb: closed (big deals included) of the `total`, of which `big` are big deals;
 * `items` in the order they lay, bottom up (those not placed yet are missing).
 */
export interface DealReport {
  closed: number;
  total: number;
  big: number;
  items: DealItem[];
}

export type DealState = { items: (DealItem & { id: number; y: number })[]; final: boolean };

export function isDeal(powerUp: PowerUp): boolean {
  return powerUp.kind === 'deal' || powerUp.kind === 'bigDeal';
}

/** The sector of the n-th deal of a world (1, 2, …), from the seed, as often as in the donut. */
export function dealSector(seed: number, n: number): string {
  let value = (mixSeed(seed, SECTOR_STREAM, n) % 1000) / 1000;
  for (const sector of DEAL_SECTORS) {
    value -= sector.share;
    if (value < 0) {
      return sector.name;
    }
  }
  return DEAL_SECTORS[DEAL_SECTORS.length - 1].name;
}

/** A deal or big deal placed: a deal gets its customer's sector; it goes into the report, open until it is closed, lost or missed. */
export function placeDeal(state: GameState, powerUp: PowerUp) {
  const big = powerUp.kind === 'bigDeal';
  if (!big) {
    powerUp.sector = dealSector(state.seed, state.powerUpsPlaced.deal);
  }
  const item = { id: powerUp.id, y: powerUp.y, big, status: 'open' as const };
  // In the order they lie, bottom up: a big deal and a deal of the same step can come in either order.
  const at = state.deals.items.findIndex((i) => i.y < item.y);
  state.deals.items.splice(at < 0 ? state.deals.items.length : at, 0, item);
}

/** A deal or big deal collected: points, and closed until the report is final. */
export function closeDeal(state: GameState, powerUp: PowerUp) {
  const x = powerUp.x + POWER_UP_SIZE / 2;
  const item = state.deals.final ? undefined : state.deals.items.find((i) => i.id === powerUp.id);
  if (item) {
    item.status = 'closed';
  }
  if (powerUp.kind === 'bigDeal') {
    state.bonus += BIG_DEAL_BONUS;
    state.events.push({ type: 'bigDeal', x, y: powerUp.y, points: BIG_DEAL_BONUS });
  } else {
    state.bonus += DEAL_BONUS;
    state.events.push({ type: 'deal', x, y: powerUp.y, points: DEAL_BONUS, sector: powerUp.sector ?? '' });
  }
}

/** The deal is lost: DEAL_LOST_PENALTY, falling out of the score tab; `by` the rival who snatched it. */
function loseDeal(state: GameState, id: number, by: Rival | null) {
  const item = state.deals.final ? undefined : state.deals.items.find((i) => i.id === id);
  if (item) {
    item.status = 'lost';
  }
  state.bonus -= DEAL_LOST_PENALTY;
  const x = by ? by.x + RIVAL_WIDTH / 2 : 0;
  state.events.push({ type: 'dealLost', points: -DEAL_LOST_PENALTY, snatched: by !== null, x, y: by?.y ?? 0 });
}

/**
 * Deals left behind uncollected (off the screen at the bottom, or when Vertrieb is done) are missed; a
 * big deal goes to the competition, which costs DEAL_LOST_PENALTY.
 */
export function leaveDeals(state: GameState, powerUps: PowerUp[]) {
  if (state.deals.final) {
    return;
  }
  for (const powerUp of powerUps) {
    const item = state.deals.items.find((i) => i.id === powerUp.id);
    if (!item || item.status !== 'open') {
      continue;
    }
    if (item.big) {
      loseDeal(state, item.id, null);
    } else {
      item.status = 'missed';
    }
  }
}

/** Cheat mode: deals that come back can be closed again; a missed big deal's penalty is refunded. A snatched one stays lost. */
export function bringBackDeals(state: GameState, returning: PowerUp[]) {
  if (state.deals.final) {
    return;
  }
  for (const item of state.deals.items) {
    if ((item.status === 'missed' || item.status === 'lost') && returning.some((p) => p.id === item.id)) {
      state.bonus += item.status === 'lost' ? DEAL_LOST_PENALTY : 0;
      item.status = 'open';
    }
  }
}

/**
 * Vertrieb is done (at the zone change after it): deals still left uncollected are missed, and the
 * report is final. Returns it, or null if none was passed or it was final already.
 */
export function finishVertrieb(state: GameState): DealReport | null {
  if (state.deals.final) {
    return null;
  }
  leaveDeals(state, state.powerUps.filter(isDeal));
  state.deals.final = true;
  const report = dealReport(state.deals);
  if (report !== null) {
    state.events.push({ type: 'dealReport', report });
  }
  return report;
}

/** The deals of Vertrieb: closed of DEAL_TOTAL, each placed one in the order it lay; null before the first one was passed. */
export function dealReport(deals: DealState): DealReport | null {
  if (deals.items.every((i) => i.status === 'open')) {
    return null;
  }
  return {
    closed: deals.items.filter((i) => i.status === 'closed').length,
    total: DEAL_TOTAL,
    big: BIG_DEAL_COUNT,
    items: deals.items.map(({ big, status }) => ({ big, status })),
  };
}

/** Closed deals so far: the count in the HUD. */
export function closedDeals(state: GameState): number {
  return state.deals.items.filter((i) => i.status === 'closed').length;
}

/** "27 / 30". */
export function formatDeals(report: DealReport): string {
  return formatCount(report.closed, report.total);
}

/** Every big deal closed: the quota is met. */
export function quotaMet(report: DealReport): boolean {
  return report.items.filter((i) => i.big && i.status === 'closed').length >= report.big;
}

/** Under the funnel: "25 ABGESCHLOSSEN · 3 VERLOREN · 2 VERPASST". */
export function dealLegend(report: DealReport): string {
  const count = (status: DealStatus) => report.items.filter((i) => i.status === status).length;
  return `${report.closed} ABGESCHLOSSEN · ${count('lost')} VERLOREN · ${count('missed')} VERPASST`;
}

// --- The revenue curve (5.21) ---

export const CURVE_DURATION = 2.5;
/** It rises faster and faster, like the revenue: from this speed to that one (px/s). */
export const CURVE_SPEED_START = 450;
export const CURVE_SPEED_END = 1350;
/** A data point of its trail every this many seconds; after the ride the trail fades in CURVE_FADE seconds. */
const CURVE_POINT = 0.25;
export const CURVE_FADE = 1;
/** After the ride, like after the jetpack: a moment of invulnerability. */
const CURVE_LANDING_INVULNERABILITY = 1;

/** The way the player rode on the revenue curve: where the feet were (middle), with a data point now and then; `age` after the ride. */
export interface CurveTrail {
  points: { x: number; y: number; dot: boolean }[];
  age: number;
}

/** Collected the revenue curve: the player rides it up (`ride`), after a jetpack still running. */
export function startCurve(state: GameState, powerUp: PowerUp) {
  state.curve = CURVE_DURATION;
  state.curveTrail = { points: [], age: 0 };
  state.player.standingOn = null;
  state.events.push({ type: 'curve', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y });
}

/**
 * Riding the revenue curve: up faster and faster, steerable, no platforms, no jumping or shooting,
 * invulnerable (like the jetpack). When it ends the player gets a normal jump and a moment of
 * invulnerability.
 */
export function ride(state: GameState, move: number, dt: number) {
  const player = state.player;
  steer(player, move, dt);
  wrap(player);
  const progress = 1 - state.curve / CURVE_DURATION;
  player.vy = -(CURVE_SPEED_START + (CURVE_SPEED_END - CURVE_SPEED_START) * progress);
  player.y += player.vy * dt;
  const trail = state.curveTrail;
  if (trail) {
    const ridden = CURVE_DURATION - state.curve;
    const dot = Math.floor(ridden / CURVE_POINT) !== Math.floor((ridden + dt) / CURVE_POINT) || trail.points.length === 0;
    trail.points.push({ x: player.x + PLAYER_WIDTH / 2, y: player.y + PLAYER_HEIGHT, dot });
  }
  state.curve = Math.max(0, state.curve - dt);
  if (state.curve === 0) {
    player.vy = -JUMP_VELOCITY;
    state.invulnerable = Math.max(state.invulnerable, CURVE_LANDING_INVULNERABILITY);
    state.events.push({ type: 'curveEnd' });
  }
}

// --- The business card (5.22) ---

export const CARD_DURATION = 15;
export const CARD_WARNING = 3;
/** Deals within this distance (px) of the player's middle fly to the player. */
export const CARD_RANGE = 140;

export function startCard(state: GameState, powerUp: PowerUp) {
  state.card = CARD_DURATION; // a second one fills it up again
  state.events.push({ type: 'card', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y });
}

/** The clocks of Vertrieb: the business card runs out, the trail of the revenue curve fades. */
export function tickVertrieb(state: GameState, dt: number) {
  if (state.card > 0) {
    state.card = Math.max(0, state.card - dt);
    if (state.card === 0) {
      state.events.push({ type: 'cardEnd' });
    }
  }
  if (state.curveTrail && state.curve === 0) {
    state.curveTrail.age += dt;
    if (state.curveTrail.age >= CURVE_FADE) {
      state.curveTrail = null;
    }
  }
}

/** With the business card, deals within CARD_RANGE are pulled in (`magnet` in engine.ts flies them to the player). */
export function pullDeals(state: GameState) {
  if (state.card === 0 || state.player.hit) {
    return;
  }
  const player = state.player;
  const x = player.x + PLAYER_WIDTH / 2;
  const y = player.y + PLAYER_HEIGHT / 2;
  for (const powerUp of state.powerUps) {
    if (isDeal(powerUp) && Math.hypot(wrapped(powerUp.x + POWER_UP_SIZE / 2 - x), powerUp.y + POWER_UP_SIZE / 2 - y) <= CARD_RANGE) {
      powerUp.pulled = true;
    }
  }
}

// --- The price drop and the quarter column (4.13, 4.14) ---

export const SLUMP_SPEED = 45;
export const SLUMP_RISE = 30;
export const SLUMP_DEPTH = 150;
/** It never sinks out of the picture: it stops this far (px) above the bottom edge. */
export const SLUMP_MARGIN = 10;
/** The price at the full depth, shown over it: "-23 %". */
export const SLUMP_PERCENT = 23;

export const QUARTER_STEP = 30;
export const QUARTER_HOLD = 1.2;
export const QUARTER_GROW = 0.3;
export const QUARTER_DROP = 0.4;
/** Q1 to Q4: four holds, three growths, the drop back. */
export const QUARTER_CYCLE = 4 * QUARTER_HOLD + 3 * QUARTER_GROW + QUARTER_DROP;
/** The values over the column per quarter, as the bars of the background picture. */
export const QUARTER_VALUES = [21, 30, 37, 54] as const;

/** Whether the player or the team mate stands on a platform. */
function stoodOn(state: GameState, platform: Platform): boolean {
  return state.player.standingOn === platform.id || state.buddy?.standingOn === platform.id;
}

/** How far (px) a quarter column stands above Q1 at `time`: 0, 30, 60, 90, growing in between and dropping back. */
export function quarterLift(platform: Platform, time: number): number {
  let t = (((time + platform.phase) % QUARTER_CYCLE) + QUARTER_CYCLE) % QUARTER_CYCLE;
  for (let stage = 0; stage < 4; stage++) {
    if (t < QUARTER_HOLD) {
      return stage * QUARTER_STEP;
    }
    t -= QUARTER_HOLD;
    if (stage < 3) {
      if (t < QUARTER_GROW) {
        return (stage + smoothstep(t / QUARTER_GROW)) * QUARTER_STEP;
      }
      t -= QUARTER_GROW;
    }
  }
  return 3 * QUARTER_STEP * (1 - smoothstep(Math.min(1, t / QUARTER_DROP)));
}

/** Its quarter as shown on it: 0 (Q1) to 3 (Q4). */
export function quarterStage(platform: Platform): number {
  return Math.round((platform.baseY - platform.y) / QUARTER_STEP);
}

/**
 * Moves a price drop (sinks while stood on, rises back when not) or a quarter column (its clock). Whoever
 * stands on it goes along (engine.ts sets the feet onto it). A quarter column the player stands on sounds.
 */
export function moveSalesPlatform(state: GameState, platform: Platform, dt: number) {
  if (platform.kind === 'slump') {
    if (stoodOn(state, platform)) {
      const floor = Math.max(platform.baseY, Math.min(platform.baseY + SLUMP_DEPTH, state.cameraY + VIEW_HEIGHT - SLUMP_MARGIN));
      if (platform.y < floor) {
        platform.y = Math.min(floor, platform.y + SLUMP_SPEED * dt);
      }
    } else {
      platform.y = Math.max(platform.baseY, platform.y - SLUMP_RISE * dt);
    }
    return;
  }
  const before = quarterStage(platform);
  platform.y = platform.baseY - quarterLift(platform, state.time);
  const after = quarterStage(platform);
  if (state.player.standingOn !== platform.id) {
    return;
  }
  if (after > before) {
    state.events.push({ type: 'quarter', stage: after });
  } else if (before === 3 && after < 3) {
    state.events.push({ type: 'quarterReset' }); // once, as it starts to drop
  }
}

/** How far the price fell under a price drop, in percent (SLUMP_PERCENT at the full depth). */
export function slumpPercent(platform: Platform): number {
  return Math.round((SLUMP_PERCENT * (platform.y - platform.baseY)) / SLUMP_DEPTH);
}

// --- The rival (4.15) ---

export const RIVAL_WIDTH = 30;
export const RIVAL_HEIGHT = 42;
export const RIVAL_CHANCE = 0.07;
export const RIVAL_WALK = 45;
/** Fully on screen this long before he acts: the player sees him coming. */
export const RIVAL_REACTION = 1;
/** Standing this long after a landing before the next jump. */
export const RIVAL_PAUSE = 0.9;
/** How far a jump of his reaches: up, down, to the side (px, feet to the platform's top, middles). */
export const RIVAL_REACH = 180;
export const RIVAL_DROP = 150;
export const RIVAL_SIDE = 200;
/** He jumps this much (px) higher than the platform he jumps for, and comes down onto it. */
const RIVAL_CLEAR = 40;
export const RIVAL_BONUS = 100;
/** He announces himself this far above the screen. */
const RIVAL_WARNING_DISTANCE = 150;

export interface Rival {
  id: number;
  /** Top left of his box, RIVAL_WIDTH × RIVAL_HEIGHT. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  /** The platform he stands on, or null in the air. */
  standingOn: number | null;
  /** Seconds he has been fully on screen, and standing since his last landing. */
  seen: number;
  stood: number;
  /** When he last snatched a deal (the clock's time), for his grin. */
  snatched: number;
  announced: boolean;
}

/**
 * Now and then a rival on a chain platform of Vertrieb: a normal one that does not move and carries
 * nothing, at most one per screen height, not near a zone boundary. `random` is the step's own stream:
 * it is rolled for every step, so a rival never shifts anything else.
 */
export function maybeAddRival(state: GameState, platform: Platform, random: Random) {
  const roll = random();
  const height = state.startY - platform.y;
  const top = height + RIVAL_HEIGHT;
  if (
    zoneIndexAtPx(height) !== VERTRIEB ||
    zoneIndexAtPx(top) !== VERTRIEB ||
    platform.kind !== 'normal' ||
    platform.vx !== 0 ||
    platform.spring ||
    nearZoneEdge(height) ||
    nearZoneEdge(top) ||
    state.lastRivalY - platform.y < VIEW_HEIGHT ||
    state.powerUps.some((p) => p.x < platform.x + platform.width && p.x + POWER_UP_SIZE > platform.x && platform.y - p.y < 80 && platform.y > p.y) ||
    roll >= RIVAL_CHANCE
  ) {
    return;
  }
  state.rivals.push({
    id: state.nextId++,
    x: platform.x + (platform.width - RIVAL_WIDTH) / 2,
    y: platform.y - RIVAL_HEIGHT,
    vx: 0,
    vy: 0,
    facing: random() < 0.5 ? -1 : 1,
    standingOn: platform.id,
    seen: 0,
    stood: 0,
    snatched: -Infinity,
    announced: false,
  });
  state.lastRivalY = platform.y;
}

/** Whether the rival is fully on screen, below the score overlay. */
function inView(state: GameState, rival: Rival): boolean {
  return rival.y >= state.cameraY + HUD_COVER && rival.y + RIVAL_HEIGHT <= state.cameraY + VIEW_HEIGHT;
}

/**
 * The rivals walk, jump for deals and snatch them; the player can stomp on them (bullets: `shootRival`).
 * Touching one does nothing. Those below the screen are gone.
 */
export function moveRivals(state: GameState, previousPlayerY: number, dt: number) {
  const player = state.player;
  const gone = new Set<number>();
  for (const rival of state.rivals) {
    if (!rival.announced && rival.y + RIVAL_HEIGHT > state.cameraY - RIVAL_WARNING_DISTANCE) {
      rival.announced = true;
      state.events.push({ type: 'rivalNear' });
    }
    if (rival.standingOn !== null) {
      standRival(state, rival, dt);
    } else {
      flyRival(state, rival, dt);
    }
    if (rival.seen >= RIVAL_REACTION) {
      snatch(state, rival);
    }
    const stompable = !player.hit && !state.parachute && !state.recall && state.jetpack === 0 && state.curve === 0 && !state.cheat;
    if (stompable && player.vy > 0 && previousPlayerY + PLAYER_HEIGHT <= rival.y + RIVAL_HEIGHT / 2 && overlaps(player.x, player.y, PLAYER_WIDTH, PLAYER_HEIGHT, rival, 6)) {
      gone.add(rival.id);
      knockOut(state, rival, 'stomp');
      player.vy = -JUMP_VELOCITY;
      player.standingOn = null;
    }
    if (rival.y > state.cameraY + VIEW_HEIGHT + 100) {
      gone.add(rival.id);
    }
  }
  if (gone.size > 0) {
    state.rivals = state.rivals.filter((r) => !gone.has(r.id));
  }
}

function standRival(state: GameState, rival: Rival, dt: number) {
  const platform = state.platforms.find((p) => p.id === rival.standingOn);
  if (!platform || platform.broken) {
    rival.standingOn = null; // it went from under his feet
    return;
  }
  rival.x += platform.dx;
  rival.y = platform.y - RIVAL_HEIGHT;
  rival.vy = 0;
  if (inView(state, rival)) {
    rival.seen += dt;
  }
  if (rival.seen >= RIVAL_REACTION) {
    rival.stood += dt;
    if (rival.stood >= RIVAL_PAUSE && jumpForDeal(state, rival)) {
      return;
    }
  }
  // Back and forth on his platform.
  rival.x += rival.facing * RIVAL_WALK * dt;
  const min = platform.x - 4;
  const max = platform.x + platform.width - RIVAL_WIDTH + 4;
  if (rival.x < min || rival.x > max) {
    rival.x = Math.min(max, Math.max(min, rival.x));
    rival.facing = rival.x <= min ? 1 : -1;
  }
}

function flyRival(state: GameState, rival: Rival, dt: number) {
  const feet = rival.y + RIVAL_HEIGHT;
  rival.vy += GRAVITY * dt;
  rival.x += rival.vx * dt;
  rival.y += rival.vy * dt;
  if (rival.vy <= 0) {
    return;
  }
  let landing: Platform | undefined;
  for (const platform of state.platforms) {
    const crossed = feet <= platform.y && rival.y + RIVAL_HEIGHT >= platform.y;
    if (crossed && carries(platform) && rival.x + RIVAL_WIDTH - 6 > platform.x && rival.x + 6 < platform.x + platform.width && (!landing || platform.y < landing.y)) {
      landing = platform;
    }
  }
  if (landing) {
    rival.y = landing.y - RIVAL_HEIGHT;
    rival.vx = 0;
    rival.vy = 0;
    rival.standingOn = landing.id;
    rival.stood = 0;
  }
}

/** What the rival can stand on: what carries, and is not breaking or spiked. */
function carries(platform: Platform): boolean {
  return !platform.broken && platform.kind !== 'breaking' && platform.kind !== 'spiked';
}

/** Where he jumps to: normal platforms that stand still. */
function jumpable(platform: Platform): boolean {
  return platform.kind === 'normal' && platform.vx === 0 && !platform.broken;
}

/**
 * After his pause on a platform: a jump to the nearest deal on screen whose platform he reaches (he comes
 * down onto it through the deal), else up to the next higher platform in reach. Never above the
 * playfield: the platform he jumps for and the top of his jump stay below the score overlay and in the
 * picture. Returns whether he jumped.
 */
function jumpForDeal(state: GameState, rival: Rival): boolean {
  const feet = rival.y + RIVAL_HEIGHT;
  const middle = rival.x + RIVAL_WIDTH / 2;
  const inReach = (p: Platform) => {
    const rise = feet - p.y;
    const apex = Math.min(feet, p.y) - RIVAL_CLEAR - RIVAL_HEIGHT;
    return jumpable(p) && rise <= RIVAL_REACH && rise >= -RIVAL_DROP && Math.abs(p.x + p.width / 2 - middle) <= RIVAL_SIDE && apex >= state.cameraY && p.y - RIVAL_HEIGHT >= state.cameraY + HUD_COVER;
  };
  const platforms = state.platforms.filter(inReach);
  const deals = state.powerUps
    .filter((d) => isDeal(d) && !d.pulled && d.y >= state.cameraY + HUD_COVER)
    .map((deal) => ({ deal, platform: platforms.find((p) => under(p, deal)) }))
    .filter((d): d is { deal: PowerUp; platform: Platform } => d.platform !== undefined);
  let target: Platform | undefined;
  if (deals.length > 0) {
    const distance = (d: { deal: PowerUp }) => Math.hypot(d.deal.x + POWER_UP_SIZE / 2 - middle, d.deal.y - rival.y);
    target = deals.reduce((a, b) => (distance(b) < distance(a) ? b : a)).platform;
  } else {
    const higher = platforms.filter((p) => feet - p.y >= 30);
    target = higher.reduce<Platform | undefined>((a, b) => (!a || feet - b.y < feet - a.y ? b : a), undefined);
  }
  if (!target) {
    return false;
  }
  const rise = feet - target.y;
  const vy = -Math.sqrt(2 * GRAVITY * (Math.max(rise, 0) + RIVAL_CLEAR));
  const time = (-vy + Math.sqrt(vy * vy - 2 * GRAVITY * rise)) / GRAVITY;
  const x = target.x + (target.width - RIVAL_WIDTH) / 2;
  rival.vx = (x - rival.x) / time;
  rival.vy = vy;
  rival.standingOn = null;
  rival.stood = 0;
  if (rival.vx !== 0) {
    rival.facing = rival.vx > 0 ? 1 : -1;
  }
  return true;
}

/** Whether a deal floats above a platform, as power-ups are placed (engine.ts, POWER_UP_HOVER). */
function under(platform: Platform, deal: PowerUp): boolean {
  const middle = deal.x + POWER_UP_SIZE / 2;
  const above = platform.y - deal.y;
  return middle >= platform.x && middle <= platform.x + platform.width && above > POWER_UP_SIZE && above < 2 * POWER_UP_SIZE + 12;
}

/** A deal he touches is his: lost for the player (−DEAL_LOST_PENALTY). Not one that already flies to the player. */
function snatch(state: GameState, rival: Rival) {
  const taken = state.powerUps.filter((p) => isDeal(p) && !p.pulled && overlaps(p.x, p.y, POWER_UP_SIZE, POWER_UP_SIZE, rival, 2));
  if (taken.length === 0) {
    return;
  }
  state.powerUps = state.powerUps.filter((p) => !taken.includes(p));
  for (const deal of taken) {
    loseDeal(state, deal.id, rival);
  }
  rival.snatched = state.time;
}

/** A bullet of the player or the team mate hits a rival: one shot is enough. Returns whether it hit one. */
export function shootRival(state: GameState, bullet: Bullet): boolean {
  const size = 2 * BULLET_RADIUS;
  const rival = state.rivals.find((r) => overlaps(bullet.x - BULLET_RADIUS, bullet.y - BULLET_RADIUS, size, size, r, 0));
  if (!rival) {
    return false;
  }
  state.rivals = state.rivals.filter((r) => r !== rival);
  knockOut(state, rival, 'shot');
  return true;
}

function knockOut(state: GameState, rival: Rival, by: 'shot' | 'stomp') {
  state.kills++;
  state.killPoints += RIVAL_BONUS;
  state.events.push({ type: 'kill', x: rival.x + RIVAL_WIDTH / 2, y: rival.y, points: RIVAL_BONUS, by });
}

function overlaps(x: number, y: number, width: number, height: number, rival: Rival, inset: number): boolean {
  return (
    x + inset < rival.x + RIVAL_WIDTH - inset &&
    x + width - inset > rival.x + inset &&
    y + inset < rival.y + RIVAL_HEIGHT - inset &&
    y + height - inset > rival.y + inset
  );
}

/** A horizontal distance the short way round the screen. */
function wrapped(dx: number): number {
  return dx - Math.round(dx / WORLD_WIDTH) * WORLD_WIDTH;
}

/** 0 to 1, slow at both ends. */
function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}
