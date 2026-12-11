import { describe, expect, it } from 'vitest';
import {
  AGENT_DURATION,
  BUDDY_DURATION,
  BUDGET_COUNT,
  createGame,
  createInput,
  FIGURES_COUNT,
  FIGURES_TOTAL,
  fillRange,
  HEART_BONUS,
  JUMP_VELOCITY,
  jumpToZone,
  MAX_LIVES,
  PLATFORM_WIDTH,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  SPRING_VELOCITY,
  supports,
  toggleCheat,
  update,
  VIEW_HEIGHT,
  WORLD_WIDTH,
  zoneResults,
  ZONE_EDGE,
  type GameEvent,
  type GameState,
  type Input,
  type Platform,
  type PowerUp,
} from './engine';
import {
  BUDGET_BONUS,
  BUDGET_PENALTY,
  CHEFSESSEL,
  deliveredFigures,
  DRAWER_CYCLE,
  DRAWER_OPEN,
  DRAWER_SHUT,
  DRAWER_SLIDE,
  DRAWER_WIDTH,
  drawerOut,
  FIGURES_BONUS,
  figureKpi,
  figuresLegend,
  figuresReport,
  figuresRight,
  KPIS,
  newDrawer,
  SEVERANCE,
  spinTurn,
  SWIVEL_DRIFT,
  swivelDirection,
  type FiguresReport,
} from './chefsessel';
import { dialogButton, DIALOG_BUTTONS, FINALE_SCENE, REVIEW_HOLD, reviewSeconds, SCENE_BOSS_RISES, SCENE_LAND, SCENE_PORTRAIT } from './finale';
import { summarySeconds, zoneChangeTimeline, type ZoneSummary } from './zoneChange';
import { zoneIndexAtPx } from './zones';

const DT = 1 / 60;
/** Height (px) of Chefsessel's start: 7000 m. */
const CHEFSESSEL_PX = CHEFSESSEL * 10000;
/** 8000 m: the finale. */
const FINALE_PX = CHEFSESSEL_PX + 10000;

function run(state: GameState, input: Input, seconds: number) {
  collect(state, input, seconds);
}

/** Runs like `run` and returns all events of that time. */
function collect(state: GameState, input: Input, seconds: number): GameEvent[] {
  const events: GameEvent[] = [];
  for (let t = 0; t < seconds; t += DT) {
    update(state, input, DT);
    input.fire = false;
    input.skip = false;
    input.escape = false;
    if (input.pointer) {
      input.pointer.click = false;
    }
    events.push(...state.events);
    state.events = [];
  }
  return events;
}

/** The player stands in Chefsessel (7500 m), on the only platform of the world; the zones below are done. */
function inChefsessel(height = 5000): GameState {
  const state = createGame(1);
  state.platforms = state.platforms.slice(0, 1);
  state.monsters = [];
  state.powerUps = [];
  state.chainTopY = -1e9; // no further generation
  state.zone = CHEFSESSEL;
  for (const done of [state.stars, state.tickets, state.milestones, state.commits, state.cables, state.deals]) {
    done.final = true;
  }
  const platform = state.platforms[0];
  platform.y = platform.baseY = state.startY + PLAYER_HEIGHT - CHEFSESSEL_PX - height;
  state.player.y = platform.y - PLAYER_HEIGHT;
  state.maxHeight = CHEFSESSEL_PX + height;
  state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
  return state;
}

/** A new round of `seed` with nothing generated yet. */
function blankWorld(seed: number): GameState {
  const state = createGame(seed);
  state.platforms = [];
  state.powerUps = [];
  state.figures.items = [];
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

/** A report (or budget folder) of the test world at x, y, open in the report. */
function addFigure(state: GameState, x: number, y: number, budget = false): PowerUp {
  const figure: PowerUp = { id: state.nextId++, kind: budget ? 'budget' : 'figures', x, y, kpi: budget ? undefined : 'EBIT 8,4 %' };
  state.powerUps.push(figure);
  state.figures.items.push({ id: figure.id, y, budget, status: 'open' });
  return figure;
}

/** A desk drawer of the test world: its free end out to the right of its desk, open now. */
function addDrawer(state: GameState, x: number, y: number): Platform {
  const drawer = addPlatform(state, x, y, 'drawer', DRAWER_WIDTH);
  newDrawer(drawer, 0);
  drawer.drawer!.side = 1;
  drawer.drawer!.anchor = x;
  drawer.phase = -state.time; // its cycle starts now: open
  return drawer;
}

function addSwivel(state: GameState, x: number, y: number): Platform {
  const swivel = addPlatform(state, x, y, 'swivel');
  swivel.swivel = { throws: 0, at: -Infinity, direction: 1 };
  return swivel;
}

/** A report of a zone, as its pause kept it for the finale. */
function report(zone: number, summary: ZoneSummary) {
  return { zone, summary, sound: null };
}

/** Climbs from just below 8000 m across it: the zone change to Rentenhimmel, and its events. */
function reach8000(state: GameState): GameEvent[] {
  state.player.y = state.startY - FINALE_PX + 100; // 7990 m
  state.maxHeight = FINALE_PX - 100;
  state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
  state.player.standingOn = null;
  state.player.vy = -JUMP_VELOCITY;
  return collect(state, createInput(), 0.2);
}

const press = (keys: Partial<Input>): Input => ({ ...createInput(), ...keys });

describe('chefsessel', () => {
  describe('figures and budget folders', () => {
    it('come 25 and 5 times at fixed places, only in Chefsessel and outside its edges, in the report in the order they lie', () => {
      for (const seed of [3, 7, 11, 19]) {
        const state = blankWorld(seed);
        fillRange(state, state.startY, state.startY - 90000);
        const figures = state.powerUps.filter((p) => p.kind === 'figures');
        const budgets = state.powerUps.filter((p) => p.kind === 'budget');
        expect(figures).toHaveLength(FIGURES_COUNT);
        expect(budgets).toHaveLength(BUDGET_COUNT);
        for (const figure of [...figures, ...budgets]) {
          const height = state.startY - figure.y;
          expect(zoneIndexAtPx(height)).toBe(CHEFSESSEL);
          expect(height - CHEFSESSEL_PX).toBeGreaterThan(ZONE_EDGE);
          expect(FINALE_PX - height).toBeGreaterThan(ZONE_EDGE);
        }
        const items = state.figures.items;
        expect(items).toHaveLength(FIGURES_TOTAL);
        expect(items.every((item, i) => i === 0 || item.y <= items[i - 1].y)).toBe(true);
        expect(figuresReport(state.figures)).toBeNull();
        // Chefsessel has no points power-up: the figures take its place.
        expect(state.powerUps.filter((p) => p.kind === 'points' && zoneIndexAtPx(state.startY - p.y) === CHEFSESSEL)).toEqual([]);
      }
    });

    it('carry a key figure from the seed, the same ones with the same seed', () => {
      const kpis = (seed: number) => {
        const state = blankWorld(seed);
        fillRange(state, state.startY - CHEFSESSEL_PX, state.startY - FINALE_PX);
        return state.powerUps.filter((p) => p.kind === 'figures').map((p) => p.kpi);
      };
      expect(kpis(5).every((kpi) => (KPIS as readonly string[]).includes(kpi!))).toBe(true);
      expect(kpis(5)).toEqual(kpis(5));
      expect(kpis(5)).not.toEqual(kpis(6));
      expect(new Set(Array.from({ length: 200 }, (_, n) => figureKpi(42, n))).size).toBe(KPIS.length);
    });

    it('a report delivered gives +50 with its key figure, a budget folder +150; both count', () => {
      const state = inChefsessel();
      const p = state.player;
      addFigure(state, p.x, p.y);
      addFigure(state, p.x, p.y, true);
      update(state, createInput(), DT);
      expect(state.bonus).toBe(FIGURES_BONUS + BUDGET_BONUS);
      expect(state.events).toContainEqual({ type: 'figures', x: p.x + 12, y: p.y, points: FIGURES_BONUS, kpi: 'EBIT 8,4 %' });
      expect(state.events).toContainEqual({ type: 'budget', x: p.x + 12, y: p.y, points: BUDGET_BONUS });
      expect(state.figures.items.map((i) => i.status)).toEqual(['delivered', 'delivered']);
      expect(deliveredFigures(state)).toBe(2);
    });

    it('a missed report costs nothing, a missed budget folder is cut: -100; the cheat mode brings both back and refunds', () => {
      const state = inChefsessel();
      const below = state.cameraY + VIEW_HEIGHT + 150;
      addFigure(state, 100, below);
      addFigure(state, 200, below, true);
      state.bonus = 500;
      update(state, createInput(), DT);
      expect(state.figures.items.map((i) => i.status)).toEqual(['missed', 'missed']);
      expect(state.bonus).toBe(500 - BUDGET_PENALTY);
      expect(state.events.filter((e) => e.type === 'budgetCut')).toEqual([{ type: 'budgetCut', points: -BUDGET_PENALTY }]);
      toggleCheat(state);
      run(state, press({ down: true }), 0.5);
      expect(state.figures.items.map((i) => i.status)).toEqual(['open', 'open']);
      expect(state.bonus).toBe(500);
    });

    it('the figures are right with every budget folder delivered; the legend counts', () => {
      const items = [
        ...Array.from({ length: BUDGET_COUNT }, () => ({ budget: true, status: 'delivered' as const })),
        { budget: false, status: 'delivered' as const },
        { budget: false, status: 'missed' as const },
      ];
      const all: FiguresReport = { delivered: BUDGET_COUNT + 1, total: FIGURES_TOTAL, budgets: BUDGET_COUNT, items };
      expect(figuresRight(all)).toBe(true);
      expect(figuresLegend(all)).toBe('6 GELIEFERT · 1 FEHLEN · 5/5 BUDGETS');
      const cut = { ...all, items: [...items.slice(1), { budget: true, status: 'missed' as const }] };
      expect(figuresRight(cut)).toBe(false);
    });

    it('are counted at 8000 m: what is left is missed, the report goes into the review, not into a pause', () => {
      const state = inChefsessel();
      state.figures.items.push({ id: 1, y: 0, budget: false, status: 'delivered' }, { id: 2, y: 0, budget: true, status: 'delivered' });
      const left = addFigure(state, 0, state.startY - FINALE_PX + 300, true); // left behind just below
      const events = reach8000(state);
      const expected: FiguresReport = {
        delivered: 2,
        total: FIGURES_TOTAL,
        budgets: BUDGET_COUNT,
        items: [
          { budget: false, status: 'delivered' },
          { budget: true, status: 'delivered' },
          { budget: true, status: 'missed' },
        ],
      };
      expect(state.figures.final).toBe(true);
      expect(state.figures.items.find((i) => i.id === left.id)?.status).toBe('missed');
      expect(events).toContainEqual({ type: 'budgetCut', points: -BUDGET_PENALTY });
      expect(events.some((e) => e.type === 'figuresReport')).toBe(false); // it sounds in the review
      expect(state.zoneChange?.summary).toBeNull();
      expect(state.reports.at(-1)?.summary).toEqual({ kind: 'figures', report: expected });
      expect(zoneResults(state).figures).toEqual(expected);
    });

    it('the cheat mode jumping past Chefsessel finishes it silently, without the finale', () => {
      const state = createGame(6);
      toggleCheat(state);
      jumpToZone(state, CHEFSESSEL + 1);
      expect(state.figures.final).toBe(true);
      expect(state.finaleDone).toBe(true);
      expect(state.events.some((e) => e.type === 'figuresReport' || e.type === 'budgetCut' || e.type === 'finale')).toBe(false);
      expect(state.reports).toEqual([]);
    });

    it('the intro shows them on the way down, but counts only those placed on the way up', () => {
      const state = createGame(4, { intro: true });
      run(state, press({ skip: true }), 0.1);
      run(state, createInput(), 30);
      expect(state.phase).toBe('playing');
      state.chainTopY = -1e9;
      fillRange(state, state.startY, state.startY - 90000);
      expect(state.figures.items).toHaveLength(FIGURES_TOTAL);
    });

    it('Claude Code goes for the budget folder first, then for what is nearer', () => {
      const state = inChefsessel();
      const floor = state.platforms[0];
      Object.assign(floor, { x: 0, width: WORLD_WIDTH });
      state.player.x = 180;
      const y = floor.y - 80;
      const left = addPlatform(state, 60, y);
      const right = addPlatform(state, 290, y);
      addFigure(state, left.x + 22, y - 48);
      addFigure(state, right.x + 22, y - 48, true);
      state.agent = { asking: false, jumpHeld: false, time: AGENT_DURATION, elapsed: 0, stood: 0, aim: null, ignored: [] };
      const events = collect(state, createInput(), 6);
      expect(events.filter((e) => e.type === 'figures' || e.type === 'budget').map((e) => e.type)).toEqual(['budget', 'figures']);
    });
  });

  describe('golden parachute', () => {
    it('comes twice in Chefsessel, one in each half', () => {
      for (const seed of [2, 4, 8]) {
        const state = blankWorld(seed);
        fillRange(state, state.startY, state.startY - 90000);
        const heights = state.powerUps.filter((p) => p.kind === 'goldenChute').map((p) => state.startY - p.y);
        expect(heights).toHaveLength(2);
        expect(heights.every((h) => zoneIndexAtPx(h) === CHEFSESSEL)).toBe(true);
        expect(heights.filter((h) => h < CHEFSESSEL_PX + 5000)).toHaveLength(1);
      }
    });

    it('is held, one at most; another one gives points', () => {
      const state = inChefsessel();
      const p = state.player;
      state.powerUps.push({ id: 900, kind: 'goldenChute', x: p.x, y: p.y });
      update(state, createInput(), DT);
      expect(state.goldenChutes).toBe(1);
      expect(state.events).toContainEqual({ type: 'goldenChute', x: p.x + 12, y: p.y });
      state.events = [];
      state.powerUps.push({ id: 901, kind: 'goldenChute', x: p.x, y: p.y });
      update(state, createInput(), DT);
      expect(state.goldenChutes).toBe(1);
      expect(state.bonus).toBe(HEART_BONUS);
      expect(state.events).toContainEqual({ type: 'heartBonus', x: p.x + 12, y: p.y, points: HEART_BONUS });
    });

    it('catches the next fall before the phone and the heart: no heart lost, +500, the parachute opens in gold', () => {
      const state = inChefsessel();
      state.goldenChutes = 1;
      state.callbacks = 1;
      state.platforms = [];
      state.player.standingOn = null;
      const events = collect(state, createInput(), 1.5);
      expect(state.lives).toBe(MAX_LIVES);
      expect(state.callbacks).toBe(1);
      expect(state.goldenChutes).toBe(0);
      expect(state.bonus).toBe(SEVERANCE);
      expect(events).toContainEqual({ type: 'severance', points: SEVERANCE });
      expect(events.some((e) => e.type === 'hurt')).toBe(false);
      expect(events).toContainEqual({ type: 'parachuteOpen' });
      expect(state.parachute).toBe(true);
      expect(state.goldParachute).toBe(true);
      // The next fall takes the phone, as without it.
      run(state, createInput(), 10);
      expect(state.goldParachute).toBe(false);
    });

    it('is kept beyond Chefsessel', () => {
      const state = createGame(3);
      state.goldenChutes = 1;
      toggleCheat(state);
      jumpToZone(state, CHEFSESSEL + 1);
      expect(state.goldenChutes).toBe(1);
    });
  });

  describe('desk drawer', () => {
    it('is out 2 s, slides in, stays shut 1 s, slides out again', () => {
      const drawer = { phase: 0 } as Platform;
      expect(drawerOut(drawer, 0)).toBe(1);
      expect(drawerOut(drawer, DRAWER_OPEN - 0.01)).toBe(1);
      expect(drawerOut(drawer, DRAWER_OPEN + DRAWER_SLIDE / 2)).toBeCloseTo(0.5);
      expect(drawerOut(drawer, DRAWER_OPEN + DRAWER_SLIDE + 0.01)).toBe(0);
      expect(drawerOut(drawer, DRAWER_OPEN + DRAWER_SLIDE + DRAWER_SHUT - 0.01)).toBe(0);
      expect(drawerOut(drawer, DRAWER_CYCLE - DRAWER_SLIDE / 2)).toBeCloseTo(0.5);
      expect(drawerOut(drawer, DRAWER_CYCLE)).toBe(1);
    });

    it('carries whoever stands on it along while it slides in, until it is shut: then they fall', () => {
      const state = inChefsessel();
      Object.assign(state.platforms[0], { x: 0, width: WORLD_WIDTH }); // a floor to fall on, the drawer stays on screen
      const drawer = addDrawer(state, 150, state.player.y - 100);
      dropOnto(state, drawer);
      state.player.x = drawer.x + DRAWER_WIDTH - PLAYER_WIDTH; // at its free end
      const events = collect(state, createInput(), DRAWER_OPEN - 0.1);
      expect(state.player.standingOn).toBe(drawer.id);
      const x = state.player.x;
      events.push(...collect(state, createInput(), DRAWER_SLIDE / 2));
      expect(state.player.x).toBeLessThan(x - 10); // rides along towards the desk
      events.push(...collect(state, createInput(), DRAWER_SLIDE));
      expect(drawer.width).toBe(0);
      expect(state.player.standingOn).toBeNull();
      expect(state.player.vy).toBeGreaterThan(0);
      expect(events.filter((e) => e.type === 'drawerClose')).toHaveLength(1);
      events.push(...collect(state, createInput(), DRAWER_SHUT + DRAWER_SLIDE));
      expect(events.filter((e) => e.type === 'drawerOpen')).toHaveLength(1);
    });

    it('carries the team mate too, and lets it fall when it is shut', () => {
      const state = inChefsessel();
      const drawer = addDrawer(state, 150, state.player.y + 100);
      state.buddy = {
        ...{ time: BUDDY_DURATION, x: drawer.x + 10, y: drawer.y - PLAYER_HEIGHT, vx: 0, vy: 0, facing: 1 as const },
        ...{ standingOn: drawer.id, stood: 0, aim: null, goal: { kind: 'player' as const, id: 0 }, fireCooldown: 0, shootPose: 0, meeting: 0, jetpack: 0 },
      };
      run(state, createInput(), DRAWER_OPEN + DRAWER_SLIDE + 0.1);
      expect(state.buddy.standingOn).not.toBe(drawer.id);
    });

    it('is part of the chain in Chefsessel only, never two in a row, its desk on screen; the chain stays climbable', () => {
      let drawers = 0;
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const state = blankWorld(seed);
        fillRange(state, state.startY, state.startY - 90000);
        const chain = state.platforms.filter(supports).sort((a, b) => b.y - a.y);
        chain.forEach((platform, i) => {
          if (platform.kind === 'drawer') {
            drawers++;
            // The chain picks it by the zone of the platform below: one gap (at most 9 m) may reach past 8000 m.
            const height = state.startY - platform.y;
            expect(zoneIndexAtPx(height) === CHEFSESSEL || height - (CHEFSESSEL + 1) * 10000 < 100).toBe(true);
            expect(chain[i - 1].kind, `seed ${seed}`).not.toBe('drawer');
            expect(platform.x).toBeGreaterThanOrEqual(14);
            expect(platform.x + DRAWER_WIDTH).toBeLessThanOrEqual(WORLD_WIDTH - 14);
          }
        });
      }
      expect(drawers).toBeGreaterThan(10);
    });
  });

  describe('swivel chair', () => {
    it('springs, turns the figure once and throws it to one side', () => {
      const state = inChefsessel();
      const swivel = addSwivel(state, 150, state.player.y - 100);
      dropOnto(state, swivel);
      const x = state.player.x;
      const events = collect(state, createInput(), 0.1);
      expect(events).toContainEqual({ type: 'swivel', x: swivel.x + PLATFORM_WIDTH / 2, y: swivel.y, buddy: false });
      expect(state.player.vy).toBeLessThan(-SPRING_VELOCITY + 200);
      expect(spinTurn(state.throws.player)).not.toBeNull();
      const direction = swivel.swivel!.direction;
      run(state, createInput(), SWIVEL_DRIFT);
      expect(Math.sign(state.player.x - x)).toBe(direction);
      expect(Math.abs(state.player.x - x)).toBeGreaterThan(60);
      expect(state.throws.player).toBeNull();
    });

    it('throws to the left and to the right, the same way with the same seed', () => {
      const platform = { id: 7 } as Platform;
      const directions = (seed: number) => Array.from({ length: 20 }, (_, n) => swivelDirection(seed, platform, n));
      expect(directions(3)).toEqual(directions(3));
      expect(directions(3)).toContain(-1);
      expect(directions(3)).toContain(1);
    });

    it('throws the team mate too', () => {
      const state = inChefsessel();
      const swivel = addSwivel(state, 150, state.player.y + 100);
      state.buddy = {
        ...{ time: BUDDY_DURATION, x: swivel.x + 10, y: swivel.y - PLAYER_HEIGHT - 10, vx: 0, vy: 200, facing: 1 as const },
        ...{ standingOn: null, stood: 0, aim: null, goal: { kind: 'player' as const, id: 0 }, fireCooldown: 0, shootPose: 0, meeting: 0, jetpack: 0 },
      };
      const events = collect(state, createInput(), 0.1);
      expect(events).toContainEqual(expect.objectContaining({ type: 'swivel', buddy: true }));
      expect(state.buddy.vy).toBeLessThan(0);
    });

    it('is part of the chain in Chefsessel only', () => {
      const state = blankWorld(2);
      fillRange(state, state.startY, state.startY - 90000);
      const swivels = state.platforms.filter((p) => p.kind === 'swivel');
      expect(swivels.length).toBeGreaterThan(0);
      expect(swivels.every((p) => zoneIndexAtPx(state.startY - p.y) === CHEFSESSEL)).toBe(true);
    });
  });

  describe('finale', () => {
    /** Reaches 8000 m with the reports of two earlier zones kept from their pauses. */
    function atFinale(): GameState {
      const state = inChefsessel();
      state.reports = [
        report(1, { kind: 'satisfaction', rating: 4.2, stars: { collected: 12, total: 15 } }),
        report(5, { kind: 'cables', report: { patched: 20, total: 30, uplinks: 5, items: [] } }),
      ];
      state.figures.items.push({ id: 1, y: 0, budget: false, status: 'delivered' });
      reach8000(state);
      return state;
    }

    it('starts the first time 8000 m is reached: the scene, with the reports so far and the figures last', () => {
      const state = inChefsessel();
      state.figures.items.push({ id: 1, y: 0, budget: false, status: 'delivered' });
      const events = reach8000(state);
      expect(events).toContainEqual({ type: 'zoneChange', zone: CHEFSESSEL + 1 });
      expect(events).toContainEqual({ type: 'finale' });
      expect(state.phase).toBe('zoneChange');
      const finale = state.zoneChange!.finale!;
      expect(finale.stage).toBe('scene');
      expect(finale.reports.map((r) => r.summary.kind)).toEqual(['figures']);
      expect(state.finaleDone).toBe(true);
    });

    it('the scene: the boss rises, the player lands in the chair, the photo; then the review report by report, the dialog', () => {
      const state = atFinale();
      const events = collect(state, createInput(), FINALE_SCENE + 0.05);
      expect(events.map((e) => e.type).filter((t) => ['bossLeaves', 'chairLand', 'portrait'].includes(t))).toEqual(['bossLeaves', 'chairLand', 'portrait']);
      expect(SCENE_BOSS_RISES < SCENE_LAND && SCENE_LAND < SCENE_PORTRAIT).toBe(true);
      const finale = state.zoneChange!.finale!;
      expect(finale.stage).toBe('review');
      expect(finale.reports.map((r) => r.summary.kind)).toEqual(['satisfaction', 'cables', 'figures']);
      // Each report runs as in its pause, holds, then the next one comes by itself.
      expect(reviewSeconds(finale.reports[1])).toBe(summarySeconds(finale.reports[1].summary) + REVIEW_HOLD);
      const review = collect(state, createInput(), reviewSeconds(finale.reports[0]) + 0.05);
      expect(finale.review).toBe(1);
      expect(review).toContainEqual({ type: 'review', sound: null, first: false });
      collect(state, createInput(), reviewSeconds(finale.reports[1]) + 0.05);
      expect(finale.review).toBe(2);
      collect(state, createInput(), reviewSeconds(finale.reports[2]) + 0.05);
      expect(finale.stage).toBe('dialog');
      expect(finale.choice).toBe(0);
    });

    it('the figures report sounds in the review as it would have in a pause, the stamp if every budget folder came', () => {
      const state = atFinale();
      run(state, createInput(), FINALE_SCENE + 0.6);
      run(state, press({ skip: true }), DT);
      run(state, createInput(), 0.6);
      const events = collect(state, press({ skip: true }), DT);
      expect(state.zoneChange!.finale!.review).toBe(2);
      const review = events.find((e) => e.type === 'review');
      expect(review).toEqual({ type: 'review', sound: { type: 'figuresReport', report: expect.objectContaining({ delivered: 1 }) }, first: false });
    });

    it('Space or Enter skip the scene (after a moment) and leaf on in the review; Esc skips it all', () => {
      const state = atFinale();
      run(state, press({ skip: true }), DT); // too early: a key held from before
      expect(state.zoneChange!.finale!.stage).toBe('scene');
      run(state, createInput(), 0.5);
      run(state, press({ skip: true }), DT);
      expect(state.zoneChange!.finale!.stage).toBe('review');
      run(state, createInput(), 0.6);
      const events = collect(state, press({ skip: true }), DT);
      expect(state.zoneChange!.finale!.review).toBe(1);
      expect(events).toContainEqual({ type: 'review', sound: null, first: false });
      collect(state, press({ escape: true }), DT);
      expect(state.zoneChange!.finale!.stage).toBe('dialog');
    });

    it('ending the round: the choice moves with the arrows, Enter ends it as Game Over', () => {
      const state = atFinale();
      collect(state, press({ escape: true }), DT);
      const right = press({ right: true });
      const events = collect(state, right, 0.2); // held: it moves once
      expect(events.filter((e) => e.type === 'dialogMove')).toHaveLength(1);
      expect(state.zoneChange!.finale!.choice).toBe(1);
      run(state, createInput(), 0.5);
      const end = collect(state, press({ skip: true }), DT);
      expect(state.over).toBe(true);
      expect(end).toContainEqual({ type: 'retire' });
    });

    it('rising into Rentenhimmel: the terminal types jump rentenhimmel, then the round goes on at 8000 m', () => {
      const state = atFinale();
      collect(state, press({ escape: true }), DT);
      run(state, createInput(), 0.6);
      const events = collect(state, press({ skip: true }), DT);
      expect(events).toContainEqual({ type: 'ascend' });
      const change = state.zoneChange!;
      expect(change.finale!.stage).toBe('terminal');
      const timeline = zoneChangeTimeline(change.zone, change.summary);
      expect(timeline.command).toBe('jump rentenhimmel');
      events.push(...collect(state, createInput(), timeline.end));
      expect(events.filter((e) => e.type === 'terminalKey')).toHaveLength(timeline.command.length + 1);
      expect(events).toContainEqual({ type: 'zoneEnter', zone: CHEFSESSEL + 1 });
      expect(state.phase).toBe('playing');
      expect(state.over).toBe(false);
      expect(zoneIndexAtPx(state.startY - state.player.y)).toBe(CHEFSESSEL + 1);
    });

    it('the mouse chooses a button and clicks it', () => {
      const state = atFinale();
      collect(state, press({ escape: true }), DT);
      const end = DIALOG_BUTTONS[1];
      expect(dialogButton(end.x + 5, end.y + 5)).toBe(1);
      expect(dialogButton(5, 5)).toBeNull();
      const input = press({ pointer: { x: end.x + 5, y: end.y + 5, click: false } });
      collect(state, input, DT);
      expect(state.zoneChange!.finale!.choice).toBe(1);
      expect(state.over).toBe(false);
      input.pointer = { x: end.x + 5, y: end.y + 5, click: true };
      collect(state, input, DT);
      expect(state.over).toBe(true);
    });

    it('does not come again after falling back below 8000 m', () => {
      const state = atFinale();
      collect(state, press({ escape: true }), DT);
      run(state, createInput(), 0.6);
      run(state, press({ skip: true }), DT);
      run(state, createInput(), 6);
      expect(state.phase).toBe('playing');
      state.platforms = state.platforms.slice(0, 1);
      state.chainTopY = -1e9;
      const events = reach8000(state);
      expect(events.some((e) => e.type === 'finale' || e.type === 'zoneChange')).toBe(false);
    });

    it('dying before 8000 m is a normal Game Over, without the finale', () => {
      const state = inChefsessel();
      state.lives = 1;
      state.platforms = [];
      state.player.standingOn = null;
      const events = collect(state, createInput(), 1.5);
      expect(state.over).toBe(true);
      expect(events).toContainEqual({ type: 'death' });
      expect(events.some((e) => e.type === 'finale')).toBe(false);
    });
  });
});
