import { describe, expect, it } from 'vitest';
import {
  AGENT_DURATION,
  BIG_DEAL_COUNT,
  BUDDY_DURATION,
  createGame,
  createInput,
  DEAL_COUNT,
  DEAL_TOTAL,
  fillRange,
  JETPACK_DURATION,
  JUMP_VELOCITY,
  jumpToZone,
  MAX_LIVES,
  newMonster,
  platformAt,
  PLATFORM_WIDTH,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  toggleCheat,
  update,
  VIEW_HEIGHT,
  WORLD_WIDTH,
  zoneResults,
  ZONE_EDGE,
  type GameState,
  type Input,
  type Platform,
  type PowerUp,
} from './engine';
import {
  BIG_DEAL_BONUS,
  CARD_DURATION,
  CARD_RANGE,
  CURVE_DURATION,
  DEAL_BONUS,
  DEAL_LOST_PENALTY,
  DEAL_SECTORS,
  dealLegend,
  dealReport,
  dealSector,
  QUARTER_CYCLE,
  QUARTER_GROW,
  QUARTER_HOLD,
  QUARTER_STEP,
  quarterLift,
  quarterStage,
  quotaMet,
  RIVAL_BONUS,
  RIVAL_HEIGHT,
  RIVAL_REACTION,
  RIVAL_WIDTH,
  SLUMP_DEPTH,
  SLUMP_MARGIN,
  SLUMP_SPEED,
  VERTRIEB,
  type DealReport,
  type Rival,
} from './vertrieb';
import { zoneIndexAtPx } from './zones';

const DT = 1 / 60;
/** Height (px) of Vertrieb's start: 5000 m. */
const VERTRIEB_PX = VERTRIEB * 10000;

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

/** The player stands in Vertrieb (5500 m), on the only platform of the world; the zones below are done. */
function inVertrieb(): GameState {
  const state = createGame(1);
  state.platforms = state.platforms.slice(0, 1);
  state.monsters = [];
  state.powerUps = [];
  state.chainTopY = -1e9; // no further generation
  state.zone = VERTRIEB;
  for (const done of [state.stars, state.tickets, state.milestones, state.commits, state.cables]) {
    done.final = true;
  }
  const platform = state.platforms[0];
  platform.y = platform.baseY = state.startY + PLAYER_HEIGHT - VERTRIEB_PX - 5000;
  state.player.y = platform.y - PLAYER_HEIGHT;
  state.maxHeight = VERTRIEB_PX + 5000;
  state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
  return state;
}

/** A new round of `seed` with nothing generated yet. */
function blankWorld(seed: number): GameState {
  const state = createGame(seed);
  state.platforms = [];
  state.powerUps = [];
  state.rivals = [];
  state.deals.items = [];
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

/** The player falls onto the platform from just above. */
function dropOnto(state: GameState, platform: Platform) {
  state.player.standingOn = null;
  state.player.x = platform.x + platform.width / 2 - PLAYER_WIDTH / 2;
  state.player.y = platform.y - PLAYER_HEIGHT - 10;
  state.player.vy = 200;
}

/** A deal (or big deal) of the test world at x, y, open in the report. */
function addDeal(state: GameState, x: number, y: number, big = false): PowerUp {
  const deal: PowerUp = { id: state.nextId++, kind: big ? 'bigDeal' : 'deal', x, y, sector: big ? undefined : 'PHARMA' };
  state.powerUps.push(deal);
  state.deals.items.push({ id: deal.id, y, big, status: 'open' });
  return deal;
}

/** A rival standing on the platform. */
function addRival(state: GameState, platform: Platform, seen = 0): Rival {
  const rival: Rival = {
    id: state.nextId++,
    x: platform.x + (platform.width - RIVAL_WIDTH) / 2,
    y: platform.y - RIVAL_HEIGHT,
    vx: 0,
    vy: 0,
    facing: 1,
    standingOn: platform.id,
    seen,
    stood: 0,
    snatched: -Infinity,
    announced: true,
  };
  state.rivals.push(rival);
  return rival;
}

describe('vertrieb', () => {
  describe('deals and big deals', () => {
    it('come 25 and 5 times at fixed places, only in Vertrieb and outside its edges, in the report in the order they lie', () => {
      for (const seed of [3, 7, 11, 19]) {
        const state = blankWorld(seed);
        fillRange(state, state.startY, state.startY - 80000);
        const deals = state.powerUps.filter((p) => p.kind === 'deal');
        const big = state.powerUps.filter((p) => p.kind === 'bigDeal');
        expect(deals).toHaveLength(DEAL_COUNT);
        expect(big).toHaveLength(BIG_DEAL_COUNT);
        for (const deal of [...deals, ...big]) {
          const height = state.startY - deal.y;
          expect(zoneIndexAtPx(height)).toBe(VERTRIEB);
          expect(height - VERTRIEB_PX).toBeGreaterThan(ZONE_EDGE);
          expect(VERTRIEB_PX + 10000 - height).toBeGreaterThan(ZONE_EDGE);
        }
        const items = state.deals.items;
        expect(items).toHaveLength(DEAL_TOTAL);
        expect(items.every((item, i) => i === 0 || item.y <= items[i - 1].y)).toBe(true);
        expect(items.filter((i) => i.big)).toHaveLength(BIG_DEAL_COUNT);
        expect(dealReport(state.deals)).toBeNull();
      }
    });

    it('the intro shows them on the way down, but only those placed again on the way up go into the report', () => {
      const state = createGame(4, { intro: true });
      expect(state.deals.items).toHaveLength(DEAL_TOTAL);
      const input = { ...createInput(), skip: true };
      for (let t = 0; t < 3 && state.phase === 'intro'; t += DT) {
        update(state, input, DT);
      }
      expect(state.phase).toBe('playing');
      expect(state.deals.items).toHaveLength(0);
      fillRange(state, state.startY, state.startY - 80000);
      expect(state.deals.items).toHaveLength(DEAL_TOTAL);
      expect(new Set(state.deals.items.map((i) => i.id)).size).toBe(DEAL_TOTAL);
    });

    it('carry a sector of the donut, the same ones with the same seed', () => {
      const sectors = (seed: number) => {
        const state = blankWorld(seed);
        fillRange(state, state.startY - VERTRIEB_PX, state.startY - VERTRIEB_PX - 10000);
        return state.powerUps.filter((p) => p.kind === 'deal').map((p) => p.sector);
      };
      const names = DEAL_SECTORS.map((s) => s.name as string);
      expect(sectors(5).every((s) => names.includes(s!))).toBe(true);
      expect(sectors(5)).toEqual(sectors(5));
      expect(sectors(5)).not.toEqual(sectors(6));
      // As often as in the donut, roughly.
      const counts = new Map<string, number>();
      for (let n = 1; n <= 2000; n++) {
        const sector = dealSector(42, n);
        counts.set(sector, (counts.get(sector) ?? 0) + 1);
      }
      expect(counts.get('KLINIK-LABOR')! / 2000).toBeCloseTo(0.42, 1);
      expect(counts.get('UMWELT')! / 2000).toBeCloseTo(0.12, 1);
    });

    it('a deal closed gives +50 with its sector, a big deal +150; both count', () => {
      const state = inVertrieb();
      const p = state.player;
      addDeal(state, p.x, p.y);
      addDeal(state, p.x, p.y, true);
      update(state, createInput(), DT);
      expect(state.bonus).toBe(DEAL_BONUS + BIG_DEAL_BONUS);
      expect(state.events).toContainEqual({ type: 'deal', x: p.x + 12, y: p.y, points: DEAL_BONUS, sector: 'PHARMA' });
      expect(state.events).toContainEqual({ type: 'bigDeal', x: p.x + 12, y: p.y, points: BIG_DEAL_BONUS });
      expect(state.deals.items.map((i) => i.status)).toEqual(['closed', 'closed']);
    });

    it('a missed deal costs nothing, a missed big deal -100; the cheat mode brings both back and refunds', () => {
      const state = inVertrieb();
      const below = state.cameraY + VIEW_HEIGHT + 150;
      addDeal(state, 100, below);
      addDeal(state, 200, below, true);
      state.bonus = 500;
      update(state, createInput(), DT);
      expect(state.deals.items.map((i) => i.status)).toEqual(['missed', 'lost']);
      expect(state.bonus).toBe(500 - DEAL_LOST_PENALTY);
      expect(state.events.filter((e) => e.type === 'dealLost')).toEqual([{ type: 'dealLost', points: -DEAL_LOST_PENALTY, snatched: false, x: 0, y: 0 }]);
      toggleCheat(state);
      const down = createInput();
      down.down = true;
      run(state, down, 0.5);
      expect(state.deals.items.map((i) => i.status)).toEqual(['open', 'open']);
      expect(state.bonus).toBe(500);
    });

    it('reports when Vertrieb is done: what is left is missed, then it is final', () => {
      const state = inVertrieb();
      state.player.y = state.startY - VERTRIEB_PX - 9900; // 5990 m
      state.maxHeight = VERTRIEB_PX + 9900;
      state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
      state.player.standingOn = null;
      state.player.vy = -JUMP_VELOCITY;
      state.deals.items.push({ id: 1, y: 0, big: false, status: 'closed' }, { id: 2, y: 0, big: true, status: 'closed' }, { id: 3, y: 0, big: false, status: 'lost' });
      addDeal(state, 0, state.player.y + 200, true); // left behind just below
      const events = collect(state, createInput(), 0.2); // crosses 6000 m
      const report: DealReport = {
        closed: 2,
        total: DEAL_TOTAL,
        big: BIG_DEAL_COUNT,
        items: [
          { big: false, status: 'closed' },
          { big: true, status: 'closed' },
          { big: false, status: 'lost' },
          { big: true, status: 'lost' },
        ],
      };
      expect(state.deals.final).toBe(true);
      expect(events).toContainEqual(expect.objectContaining({ type: 'dealLost', points: -DEAL_LOST_PENALTY, snatched: false }));
      expect(events).toContainEqual({ type: 'dealReport', report });
      expect(state.zoneChange?.summary).toEqual({ kind: 'deals', report });
      expect(zoneResults(state).deals).toEqual(report);
      expect(dealLegend(report)).toBe('2 ABGESCHLOSSEN · 2 VERLOREN · 0 VERPASST');
      expect(quotaMet(report)).toBe(false);
    });

    it('meets the quota with every big deal closed', () => {
      const items = [
        ...Array.from({ length: BIG_DEAL_COUNT }, () => ({ big: true, status: 'closed' as const })),
        { big: false, status: 'missed' as const },
      ];
      expect(quotaMet({ closed: BIG_DEAL_COUNT, total: DEAL_TOTAL, big: BIG_DEAL_COUNT, items })).toBe(true);
    });

    it('the cheat mode jumping past Vertrieb finishes it silently, its deals missed', () => {
      const state = createGame(6);
      toggleCheat(state);
      jumpToZone(state, VERTRIEB + 1);
      expect(state.deals.final).toBe(true);
      expect(state.events.some((e) => e.type === 'dealReport' || e.type === 'dealLost')).toBe(false);
    });
  });

  describe('revenue curve', () => {
    it('comes twice in Vertrieb, as does the business card', () => {
      for (const seed of [2, 4, 8]) {
        const state = blankWorld(seed);
        fillRange(state, state.startY, state.startY - 80000);
        for (const kind of ['curve', 'card'] as const) {
          const heights = state.powerUps.filter((p) => p.kind === kind).map((p) => state.startY - p.y);
          expect(heights).toHaveLength(2);
          expect(heights.every((h) => zoneIndexAtPx(h) === VERTRIEB)).toBe(true);
          expect(heights.filter((h) => h < VERTRIEB_PX + 5000)).toHaveLength(1); // one in each half
        }
      }
    });

    it('rides up about 225 m in 2.5 s, faster and faster, steerable, then a normal jump', () => {
      const state = inVertrieb();
      const p = state.player;
      state.powerUps.push({ id: 900, kind: 'curve', x: p.x, y: p.y });
      const startY = p.y;
      const input = createInput();
      update(state, input, DT);
      expect(state.events).toContainEqual({ type: 'curve', x: p.x + 12, y: startY });
      expect(state.curve).toBeGreaterThan(0);
      update(state, input, DT);
      const early = -p.vy;
      input.right = true;
      const x = p.x;
      const events = collect(state, input, CURVE_DURATION - 0.3);
      expect(-p.vy).toBeGreaterThan(2 * early);
      expect(p.x).not.toBe(x);
      events.push(...collect(state, createInput(), 0.4));
      expect(events.filter((e) => e.type === 'curveEnd')).toHaveLength(1);
      expect(state.curve).toBe(0);
      expect(startY - p.y).toBeGreaterThan(2000);
      expect(startY - p.y).toBeLessThan(2600);
      expect(state.invulnerable).toBeGreaterThan(0.5);
    });

    it('collects what it passes and is invulnerable', () => {
      const state = inVertrieb();
      const p = state.player;
      state.curve = CURVE_DURATION;
      state.player.standingOn = null;
      const deal = addDeal(state, (WORLD_WIDTH - p.x) % WORLD_WIDTH, p.y - 300);
      state.monsters = [newMonster(state, 'wobbler', p.x, p.y - 150)];
      run(state, createInput(), 0.6);
      expect(state.deals.items.find((i) => i.id === deal.id)?.status).toBe('closed');
      expect(state.lives).toBe(MAX_LIVES);
    });

    it('waits for a jetpack to fly out first', () => {
      const state = inVertrieb();
      const p = state.player;
      state.powerUps.push({ id: 900, kind: 'jetpack', x: p.x, y: p.y }, { id: 901, kind: 'curve', x: p.x, y: p.y });
      update(state, createInput(), DT);
      expect(state.jetpack).toBeGreaterThan(0);
      run(state, createInput(), 1);
      expect(state.curve).toBe(CURVE_DURATION);
      run(state, createInput(), JETPACK_DURATION);
      expect(state.jetpack).toBe(0);
      expect(state.curve).toBeLessThan(CURVE_DURATION);
    });
  });

  it('Claude Code goes for the big deal first, then for what is nearer', () => {
    const state = inVertrieb();
    const floor = state.platforms[0];
    Object.assign(floor, { x: 0, width: WORLD_WIDTH });
    state.player.x = 180;
    const y = floor.y - 80;
    const left = addPlatform(state, 60, y);
    const right = addPlatform(state, 290, y);
    addDeal(state, left.x + 22, y - 48);
    addDeal(state, right.x + 22, y - 48, true);
    state.agent = { asking: false, jumpHeld: false, time: AGENT_DURATION, elapsed: 0, stood: 0, aim: null, ignored: [] };
    const events = collect(state, createInput(), 6);
    expect(events.filter((e) => e.type === 'deal' || e.type === 'bigDeal').map((e) => e.type)).toEqual(['bigDeal', 'deal']);
  });

  describe('business card', () => {
    it('pulls in deals within its range for 15 s, not those farther away or other power-ups', () => {
      const state = inVertrieb();
      const p = state.player;
      state.powerUps.push({ id: 900, kind: 'card', x: p.x, y: p.y });
      update(state, createInput(), DT);
      expect(state.card).toBeCloseTo(CARD_DURATION, 1);
      expect(state.events).toContainEqual({ type: 'card', x: p.x + 12, y: p.y });
      const centreY = p.y + PLAYER_HEIGHT / 2 - 12;
      const near = addDeal(state, p.x + PLAYER_WIDTH / 2 + CARD_RANGE - 40, centreY);
      const far = addDeal(state, p.x + PLAYER_WIDTH / 2 - 12, centreY - CARD_RANGE - 60);
      state.powerUps.push({ id: 950, kind: 'heart', x: p.x + 70, y: centreY });
      run(state, createInput(), 1.5);
      expect(state.deals.items.find((i) => i.id === near.id)?.status).toBe('closed');
      expect(state.deals.items.find((i) => i.id === far.id)?.status).toBe('open');
      expect(state.powerUps.some((u) => u.id === 950)).toBe(true);
    });

    it('a second one fills it up again; it runs out after 15 s', () => {
      const state = inVertrieb();
      const p = state.player;
      state.card = 3;
      state.powerUps.push({ id: 900, kind: 'card', x: p.x, y: p.y });
      update(state, createInput(), DT);
      expect(state.card).toBeCloseTo(CARD_DURATION, 1);
      const events = collect(state, createInput(), CARD_DURATION + 0.1);
      expect(state.card).toBe(0);
      expect(events.filter((e) => e.type === 'cardEnd')).toHaveLength(1);
    });
  });

  describe('price drop', () => {
    it('sinks while stood on, at most 150 px and never out of the picture, and rises back when left', () => {
      const state = inVertrieb();
      const slump = addPlatform(state, 100, state.player.y - 100, 'slump');
      dropOnto(state, slump);
      const events = collect(state, createInput(), 1);
      expect(events.filter((e) => e.type === 'slump')).toHaveLength(1);
      expect(state.player.standingOn).toBe(slump.id);
      expect(slump.y - slump.baseY).toBeGreaterThan(SLUMP_SPEED * 0.8);
      expect(state.player.y + PLAYER_HEIGHT).toBe(slump.y);
      run(state, createInput(), 5);
      expect(slump.y - slump.baseY).toBeLessThanOrEqual(SLUMP_DEPTH);
      expect(slump.y).toBeLessThanOrEqual(state.cameraY + VIEW_HEIGHT - SLUMP_MARGIN);
      const sunk = slump.y;
      state.player.standingOn = null;
      state.player.y -= 400;
      state.player.vy = -JUMP_VELOCITY;
      update(state, createInput(), DT);
      expect(slump.y).toBeLessThan(sunk);
    });

    it('sinks under the team mate too', () => {
      const state = inVertrieb();
      const slump = addPlatform(state, 40, state.player.y + 100, 'slump');
      state.buddy = {
        ...{ time: BUDDY_DURATION, x: slump.x + 14, y: slump.y - PLAYER_HEIGHT, vx: 0, vy: 0, facing: 1 as const },
        ...{ standingOn: slump.id, stood: 0, aim: null, goal: { kind: 'player' as const, id: 0 }, fireCooldown: 0, shootPose: 0, meeting: 0, jetpack: 0 },
      };
      run(state, createInput(), 0.3);
      expect(slump.y).toBeGreaterThan(slump.baseY);
    });
  });

  describe('quarter column', () => {
    it('grows Q1 to Q4 in steps of 30 px and drops back to Q1', () => {
      const platform = { phase: 0 } as Platform;
      expect(quarterLift(platform, 0)).toBe(0);
      expect(quarterLift(platform, QUARTER_HOLD + QUARTER_GROW + 0.1)).toBe(QUARTER_STEP);
      expect(quarterLift(platform, 3 * (QUARTER_HOLD + QUARTER_GROW) + 0.1)).toBe(3 * QUARTER_STEP);
      expect(quarterLift(platform, QUARTER_CYCLE - 0.01)).toBeLessThan(1);
      expect(quarterLift(platform, QUARTER_CYCLE)).toBe(0);
    });

    it('carries whoever stands on it up, and sounds its stages only for the player', () => {
      const state = inVertrieb();
      const quarter = addPlatform(state, 100, state.player.y - 100, 'quarter');
      quarter.phase = QUARTER_CYCLE - state.time; // Q1 starts now
      dropOnto(state, quarter);
      const events = collect(state, createInput(), 3 * (QUARTER_HOLD + QUARTER_GROW) + QUARTER_HOLD - 0.2);
      expect(quarterStage(quarter)).toBe(3);
      expect(state.player.standingOn).toBe(quarter.id);
      expect(state.player.y + PLAYER_HEIGHT).toBe(quarter.y);
      expect(events.filter((e) => e.type === 'quarter').map((e) => (e as { stage: number }).stage)).toEqual([1, 2, 3]);
      events.push(...collect(state, createInput(), 1));
      expect(quarterStage(quarter)).toBe(0);
      expect(events.filter((e) => e.type === 'quarterReset')).toHaveLength(1);
    });

    it('is predicted for the team mate and Claude Code', () => {
      const state = inVertrieb();
      const quarter = addPlatform(state, 100, state.player.y - 100, 'quarter');
      quarter.phase = 0;
      const ahead = QUARTER_HOLD + QUARTER_GROW + 0.1 - (state.time % QUARTER_CYCLE);
      expect(platformAt(state, quarter, ahead).y).toBeCloseTo(quarter.baseY - quarterLift(quarter, state.time + ahead));
    });
  });

  describe('rival', () => {
    it('only appears in Vertrieb, at most one per screen height, not near the edges', () => {
      let total = 0;
      for (let seed = 1; seed <= 20; seed++) {
        const state = createGame(seed, { intro: true }); // the intro shows the whole map, monsters and rivals too
        const heights = state.rivals.map((r) => state.startY - r.y).sort((a, b) => a - b);
        expect(heights.every((h) => zoneIndexAtPx(h) === VERTRIEB && h - VERTRIEB_PX > ZONE_EDGE && VERTRIEB_PX + 10000 - h > ZONE_EDGE)).toBe(true);
        expect(heights.every((h, i) => i === 0 || h - heights[i - 1] >= VIEW_HEIGHT)).toBe(true);
        total += heights.length;
      }
      expect(total / 20).toBeGreaterThan(1);
      expect(total / 20).toBeLessThan(8);
    });

    it('waits a second in view, then jumps to a deal in reach and snatches it: -100, no heart', () => {
      const state = inVertrieb();
      // Below the player and to the left; the deal up and to the right, all below the score overlay.
      const home = addPlatform(state, 100, state.player.y + 150);
      const target = addPlatform(state, 260, home.y - 120);
      const deal = addDeal(state, target.x + target.width / 2 - 12, target.y - 40);
      const rival = addRival(state, home);
      state.bonus = 500;
      const before = collect(state, createInput(), RIVAL_REACTION - 0.1);
      expect(rival.standingOn).toBe(home.id);
      expect(before.some((e) => e.type === 'dealLost')).toBe(false);
      const events = collect(state, createInput(), 2.5);
      expect(rival.standingOn).toBe(target.id);
      expect(state.powerUps.some((p) => p.id === deal.id)).toBe(false);
      expect(state.deals.items.find((i) => i.id === deal.id)?.status).toBe('lost');
      expect(state.bonus).toBe(500 - DEAL_LOST_PENALTY);
      expect(events.filter((e) => e.type === 'dealLost')).toEqual([expect.objectContaining({ snatched: true, points: -DEAL_LOST_PENALTY })]);
      expect(state.lives).toBe(MAX_LIVES);
    });

    it('cannot take a deal that already flies to the player', () => {
      const state = inVertrieb();
      const home = addPlatform(state, 40, state.player.y - 300);
      const rival = addRival(state, home, RIVAL_REACTION);
      const deal = addDeal(state, rival.x, rival.y + 10);
      deal.pulled = true;
      update(state, createInput(), DT);
      expect(state.deals.items.find((i) => i.id === deal.id)?.status).not.toBe('lost');
    });

    it('a shot or a stomp knocks him out: +100; touching him costs nothing', () => {
      const state = inVertrieb();
      const p = state.player;
      const home = addPlatform(state, p.x - 10, p.y - 150);
      const rival = addRival(state, home);
      state.bullets.push({ id: 990, x: rival.x + RIVAL_WIDTH / 2, y: rival.y + RIVAL_HEIGHT });
      const events = collect(state, createInput(), 0.1);
      expect(state.rivals).toHaveLength(0);
      expect(events).toContainEqual(expect.objectContaining({ type: 'kill', points: RIVAL_BONUS, by: 'shot' }));

      const stomped = addRival(state, home);
      state.player.standingOn = null;
      state.player.x = stomped.x;
      state.player.y = stomped.y - PLAYER_HEIGHT - 4;
      state.player.vy = 300;
      const stomp = collect(state, createInput(), 0.05);
      expect(state.rivals).toHaveLength(0);
      expect(stomp).toContainEqual(expect.objectContaining({ type: 'kill', points: RIVAL_BONUS, by: 'stomp' }));
      expect(state.player.vy).toBeLessThan(0);

      const touched = addRival(state, state.platforms[0]);
      state.player.standingOn = state.platforms[0].id;
      state.player.y = state.platforms[0].y - PLAYER_HEIGHT;
      state.player.vy = 0;
      state.player.x = touched.x;
      state.invulnerable = 0;
      run(state, createInput(), 0.5);
      expect(state.lives).toBe(MAX_LIVES);
    });

    it('never jumps out of the top of the screen', () => {
      const state = inVertrieb();
      let y = state.player.y;
      const platforms = Array.from({ length: 8 }, (_, i) => addPlatform(state, i % 2 ? 60 : 260, (y -= 120)));
      const rival = addRival(state, platforms[0], RIVAL_REACTION);
      state.player.standingOn = state.platforms[0].id;
      for (let t = 0; t < 8; t += DT) {
        update(state, createInput(), DT);
        expect(rival.y).toBeGreaterThanOrEqual(state.cameraY);
      }
    });
  });
});
