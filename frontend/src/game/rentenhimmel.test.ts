import { describe, expect, it } from 'vitest';
import { EFFECTS } from '../audio/effects';
import {
  AGENT_DURATION,
  BUDDY_DURATION,
  CHEAT_FLY_SPEED,
  createGame,
  createInput,
  fillRange,
  GRAVITY,
  GREEN_WIDTH,
  JETPACK_DURATION,
  JETPACK_SPEED,
  JUMP_VELOCITY,
  jumpToZone,
  MAX_LIVES,
  newMonster,
  PLATFORM_WIDTH,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  POWER_UP_SIZE,
  SHIP_WIDTH,
  SPRING_VELOCITY,
  toggleCheat,
  update,
  VIEW_HEIGHT,
  WORLD_WIDTH,
  type GameEvent,
  type GameState,
  type Input,
  type Monster,
  type Platform,
  type PowerUpKind,
} from './engine';
import { wrapWords } from './hud';
import {
  CAKE_BONUS,
  carefree,
  COCKTAIL_DURATION,
  endlessFraction,
  FORMER_BOSS_BONUS,
  FORMER_BOSS_HEIGHT,
  FORMER_BOSS_SPACING,
  FORMER_BOSS_WIDTH,
  GOLF_VELOCITY,
  HAMMOCK_DURATION,
  HAMMOCK_SPEED,
  HOLE_IN_ONE,
  HOLE_INSET,
  HOLE_WIDTH,
  HOOK_LIFT,
  HOOK_LOWER,
  HOOK_PULL,
  maybeAddFormerBoss,
  overHole,
  pensionPercent,
  QUESTION_DURATION,
  RENTENHIMMEL,
  RETIREMENT_GAP_MAX,
  RETIREMENT_GAP_MIN,
  RETIREMENT_KINDS,
  retirementHeight,
  retirementKind,
  SHIP_SPEED,
  solidPart,
  WINGS_DOWN,
  WINGS_DURATION,
  WINGS_IDLE,
  WINGS_UP,
  type FormerBoss,
} from './rentenhimmel';
import { ENDLESS_NOTICE, zoneChangeTimeline } from './zoneChange';
import { zoneIndexAtPx } from './zones';

const DT = 1 / 60;
/** Height (px) of Rentenhimmel's start: 8000 m. */
const RENTENHIMMEL_PX = RENTENHIMMEL * 10000;
const RETIREMENT_SET: readonly PowerUpKind[] = [...RETIREMENT_KINDS, 'cake'];

function run(state: GameState, input: Input, seconds: number) {
  for (let t = 0; t < seconds; t += DT) {
    update(state, input, DT);
    input.fire = false;
  }
}

/** Runs like `run` and returns all events of that time. */
function collect(state: GameState, input: Input, seconds: number): GameEvent[] {
  const events: GameEvent[] = [];
  for (let t = 0; t < seconds; t += DT) {
    update(state, input, DT);
    input.fire = false;
    events.push(...state.events);
    state.events = [];
  }
  return events;
}

/** The player stands in Rentenhimmel (8500 m), on the only platform of the world; the zones below are done. */
function inRentenhimmel(): GameState {
  const state = createGame(1);
  state.platforms = state.platforms.slice(0, 1);
  state.monsters = [];
  state.powerUps = [];
  state.chainTopY = -1e9; // no further generation
  state.zone = RENTENHIMMEL;
  for (const done of [state.stars, state.tickets, state.milestones, state.commits, state.cables, state.deals]) {
    done.final = true;
  }
  const platform = state.platforms[0];
  platform.y = platform.baseY = state.startY + PLAYER_HEIGHT - RENTENHIMMEL_PX - 5000;
  state.player.y = platform.y - PLAYER_HEIGHT;
  state.maxHeight = RENTENHIMMEL_PX + 5000;
  state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
  return state;
}

/** A new round of `seed` with nothing generated yet. */
function blankWorld(seed: number): GameState {
  const state = createGame(seed);
  state.platforms = [];
  state.powerUps = [];
  state.lastPowerUpY = Object.fromEntries(Object.keys(state.lastPowerUpY).map((kind) => [kind, Infinity])) as GameState['lastPowerUpY'];
  state.powerUpsPlaced = Object.fromEntries(Object.keys(state.powerUpsPlaced).map((kind) => [kind, 0])) as GameState['powerUpsPlaced'];
  return state;
}

/** A platform of the test world, `y` its top. */
function addPlatform(state: GameState, x: number, y: number, kind: Platform['kind'] = 'normal', width = PLATFORM_WIDTH): Platform {
  const platform: Platform = { ...state.platforms[0], id: state.nextId++, x, y, baseY: y, kind, width, vx: 0, dx: 0, belt: 0, spring: false, phase: 0 };
  state.platforms.push(platform);
  return platform;
}

/** A golf green of the test world, its hole on the right (16 px from the end). */
function addGreen(state: GameState, x: number, y: number): Platform {
  const green = addPlatform(state, x, y, 'green', GREEN_WIDTH);
  green.green = { hole: GREEN_WIDTH - HOLE_INSET - HOLE_WIDTH, holed: false };
  return green;
}

/** The player falls onto the platform from just above, at x (left edge). */
function dropOnto(state: GameState, platform: Platform, x = platform.x + platform.width / 2 - PLAYER_WIDTH / 2) {
  state.player.standingOn = null;
  state.player.x = x;
  state.player.y = platform.y - PLAYER_HEIGHT - 10;
  state.player.vy = 200;
}

/** A power-up of the test world right where the player is: collected in the next frame. */
function give(state: GameState, kind: PowerUpKind) {
  state.powerUps.push({ id: state.nextId++, kind, x: state.player.x + 8, y: state.player.y + 10 });
}

/** A former boss of the test world with his top left at (x, y). */
function addBoss(state: GameState, x: number, y: number): FormerBoss {
  const boss: FormerBoss = { id: state.nextId++, x, y, baseY: y, phase: -state.time * 2, facing: -1, asked: false, announced: true };
  state.retirement.bosses.push(boss);
  return boss;
}

function buddyAt(state: GameState, x: number, y: number, standingOn: number | null = null) {
  state.buddy = {
    ...{ time: BUDDY_DURATION, x, y, vx: 0, vy: 0, facing: 1 as const },
    ...{ standingOn, stood: 0, aim: null, goal: { kind: 'player' as const, id: 0 }, fireCooldown: 0, shootPose: 0, meeting: 0, jetpack: 0 },
  };
}

function playingAgent(state: GameState) {
  state.agent = { asking: false, jumpHeld: false, time: AGENT_DURATION, elapsed: 0, stood: 0, aim: null, ignored: [] };
}

describe('Rentenhimmel', () => {
  describe('power-ups in turn', () => {
    it('come in a fixed turn: the five, the pension raise as the sixth and then every eleventh', () => {
      const turn = Array.from({ length: 17 }, (_, n) => retirementKind(n));
      expect(turn.slice(0, 6)).toEqual(['hammock', 'golf', 'cocktail', 'wings', 'hook', 'raise']);
      expect(turn.slice(6, 11)).toEqual(['hammock', 'golf', 'cocktail', 'wings', 'hook']);
      expect(turn[11]).toBe('hammock');
      expect(turn[16]).toBe('raise');
      const raises = Array.from({ length: 110 }, (_, n) => retirementKind(n)).filter((k) => k === 'raise');
      expect(raises).toHaveLength(10); // half as often as each of the others
    });

    it('are due every 250 to 400 m from 8000 m on, the same for the same seed', () => {
      for (const seed of [1, 2, 3]) {
        const heights = Array.from({ length: 12 }, (_, n) => retirementHeight(seed, n));
        expect(heights[0] - RENTENHIMMEL_PX).toBeGreaterThanOrEqual(RETIREMENT_GAP_MIN);
        for (let n = 1; n < heights.length; n++) {
          const gap = heights[n] - heights[n - 1];
          expect(gap).toBeGreaterThanOrEqual(RETIREMENT_GAP_MIN);
          expect(gap).toBeLessThanOrEqual(RETIREMENT_GAP_MAX);
        }
        expect(retirementHeight(seed, 7)).toBe(heights[7]);
      }
      expect(retirementHeight(1, 3)).not.toBe(retirementHeight(2, 3));
    });

    it('lie in the world in their turn, near where they are due, only in Rentenhimmel', () => {
      for (const seed of [2, 5, 9]) {
        const state = blankWorld(seed);
        fillRange(state, state.startY, state.startY - RENTENHIMMEL_PX - 40000);
        const placed = state.powerUps
          .filter((p) => RETIREMENT_KINDS.includes(p.kind as never))
          .map((p) => ({ kind: p.kind, height: state.startY - p.y }))
          .sort((a, b) => a.height - b.height);
        expect(placed.length).toBeGreaterThanOrEqual(9); // 4000 m, every 400 m at the most
        placed.forEach(({ kind, height }, n) => {
          expect(kind).toBe(retirementKind(n));
          expect(height).toBeGreaterThanOrEqual(retirementHeight(seed, n) - 100);
          expect(height - retirementHeight(seed, n)).toBeLessThan(1500);
        });
        expect(placed.every(({ height }) => zoneIndexAtPx(height) === RENTENHIMMEL)).toBe(true);
      }
    });

    it('coffee and cake lie often, at least 30 m apart, and only in Rentenhimmel; the points power-up does not', () => {
      for (const seed of [3, 4]) {
        const state = blankWorld(seed);
        fillRange(state, state.startY, state.startY - RENTENHIMMEL_PX - 20000);
        const cakes = state.powerUps.filter((p) => p.kind === 'cake').map((p) => state.startY - p.y).sort((a, b) => a - b);
        expect(cakes.length).toBeGreaterThan(10); // in 2000 m
        expect(cakes.every((h) => zoneIndexAtPx(h) === RENTENHIMMEL)).toBe(true);
        cakes.slice(1).forEach((h, i) => expect(h - cakes[i]).toBeGreaterThanOrEqual(300));
        const points = state.powerUps.filter((p) => p.kind === 'points').map((p) => state.startY - p.y);
        expect(points.every((h) => zoneIndexAtPx(h) < RENTENHIMMEL)).toBe(true);
      }
    });

    it('nothing of it is ever collected for a report or costs points when left behind', () => {
      const state = inRentenhimmel();
      const bonus = state.bonus;
      for (const kind of RETIREMENT_SET) {
        state.powerUps.push({ id: state.nextId++, kind, x: 10, y: state.cameraY + VIEW_HEIGHT + 300 });
      }
      const events = collect(state, createInput(), 0.2);
      expect(state.powerUps).toHaveLength(0);
      expect(state.bonus).toBe(bonus);
      expect(events.some((e) => e.type === 'dealLost' || e.type === 'escalation' || e.type === 'hotfix' || e.type === 'uplinkDown')).toBe(false);
    });
  });

  describe('hammock', () => {
    it('floats 150 m up in 6 s, slower than the jetpack, steerable and carefree, then a normal jump', () => {
      const state = inRentenhimmel();
      give(state, 'hammock');
      update(state, createInput(), DT);
      expect(state.events).toContainEqual({ type: 'hammock', x: state.player.x + 20, y: state.player.y + 10 });
      expect(carefree(state)).toBe(true);
      const startY = state.player.y;
      const input = createInput();
      input.right = true;
      run(state, input, 1);
      expect(state.player.vx).toBeGreaterThan(100);
      const imp = newMonster(state, 'shooter', state.player.x, state.player.y - 60);
      state.monsters.push(imp);
      const events = collect(state, createInput(), HAMMOCK_DURATION - 1 + DT);
      expect(state.lives).toBe(MAX_LIVES);
      const risen = startY - state.player.y;
      expect(Math.abs(risen - HAMMOCK_SPEED * HAMMOCK_DURATION)).toBeLessThan(30);
      expect(risen).toBeLessThan(JETPACK_SPEED * JETPACK_DURATION);
      expect(events.filter((e) => e.type === 'hammockEnd')).toHaveLength(1);
      expect(state.retirement.hammock).toBe(0);
      expect(state.player.vy).toBeLessThan(-JUMP_VELOCITY + GRAVITY * 0.1);
    });
  });

  describe('golf club', () => {
    it('shoots the player up far higher than a spring, carefree while faster than a jump', () => {
      const state = inRentenhimmel();
      give(state, 'golf');
      update(state, createInput(), DT);
      expect(state.player.vy).toBe(-GOLF_VELOCITY);
      const startY = state.player.y;
      let top = startY;
      for (let t = 0; t < 2; t += DT) {
        update(state, createInput(), DT);
        top = Math.min(top, state.player.y);
        if (t < 0.5) {
          expect(carefree(state)).toBe(true);
        }
      }
      expect(carefree(state)).toBe(false);
      const risen = startY - top;
      expect(risen).toBeGreaterThan(2 * (SPRING_VELOCITY ** 2 / (2 * GRAVITY)));
      expect(Math.abs(risen - GOLF_VELOCITY ** 2 / (2 * GRAVITY))).toBeLessThan(60);
    });
  });

  describe('cocktail', () => {
    it('for 10 s imps and spikes cannot hurt, a fall still costs a heart; a second one fills it up', () => {
      const state = inRentenhimmel();
      give(state, 'cocktail');
      update(state, createInput(), DT);
      expect(state.retirement.cocktail).toBeCloseTo(COCKTAIL_DURATION, 1);
      state.monsters.push(newMonster(state, 'shooter', state.player.x - 5, state.player.y));
      run(state, createInput(), 0.5);
      expect(state.lives).toBe(MAX_LIVES);
      state.monsters = [];
      const spikes = addPlatform(state, 100, state.player.y - 100, 'spiked');
      dropOnto(state, spikes);
      run(state, createInput(), 0.1);
      expect(state.lives).toBe(MAX_LIVES);
      expect(state.player.vy).toBeLessThan(0);
      state.retirement.cocktail = 2;
      give(state, 'cocktail');
      update(state, createInput(), DT);
      expect(state.retirement.cocktail).toBeCloseTo(COCKTAIL_DURATION, 1);
      state.player.standingOn = null;
      state.player.y = state.cameraY + VIEW_HEIGHT + 40;
      state.player.vy = 0;
      update(state, createInput(), DT);
      expect(state.lives).toBe(MAX_LIVES - 1);
    });

    it('runs out after 10 s', () => {
      const state = inRentenhimmel();
      give(state, 'cocktail');
      const events = collect(state, createInput(), COCKTAIL_DURATION + 0.1);
      expect(events.filter((e) => e.type === 'cocktailEnd')).toHaveLength(1);
      expect(state.retirement.cocktail).toBe(0);
    });
  });

  describe('angel wings', () => {
    it('fly up, down and slowly up without a key, never out of the bottom of the screen; then a normal jump', () => {
      const state = inRentenhimmel();
      give(state, 'wings');
      update(state, createInput(), DT);
      const input = createInput();
      input.jump = true;
      let y = state.player.y;
      run(state, input, 1);
      expect(y - state.player.y).toBeCloseTo(WINGS_UP, -1);
      input.jump = false;
      y = state.player.y;
      run(state, input, 1);
      expect(y - state.player.y).toBeCloseTo(WINGS_IDLE, -1);
      input.down = true;
      y = state.player.y;
      run(state, input, 0.5);
      expect(Math.abs(state.player.y - y - WINGS_DOWN / 2)).toBeLessThan(10);
      run(state, input, 3);
      expect(state.player.y).toBeLessThanOrEqual(state.cameraY + VIEW_HEIGHT - PLAYER_HEIGHT);
      expect(state.lives).toBe(MAX_LIVES);
      const events = collect(state, createInput(), WINGS_DURATION);
      expect(events.filter((e) => e.type === 'wingsEnd')).toHaveLength(1);
      expect(state.retirement.wings).toBe(0);
    });

    it('fly up with Claude Code at the controls', () => {
      const state = inRentenhimmel();
      playingAgent(state);
      state.retirement.wings = 3;
      state.player.standingOn = null;
      const y = state.player.y;
      run(state, createInput(), 1);
      expect(y - state.player.y).toBeCloseTo(WINGS_UP, -1);
    });
  });

  describe('fishing hook', () => {
    it('comes down, then pulls the player 60 m up; then a normal jump', () => {
      const state = inRentenhimmel();
      give(state, 'hook');
      update(state, createInput(), DT);
      const startY = state.player.y;
      run(state, createInput(), HOOK_LOWER - 2 * DT);
      expect(state.player.y).toBe(startY); // waiting for the hook
      let pulled = 0;
      for (let t = 0; t < HOOK_PULL + 0.2 && !state.events.some((e) => e.type === 'hookEnd'); t += DT) {
        update(state, createInput(), DT);
        pulled = startY - state.player.y;
      }
      expect(state.events).toContainEqual({ type: 'hookEnd' });
      expect(Math.abs(pulled - HOOK_LIFT)).toBeLessThan(20);
      expect(state.retirement.hook).toBeNull();
      expect(state.player.vy).toBe(-JUMP_VELOCITY);
    });
  });

  describe('pension raise', () => {
    it('gives 5 % more on all points from then on, height included, not on those before', () => {
      const state = inRentenhimmel();
      update(state, createInput(), DT);
      state.bonus += 1000; // before the raise: no pension on these
      give(state, 'raise');
      update(state, createInput(), DT);
      expect(state.events).toContainEqual(expect.objectContaining({ type: 'raise', percent: 5 }));
      expect(pensionPercent(state)).toBe(5);
      let bonus = state.bonus;
      expect(bonus).toBe(1000);
      state.bonus += 1000;
      bonus += 1000;
      update(state, createInput(), DT);
      expect(state.bonus - bonus).toBe(50);
      bonus = state.bonus;
      state.maxHeight += 2000; // 200 points of height
      update(state, createInput(), DT);
      expect(state.bonus - bonus).toBe(10);
    });

    it('stacks: three raises give 15 %, and its own points are not raised again', () => {
      const state = inRentenhimmel();
      for (let i = 0; i < 3; i++) {
        give(state, 'raise');
        update(state, createInput(), DT);
      }
      expect(pensionPercent(state)).toBe(15);
      const bonus = state.bonus;
      state.bonus += 1000;
      run(state, createInput(), 0.5);
      expect(state.bonus - bonus).toBe(1150);
    });
  });

  it('coffee and cake give 25 points', () => {
    const state = inRentenhimmel();
    give(state, 'cake');
    const bonus = state.bonus;
    update(state, createInput(), DT);
    expect(state.bonus - bonus).toBe(CAKE_BONUS);
    expect(state.events).toContainEqual(expect.objectContaining({ type: 'cake', points: CAKE_BONUS }));
  });

  describe('golf green', () => {
    it('carries on both sides of its hole; the team mate and Claude Code stand on the larger part', () => {
      const state = inRentenhimmel();
      const green = addGreen(state, 100, state.player.y - 100);
      expect(solidPart(green)).toEqual({ x: 100, width: GREEN_WIDTH - HOLE_INSET - HOLE_WIDTH });
      dropOnto(state, green, green.x + 10);
      run(state, createInput(), 0.3);
      expect(state.player.standingOn).toBe(green.id);
      dropOnto(state, green, green.x + GREEN_WIDTH - PLAYER_WIDTH + 4); // the short end, feet partly over the hole
      run(state, createInput(), 0.3);
      expect(state.player.standingOn).toBe(green.id);
      expect(overHole(green, green.x + green.green!.hole - 4)).toBe(true);
      expect(overHole(green, green.x + green.green!.hole - 12)).toBe(false);
    });

    it('whoever falls through the hole gets HOLE IN ONE +500, once per hole', () => {
      const state = inRentenhimmel();
      const green = addGreen(state, 100, state.player.y - 100);
      const over = green.x + green.green!.hole - 2;
      dropOnto(state, green, over);
      const bonus = state.bonus;
      let events = collect(state, createInput(), 0.3);
      expect(events.filter((e) => e.type === 'holeInOne')).toEqual([{ type: 'holeInOne', x: green.x + green.green!.hole + HOLE_WIDTH / 2, y: green.y, points: HOLE_IN_ONE }]);
      expect(state.bonus - bonus).toBe(HOLE_IN_ONE);
      expect(state.player.y + PLAYER_HEIGHT).toBeGreaterThan(green.y);
      dropOnto(state, green, over);
      events = collect(state, createInput(), 0.3);
      expect(events.some((e) => e.type === 'holeInOne')).toBe(false);
      expect(state.bonus - bonus).toBe(HOLE_IN_ONE);
    });

    it('walking into the hole counts too, flying through it does not', () => {
      const state = inRentenhimmel();
      const green = addGreen(state, 100, state.player.y - 100);
      dropOnto(state, green, green.x + 20);
      run(state, createInput(), 0.2);
      const input = createInput();
      input.right = true;
      const events = collect(state, input, 0.5);
      expect(events.filter((e) => e.type === 'holeInOne')).toHaveLength(1);

      const flying = inRentenhimmel();
      const other = addGreen(flying, 100, flying.player.y - 100);
      flying.retirement.wings = 3;
      flying.player.standingOn = null;
      flying.player.x = other.x + other.green!.hole - 2;
      flying.player.y = other.y - PLAYER_HEIGHT - 20;
      const down = createInput();
      down.down = true;
      expect(collect(flying, down, 0.3).some((e) => e.type === 'holeInOne')).toBe(false);
    });

    it('the team mate falling through gets it too', () => {
      const state = inRentenhimmel();
      const green = addGreen(state, 150, state.player.y + 60);
      const x = green.x + green.green!.hole - 2;
      state.player.x = x - 44; // the team mate's place beside the player is right where it falls
      buddyAt(state, x, green.y - PLAYER_HEIGHT - 12);
      state.buddy!.vy = 250;
      const events = collect(state, createInput(), 0.3);
      expect(events.filter((e) => e.type === 'holeInOne')).toHaveLength(1);
    });

    it('lie in the chain of Rentenhimmel, the hole 16 px from one end', () => {
      const state = blankWorld(7);
      fillRange(state, state.startY - RENTENHIMMEL_PX, state.startY - RENTENHIMMEL_PX - 30000);
      const greens = state.platforms.filter((p) => p.kind === 'green');
      expect(greens.length).toBeGreaterThan(5);
      for (const green of greens) {
        expect(green.width).toBe(GREEN_WIDTH);
        expect([HOLE_INSET, GREEN_WIDTH - HOLE_INSET - HOLE_WIDTH]).toContain(green.green!.hole);
      }
      const below = blankWorld(7);
      fillRange(below, below.startY, below.startY - RENTENHIMMEL_PX + 500);
      expect(below.platforms.some((p) => p.kind === 'green' || p.kind === 'ship')).toBe(false);
    });
  });

  describe('cruise ship', () => {
    it('crosses slowly, carries the player along, and sounds its horn once', () => {
      const state = inRentenhimmel();
      const ship = addPlatform(state, 40, state.player.y - 100, 'ship', SHIP_WIDTH);
      ship.vx = SHIP_SPEED;
      ship.ship = { horn: false };
      dropOnto(state, ship);
      let events = collect(state, createInput(), 0.2);
      expect(state.player.standingOn).toBe(ship.id);
      const x = state.player.x;
      events.push(...collect(state, createInput(), 1));
      expect(state.player.x - x).toBeCloseTo(SHIP_SPEED, -1);
      expect(events.filter((e) => e.type === 'ship')).toHaveLength(1);
      dropOnto(state, ship);
      events = collect(state, createInput(), 0.3);
      expect(events.some((e) => e.type === 'ship')).toBe(false);
      run(state, createInput(), 8);
      expect(ship.vx).toBe(-SHIP_SPEED); // turned at the edge
    });

    it('lies in the chain of Rentenhimmel, long and slow', () => {
      const state = blankWorld(5);
      fillRange(state, state.startY - RENTENHIMMEL_PX, state.startY - RENTENHIMMEL_PX - 30000);
      const ships = state.platforms.filter((p) => p.kind === 'ship');
      expect(ships.length).toBeGreaterThan(5);
      expect(ships.every((s) => s.width === SHIP_WIDTH && Math.abs(s.vx) === SHIP_SPEED && s.ship)).toBe(true);
      const onShip = (s: Platform) => state.powerUps.some((p) => p.x === s.x + s.width / 2 - POWER_UP_SIZE / 2 && s.y - p.y > 0 && s.y - p.y < 60);
      expect(ships.some(onShip)).toBe(false);
    });
  });

  describe('former boss', () => {
    it('holds the player 3 s with his question, without a heart; then a jump, and he does not ask again', () => {
      const state = inRentenhimmel();
      const boss = addBoss(state, state.player.x - 10, state.player.y - 6);
      update(state, createInput(), DT);
      expect(state.events).toContainEqual(expect.objectContaining({ type: 'question' }));
      expect(state.retirement.question).not.toBeNull();
      const y = state.player.y;
      const input = createInput();
      input.left = true;
      input.jump = true;
      const events = collect(state, input, QUESTION_DURATION - 0.1);
      expect(state.player.y).toBe(y);
      expect(state.lives).toBe(MAX_LIVES);
      events.push(...collect(state, createInput(), 0.2));
      expect(events.filter((e) => e.type === 'questionEnd')).toHaveLength(1);
      expect(boss.asked).toBe(true);
      state.player.y = boss.y;
      state.player.x = boss.x;
      update(state, createInput(), DT);
      expect(state.retirement.question).toBeNull();
    });

    it('a jump on his head or a shot knocks him out (+100), a shot in his question frees the player', () => {
      const state = inRentenhimmel();
      const boss = addBoss(state, 100, state.player.y - 300);
      state.player.standingOn = null;
      state.player.x = boss.x + 2;
      state.player.y = boss.y - PLAYER_HEIGHT + 8;
      state.player.vy = 300;
      update(state, createInput(), DT);
      expect(state.retirement.bosses).toHaveLength(0);
      expect(state.killPoints).toBe(FORMER_BOSS_BONUS);
      expect(state.player.vy).toBe(-JUMP_VELOCITY);

      const asked = inRentenhimmel();
      const other = addBoss(asked, asked.player.x - 10, asked.player.y - 6);
      update(asked, createInput(), DT);
      expect(asked.retirement.question).not.toBeNull();
      asked.bullets.push({ id: 999, x: other.x + FORMER_BOSS_WIDTH / 2, y: other.y + FORMER_BOSS_HEIGHT / 2 });
      update(asked, createInput(), DT);
      expect(asked.retirement.question).toBeNull();
      expect(asked.killPoints).toBe(FORMER_BOSS_BONUS);
      expect(asked.events).toContainEqual({ type: 'questionEnd' });
    });

    it('does not hold with the cocktail, in the hammock or in cheat mode', () => {
      for (const setUp of [
        (s: GameState) => (s.retirement.cocktail = 5),
        (s: GameState) => (s.retirement.hammock = 5),
        (s: GameState) => toggleCheat(s),
      ]) {
        const state = inRentenhimmel();
        setUp(state);
        addBoss(state, state.player.x - 10, state.player.y - 6);
        update(state, createInput(), DT);
        expect(state.retirement.question).toBeNull();
      }
    });

    it('the team mate shoots at him when it is right below him', () => {
      const state = inRentenhimmel();
      const floor = state.platforms[0];
      Object.assign(floor, { x: 0, width: WORLD_WIDTH });
      buddyAt(state, 200, floor.y - PLAYER_HEIGHT, floor.id);
      state.player.x = 156;
      addBoss(state, 200 + PLAYER_WIDTH / 2 - FORMER_BOSS_WIDTH / 2, floor.y - 260);
      const events = collect(state, createInput(), 1);
      expect(events.some((e) => e.type === 'buddyShoot')).toBe(true);
      expect(state.killPoints).toBe(FORMER_BOSS_BONUS);
    });

    it('comes only in Rentenhimmel, at most one in 900 px, about one in 16 chain steps', () => {
      const state = createGame(3);
      const platform = { ...state.platforms[0] };
      let added = 0;
      for (let step = 0; step < 4000; step++) {
        state.chainSteps = step;
        platform.y = state.startY - RENTENHIMMEL_PX - 1000 - step * 65;
        const before = state.retirement.bosses.length;
        maybeAddFormerBoss(state, platform);
        added += state.retirement.bosses.length - before;
      }
      const ys = state.retirement.bosses.map((b) => b.y);
      expect(added).toBeGreaterThan(50);
      ys.slice(1).forEach((y, i) => expect(ys[i] - y).toBeGreaterThanOrEqual(FORMER_BOSS_SPACING));
      const lower = createGame(3);
      for (let step = 0; step < 1000; step++) {
        lower.chainSteps = step;
        maybeAddFormerBoss(lower, { ...platform, y: lower.startY - 7000 * 10 - step * 9 });
      }
      expect(lower.retirement.bosses).toHaveLength(0);
    });
  });

  describe('imps', () => {
    /** Flies `distance` px up from the start of `zone` in cheat mode; returns the imps generated on the way, by zone. */
    function impsOnTheWay(zone: number, distance: number): Map<number, Monster[]> {
      const state = createGame(8);
      toggleCheat(state);
      jumpToZone(state, zone);
      const input = createInput();
      input.up = true;
      const seen = new Set<Monster>();
      for (let t = 0; t < distance / CHEAT_FLY_SPEED; t += DT) {
        update(state, input, DT);
        state.monsters.forEach((m) => seen.add(m));
      }
      const byZone = new Map<number, Monster[]>();
      for (const imp of seen) {
        const index = zoneIndexAtPx(state.startY - imp.baseY);
        byZone.set(index, [...(byZone.get(index) ?? []), imp]);
      }
      return byZone;
    }

    it('there are none in Rentenhimmel, the former boss is its only enemy; Chefsessel still has them', () => {
      expect(impsOnTheWay(RENTENHIMMEL, 30000).get(RENTENHIMMEL)).toBeUndefined();
      expect(impsOnTheWay(RENTENHIMMEL - 1, 9000).get(RENTENHIMMEL - 1)?.length).toBeGreaterThan(3);
    });
  });

  describe('team mate and Claude Code', () => {
    it('what the team mate collects works for the player', () => {
      const state = inRentenhimmel();
      const floor = state.platforms[0];
      Object.assign(floor, { x: 0, width: WORLD_WIDTH });
      state.player.x = 20;
      buddyAt(state, 250, floor.y - PLAYER_HEIGHT, floor.id);
      state.powerUps.push({ id: 900, kind: 'cocktail', x: 258, y: floor.y - 30 });
      run(state, createInput(), 0.2);
      expect(state.retirement.cocktail).toBeGreaterThan(0);
    });

    it('Claude Code jumps for the power-ups of Rentenhimmel and never stands over a hole', () => {
      const state = inRentenhimmel();
      const floor = state.platforms[0];
      Object.assign(floor, { x: 0, width: WORLD_WIDTH });
      state.player.x = 180;
      const green = addGreen(state, 200, floor.y - 90);
      state.powerUps.push({ id: 900, kind: 'cake', x: green.x + 30, y: green.y - 48 });
      playingAgent(state);
      const events = collect(state, createInput(), 4);
      expect(events.some((e) => e.type === 'cake')).toBe(true);
      expect(events.some((e) => e.type === 'holeInOne')).toBe(false);
      expect(state.player.standingOn).toBe(green.id);
    });
  });

  describe('cheat mode', () => {
    it('key 9 jumps to the start of Rentenhimmel at 8000 m; the hook and the question end, the hammock flies on', () => {
      const state = createGame(4);
      toggleCheat(state);
      state.events = [];
      state.retirement.hook = { time: 0.5, fromY: 123 };
      state.retirement.question = { time: 2, bossId: 1 };
      state.retirement.hammock = 4;
      jumpToZone(state, RENTENHIMMEL);
      expect(state.zone).toBe(RENTENHIMMEL);
      expect(Math.round(state.maxHeight / 10)).toBe(RENTENHIMMEL * 1000);
      expect(state.retirement.hook).toBeNull();
      expect(state.retirement.question).toBeNull();
      expect(state.retirement.hammock).toBe(4);
      expect(state.events).toEqual([{ type: 'zoneEnter', zone: RENTENHIMMEL }]);
    });

    it('flying through Rentenhimmel: nothing holds, no hole counts, the power-ups come in turn ahead', () => {
      const state = createGame(6);
      toggleCheat(state);
      jumpToZone(state, RENTENHIMMEL);
      const input = createInput();
      input.up = true;
      const events = collect(state, input, 25000 / CHEAT_FLY_SPEED);
      expect(events.some((e) => e.type === 'question' || e.type === 'holeInOne')).toBe(false);
      // Those flown through are collected on the way (a ride then carries the player on).
      const collected = events.filter((e) => RETIREMENT_KINDS.includes(e.type as never)) as { type: PowerUpKind; y: number }[];
      const kinds = [...state.leftBehind.powerUps, ...state.powerUps, ...collected.map((e) => ({ kind: e.type, y: e.y }))]
        .filter((p) => RETIREMENT_KINDS.includes(p.kind as never))
        .sort((a, b) => b.y - a.y)
        .map((p) => p.kind);
      expect(kinds.length).toBeGreaterThanOrEqual(5);
      expect(kinds).toEqual(kinds.map((_, n) => retirementKind(n)));
    });
  });

  describe('endless', () => {
    it('the terminal answers `jump rentenhimmel` with the endless notice and stays open longer for it', () => {
      const last = zoneChangeTimeline(RENTENHIMMEL, null);
      const before = zoneChangeTimeline(RENTENHIMMEL - 1, null);
      expect(last.command).toBe('jump rentenhimmel');
      expect(last.output).toBe('Achtung: Ab hier geht es endlos weiter – keiner weiß, wie lange du noch lebst.');
      expect(before.output).toBeNull();
      expect(last.close - last.enter).toBeCloseTo(before.close - before.enter + 2.5);
      const rows = wrapWords(ENDLESS_NOTICE, 42);
      expect(rows.every((row) => row.length <= 42)).toBe(true);
      expect(rows.join(' ')).toBe(ENDLESS_NOTICE);
      expect(rows).toHaveLength(2);
    });

    it('the height bar fills towards ∞ without reaching it', () => {
      expect(endlessFraction(0)).toBe(0);
      expect(endlessFraction(1000)).toBeCloseTo(0.5);
      expect(endlessFraction(3000)).toBeCloseTo(0.75);
      expect(endlessFraction(1e6)).toBeLessThan(1);
      expect(endlessFraction(2000)).toBeGreaterThan(endlessFraction(1999));
    });
  });

  it('every event of Rentenhimmel has its sound', () => {
    const sounds = ['hammock', 'hammockEnd', 'golf', 'cocktail', 'cocktailEnd', 'wings', 'wingsEnd', 'hook', 'hookEnd', 'raise', 'cake', 'holeInOne', 'ship', 'formerBossNear', 'question', 'questionEnd'];
    for (const name of sounds) {
      expect(EFFECTS).toHaveProperty(name);
    }
  });
});
