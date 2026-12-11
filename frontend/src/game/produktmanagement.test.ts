import { describe, expect, it } from 'vitest';
import {
  AGENT_DURATION,
  createGame,
  createInput,
  fillRange,
  JUMP_VELOCITY,
  jumpToZone,
  lowestPoint,
  MAX_GAP,
  MAX_LIVES,
  newMonster,
  PLATFORM_WIDTH,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  PROMISE_COUNT,
  ROADMAP_COUNT,
  ROADMAP_TOTAL,
  SCOPE_WIDTH,
  supports,
  toggleCheat,
  update,
  VERTICAL_AMPLITUDE,
  VIEW_HEIGHT,
  WORLD_WIDTH,
  zoneResults,
  ZONE_EDGE,
  type Agent,
  type Buddy,
  type GameState,
  type Input,
  type Platform,
  type PowerUp,
} from './engine';
import {
  HURRY_INTERVAL,
  HURRY_PENALTY,
  LATER_DODGE,
  LATER_TIME,
  laterQuarter,
  NOTES_DURATION,
  POSTIT_COOLDOWN,
  POSTIT_LIFETIME,
  POSTIT_WIDTH,
  PRAISE_DURATION,
  PRODUKTMANAGEMENT,
  PROMISE_BONUS,
  PROMISE_PENALTY,
  promisesKept,
  ROADMAP_BONUS,
  ROADMAP_FEATURES,
  roadmapFeature,
  roadmapLegend,
  roadmapReport,
  SCOPE_MIN,
  SCOPE_SHRINK,
  type RoadmapReport,
} from './produktmanagement';
import { zoneIndexAtPx } from './zones';

const DT = 1 / 60;
/** Height (px) of Produktmanagement's start: 6000 m. */
const PM_PX = PRODUKTMANAGEMENT * 10000;

function run(state: GameState, input: Input, seconds: number) {
  for (let t = 0; t < seconds; t += DT) {
    update(state, input, DT);
    input.fire = false;
  }
}

/** Runs like `run` and returns all events of that time. */
function collect(state: GameState, input: Input, seconds: number): GameState['events'] {
  const events: GameState['events'] = [];
  for (let t = 0; t < seconds; t += DT) {
    update(state, input, DT);
    input.fire = false;
    events.push(...state.events);
    state.events = [];
  }
  return events;
}

/** The player stands in Produktmanagement (6500 m), on the only platform of the world; the zones below are done. */
function inProduct(): GameState {
  const state = createGame(1);
  state.platforms = state.platforms.slice(0, 1);
  state.monsters = [];
  state.powerUps = [];
  state.chainTopY = -1e9; // no further generation
  state.zone = PRODUKTMANAGEMENT;
  for (const done of [state.stars, state.tickets, state.milestones, state.commits, state.cables]) {
    done.final = true;
  }
  const platform = state.platforms[0];
  platform.y = platform.baseY = state.startY + PLAYER_HEIGHT - PM_PX - 5000;
  state.player.y = platform.y - PLAYER_HEIGHT;
  state.maxHeight = PM_PX + 5000;
  state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
  return state;
}

/** A new round of `seed` with nothing generated yet. */
function blankWorld(seed: number): GameState {
  const state = createGame(seed);
  state.platforms = [];
  state.powerUps = [];
  state.roadmap.items = [];
  state.lastPowerUpY = Object.fromEntries(Object.keys(state.lastPowerUpY).map((kind) => [kind, Infinity])) as GameState['lastPowerUpY'];
  state.powerUpsPlaced = Object.fromEntries(Object.keys(state.powerUpsPlaced).map((kind) => [kind, 0])) as GameState['powerUpsPlaced'];
  return state;
}

/** A platform of the test world, `y` its top. */
function addPlatform(state: GameState, x: number, y: number, kind: Platform['kind'] = 'normal', width = PLATFORM_WIDTH): Platform {
  const platform: Platform = { ...state.platforms[0], id: state.nextId++, x, y, baseY: y, kind, width, vx: 0, dx: 0, belt: 0, spring: false, phase: 0 };
  if (kind === 'later') {
    platform.later = { at: null, done: false };
  }
  state.platforms.push(platform);
  return platform;
}

/** The player stands on the platform. */
function standOn(state: GameState, platform: Platform) {
  state.player.x = platform.x + platform.width / 2 - PLAYER_WIDTH / 2;
  state.player.y = platform.y - PLAYER_HEIGHT;
  state.player.vy = 0;
  state.player.standingOn = platform.id;
}

/** A roadmap item (or customer promise) of the test world at x, y, open in the report. */
function addItem(state: GameState, x: number, y: number, promise = false): PowerUp {
  const item: PowerUp = promise ? { id: state.nextId++, kind: 'promise', x, y } : { id: state.nextId++, kind: 'roadmap', x, y, feature: 'DARK MODE', skin: 'blue' };
  state.powerUps.push(item);
  state.roadmap.items.push({ id: item.id, y, promise, color: promise ? 'red' : 'blue', status: 'open' });
  return item;
}

const jump = (): Input => ({ ...createInput(), jump: true });
const down = (): Input => ({ ...createInput(), down: true });

describe('produktmanagement', () => {
  describe('roadmap items and customer promises', () => {
    it('come 25 and 5 times at fixed places, only in Produktmanagement and outside its edges, in the report in the order they lie', () => {
      for (const seed of [3, 7, 11, 19]) {
        const state = blankWorld(seed);
        fillRange(state, state.startY, state.startY - 80000);
        const items = state.powerUps.filter((p) => p.kind === 'roadmap');
        const promises = state.powerUps.filter((p) => p.kind === 'promise');
        expect(items).toHaveLength(ROADMAP_COUNT);
        expect(promises).toHaveLength(PROMISE_COUNT);
        for (const item of [...items, ...promises]) {
          const height = state.startY - item.y;
          expect(zoneIndexAtPx(height)).toBe(PRODUKTMANAGEMENT);
          expect(height - PM_PX).toBeGreaterThan(ZONE_EDGE);
          expect(PM_PX + 10000 - height).toBeGreaterThan(ZONE_EDGE);
        }
        const report = state.roadmap.items;
        expect(report).toHaveLength(ROADMAP_TOTAL);
        expect(report.every((item, i) => i === 0 || item.y <= report[i - 1].y)).toBe(true);
        expect(report.filter((i) => i.promise).map((i) => i.color)).toEqual(Array(PROMISE_COUNT).fill('red'));
        expect(roadmapReport(state.roadmap)).toBeNull();
      }
    });

    it('the intro shows them on the way down, but only those placed again on the way up go into the report', () => {
      const state = createGame(4, { intro: true });
      expect(state.roadmap.items).toHaveLength(ROADMAP_TOTAL);
      const input = { ...createInput(), skip: true };
      for (let t = 0; t < 3 && state.phase === 'intro'; t += DT) {
        update(state, input, DT);
      }
      expect(state.phase).toBe('playing');
      expect(state.roadmap.items).toHaveLength(0);
      fillRange(state, state.startY, state.startY - 80000);
      expect(state.roadmap.items).toHaveLength(ROADMAP_TOTAL);
      expect(new Set(state.roadmap.items.map((i) => i.id)).size).toBe(ROADMAP_TOTAL);
    });

    it('carry a feature of the wall in its post-it colour, the same ones with the same seed', () => {
      const features = (seed: number) => {
        const state = blankWorld(seed);
        fillRange(state, state.startY - PM_PX, state.startY - PM_PX - 10000);
        return state.powerUps.filter((p) => p.kind === 'roadmap').map((p) => [p.feature, p.skin]);
      };
      const known = new Map<string, string>(ROADMAP_FEATURES.map((f) => [f.name, f.color]));
      expect(features(5).every(([name, skin]) => known.get(name!) === skin)).toBe(true);
      expect(features(5)).toEqual(features(5));
      expect(features(5)).not.toEqual(features(6));
      const seen = new Set(Array.from({ length: 200 }, (_, n) => roadmapFeature(42, n + 1).name));
      expect(seen.size).toBe(ROADMAP_FEATURES.length);
    });

    it('an item done gives +50 with its feature, a promise +150; both count', () => {
      const state = inProduct();
      const p = state.player;
      addItem(state, p.x, p.y);
      addItem(state, p.x, p.y, true);
      update(state, createInput(), DT);
      expect(state.bonus).toBe(ROADMAP_BONUS + PROMISE_BONUS);
      expect(state.events).toContainEqual({ type: 'roadmap', x: p.x + 12, y: p.y, points: ROADMAP_BONUS, feature: 'DARK MODE' });
      expect(state.events).toContainEqual({ type: 'promise', x: p.x + 12, y: p.y, points: PROMISE_BONUS });
      expect(state.roadmap.items.map((i) => i.status)).toEqual(['done', 'done']);
    });

    it('a missed item stays in the backlog for free, a missed promise is broken: -100; the cheat mode brings both back and refunds', () => {
      const state = inProduct();
      const below = state.cameraY + VIEW_HEIGHT + 150;
      addItem(state, 100, below);
      addItem(state, 200, below, true);
      state.bonus = 500;
      update(state, createInput(), DT);
      expect(state.roadmap.items.map((i) => i.status)).toEqual(['backlog', 'backlog']);
      expect(state.bonus).toBe(500 - PROMISE_PENALTY);
      expect(state.events.filter((e) => e.type === 'promiseBroken')).toEqual([{ type: 'promiseBroken', points: -PROMISE_PENALTY }]);
      toggleCheat(state);
      run(state, down(), 0.5);
      expect(state.roadmap.items.map((i) => i.status)).toEqual(['open', 'open']);
      expect(state.bonus).toBe(500);
    });

    it('reports when Produktmanagement is done: what is left stays in the backlog, then it is final', () => {
      const state = inProduct();
      state.player.y = state.startY - PM_PX - 9900; // 6990 m
      state.maxHeight = PM_PX + 9900;
      state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
      state.player.standingOn = null;
      state.player.vy = -JUMP_VELOCITY;
      state.roadmap.items.push(
        { id: 1, y: 0, promise: false, color: 'pink', status: 'done' },
        { id: 2, y: 0, promise: true, color: 'red', status: 'done' },
        { id: 3, y: 0, promise: false, color: 'green', status: 'backlog' },
      );
      addItem(state, 0, state.player.y + 200, true); // left behind just below
      const events = collect(state, createInput(), 0.2); // crosses 7000 m
      const report: RoadmapReport = {
        done: 2,
        total: ROADMAP_TOTAL,
        promises: PROMISE_COUNT,
        items: [
          { promise: false, color: 'pink', status: 'done' },
          { promise: true, color: 'red', status: 'done' },
          { promise: false, color: 'green', status: 'backlog' },
          { promise: true, color: 'red', status: 'backlog' },
        ],
      };
      expect(state.roadmap.final).toBe(true);
      expect(events).toContainEqual({ type: 'promiseBroken', points: -PROMISE_PENALTY });
      expect(events).toContainEqual({ type: 'roadmapReport', report });
      expect(state.zoneChange?.summary).toEqual({ kind: 'roadmap', report });
      expect(zoneResults(state).roadmap).toEqual(report);
      expect(roadmapLegend(report)).toBe('2 UMGESETZT · 2 IM BACKLOG · 1/5 ZUSAGEN');
      expect(promisesKept(report)).toBe(false);
    });

    it('keeps the promises with all five done', () => {
      const items = [...Array.from({ length: PROMISE_COUNT }, () => ({ promise: true, color: 'red', status: 'done' as const })), { promise: false, color: 'yellow', status: 'backlog' as const }];
      expect(promisesKept({ done: PROMISE_COUNT, total: ROADMAP_TOTAL, promises: PROMISE_COUNT, items })).toBe(true);
    });

    it('the cheat mode jumping past Produktmanagement finishes it silently, its items in the backlog', () => {
      const state = createGame(6);
      toggleCheat(state);
      jumpToZone(state, PRODUKTMANAGEMENT + 1);
      expect(state.roadmap.final).toBe(true);
      expect(state.events.some((e) => e.type === 'roadmapReport' || e.type === 'promiseBroken')).toBe(false);
    });

    it('take the place of the points power-up: none in Produktmanagement', () => {
      for (const seed of [1, 2, 3, 4]) {
        const state = blankWorld(seed);
        fillRange(state, state.startY - PM_PX, state.startY - PM_PX - 10000);
        expect(state.powerUps.some((p) => p.kind === 'points')).toBe(false);
      }
    });

    it('Claude Code goes for the promise first', () => {
      const state = inProduct();
      const floor = state.platforms[0];
      Object.assign(floor, { x: 0, width: WORLD_WIDTH });
      state.player.x = 180;
      const y = floor.y - 80;
      const left = addPlatform(state, 60, y);
      const right = addPlatform(state, 290, y);
      const item = addItem(state, left.x + 22, y - 48);
      const promise = addItem(state, right.x + 22, y - 48, true);
      expect(item.kind).toBe('roadmap');
      expect(promise.kind).toBe('promise');
      state.agent = { asking: false, jumpHeld: false, time: AGENT_DURATION, elapsed: 0, stood: 0, aim: null, ignored: [] } satisfies Agent;
      const events = collect(state, createInput(), 6);
      expect(events.filter((e) => e.type === 'roadmap' || e.type === 'promise').map((e) => e.type)).toEqual(['promise', 'roadmap']);
    });
  });

  describe('customer praise and the post-it pad', () => {
    it('come twice each in Produktmanagement, one in each half', () => {
      for (const seed of [2, 4, 8]) {
        const state = blankWorld(seed);
        fillRange(state, state.startY, state.startY - 80000);
        for (const kind of ['praise', 'notes'] as const) {
          const heights = state.powerUps.filter((p) => p.kind === kind).map((p) => state.startY - p.y);
          expect(heights).toHaveLength(2);
          expect(heights.every((h) => zoneIndexAtPx(h) === PRODUKTMANAGEMENT)).toBe(true);
          expect(heights.filter((h) => h < PM_PX + 5000)).toHaveLength(1);
        }
      }
    });

    it('praise: for 10 s imps, exceptions and spikes cost no heart, again and again; a UPS stays; then a hit costs again', () => {
      const state = inProduct();
      const p = state.player;
      state.ups = 1;
      state.powerUps.push({ id: 900, kind: 'praise', x: p.x, y: p.y });
      update(state, createInput(), DT);
      expect(state.praise).toBeCloseTo(PRAISE_DURATION, 1);
      expect(state.events).toContainEqual({ type: 'praise', x: p.x + 12, y: p.y });
      // An imp from the side: it bounces off, the knockback stays.
      state.monsters = [newMonster(state, 'wobbler', p.x + 20, p.y)];
      const events = collect(state, createInput(), 0.1);
      expect(events.filter((e) => e.type === 'praiseBlock')).toHaveLength(1);
      expect(events.some((e) => e.type === 'hurt' || e.type === 'upsSave')).toBe(false);
      expect(p.vx).toBeLessThan(0);
      state.monsters = [];
      // An exception, and spikes.
      run(state, createInput(), 0.6);
      state.enemyBullets = [{ id: 901, x: p.x + PLAYER_WIDTH / 2, y: p.y + 10 }];
      run(state, createInput(), DT * 2);
      expect(state.enemyBullets).toHaveLength(0);
      const spikes = addPlatform(state, 150, state.platforms[0].y - 200, 'spiked');
      Object.assign(p, { x: spikes.x + 10, y: spikes.y - PLAYER_HEIGHT - 10, vy: 200, standingOn: null });
      const landed = collect(state, createInput(), 0.1);
      expect(landed.some((e) => e.type === 'praiseBlock')).toBe(true);
      expect(p.vy).toBeLessThan(0); // bounced off the spikes
      expect(state.lives).toBe(MAX_LIVES);
      expect(state.ups).toBe(1);
      expect(state.invulnerable).toBe(0);
      // Run out: the next hit takes the UPS.
      state.praise = 0.01;
      expect(collect(state, createInput(), DT * 2).some((e) => e.type === 'praiseEnd')).toBe(true);
      state.enemyBullets = [{ id: 902, x: p.x + PLAYER_WIDTH / 2, y: p.y + 10 }];
      const hit = collect(state, createInput(), DT * 2);
      expect(hit.some((e) => e.type === 'upsSave')).toBe(true);
      expect(state.ups).toBe(0);
    });

    it('praise: a second one fills it up again', () => {
      const state = inProduct();
      const p = state.player;
      state.praise = 2;
      state.powerUps.push({ id: 900, kind: 'praise', x: p.x, y: p.y });
      update(state, createInput(), DT);
      expect(state.praise).toBeCloseTo(PRAISE_DURATION, 1);
    });

    it('post-it pad: a new press of ↓ sticks a post-it under the feet in the air, the player lands on it; at most one per second', () => {
      const state = inProduct();
      const p = state.player;
      state.powerUps.push({ id: 900, kind: 'notes', x: p.x, y: p.y });
      update(state, createInput(), DT);
      expect(state.notes).toBeCloseTo(NOTES_DURATION, 1);
      // Standing: nothing.
      update(state, down(), DT);
      expect(state.platforms.some((pl) => pl.kind === 'postit')).toBe(false);
      update(state, createInput(), DT);
      // Falling: it sticks under the feet, and the player lands on it.
      p.standingOn = null;
      p.y -= 300;
      p.vy = 400;
      update(state, down(), DT);
      const postit = state.platforms.find((pl) => pl.kind === 'postit')!;
      expect(postit).toBeDefined();
      expect(postit.width).toBe(POSTIT_WIDTH);
      expect(postit.x + POSTIT_WIDTH / 2).toBeCloseTo(p.x + PLAYER_WIDTH / 2, 0);
      expect(state.events).toContainEqual(expect.objectContaining({ type: 'postit' }));
      update(state, down(), DT); // held: no new press
      expect(p.standingOn).toBe(postit.id);
      // Up again, a new press within the second: none.
      p.standingOn = null;
      p.vy = -JUMP_VELOCITY;
      update(state, createInput(), DT);
      update(state, down(), DT);
      expect(state.platforms.filter((pl) => pl.kind === 'postit')).toHaveLength(1);
      run(state, createInput(), POSTIT_COOLDOWN);
      Object.assign(p, { standingOn: null, vy: -JUMP_VELOCITY });
      update(state, down(), DT);
      expect(state.platforms.filter((pl) => pl.kind === 'postit')).toHaveLength(2);
    });

    it('post-its come off after 3 s and fall; none without the pad, none in cheat mode', () => {
      const state = inProduct();
      const p = state.player;
      state.notes = NOTES_DURATION;
      p.standingOn = null;
      p.y -= 300;
      p.vy = -JUMP_VELOCITY;
      update(state, down(), DT);
      const postit = state.platforms.find((pl) => pl.kind === 'postit')!;
      const events = collect(state, createInput(), POSTIT_LIFETIME + 0.1);
      expect(events.filter((e) => e.type === 'postitOff')).toHaveLength(1);
      expect(postit.broken).toBe(true);
      // Left below the screen it is gone for good, also for the cheat mode.
      state.notes = 0;
      p.standingOn = null;
      p.vy = 400;
      update(state, createInput(), DT);
      update(state, down(), DT);
      expect(state.platforms.filter((pl) => pl.kind === 'postit' && !pl.broken)).toHaveLength(0);
      const cheat = inProduct();
      cheat.notes = NOTES_DURATION;
      toggleCheat(cheat);
      update(cheat, createInput(), DT);
      update(cheat, down(), DT);
      expect(cheat.platforms.some((pl) => pl.kind === 'postit')).toBe(false);
    });

    it('a post-it left below the screen does not come back in cheat mode', () => {
      const state = inProduct();
      state.notes = NOTES_DURATION;
      const p = state.player;
      p.standingOn = null;
      p.vy = -JUMP_VELOCITY;
      update(state, down(), DT);
      expect(state.platforms.some((pl) => pl.kind === 'postit')).toBe(true);
      state.cameraY -= 2000; // the screen moves far up
      update(state, createInput(), DT);
      expect(state.leftBehind.platforms.some((pl) => pl.kind === 'postit')).toBe(false);
    });
  });

  describe('"Schnell weiter"', () => {
    it('standing costs nothing for 0.5 s, then -10 every 0.5 s; jumping on ends it', () => {
      const state = inProduct();
      const hurry = addPlatform(state, 150, state.player.y - 60, 'hurry');
      standOn(state, hurry);
      state.bonus = 1000;
      const events = collect(state, createInput(), HURRY_INTERVAL - 0.05);
      expect(events.some((e) => e.type === 'hurry')).toBe(false);
      expect(state.bonus).toBe(1000);
      const later = collect(state, createInput(), 4 * HURRY_INTERVAL);
      const hurries = later.filter((e) => e.type === 'hurry');
      expect(hurries).toHaveLength(4);
      expect(hurries[0]).toEqual(expect.objectContaining({ points: -HURRY_PENALTY }));
      expect(state.bonus).toBe(1000 - 4 * HURRY_PENALTY);
      expect(state.lives).toBe(MAX_LIVES);
      update(state, jump(), DT);
      const after = collect(state, createInput(), 0.2);
      expect(after.some((e) => e.type === 'hurry')).toBe(false);
    });

    it('jumping right on costs nothing', () => {
      const state = inProduct();
      const hurry = addPlatform(state, 150, state.player.y - 60, 'hurry');
      state.bonus = 1000;
      state.player.standingOn = null;
      state.player.x = hurry.x + 10;
      state.player.y = hurry.y - PLAYER_HEIGHT - 10;
      state.player.vy = 200;
      const events = collect(state, jump(), 3);
      expect(events.some((e) => e.type === 'hurry')).toBe(false);
      expect(state.bonus).toBe(1000);
    });

    it('the team mate on it costs nothing', () => {
      const state = inProduct();
      const hurry = addPlatform(state, 150, state.player.y - 60, 'hurry');
      const buddy: Buddy = { time: 30, x: hurry.x + 10, y: hurry.y - PLAYER_HEIGHT, vx: 0, vy: 0, facing: 1, standingOn: hurry.id, stood: -100, aim: null, goal: { kind: 'player', id: 0 }, fireCooldown: 0, shootPose: 0, meeting: 0, jetpack: 0 };
      state.buddy = buddy;
      state.bonus = 1000;
      const events = collect(state, createInput(), 0.6);
      expect(events.some((e) => e.type === 'hurry')).toBe(false);
      expect(state.bonus).toBe(1000);
    });
  });

  describe('scope creep', () => {
    it('every jump off it makes it 12 px narrower, in the middle; after five it is gone', () => {
      const state = inProduct();
      const scope = addPlatform(state, 150, state.player.y - 60, 'scope', SCOPE_WIDTH);
      const centre = scope.x + scope.width / 2;
      let jumps = 0;
      const events: GameState['events'] = [];
      while (state.platforms.includes(scope) && jumps < 10) {
        standOn(state, scope);
        update(state, jump(), DT);
        events.push(...state.events);
        state.events = [];
        jumps++;
        if (state.platforms.includes(scope)) {
          expect(scope.width).toBe(SCOPE_WIDTH - jumps * SCOPE_SHRINK);
          expect(scope.x + scope.width / 2).toBeCloseTo(centre);
        }
      }
      expect(jumps).toBe(5);
      expect(SCOPE_WIDTH - 4 * SCOPE_SHRINK).toBeGreaterThanOrEqual(SCOPE_MIN);
      expect(events.filter((e) => e.type === 'scopeShrink')).toHaveLength(4);
      expect(events.filter((e) => e.type === 'vanish')).toHaveLength(1);
    });
  });

  describe('"Kommt in Q3"', () => {
    it('dodges up by 60 px once when someone comes up from below: Q3 becomes Q4', () => {
      const state = inProduct();
      const floor = state.platforms[0];
      const later = addPlatform(state, floor.x, floor.y - 80, 'later');
      expect(laterQuarter(later)).toBe('Q3');
      const y = later.y;
      update(state, jump(), DT);
      const events = collect(state, createInput(), LATER_TIME + 0.05);
      expect(events.filter((e) => e.type === 'later')).toHaveLength(1);
      expect(later.y).toBeCloseTo(y - LATER_DODGE);
      expect(laterQuarter(later)).toBe('Q4');
      // It is still in reach: the player lands on it.
      run(state, createInput(), 1);
      expect(state.player.standingOn).toBe(later.id);
      // A second time from below: it stays.
      standOn(state, floor);
      run(state, createInput(), 0.2);
      update(state, jump(), DT);
      const again = collect(state, createInput(), 0.5);
      expect(again.some((e) => e.type === 'later')).toBe(false);
      expect(later.y).toBeCloseTo(y - LATER_DODGE);
    });

    it('landed on from above before it dodged, it stays', () => {
      const state = inProduct();
      const later = addPlatform(state, 150, state.player.y - 60, 'later');
      state.player.standingOn = null;
      state.player.x = later.x + 10;
      state.player.y = later.y - PLAYER_HEIGHT - 10;
      state.player.vy = 200;
      run(state, createInput(), 0.2);
      expect(state.player.standingOn).toBe(later.id);
      update(state, jump(), DT);
      const events = collect(state, createInput(), 0.5);
      expect(events.some((e) => e.type === 'later')).toBe(false);
      expect(later.y).toBe(later.baseY);
    });

    it('the team mate makes it dodge too', () => {
      const state = inProduct();
      const later = addPlatform(state, 150, state.player.y - 300, 'later');
      const buddy: Buddy = { time: 30, x: later.x + 10, y: later.y + 60, vx: 0, vy: -500, facing: 1, standingOn: null, stood: 0, aim: null, goal: { kind: 'player', id: 0 }, fireCooldown: 0, shootPose: 0, meeting: 0, jetpack: 0 };
      state.buddy = buddy;
      const events = collect(state, createInput(), DT * 2);
      expect(events.filter((e) => e.type === 'later')).toHaveLength(1);
    });
  });

  describe('the platforms of Produktmanagement', () => {
    const generated = (seed: number, zone = PRODUKTMANAGEMENT) => {
      const state = createGame(seed);
      state.platforms = [];
      const fromY = state.startY - zone * 10000;
      const toY = fromY - 9000;
      fillRange(state, fromY, toY);
      return { state, fromY, toY };
    };

    it('come only in Produktmanagement, each a few times per round', () => {
      for (const kind of ['hurry', 'scope', 'later'] as const) {
        let count = 0;
        for (const seed of [1, 2, 3, 4, 5]) {
          count += generated(seed).state.platforms.filter((p) => p.kind === kind).length;
        }
        expect(count / 5, kind).toBeGreaterThan(3);
      }
      for (const zone of [0, 1, 2, 3, 4, 5, 7]) {
        expect(generated(30 + zone, zone).state.platforms.some((p) => p.kind === 'hurry' || p.kind === 'scope' || p.kind === 'later')).toBe(false);
      }
    });

    it('scope creep is never the only way up; the chain stays climbable without it and after every "Kommt in Q3" dodged', () => {
      for (const seed of [11, 12, 13, 14, 15, 16]) {
        const { state, fromY, toY } = generated(seed);
        for (const scope of state.platforms.filter((p) => p.kind === 'scope')) {
          expect(state.platforms.some((p) => p.kind === 'normal' && p.y === scope.y)).toBe(true);
        }
        // Used up, and every "Kommt in Q3" dodged: still a way all the way up.
        const left = state.platforms.filter((p) => p.kind !== 'scope' && p.kind !== 'vanishing' && p.kind !== 'crumbling');
        for (const later of left.filter((p) => p.kind === 'later')) {
          later.y -= LATER_DODGE;
        }
        const chain = left.filter(supports).sort((a, b) => lowestPoint(b) - lowestPoint(a));
        let lowerTop = fromY;
        for (const platform of chain) {
          const highest = platform.kind === 'vertical' ? platform.baseY - VERTICAL_AMPLITUDE : platform.y;
          // A jump goes 235 px high: the dodged one is in reach even where the gap was the largest.
          expect(lowerTop - highest).toBeLessThanOrEqual(platform.kind === 'later' ? MAX_GAP + LATER_DODGE : MAX_GAP);
          lowerTop = platform.kind === 'later' ? platform.baseY : lowestPoint(platform);
        }
        expect(lowerTop - toY).toBeLessThanOrEqual(MAX_GAP);
      }
    });
  });
});
