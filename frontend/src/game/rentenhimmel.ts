/**
 * Rentenhimmel, zone 9 and the endless last one (docs/konzept-arcade.md, 4.22–4.24 and 5.30–5.36): the
 * power-ups of retirement in turn, coffee and cake, the pension raise, the golf green with its hole, the
 * cruise ship and the former boss with his quick question. Nothing to collect for a report: here only
 * points count. engine.ts calls in here at a few places; rentenhimmelArt.ts draws it.
 *
 * engine.ts and this module import each other. Each uses the other's values only inside functions,
 * never at the top level, so it does not matter which of the two is loaded first.
 */
import {
  BULLET_RADIUS,
  FEET_INSET,
  HUD_COVER,
  JUMP_VELOCITY,
  LANDING_INVULNERABILITY,
  nearZoneEdge,
  PIXELS_PER_POINT,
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
  type PowerUpKind,
} from './engine';
import { mixSeed, seededRandom, type Random } from './seed';
import { PIXELS_PER_METER, ZONE_HEIGHT_M, zoneIndexAtPx } from './zones';

/** Index of Rentenhimmel in ZONES: the last zone, it never ends. */
export const RENTENHIMMEL = 8;
const RENTENHIMMEL_PX = RENTENHIMMEL * ZONE_HEIGHT_M * PIXELS_PER_METER;

// --- The power-ups of retirement, in turn (5.1, 5.30–5.35) ---

/** The five that take turns; the pension raise comes as the sixth and then as every eleventh. */
export const RETIREMENT_TURN = ['hammock', 'golf', 'cocktail', 'wings', 'hook'] as const;
export const RETIREMENT_KINDS = [...RETIREMENT_TURN, 'raise'] as const;
export type RetirementKind = (typeof RETIREMENT_KINDS)[number];
const RAISE_EVERY = 11;
const RAISE_SLOT = 5;
/** Gap (px) from one power-up of retirement to the next, from the seed: 250 to 400 m. */
export const RETIREMENT_GAP_MIN = 2500;
export const RETIREMENT_GAP_MAX = 4000;
/** Random numbers for the gaps (`retirementHeight`). */
const RETIREMENT_STREAM = 10;

/** The hammock (5.30): a gentle float up, slower than the jetpack, steerable. */
export const HAMMOCK_DURATION = 6;
export const HAMMOCK_SPEED = 250;
/** The golf club (5.31): one strong shot up, about 147 m (a spring: 62 m). */
export const GOLF_VELOCITY = 2300;
/** The cocktail (5.32): carefree, nothing hurts and the former boss does not hold. */
export const COCKTAIL_DURATION = 10;
/** The angel wings (5.33): free flight, up, down and sideways; without a key a slow rise. */
export const WINGS_DURATION = 7;
export const WINGS_UP = 500;
export const WINGS_DOWN = 400;
export const WINGS_IDLE = 120;
/** The fishing hook (5.34): it comes down from the top of the screen, then the line pulls the player up. */
export const HOOK_LOWER = 0.4;
export const HOOK_PULL = 1.2;
export const HOOK_LIFT = 600;
/** The bars of the hammock, the cocktail and the wings blink this long before they run out. */
export const RETIREMENT_WARNING = 3;
/** The pension raise (5.35): per raise, all points from then on count this many per cent more. */
export const PENSION_RAISE_PERCENT = 5;

// --- Coffee and cake (5.36) ---

export const CAKE_BONUS = 25;
export const CAKE_CHANCE = 0.1;

// --- The golf green (4.22) and the cruise ship (4.23) ---

/** The hole: this wide, this far (px) from one end of the green (GREEN_WIDTH in engine.ts). */
export const HOLE_WIDTH = 36;
export const HOLE_INSET = 16;
export const HOLE_IN_ONE = 500;
export const SHIP_SPEED = 30;

// --- The former boss (4.24) ---

/** His box, his cloud included. */
export const FORMER_BOSS_WIDTH = 44;
export const FORMER_BOSS_HEIGHT = 50;
export const FORMER_BOSS_CHANCE = 0.06;
/** At most one in this height (px): one and a half screens. */
export const FORMER_BOSS_SPACING = 900;
/** He floats this far (px) above the chain platform he comes with. */
const FORMER_BOSS_ABOVE = 40;
/** He drifts towards the player on screen this fast (px/s); after his question he floats off upwards. */
export const FORMER_BOSS_DRIFT = 40;
const FORMER_BOSS_LEAVE = 150;
const FORMER_BOSS_BOB = 4;
export const FORMER_BOSS_BONUS = 100;
/** "Nur eine kurze Frage …": held this long. */
export const QUESTION_DURATION = 3;
/** He announces himself this far above the screen. */
const FORMER_BOSS_WARNING_DISTANCE = 150;
/** Random numbers for the former bosses, one stream per chain step. */
const FORMER_BOSS_STREAM = 11;
/** The team mate shoots at him when he is right above it, as at an imp (engine.ts, BUDDY_AIM). */
const FORMER_BOSS_AIM = 18;

/** The former boss of Rentenhimmel, on his little cloud. */
export interface FormerBoss {
  id: number;
  /** Top left of his box, FORMER_BOSS_WIDTH × FORMER_BOSS_HEIGHT, and the height he bobs around. */
  x: number;
  y: number;
  baseY: number;
  phase: number;
  facing: 1 | -1;
  /** He asked his question: he floats off upwards. Each asks only once. */
  asked: boolean;
  announced: boolean;
}

/** What Rentenhimmel keeps in the game state (`state.retirement`). */
export interface Retirement {
  /** Seconds left of the hammock, the cocktail and the angel wings (0: none). */
  hammock: number;
  cocktail: number;
  wings: number;
  /** On the fishing hook: seconds since it came, and where the player hung when it started pulling (null before). */
  hook: { time: number; fromY: number | null } | null;
  /** Rising from the golf shot, faster than a jump: carefree. */
  golf: boolean;
  /** Held by a former boss's question: seconds left, and who asks. */
  question: { time: number; bossId: number } | null;
  /** Pension raises collected. */
  raises: number;
  /** Points counted for the pension so far (without what it paid itself), and what it owes in hundredths of a point. */
  counted: number;
  owed: number;
  /** Points the pension paid (they are in `bonus`). */
  paid: number;
  bosses: FormerBoss[];
  /** y of the last former boss, which keeps them FORMER_BOSS_SPACING apart. */
  lastBossY: number;
  /** The team mate's feet in the last frame, for its hole in one (null: no team mate). */
  buddyFeet: number | null;
}

export function newRetirement(): Retirement {
  return {
    hammock: 0,
    cocktail: 0,
    wings: 0,
    hook: null,
    golf: false,
    question: null,
    raises: 0,
    counted: 0,
    owed: 0,
    paid: 0,
    bosses: [],
    lastBossY: 0,
    buddyFeet: null,
  };
}

/** The kind of the n-th power-up of retirement (from 0): the five in turn, the pension raise as the sixth and then every eleventh. */
export function retirementKind(n: number): RetirementKind {
  const slot = n % RAISE_EVERY;
  return slot === RAISE_SLOT ? 'raise' : RETIREMENT_TURN[slot < RAISE_SLOT ? slot : slot - RAISE_SLOT - 1];
}

/** Height (px above the start) from which on the n-th power-up of retirement is due: 8000 m and a gap from the seed for each. */
export function retirementHeight(seed: number, n: number): number {
  const random = seededRandom(mixSeed(seed, RETIREMENT_STREAM));
  let height = RENTENHIMMEL_PX;
  for (let i = 0; i <= n; i++) {
    height += RETIREMENT_GAP_MIN + random() * (RETIREMENT_GAP_MAX - RETIREMENT_GAP_MIN);
  }
  return height;
}

/**
 * Spawn chance of a power-up of retirement on a standing chain platform at `height`: 1 once the next
 * one is due and is of this kind, else 0. Counting all six together, not comparing heights: one that
 * came late does not swallow the next.
 */
export function retirementChance(state: GameState, kind: PowerUpKind, height: number): number {
  const placed = RETIREMENT_KINDS.reduce((sum, k) => sum + state.powerUpsPlaced[k], 0);
  return retirementKind(placed) === kind && height >= retirementHeight(state.seed, placed) ? 1 : 0;
}

/** Spawn chance of coffee and cake: only in Rentenhimmel. */
export function cakeChance(height: number): number {
  return zoneIndexAtPx(height) === RENTENHIMMEL ? CAKE_CHANCE : 0;
}

/** A power-up of Rentenhimmel collected, by the player or the team mate: its effect is the player's. */
export function collectRetirement(state: GameState, powerUp: PowerUp) {
  const retirement = state.retirement;
  const player = state.player;
  const x = powerUp.x + POWER_UP_SIZE / 2;
  const y = powerUp.y;
  switch (powerUp.kind) {
    case 'hammock':
      startRide(state);
      retirement.hammock = HAMMOCK_DURATION;
      state.events.push({ type: 'hammock', x, y });
      break;
    case 'golf':
      startRide(state);
      player.vy = -GOLF_VELOCITY;
      retirement.golf = true;
      state.events.push({ type: 'golf', x, y });
      break;
    case 'cocktail':
      retirement.cocktail = COCKTAIL_DURATION; // a second one fills it up again
      state.events.push({ type: 'cocktail', x, y });
      break;
    case 'wings':
      startRide(state);
      retirement.wings = WINGS_DURATION;
      state.events.push({ type: 'wings', x, y });
      break;
    case 'hook':
      startRide(state);
      retirement.hook = { time: 0, fromY: null };
      state.events.push({ type: 'hook', x, y });
      break;
    case 'raise':
      payPension(state); // what came before counts at the old rate
      retirement.raises++;
      state.events.push({ type: 'raise', x, y, percent: pensionPercent(state) });
      break;
    case 'cake':
      state.bonus += CAKE_BONUS;
      state.events.push({ type: 'cake', x, y, points: CAKE_BONUS });
      break;
  }
}

/** A new ride of retirement replaces the one running (no jump at its end); the player leaves the platform. */
function startRide(state: GameState) {
  Object.assign(state.retirement, { hammock: 0, wings: 0, hook: null, golf: false });
  state.player.standingOn = null;
}

/** All points from now on count this many per cent more (5.35). */
export function pensionPercent(state: GameState): number {
  return state.retirement.raises * PENSION_RAISE_PERCENT;
}

/**
 * The pension raise pays: of every point gained since the last time (height, kills, power-ups), the
 * raise in per cent, in whole points into `bonus`; what is left of a point waits. Its own points do not
 * count again, and deducted points bring nothing back.
 */
export function payPension(state: GameState) {
  const retirement = state.retirement;
  const counted = Math.floor(state.maxHeight / PIXELS_PER_POINT) + state.killPoints + state.bonus - retirement.paid;
  const gained = counted - retirement.counted;
  retirement.counted = counted;
  if (gained <= 0 || retirement.raises === 0) {
    return;
  }
  retirement.owed += gained * pensionPercent(state);
  const points = Math.floor(retirement.owed / 100);
  retirement.owed -= points * 100;
  retirement.paid += points;
  state.bonus += points;
}

/** The clocks of Rentenhimmel: the cocktail runs out; the golf shot is carefree only while it rises faster than a jump. */
export function tickRentenhimmel(state: GameState, dt: number) {
  const retirement = state.retirement;
  if (retirement.cocktail > 0) {
    retirement.cocktail = Math.max(0, retirement.cocktail - dt);
    if (retirement.cocktail === 0) {
      state.events.push({ type: 'cocktailEnd' });
    }
  }
  if (retirement.golf && state.player.vy > -JUMP_VELOCITY) {
    retirement.golf = false;
  }
}

/** Whether a ride of retirement moves the player (`rideRetired`): a former boss's question, the hook, the wings or the hammock. */
export function retiredRide(state: GameState): boolean {
  const retirement = state.retirement;
  return retirement.question !== null || retirement.hook !== null || retirement.wings > 0 || retirement.hammock > 0;
}

/**
 * Whether imps, exceptions and spikes cannot hurt the player: with the cocktail, in the hammock, with
 * the wings, on the hook and rising from the golf shot.
 */
export function carefree(state: GameState): boolean {
  const retirement = state.retirement;
  return retirement.cocktail > 0 || retirement.hammock > 0 || retirement.wings > 0 || retirement.hook !== null || retirement.golf;
}

/**
 * The player on a ride of retirement, instead of walking and jumping: held by the question, pulled up
 * on the hook, flying with the wings (`up`, `down`) or floating in the hammock; `move` steers.
 */
export function rideRetired(state: GameState, move: number, up: boolean, down: boolean, dt: number) {
  const retirement = state.retirement;
  state.player.standingOn = null;
  if (retirement.question) {
    hold(state, dt);
  } else if (retirement.hook) {
    reelIn(state, dt);
  } else if (retirement.wings > 0) {
    fly(state, move, up, down, dt);
  } else {
    swing(state, move, dt);
  }
}

/** In the hammock: up at HAMMOCK_SPEED, steerable; at the end a normal jump. */
function swing(state: GameState, move: number, dt: number) {
  const player = state.player;
  steer(player, move, dt);
  wrap(player);
  player.vy = -HAMMOCK_SPEED;
  player.y += player.vy * dt;
  state.retirement.hammock = Math.max(0, state.retirement.hammock - dt);
  if (state.retirement.hammock === 0) {
    rideEnds(state);
    state.events.push({ type: 'hammockEnd' });
  }
}

/** With the angel wings: up, down or slowly up, steerable; never out of the screen at the bottom. At the end a normal jump. */
function fly(state: GameState, move: number, up: boolean, down: boolean, dt: number) {
  const player = state.player;
  steer(player, move, dt);
  wrap(player);
  player.vy = up ? -WINGS_UP : down ? WINGS_DOWN : -WINGS_IDLE;
  player.y = Math.min(player.y + player.vy * dt, state.cameraY + VIEW_HEIGHT - PLAYER_HEIGHT);
  state.retirement.wings = Math.max(0, state.retirement.wings - dt);
  if (state.retirement.wings === 0) {
    rideEnds(state);
    state.events.push({ type: 'wingsEnd' });
  }
}

/** On the hook: it comes down (the player waits), then the line pulls HOOK_LIFT up, slow at both ends; then a jump. */
function reelIn(state: GameState, dt: number) {
  const hook = state.retirement.hook!;
  const player = state.player;
  player.vx = 0;
  hook.time += dt;
  if (hook.time < HOOK_LOWER) {
    player.vy = 0;
    return;
  }
  hook.fromY ??= player.y;
  const pull = Math.min(1, (hook.time - HOOK_LOWER) / HOOK_PULL);
  const y = hook.fromY - HOOK_LIFT * (1 - Math.cos(Math.PI * pull)) / 2;
  player.vy = Math.min(0, (y - player.y) / dt);
  player.y = y;
  if (pull === 1) {
    state.retirement.hook = null;
    rideEnds(state);
    state.events.push({ type: 'hookEnd' });
  }
}

/** A ride ends as the jetpack does: a normal jump and a moment of invulnerability. */
function rideEnds(state: GameState) {
  state.player.vy = -JUMP_VELOCITY;
  state.invulnerable = Math.max(state.invulnerable, LANDING_INVULNERABILITY);
}

/** Held by the former boss's question: hanging still in the air until it is over, then a jump. */
function hold(state: GameState, dt: number) {
  const question = state.retirement.question!;
  const player = state.player;
  player.vx = 0;
  player.vy = 0;
  question.time = Math.max(0, question.time - dt);
  if (question.time === 0) {
    letGo(state);
  }
}

function letGo(state: GameState) {
  state.retirement.question = null;
  state.player.vy = -JUMP_VELOCITY;
  state.events.push({ type: 'questionEnd' });
}

/**
 * After everything moved: the former bosses drift and hold, the holes of the golf greens, the horn of a
 * cruise ship, and the pension pays. Right before the score, so the pension counts the whole frame.
 */
export function updateRentenhimmel(state: GameState, previousY: number, dt: number) {
  moveFormerBosses(state, previousY, dt);
  holes(state, previousY);
  shipHorns(state);
  payPension(state);
}

// --- The golf green and the cruise ship ---

/** A golf green or a cruise ship of the chain gets fitted out: the side of the hole, or the ship's way. */
export function fitRetirementPlatform(platform: Platform, random: Random) {
  if (platform.kind === 'green') {
    const left = random() < 0.5;
    platform.green = { hole: left ? HOLE_INSET : platform.width - HOLE_INSET - HOLE_WIDTH, holed: false };
  } else {
    platform.ship = { horn: false };
    platform.vx = (random() < 0.5 ? -1 : 1) * SHIP_SPEED;
  }
}

/** Whether the feet of a figure at x (its left edge) are wholly over the hole of a golf green: there it does not stand. */
export function overHole(platform: Pick<Platform, 'x' | 'green'>, x: number): boolean {
  const green = platform.green;
  if (!green) {
    return false;
  }
  const hole = platform.x + green.hole;
  return x + FEET_INSET >= hole && x + PLAYER_WIDTH - FEET_INSET <= hole + HOLE_WIDTH;
}

/** Where on a platform the team mate and Claude Code stand: on a golf green its larger part, beside the hole. */
export function solidPart(platform: Pick<Platform, 'x' | 'width' | 'green'>): { x: number; width: number } {
  const green = platform.green;
  if (!green) {
    return platform;
  }
  const right = platform.width - green.hole - HOLE_WIDTH;
  return green.hole >= right ? { x: platform.x, width: green.hole } : { x: platform.x + green.hole + HOLE_WIDTH, width: right };
}

/**
 * Fell through the hole of a golf green: the feet crossed its top over the hole. The first time it is a
 * hole in one (HOLE_IN_ONE), for the player and for the team mate; not in a flight or in cheat mode.
 */
function holes(state: GameState, previousY: number) {
  const retirement = state.retirement;
  const { player, buddy } = state;
  const flying = state.jetpack > 0 || state.curve > 0 || state.cheat || state.parachute || state.recall !== null || retiredRide(state);
  for (const platform of state.platforms) {
    if (!platform.green || platform.green.holed) {
      continue;
    }
    const byPlayer = !player.hit && !flying && fellThrough(platform, player.x, previousY + PLAYER_HEIGHT, player.y + PLAYER_HEIGHT);
    const byBuddy = buddy !== null && buddy.jetpack === 0 && retirement.buddyFeet !== null && fellThrough(platform, buddy.x, retirement.buddyFeet, buddy.y + PLAYER_HEIGHT);
    if (byPlayer || byBuddy) {
      platform.green.holed = true;
      state.bonus += HOLE_IN_ONE;
      state.events.push({ type: 'holeInOne', x: platform.x + platform.green.hole + HOLE_WIDTH / 2, y: platform.y, points: HOLE_IN_ONE });
    }
  }
  retirement.buddyFeet = buddy ? buddy.y + PLAYER_HEIGHT : null;
}

function fellThrough(platform: Platform, x: number, feetBefore: number, feet: number): boolean {
  return feetBefore <= platform.y && feet > platform.y && overHole(platform, x);
}

/** The first time the player or the team mate stands on a cruise ship, it sounds its horn. */
function shipHorns(state: GameState) {
  for (const id of [state.player.standingOn, state.buddy?.standingOn ?? null]) {
    const platform = id === null ? undefined : state.platforms.find((p) => p.id === id);
    if (platform?.ship && !platform.ship.horn) {
      platform.ship.horn = true;
      state.events.push({ type: 'ship' });
    }
  }
}

// --- The former boss ---

/**
 * Now and then a former boss above a chain platform of Rentenhimmel: at most one in FORMER_BOSS_SPACING,
 * not near a zone boundary. His own random numbers per chain step, so nothing else shifts.
 */
export function maybeAddFormerBoss(state: GameState, platform: Platform) {
  const random = seededRandom(mixSeed(state.seed, FORMER_BOSS_STREAM, state.chainSteps));
  const retirement = state.retirement;
  const y = platform.y - FORMER_BOSS_ABOVE - FORMER_BOSS_HEIGHT;
  const bottom = state.startY - (y + FORMER_BOSS_HEIGHT);
  const top = state.startY - y;
  if (
    random() >= FORMER_BOSS_CHANCE ||
    zoneIndexAtPx(bottom) !== RENTENHIMMEL ||
    nearZoneEdge(bottom) ||
    nearZoneEdge(top) ||
    retirement.lastBossY - y < FORMER_BOSS_SPACING
  ) {
    return;
  }
  retirement.bosses.push({
    id: state.nextId++,
    x: random() * (WORLD_WIDTH - FORMER_BOSS_WIDTH),
    y,
    baseY: y,
    phase: random() * Math.PI * 2,
    facing: random() < 0.5 ? -1 : 1,
    asked: false,
    announced: false,
  });
  retirement.lastBossY = y;
}

/** Whether he is on screen, below the score overlay. */
function inView(state: GameState, boss: FormerBoss): boolean {
  return boss.y + FORMER_BOSS_HEIGHT > state.cameraY + HUD_COVER && boss.y < state.cameraY + VIEW_HEIGHT;
}

/**
 * The former bosses bob on their clouds and drift towards the player on screen. One the player touches
 * holds them with his question (`ask`); a jump on his head knocks him out. After his question he floats
 * off upwards. Those far off the screen are gone.
 */
function moveFormerBosses(state: GameState, previousY: number, dt: number) {
  const retirement = state.retirement;
  const player = state.player;
  const gone = new Set<number>();
  for (const boss of retirement.bosses) {
    if (!boss.announced && boss.y + FORMER_BOSS_HEIGHT > state.cameraY - FORMER_BOSS_WARNING_DISTANCE) {
      boss.announced = true;
      state.events.push({ type: 'formerBossNear' });
    }
    const asking = retirement.question?.bossId === boss.id;
    if (boss.asked && !asking) {
      boss.baseY -= FORMER_BOSS_LEAVE * dt;
    } else if (!asking && inView(state, boss) && !player.hit) {
      const dx = player.x + PLAYER_WIDTH / 2 - (boss.x + FORMER_BOSS_WIDTH / 2);
      boss.x += Math.max(-FORMER_BOSS_DRIFT * dt, Math.min(FORMER_BOSS_DRIFT * dt, dx));
      if (Math.abs(dx) > 4) {
        boss.facing = dx > 0 ? 1 : -1;
      }
    }
    boss.y = boss.baseY + Math.sin(state.time * 2 + boss.phase) * FORMER_BOSS_BOB;
    if (!asking && touches(player.x, player.y, PLAYER_WIDTH, PLAYER_HEIGHT, boss, 6)) {
      const stomp = player.vy > 0 && previousY + PLAYER_HEIGHT <= boss.y + FORMER_BOSS_HEIGHT / 2 && !player.hit && !state.parachute && !state.recall && !state.cheat;
      if (stomp) {
        gone.add(boss.id);
        knockOut(state, boss, 'stomp');
        player.vy = -JUMP_VELOCITY;
        player.standingOn = null;
      } else if (!boss.asked && holds(state)) {
        ask(state, boss);
      }
    }
    if (boss.y > state.cameraY + VIEW_HEIGHT + 100 || boss.y + FORMER_BOSS_HEIGHT < state.cameraY - VIEW_HEIGHT) {
      gone.add(boss.id);
    }
  }
  if (gone.size > 0) {
    retirement.bosses = retirement.bosses.filter((b) => !gone.has(b.id));
  }
}

/** Whether his question can hold the player: not on any ride or flight, not with the cocktail, not in cheat mode. */
function holds(state: GameState): boolean {
  return !state.player.hit && !state.parachute && !state.recall && state.jetpack === 0 && state.curve === 0 && !state.cheat && !carefree(state) && !retiredRide(state);
}

/** "Nur eine kurze Frage …": the player hangs still beside him for QUESTION_DURATION (`hold`). */
function ask(state: GameState, boss: FormerBoss) {
  const player = state.player;
  boss.asked = true;
  state.retirement.question = { time: QUESTION_DURATION, bossId: boss.id };
  player.standingOn = null;
  player.vx = 0;
  player.vy = 0;
  state.events.push({ type: 'question', x: boss.x + FORMER_BOSS_WIDTH / 2, y: boss.y });
}

/** A bullet of the player or the team mate hits a former boss: one shot is enough; in the middle of his question the player is free. */
export function shootFormerBoss(state: GameState, bullet: Bullet): boolean {
  const size = 2 * BULLET_RADIUS;
  const retirement = state.retirement;
  const boss = retirement.bosses.find((b) => touches(bullet.x - BULLET_RADIUS, bullet.y - BULLET_RADIUS, size, size, b, 0));
  if (!boss) {
    return false;
  }
  retirement.bosses = retirement.bosses.filter((b) => b !== boss);
  knockOut(state, boss, 'shot');
  if (retirement.question?.bossId === boss.id) {
    letGo(state);
  }
  return true;
}

/** Whether a former boss who has not asked yet is right above a figure at (x, y) (top left): a shot hits him. */
export function formerBossAbove(state: GameState, x: number, y: number): boolean {
  const centre = x + PLAYER_WIDTH / 2;
  return state.retirement.bosses.some(
    (b) => !b.asked && b.y + FORMER_BOSS_HEIGHT > state.cameraY && b.y + FORMER_BOSS_HEIGHT <= y + PLAYER_HEIGHT / 2 && Math.abs(b.x + FORMER_BOSS_WIDTH / 2 - centre) <= FORMER_BOSS_AIM,
  );
}

function knockOut(state: GameState, boss: FormerBoss, by: 'shot' | 'stomp') {
  state.kills++;
  state.killPoints += FORMER_BOSS_BONUS;
  state.events.push({ type: 'kill', x: boss.x + FORMER_BOSS_WIDTH / 2, y: boss.y, points: FORMER_BOSS_BONUS, by });
}

function touches(x: number, y: number, width: number, height: number, boss: FormerBoss, inset: number): boolean {
  return (
    x + inset < boss.x + FORMER_BOSS_WIDTH - inset &&
    x + width - inset > boss.x + inset &&
    y + inset < boss.y + FORMER_BOSS_HEIGHT - inset &&
    y + height - inset > boss.y + inset
  );
}

/**
 * A cheat jump: the hook and the former boss's question end at once (they hold the player at a place
 * that is gone); the hammock and the wings fly on from there.
 */
export function settleRetirement(state: GameState) {
  const retirement = state.retirement;
  retirement.hook = null;
  retirement.question = null;
  retirement.buddyFeet = null;
}

/** The height bar in the endless Rentenhimmel: how full it is `meters` above its start, nearer and nearer to the top, never there. */
export function endlessFraction(meters: number): number {
  const above = Math.max(0, meters);
  return above / (above + ZONE_HEIGHT_M);
}
