import { describe, expect, it } from 'vitest';
import {
  BULLET_SPEED,
  CLOUD_CARRY,
  CLOUD_FROZEN,
  heightOf,
  RECALL_DURATION,
  RECALL_PLATFORM_OFFSET,
  satisfaction,
  STAR_BONUS,
  STAR_COUNT,
  TICKET_BONUS,
  TICKET_COUNT,
  PRIO_COUNT,
  PRIO_BONUS,
  PRIO_PENALTY,
  MAGNET_LEAD,
  ticketReport,
  MILESTONE_COUNT,
  MILESTONE_BONUS,
  milestoneReport,
  BUDDY_DURATION,
  BUDDY_FIRE_COOLDOWN,
  BUDDY_HEADROOM,
  BUDDY_REACTION,
  BUDDY_SIDE,
  starReport,
  MEETING_DURATION,
  zoneResults,
  CONVEYOR_SPEED,
  CONVEYOR_WIDTH,
  TOOLBOX_DURATION,
  REPAIR_BONUS,
  fixedHeights,
  MAX_CALLBACKS,
  REMOTE_DURATION,
  TUNNEL_INTERVAL,
  TUNNEL_TIME,
  HUD_COVER,
  type PowerUp,
  nearZoneEdge,
  ZONE_EDGE,
  JETPACK_DURATION,
  JETPACK_SPEED,
  ENEMY_BULLET_SPEED,
  MONSTER_HIT_FLASH,
  MONSTER_TYPES,
  newMonster,
  SHOOT_INTERVAL,
  CRUMBLE_DELAY,
  CHEAT_FLY_SPEED,
  toggleCheat,
  jumpToZone,
  lowestPoint,
  SHORT_PLATFORM_WIDTH,
  spikeOverlaps,
  supports,
  VERTICAL_AMPLITUDE,
  type Monster,
  type MonsterKind,
  type Platform,
  type Buddy,
  fillRange,
  INTRO_DURATION,
  INTRO_START_M,
  POINTS_BONUS,
  HEART_BONUS,
  HURT_INVULNERABILITY,
  LANDING_INVULNERABILITY,
  MAX_LIVES,
  PARACHUTE_DROP,
  POWER_UP_SIZE,
  createGame,
  createInput,
  JUMP_VELOCITY,
  MAX_GAP,
  MONSTER_HEIGHT,
  MONSTER_WIDTH,
  PLATFORM_WIDTH,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  update,
  UPLINK_BONUS,
  UPLINK_COUNT,
  UPLINK_PENALTY,
  VIEW_HEIGHT,
  WORLD_WIDTH,
  GRAVITY,
  type GameState,
  type Input,
} from './engine';
import {
  AGENT_DURATION,
  BRANCH_HOLD,
  BRANCH_RISE,
  BRANCH_TRAVEL,
  COMMIT_BONUS,
  COMMIT_COUNT,
  COMMIT_TOTAL,
  commitReport,
  MERGE_BONUS,
  MERGE_HALF,
  MERGE_HOLD,
  MERGE_MOVE,
  MERGE_SPREAD,
  mergedCommits,
  platformAt,
  TAG_BONUS,
  TAG_COUNT,
  TAG_PENALTY,
  type Agent,
} from './engine';
import {
  CABLE_BONUS,
  CABLE_COLORS,
  CABLE_COUNT,
  CABLE_TOTAL,
  cableReport,
  MAX_UPS,
  patchedCables,
  RAID_DISK,
  RAID_DISKS,
  TRAMPOLINE_VELOCITY,
} from './engine';
import { TERMINAL_CLOSE, ZONE_CHANGE_SKIP_GRACE, zoneChangeTimeline, zoneCommand } from './zoneChange';

const DT = 1 / 60;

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
    input.skip = false;
    events.push(...state.events);
    state.events = [];
  }
  return events;
}

/** A game with only the start platform, so tests control what is in the world. */
function emptyGame(): GameState {
  const state = createGame(1);
  state.platforms = state.platforms.slice(0, 1);
  state.monsters = [];
  state.powerUps = [];
  state.chainTopY = -1e9; // no further generation
  return state;
}

/**
 * A new round of `seed` with nothing generated yet: no platforms, no power-ups, and none counted as
 * placed (the start screen of createGame may already hold the first star or phone).
 */
function blankWorld(seed: number): GameState {
  const state = createGame(seed);
  state.platforms = [];
  state.powerUps = [];
  state.lastPowerUpY = Object.fromEntries(Object.keys(state.lastPowerUpY).map((kind) => [kind, Infinity])) as GameState['lastPowerUpY'];
  state.powerUpsPlaced = Object.fromEntries(Object.keys(state.powerUpsPlaced).map((kind) => [kind, 0])) as GameState['powerUpsPlaced'];
  return state;
}

describe('engine', () => {
  it('starts standing on a platform and stays there without input', () => {
    const state = createGame(1);
    const y = state.player.y;
    run(state, createInput(), 2);
    expect(state.player.standingOn).not.toBeNull();
    expect(state.player.y).toBe(y);
    expect(state.over).toBe(false);
    expect(state.score).toBe(0);
  });

  it('jumps with space and lands on the platform again', () => {
    const state = emptyGame();
    const startY = state.player.y;
    const input = createInput();
    input.jump = true;
    update(state, input, DT);
    expect(state.player.vy).toBeLessThan(0);
    input.jump = false;
    let highest = startY;
    for (let i = 0; i < 120; i++) {
      update(state, input, DT);
      highest = Math.min(highest, state.player.y);
    }
    const apex = (JUMP_VELOCITY * JUMP_VELOCITY) / (2 * GRAVITY);
    expect(startY - highest).toBeGreaterThan(apex * 0.9);
    expect(state.player.standingOn).toBe(state.platforms[0].id);
    expect(state.player.y).toBe(startY);
  });

  it('keeps jumping while space is held', () => {
    const state = emptyGame();
    const input = createInput();
    input.jump = true;
    let takeoffs = 0;
    let previousVy = 0;
    for (let i = 0; i < 180; i++) {
      update(state, input, DT);
      if (state.player.vy < 0 && previousVy >= 0) takeoffs++;
      previousVy = state.player.vy;
    }
    expect(takeoffs).toBeGreaterThanOrEqual(2);
  });

  it('is game over after falling below the screen with the last heart', () => {
    const state = emptyGame();
    state.lives = 1;
    const input = createInput();
    input.right = true; // walk off the start platform
    run(state, input, 3);
    expect(state.over).toBe(true);
  });

  it('wraps around the screen edges', () => {
    const state = emptyGame();
    state.player.standingOn = null;
    state.player.x = -PLAYER_WIDTH / 2 - 1;
    update(state, createInput(), DT);
    expect(state.player.x).toBeGreaterThan(WORLD_WIDTH / 2);
  });

  it('a breaking platform gives no support', () => {
    const state = emptyGame();
    const start = state.platforms[0];
    start.kind = 'breaking';
    const startY = start.y;
    state.player.standingOn = null;
    state.player.y = start.y - PLAYER_HEIGHT - 20;
    run(state, createInput(), 0.5);
    expect(start.broken).toBe(true);
    expect(state.player.standingOn).toBeNull();
    expect(state.player.y).toBeGreaterThan(startY);
  });

  it('shoots monsters with F', () => {
    const state = emptyGame();
    const p = state.player;
    state.monsters.push({ ...newMonster(state, 'wobbler', p.x - 5, p.y - 300), phase: -Math.PI / 2 });
    // Freeze the side-to-side motion at baseX: sin(time * 2 + phase) = 0 with time = π/4.
    state.time = Math.PI / 4;
    const input = createInput();
    input.fire = true;
    run(state, input, 300 / BULLET_SPEED + 0.1);
    expect(state.monsters).toHaveLength(0);
    expect(state.kills).toBe(1);
    expect(state.score).toBe(50);
  });

  it('touching a monster from below with the last heart ends the run', () => {
    const state = emptyGame();
    state.lives = 1;
    const p = state.player;
    state.monsters.push({ ...newMonster(state, 'wobbler', p.x, p.y - MONSTER_HEIGHT + 20), phase: 0 });
    state.time = 0;
    run(state, createInput(), 3);
    expect(state.player.hit).toBe(true);
    expect(state.over).toBe(true);
  });

  it('generates a climbable chain of platforms', () => {
    const state = createGame(42);
    // Climb artificially: move the camera up and let the generator fill the screen.
    for (let i = 0; i < 400; i++) {
      state.player.standingOn = null;
      state.player.hit = false; // monsters are not the point here
      state.player.y = state.cameraY + VIEW_HEIGHT * 0.3;
      state.player.vy = -JUMP_VELOCITY;
      update(state, createInput(), DT);
    }
    expect(state.maxHeight).toBeGreaterThan(5000);
    const supporting = state.platforms.filter((p) => p.kind !== 'breaking').map((p) => p.y).sort((a, b) => a - b);
    for (let i = 1; i < supporting.length; i++) {
      expect(supporting[i] - supporting[i - 1]).toBeLessThanOrEqual(MAX_GAP);
    }
    for (const platform of state.platforms) {
      expect(platform.x).toBeGreaterThanOrEqual(0);
      expect(platform.x).toBeLessThanOrEqual(WORLD_WIDTH - PLATFORM_WIDTH);
    }
  });

  describe('lives', () => {
    /** A monster sitting still right next to the standing player. */
    function monsterBeside(state: GameState) {
      const p = state.player;
      state.monsters.push({ ...newMonster(state, 'wobbler', p.x + 20, p.y), phase: 0 });
      state.time = 0; // sin(time * 2 + phase) = 0: the monster stays at baseX for a moment
    }

    it('starts with three hearts', () => {
      expect(createGame(1).lives).toBe(MAX_LIVES);
    });

    it('touching a monster costs one heart, knocks back and makes invulnerable', () => {
      const state = emptyGame();
      monsterBeside(state);
      update(state, createInput(), DT);
      expect(state.lives).toBe(MAX_LIVES - 1);
      expect(state.player.hit).toBe(false);
      expect(state.player.vx).toBeLessThan(0);
      expect(state.invulnerable).toBeCloseTo(HURT_INVULNERABILITY);
      expect(state.monsters).toHaveLength(1);
      expect(state.events).toContainEqual({ type: 'hurt', cause: 'monster' });
    });

    it('cannot be hurt while invulnerable', () => {
      const state = emptyGame();
      monsterBeside(state);
      state.invulnerable = 1;
      update(state, createInput(), DT);
      expect(state.lives).toBe(MAX_LIVES);
    });

    it('falling opens the parachute and lands on a rescue platform', () => {
      const state = emptyGame();
      const input = createInput();
      input.right = true; // walk off the start platform
      const oldBottom = state.cameraY + VIEW_HEIGHT;
      for (let i = 0; i < 600 && !state.parachute; i++) {
        update(state, input, DT);
      }
      expect(state.parachute).toBe(true);
      expect(state.lives).toBe(MAX_LIVES - 1);
      expect(state.over).toBe(false);
      const rescue = state.platforms.find((p) => p.kind === 'rescue')!;
      expect(rescue.y).toBe(oldBottom + PARACHUTE_DROP);

      let seconds = 0;
      while (state.parachute && seconds < 10) {
        update(state, input, DT);
        seconds += DT;
      }
      expect(state.parachute).toBe(false);
      expect(seconds).toBeGreaterThan(2);
      expect(seconds).toBeLessThan(3.5);
      expect(state.player.standingOn).toBe(rescue.id);
      expect(state.invulnerable).toBeCloseTo(LANDING_INVULNERABILITY, 1);
      expect(state.cameraY).toBeGreaterThan(0); // the camera followed down
      expect(state.score).toBe(0); // points are kept, the fall costs none
    });

    it('builds a climbable way back up from the rescue platform, without monsters', () => {
      const state = createGame(7);
      for (let i = 0; i < 120; i++) { // about 900 m, below the first zone change
        state.player.standingOn = null;
        state.player.y = state.cameraY + VIEW_HEIGHT * 0.3;
        state.player.vy = -JUMP_VELOCITY;
        update(state, createInput(), DT);
      }
      state.monsters = [];
      state.callbacks = 0; // a "Rückruf" phone picked up on the way would pull the player up instead
      state.player.y = state.cameraY + VIEW_HEIGHT + 1; // just fell off
      state.player.vy = 500;
      update(state, createInput(), DT);
      expect(state.parachute).toBe(true);
      const rescue = state.platforms.find((p) => p.kind === 'rescue')!;
      run(state, createInput(), 4); // land and stand there
      expect(state.parachute).toBe(false);
      expect(state.player.standingOn).toBe(rescue.id);
      const supporting = state.platforms
        .filter((p) => p.kind !== 'breaking' && p.y <= rescue.y)
        .map((p) => p.y)
        .sort((a, b) => a - b);
      for (let i = 1; i < supporting.length; i++) {
        expect(supporting[i] - supporting[i - 1]).toBeLessThanOrEqual(MAX_GAP);
      }
      expect(state.monsters).toHaveLength(0);
    });

    it('keeps the points after a fall', () => {
      const state = emptyGame();
      state.maxHeight = 2000;
      state.player.standingOn = null;
      state.player.y = state.cameraY + VIEW_HEIGHT + 1;
      update(state, createInput(), DT);
      expect(state.parachute).toBe(true);
      expect(state.score).toBe(200);
    });

    it('collects a heart: one heart more, at full lives points instead', () => {
      const state = emptyGame();
      const p = state.player;
      state.lives = 1;
      state.powerUps.push({ id: 900, kind: 'heart', x: p.x, y: p.y });
      update(state, createInput(), DT);
      expect(state.lives).toBe(2);
      expect(state.powerUps).toHaveLength(0);

      state.lives = MAX_LIVES;
      state.powerUps.push({ id: 901, kind: 'heart', x: p.x, y: p.y });
      update(state, createInput(), DT);
      expect(state.lives).toBe(MAX_LIVES);
      expect(state.bonus).toBe(HEART_BONUS);
      expect(state.score).toBe(HEART_BONUS);
    });

    it('spawns hearts above chain platforms, at least 80 m apart, more often when hearts are missing', () => {
      const count = (lives: number) => {
        const state = createGame(3);
        state.lives = lives;
        const hearts = new Set<number>();
        const ys: number[] = [];
        for (let i = 0; i < 1500; i++) {
          state.lives = lives;
          state.player.standingOn = null;
          state.player.hit = false;
          state.invulnerable = 10;
          state.player.y = state.cameraY + VIEW_HEIGHT * 0.3;
          state.player.vy = -JUMP_VELOCITY * 2;
          update(state, createInput(), DT);
          for (const h of state.powerUps.filter((p) => p.kind === 'heart')) {
            if (!hearts.has(h.id)) {
              hearts.add(h.id);
              ys.push(h.y);
            }
          }
          state.powerUps = []; // never collected
        }
        ys.sort((a, b) => a - b);
        for (let i = 1; i < ys.length; i++) {
          expect(ys[i] - ys[i - 1]).toBeGreaterThanOrEqual(800);
        }
        return ys.length;
      };
      expect(count(1)).toBeGreaterThan(count(3));
    });

    it('a heart floats reachable above its platform', () => {
      const state = createGame(11);
      state.lives = 1;
      const hearts = () => state.powerUps.filter((p) => p.kind === 'heart');
      for (let i = 0; i < 2000 && hearts().length === 0; i++) {
        state.player.standingOn = null;
        state.player.y = state.cameraY + VIEW_HEIGHT * 0.3;
        state.player.vy = -JUMP_VELOCITY;
        update(state, createInput(), DT);
      }
      const heart = hearts()[0];
      const below = state.platforms.find(
        (p) => p.x <= heart.x && heart.x + POWER_UP_SIZE <= p.x + p.width && p.y > heart.y && p.y - heart.y < 100,
      );
      expect(below).toBeDefined();
    });
  });

  describe('events', () => {
    it('reports a jump once per take-off', () => {
      const state = emptyGame();
      const input = createInput();
      input.jump = true;
      update(state, input, DT);
      expect(state.events.filter((e) => e.type === 'jump')).toHaveLength(1);
      state.events = [];
      input.jump = false;
      run(state, input, 0.3);
      expect(state.events.filter((e) => e.type === 'jump')).toHaveLength(0);
    });

    it('reports exactly one spring when landing on a spring', () => {
      const state = emptyGame();
      state.platforms[0].spring = true;
      state.player.standingOn = null;
      state.player.y -= 30;
      state.player.vy = 300;
      let springs = 0;
      for (let i = 0; i < 10; i++) {
        update(state, createInput(), DT);
        springs += state.events.filter((e) => e.type === 'spring').length;
        state.events = [];
      }
      expect(springs).toBe(1);
      expect(state.player.vy).toBeLessThan(-JUMP_VELOCITY);
    });

    it('reports shots, breaking platforms and how a monster died', () => {
      const state = emptyGame();
      const p = state.player;
      state.monsters.push({ ...newMonster(state, 'wobbler', p.x - 5, p.y - 300), phase: -Math.PI / 2 });
      state.time = Math.PI / 4;
      const input = createInput();
      input.fire = true;
      const events: string[] = [];
      for (let i = 0; i < 30; i++) {
        update(state, input, DT);
        input.fire = false;
        events.push(...state.events.map((e) => (e.type === 'kill' ? `kill:${e.by}` : e.type)));
        state.events = [];
      }
      expect(events).toEqual(['shoot', 'monsterNear', 'kill:shot']);
    });

    it('announces a monster before it comes into view', () => {
      const state = emptyGame();
      state.monsters.push({ ...newMonster(state, 'wobbler', 100, state.cameraY - MONSTER_HEIGHT - 100), phase: 0 });
      update(state, createInput(), DT);
      expect(state.events).toContainEqual({ type: 'monsterNear', kind: 'wobbler' });
      state.events = [];
      update(state, createInput(), DT);
      expect(state.events).toEqual([]);
    });
  });

  describe('zones', () => {
    it('keeps the chain climbable in every zone and at the cap', () => {
      for (let zone = 0; zone <= 8; zone++) {
        const state = createGame(zone + 1);
        state.platforms = [];
        const fromY = state.startY - zone * 10000;
        const toY = fromY - 4000;
        fillRange(state, fromY, toY);
        expectClimbable(state.platforms, fromY, toY, `zone ${zone + 1}`);
      }
    });

    it('reports every new zone once, after the zone change', () => {
      const state = emptyGame();
      state.stars.final = true; // no rating stage
      state.player.standingOn = null;
      state.player.y = state.startY - 10050; // 1005 m
      state.player.vy = -100;
      const events = collect(state, createInput(), 30);
      expect(events.filter((e) => e.type === 'zoneChange')).toEqual([{ type: 'zoneChange', zone: 1 }]);
      expect(events.filter((e) => e.type === 'zoneEnter')).toEqual([{ type: 'zoneEnter', zone: 1 }]);
      expect(state.zone).toBe(1);
    });

    it('collects the points power-up: +200, whatever the zone', () => {
      const state = emptyGame();
      const p = state.player;
      state.powerUps.push({ id: 900, kind: 'points', x: p.x, y: p.y, skin: 'milestone' });
      update(state, createInput(), DT);
      expect(state.bonus).toBe(POINTS_BONUS);
      expect(state.score).toBe(POINTS_BONUS);
      expect(state.events.some((e) => e.type === 'points')).toBe(true);
    });

    it('has no points power-up in the first seven zones: phone, tickets and laptop, milestones and team mate, commits and Claude Code, patch cables and UPS, deals, roadmap items take its place', () => {
      for (const seed of [1, 2, 3]) {
        const state = createGame(seed);
        state.platforms = [];
        state.powerUps = [];
        fillRange(state, state.startY, state.startY - 90000);
        const points = state.powerUps.filter((p) => p.kind === 'points').map((p) => state.startY - p.y);
        expect(points.length).toBeGreaterThan(0); // from zone 8 on
        expect(points.every((height) => height > 70000)).toBe(true);
      }
    });

    it('gives the points power-up the motif of its zone', () => {
      const skins = new Set<string | undefined>();
      for (const seed of [6, 7, 8]) {
        const state = createGame(seed);
        state.platforms = [];
        state.powerUps = [];
        const fromY = state.startY - 5000 * 10 - 100; // zone 6, Vertrieb
        fillRange(state, fromY, fromY - 40000);
        state.powerUps.filter((p) => p.kind === 'points').forEach((p) => skins.add(p.skin));
      }
      expect(skins.size).toBeGreaterThan(0);
      expect([...skins].every((skin) => skin === 'bonus-check' || skin === 'pension')).toBe(true);
      expect(skins.has('contract')).toBe(false); // Vertrieb has its deals instead
      expect(skins.has('idea')).toBe(false); // Produktmanagement has its roadmap items instead
      expect(skins.has('pension')).toBe(true);
    });
  });

  describe('intro', () => {
    function introGame() {
      return createGame(2, { intro: true });
    }

    it('starts high up in Rentenhimmel, on the parachute', () => {
      const state = introGame();
      expect(state.phase).toBe('intro');
      expect((state.startY - state.player.y) / 10).toBeCloseTo(INTRO_START_M, -1);
      expect(state.events).toContainEqual({ type: 'introStart' });
      expect(state.events).toContainEqual({ type: 'introZone', zone: 8 });
    });

    it('lands on the start platform after the intro without points', () => {
      const state = introGame();
      state.events = [];
      const zones: number[] = [];
      for (let t = 0; t < INTRO_DURATION + 0.1; t += DT) {
        update(state, createInput(), DT);
        zones.push(...state.events.flatMap((e) => (e.type === 'introZone' ? [e.zone] : [])));
        state.events = [];
      }
      expect(state.phase).toBe('playing');
      expect(state.cameraY).toBe(0);
      expect(state.score).toBe(0);
      expect(state.maxHeight).toBe(0);
      expect(state.player.standingOn).toBe(state.platforms[0].id);
      expect(zones).toEqual([7, 6, 5, 4, 3, 2, 1, 0]);
      // The world starts over with the start area and is generated again while climbing.
      expect(Math.min(...state.platforms.map((p) => p.y))).toBeGreaterThan(-VIEW_HEIGHT - MAX_GAP);
      expect(state.monsters).toHaveLength(0);
    });

    it('shows the map on the way down, from Rentenhimmel to the start', () => {
      const state = introGame();
      const heights = state.platforms.map((p) => (state.startY - p.y) / 10);
      expect(Math.max(...heights)).toBeGreaterThan(INTRO_START_M);
      expect(state.monsters.length).toBeGreaterThan(20);
    });

    it('ignores all input but skipping, and the map stays as it is', () => {
      const state = introGame();
      const platforms = state.platforms.length;
      const input = createInput();
      Object.assign(input, { left: true, jump: true, fire: true });
      run(state, input, 5);
      expect(state.phase).toBe('intro');
      expect(state.bullets).toHaveLength(0);
      expect(state.player.x).toBe((WORLD_WIDTH - PLAYER_WIDTH) / 2);
      expect(state.platforms).toHaveLength(platforms);
      expect(state.lives).toBe(MAX_LIVES);
    });

    it('can be skipped to the last second', () => {
      const state = introGame();
      const input = createInput();
      input.skip = true;
      update(state, input, DT);
      expect(state.phase).toBe('intro');
      run(state, createInput(), 1);
      expect(state.phase).toBe('playing');
    });

    it('a jump key held over the landing does not jump until released', () => {
      const state = introGame();
      const input = createInput();
      input.jump = true;
      run(state, input, INTRO_DURATION + 0.5);
      expect(state.phase).toBe('playing');
      expect(state.player.standingOn).not.toBeNull();
      input.jump = false;
      update(state, input, DT);
      input.jump = true;
      update(state, input, DT);
      expect(state.player.vy).toBeLessThan(0);
    });
  });

  describe('special platforms', () => {
    /** A game with one platform of the given kind under the falling player. */
    function landingOn(kind: Platform['kind']) {
      const state = emptyGame();
      const platform = state.platforms[0];
      platform.kind = kind;
      state.player.standingOn = null;
      state.player.y = platform.y - PLAYER_HEIGHT - 10;
      state.player.vy = 200;
      return { state, platform };
    }

    it('a vanishing platform carries once and is gone after the jump', () => {
      const { state, platform } = landingOn('vanishing');
      const input = createInput();
      input.jump = true;
      const events: string[] = [];
      for (let i = 0; i < 10; i++) {
        update(state, input, DT);
        events.push(...state.events.map((e) => e.type));
        state.events = [];
      }
      expect(state.player.vy).toBeLessThan(0);
      expect(state.platforms).not.toContain(platform);
      expect(events).toContain('vanish');
    });

    it('a crumbling platform breaks one second after the landing', () => {
      const { state, platform } = landingOn('crumbling');
      run(state, createInput(), 0.2);
      expect(state.player.standingOn).toBe(platform.id);
      expect(platform.broken).toBe(false);
      run(state, createInput(), CRUMBLE_DELAY);
      expect(platform.broken).toBe(true);
      expect(state.player.standingOn).toBeNull();
    });

    it('a vertical platform moves up and down and carries the player', () => {
      const { state, platform } = landingOn('vertical');
      platform.baseY = platform.y;
      platform.omega = 3;
      run(state, createInput(), 0.3);
      expect(state.player.standingOn).toBe(platform.id);
      let low = Infinity;
      let high = -Infinity;
      for (let i = 0; i < 180; i++) {
        update(state, createInput(), DT);
        low = Math.min(low, platform.y);
        high = Math.max(high, platform.y);
        expect(state.player.y).toBeCloseTo(platform.y - PLAYER_HEIGHT);
      }
      expect(high - low).toBeGreaterThan(VERTICAL_AMPLITUDE);
      expect(high - platform.baseY).toBeLessThanOrEqual(VERTICAL_AMPLITUDE + 0.001);
    });

    it('never makes a one-time platform the only way up: the chain stays climbable without them', () => {
      const oneTime = (p: Platform) => p.kind === 'vanishing' || p.kind === 'crumbling' || p.kind === 'raid';
      let total = 0;
      for (let zone = 1; zone <= 8; zone++) {
        const state = createGame(60 + zone);
        state.platforms = [];
        const fromY = state.startY - zone * 10000;
        const toY = fromY - 9000;
        fillRange(state, fromY, toY);
        const used = state.platforms.filter(oneTime);
        total += used.length;
        // Used up and fallen back down: what is left must still lead all the way up.
        expectClimbable(state.platforms.filter((p) => !oneTime(p)), fromY, toY, `zone ${zone + 1}`);
        for (const platform of used) {
          const alternative = state.platforms.find((p) => p.kind === 'normal' && p.y === platform.y);
          expect(alternative, `zone ${zone + 1}`).toBeDefined();
          const { x, width } = alternative!;
          // Beside it with a player's width of room, never overlapping, inside the screen.
          const beside = x >= platform.x + platform.width + PLAYER_WIDTH - 0.001 || x + width + PLAYER_WIDTH <= platform.x + 0.001;
          expect(beside).toBe(true);
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(WORLD_WIDTH - PLATFORM_WIDTH);
        }
      }
      expect(total).toBeGreaterThan(20);
    });

    it('brings the special platforms of each zone', () => {
      const kinds = (zone: number) => {
        const state = createGame(20 + zone);
        state.platforms = [];
        const fromY = state.startY - zone * 10000;
        fillRange(state, fromY, fromY - 9000);
        return new Set<string>(state.platforms.map((p) => (p.width === SHORT_PLATFORM_WIDTH ? 'short' : p.kind)));
      };
      expect(kinds(0)).toEqual(new Set(['normal', 'moving', 'breaking', 'cloud']));
      expect(kinds(1).has('cloud')).toBe(false); // "Bitte warten" clouds only in the hotline
      expect(kinds(1).has('vanishing')).toBe(true);
      expect(kinds(1).has('crumbling')).toBe(false);
      expect(['crumbling', 'vertical', 'calendar'].every((k) => kinds(2).has(k))).toBe(true);
      expect(kinds(1).has('calendar') || kinds(3).has('calendar')).toBe(false); // meetings only in Projektmanagement
      expect(kinds(3).has('short')).toBe(true);
      expect(kinds(3).has('spiked')).toBe(false);
      expect(['branch', 'merge'].every((k) => kinds(3).has(k))).toBe(true);
      expect([0, 1, 2, 4].some((zone) => kinds(zone).has('branch') || kinds(zone).has('merge'))).toBe(false); // the git graph only in Development
      expect(['raid', 'trampoline', 'spiked'].every((k) => kinds(4).has(k))).toBe(true); // Operations: its server room, and spikes
      expect([0, 1, 2, 3, 5].some((zone) => kinds(zone).has('raid') || kinds(zone).has('trampoline'))).toBe(false); // only in Operations
      expect([0, 1, 2, 3].some((zone) => kinds(zone).has('spiked'))).toBe(false); // no spikes before Operations
    });
  });

  describe('spikes', () => {
    function onSpikes() {
      const state = emptyGame();
      const platform = state.platforms[0];
      platform.kind = 'spiked';
      state.player.standingOn = null;
      state.player.y = platform.y - PLAYER_HEIGHT - 10;
      state.player.vy = 200;
      return { state, platform };
    }

    it('landing on spikes costs a heart and bounces off', () => {
      const { state } = onSpikes();
      run(state, createInput(), 0.1);
      expect(state.lives).toBe(MAX_LIVES - 1);
      expect(state.player.vy).toBeLessThan(0);
      expect(state.player.standingOn).toBeNull();
      expect(state.invulnerable).toBeGreaterThan(1.5);
    });

    it('costs nothing while invulnerable', () => {
      const { state } = onSpikes();
      state.invulnerable = 1;
      run(state, createInput(), 0.1);
      expect(state.lives).toBe(MAX_LIVES);
      expect(state.player.vy).toBeLessThan(0);
    });

    it('is harmless from below', () => {
      const { state, platform } = onSpikes();
      state.player.y = platform.y + 30;
      state.player.vy = -JUMP_VELOCITY;
      run(state, createInput(), 0.15);
      expect(state.player.y).toBeLessThan(platform.y);
      expect(state.lives).toBe(MAX_LIVES);
    });

    it('with the last heart, spikes end the run', () => {
      const { state } = onSpikes();
      state.lives = 1;
      run(state, createInput(), 3);
      expect(state.player.hit).toBe(true);
      expect(state.over).toBe(true);
    });

    it('never makes the chain need a spike and never sits right above or below its neighbours', () => {
      let total = 0;
      for (let zone = 4; zone <= 8; zone++) {
        const state = createGame(40 + zone);
        state.platforms = [];
        const fromY = state.startY - zone * 10000;
        fillRange(state, fromY, fromY - 9900);
        expectClimbable(state.platforms, fromY, fromY - 9900, `zone ${zone + 1}`);
        const chain = state.platforms.filter(supports).sort((a, b) => a.baseY - b.baseY);
        const spikes = state.platforms.filter((p) => p.kind === 'spiked');
        total += spikes.length;
        for (const spike of spikes) {
          // Neighbours: every platform of the steps right above and right below (a one-time
          // platform and its alternative form one step).
          const aboveY = chain.filter((p) => p.baseY < spike.y).at(-1)!.baseY;
          const belowY = chain.find((p) => p.baseY > spike.y)!.baseY;
          for (const neighbour of chain.filter((p) => p.baseY === aboveY || p.baseY === belowY)) {
            expect(neighbour.vx).toBe(0);
            expect(neighbour.kind).not.toBe('vertical');
            expect(spikeOverlaps(spike.x, neighbour)).toBe(false);
          }
        }
      }
      expect(total).toBeGreaterThan(3);
    });

    it('does not appear in the parachute area', () => {
      const state = createGame(9);
      state.player.y = state.startY - 60000; // in operations
      state.maxHeight = 60000;
      state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
      state.platforms = [];
      state.chainTopY = state.cameraY - VIEW_HEIGHT; // nothing more above
      const y = state.cameraY + 100;
      state.platforms.push({ id: 500, x: 0, y, baseY: y, width: 68, kind: 'normal', vx: 0, dx: 0, belt: 0, spring: false, broken: false, fallVelocity: 0, crumble: -1, phase: 0, omega: 0 });
      state.player.y = state.cameraY + VIEW_HEIGHT + 1;
      update(state, createInput(), DT);
      expect(state.parachute).toBe(true);
      expect(state.platforms.filter((p) => p.kind === 'spiked')).toHaveLength(0);
    });
  });

  describe('imps', () => {
    /** A monster high on the screen, far from the player. */
    function withMonster(kind: MonsterKind) {
      const state = emptyGame();
      const monster = newMonster(state, kind, 100, state.cameraY + 100);
      state.monsters.push(monster);
      return { state, monster };
    }

    it('flyers cross the screen and turn at the edges', () => {
      const { state, monster } = withMonster('flyer');
      monster.vx = 110;
      let turned = false;
      for (let i = 0; i < 400; i++) {
        update(state, createInput(), DT);
        expect(monster.x).toBeGreaterThanOrEqual(0);
        expect(monster.x).toBeLessThanOrEqual(WORLD_WIDTH - MONSTER_WIDTH);
        turned ||= monster.vx < 0;
      }
      expect(turned).toBe(true);
    });

    it('chasers slowly follow the player and need two shots', () => {
      const { state, monster } = withMonster('chaser');
      const distance = () => Math.hypot(monster.x - state.player.x, monster.y - state.player.y);
      const before = distance();
      run(state, createInput(), 1);
      expect(distance()).toBeLessThan(before - 40);
      expect(distance()).toBeGreaterThan(before - 80);

      monster.x = state.player.x;
      monster.y = state.player.y - 250;
      const input = createInput();
      input.fire = true;
      update(state, input, DT);
      run(state, createInput(), 0.25);
      expect(state.monsters).toContain(monster);
      expect(monster.hp).toBe(1);
      monster.x = state.player.x;
      monster.y = state.player.y - 250;
      input.fire = true;
      update(state, input, DT);
      run(state, createInput(), 0.25);
      expect(state.monsters).not.toContain(monster);
      expect(state.score).toBe(MONSTER_TYPES.chaser.bonus);
    });

    it('flashes after a hit it survives, so the player knows it takes another shot', () => {
      const { state, monster } = withMonster('chaser');
      expect(monster.flash).toBe(0);
      monster.x = state.player.x;
      monster.y = state.player.y - 120;
      const input = createInput();
      input.fire = true;
      update(state, input, DT);
      // The bullet needs a few frames to reach the monster.
      for (let i = 0; i < 10 && monster.hp === MONSTER_TYPES.chaser.hp; i++) {
        update(state, createInput(), DT);
      }
      expect(monster.hp).toBe(1);
      expect(monster.flash).toBeGreaterThan(MONSTER_HIT_FLASH - 2 * DT);
      run(state, createInput(), MONSTER_HIT_FLASH + DT);
      expect(monster.flash).toBe(0);
      expect(monster.hp).toBe(1); // stays damaged until the next shot
    });

    it('shooters throw exceptions while on screen; a hit costs a heart', () => {
      const { state, monster } = withMonster('shooter');
      monster.x = monster.baseX = state.player.x - 5;
      monster.reload = 0.1;
      const events: string[] = [];
      for (let t = 0; t < 2; t += DT) {
        update(state, createInput(), DT);
        events.push(...state.events.map((e) => (e.type === 'hurt' ? `hurt:${e.cause}` : e.type)));
        state.events = [];
      }
      expect(events).toContain('enemyShot');
      expect(events).toContain('hurt:exception');
      expect(state.lives).toBe(MAX_LIVES - 1);
      expect(ENEMY_BULLET_SPEED).toBeGreaterThan(0);
    });

    it('shooters stay quiet above the screen', () => {
      const { state, monster } = withMonster('shooter');
      monster.y = monster.baseY = state.cameraY - 300;
      run(state, createInput(), SHOOT_INTERVAL * 2);
      expect(state.enemyBullets).toHaveLength(0);
    });

    it('exceptions do nothing while invulnerable', () => {
      const state = emptyGame();
      state.invulnerable = 1;
      state.enemyBullets.push({ id: 900, x: state.player.x + 15, y: state.player.y });
      update(state, createInput(), DT);
      expect(state.lives).toBe(MAX_LIVES);
    });

    it('gives the bonus of the behaviour', () => {
      for (const kind of ['wobbler', 'flyer', 'chaser', 'shooter'] as const) {
        const { state, monster } = withMonster(kind);
        // Jumping on top always kills, whatever the hit points.
        state.player.standingOn = null;
        state.player.y = state.cameraY + 100;
        state.player.vy = 300;
        monster.x = monster.baseX = state.player.x - 5;
        monster.y = monster.baseY = state.player.y + PLAYER_HEIGHT + 20;
        for (let i = 0; i < 30 && state.monsters.includes(monster); i++) {
          update(state, createInput(), DT);
        }
        expect(state.monsters, kind).not.toContain(monster);
        expect(state.killPoints, kind).toBe(MONSTER_TYPES[kind].bonus);
      }
    });

    it('brings the behaviours of each zone with the zone look', () => {
      const seenWith = (zone: number, seed: number) => {
        const state = createGame(seed);
        state.monsters = [];
        const all = new Map<number, Monster>();
        for (let i = 0; i < 4000 && all.size < 40; i++) {
          state.player.standingOn = null;
          state.player.hit = false;
          state.invulnerable = 10;
          state.player.y = state.startY - zone * 10000 - 500 - i * 2;
          state.player.vy = -JUMP_VELOCITY; // rising: no stomping on the monsters
          state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
          state.chainTopY = Math.min(state.chainTopY, state.cameraY + VIEW_HEIGHT);
          update(state, createInput(), DT);
          state.monsters.forEach((m) => all.set(m.id, m));
        }
        return [...all.values()];
      };
      // One run meets only 4 to 7 monsters, so one kind can be missing by chance: three runs per zone.
      const seen = (zone: number) => [60, 70, 80].flatMap((seed) => seenWith(zone, seed + zone));
      const zone3 = seen(2);
      expect(new Set(zone3.map((m) => m.kind))).toEqual(new Set(['flyer', 'chaser']));
      expect(zone3.every((m) => m.skin.endsWith('@2'))).toBe(true);
      const zone4 = seen(3);
      expect(new Set(zone4.map((m) => m.kind))).toEqual(new Set(['chaser', 'shooter']));
    });
  });

  describe('cheat mode', () => {
    /** A playing game with only the start platform, cheat mode on. */
    function cheating() {
      const state = emptyGame();
      toggleCheat(state);
      return state;
    }

    it('switches on and off and marks the round as cheated', () => {
      const state = emptyGame();
      expect(state.cheat).toBe(false);
      expect(state.cheated).toBe(false);
      toggleCheat(state);
      expect(state.cheat).toBe(true);
      expect(state.cheated).toBe(true);
      toggleCheat(state);
      expect(state.cheat).toBe(false);
      expect(state.cheated).toBe(true); // stays: the score of this round is not saved
      expect(state.events).toEqual([
        { type: 'cheat', on: true },
        { type: 'cheat', on: false },
      ]);
    });

    it('cannot be switched on during the intro or after death', () => {
      const intro = createGame(1, { intro: true });
      toggleCheat(intro);
      expect(intro.cheat).toBe(false);
      const dead = emptyGame();
      dead.player.hit = true;
      toggleCheat(dead);
      expect(dead.cheat).toBe(false);
    });

    it('flies up with the up key or Space, down with the down key, no gravity', () => {
      const state = cheating();
      const input = createInput();
      /** Exactly `frames` steps, so the distances are exact. */
      const flown = (frames: number) => {
        const y = state.player.y;
        for (let i = 0; i < frames; i++) {
          update(state, input, DT);
        }
        return y - state.player.y;
      };
      expect(flown(30)).toBe(0); // hovering
      input.up = true;
      expect(flown(60)).toBeCloseTo(CHEAT_FLY_SPEED); // 1 s
      input.up = false;
      input.jump = true;
      expect(flown(30)).toBeCloseTo(CHEAT_FLY_SPEED / 2);
      expect(state.maxHeight).toBeGreaterThan(CHEAT_FLY_SPEED); // counts as climbing
      input.jump = false;
      input.down = true;
      expect(flown(12)).toBeCloseTo(-CHEAT_FLY_SPEED / 5);
    });

    it('cannot fall off the screen: the bottom edge is the floor', () => {
      const state = cheating();
      const input = createInput();
      input.down = true;
      run(state, input, 3);
      expect(state.player.y + PLAYER_HEIGHT).toBeLessThanOrEqual(state.cameraY + VIEW_HEIGHT + 0.001);
      expect(state.lives).toBe(MAX_LIVES);
      expect(state.parachute).toBe(false);
      expect(state.over).toBe(false);
    });

    it('passes through monsters and exceptions without losing a heart', () => {
      const state = cheating();
      const { x, y } = state.player;
      state.monsters.push(newMonster(state, 'wobbler', x - 5, y));
      state.enemyBullets.push({ id: 999, x: x + 10, y: y + 10 });
      run(state, createInput(), 0.5);
      expect(state.lives).toBe(MAX_LIVES);
      expect(state.monsters).toHaveLength(1);
      expect(state.player.hit).toBe(false);
    });

    it('switched off, the player falls again', () => {
      const state = cheating();
      const input = createInput();
      input.up = true;
      run(state, input, 0.3);
      toggleCheat(state);
      run(state, createInput(), 0.3);
      expect(state.player.vy).toBeGreaterThan(0);
    });

    function fly(state: GameState, direction: 'up' | 'down', seconds: number) {
      const input = createInput();
      input[direction] = true;
      run(state, input, seconds);
    }

    it('flies back down to the start, where everything is as it was left', () => {
      const state = createGame(3);
      toggleCheat(state);
      const onStartScreen = () =>
        state.platforms
          .filter((p) => p.y >= 0 && p.y < VIEW_HEIGHT)
          .map((p) => p.id)
          .sort((a, b) => a - b);
      const start = onStartScreen();
      fly(state, 'up', 4);
      expect(state.platforms.filter((p) => start.includes(p.id))).toHaveLength(0); // left behind
      fly(state, 'down', 6);
      expect(state.cameraY).toBe(0); // the start, not lower
      expect(state.player.y).toBe(VIEW_HEIGHT - PLAYER_HEIGHT); // the bottom edge is the floor
      expect(onStartScreen()).toEqual(start);
    });

    it('flying down and up again loses nothing and doubles nothing', () => {
      const state = createGame(4);
      toggleCheat(state);
      fly(state, 'up', 5);
      const everything = () =>
        [...state.platforms, ...state.leftBehind.platforms, ...state.monsters, ...state.leftBehind.monsters, ...state.powerUps, ...state.leftBehind.powerUps]
          .map((thing) => thing.id)
          .sort((a, b) => a - b);
      const before = everything();
      expect(state.monsters.length + state.leftBehind.monsters.length).toBeGreaterThan(0);
      fly(state, 'down', 3);
      fly(state, 'up', 2.9); // not as high as before, so nothing new is generated
      expect(everything()).toEqual(before);
    });

    it('a fall replaces what was left behind where the way back up is built', () => {
      const state = createGame(5);
      toggleCheat(state);
      fly(state, 'up', 3);
      toggleCheat(state);
      state.player.y = state.cameraY + VIEW_HEIGHT + 1; // just fell off
      state.player.vy = 500;
      update(state, createInput(), DT);
      expect(state.parachute).toBe(true);
      const rescue = state.platforms.find((p) => p.kind === 'rescue')!;
      expect(state.leftBehind.platforms.length).toBeGreaterThan(0);
      expect(state.leftBehind.platforms.every((p) => p.y > rescue.y)).toBe(true);
    });

    describe('keys 1 to 8: straight to a zone', () => {
      /** The platform at the player's feet. */
      const startOf = (state: GameState) => state.platforms.find((p) => p.y === state.player.y + PLAYER_HEIGHT);

      it('jumps up to the start of the zone; the zones passed are finished without the pause, silently', () => {
        const state = createGame(6);
        toggleCheat(state);
        state.events = [];
        jumpToZone(state, 3);
        expect(state.events).toEqual([{ type: 'zoneEnter', zone: 3 }]); // banner, fanfare, music
        expect(state.phase).toBe('playing');
        expect(state.zone).toBe(3);
        expect(heightOf(state)).toBe(30000);
        expect(state.maxHeight).toBe(30000);
        const start = startOf(state)!;
        expect(start.kind).toBe('normal');
        expect(start.y - state.cameraY).toBe(VIEW_HEIGHT - 60); // near the bottom edge, as after a zone change
        expect(state.player.standingOn).toBeNull(); // hovering: the cheat mode is still on
        // Passed, not collected: everything final and missed.
        expect([state.stars.final, state.tickets.final, state.milestones.final]).toEqual([true, true, true]);
        expect(state.stars.missed).toBe(STAR_COUNT);
        expect([state.tickets.open, state.tickets.escalated]).toEqual([TICKET_COUNT, PRIO_COUNT]);
        expect(state.milestones.missed).toBe(MILESTONE_COUNT);
        run(state, createInput(), 0.5);
        expect(state.phase).toBe('playing'); // no zone change afterwards
      });

      it('the way up is the map of the seed, as when climbing', () => {
        const jumped = createGame(9);
        toggleCheat(jumped);
        jumpToZone(jumped, 3);
        const climbed = createGame(9);
        for (let i = 0; i < 3000 && !(climbed.zone === 3 && climbed.phase === 'playing'); i++) {
          const input = createInput();
          if (climbed.phase === 'zoneChange') {
            input.skip = true;
          } else {
            Object.assign(climbed.player, { standingOn: null, hit: false, y: climbed.cameraY + VIEW_HEIGHT * 0.3, vy: -JUMP_VELOCITY });
            climbed.invulnerable = 10;
          }
          update(climbed, input, DT);
        }
        expect(climbed.zone).toBe(3);
        const y = startOf(jumped)!.y;
        // Chain platforms (unlike start platforms not at whole pixels) one screen around the start of the zone.
        const chain = (state: GameState) =>
          [...state.platforms, ...state.leftBehind.platforms]
            .filter((p) => !Number.isInteger(p.baseY) && Math.abs(p.baseY - y) < VIEW_HEIGHT)
            .map((p) => `${p.kind} ${p.baseY}`)
            .sort();
        expect(chain(jumped).length).toBeGreaterThan(5);
        expect(chain(jumped)).toEqual(chain(climbed));
      });

      it('jumps back down: everything there as it was left, the zone and the height from there', () => {
        const state = createGame(8);
        toggleCheat(state);
        jumpToZone(state, 1);
        const start = startOf(state)!;
        const onScreen = () =>
          state.platforms
            .filter((p) => p.y > state.cameraY && p.y < state.cameraY + VIEW_HEIGHT)
            .map((p) => p.id)
            .sort((a, b) => a - b);
        const there = onScreen();
        jumpToZone(state, 4);
        expect(state.zone).toBe(4);
        expect(state.platforms.includes(start)).toBe(false); // left behind
        jumpToZone(state, 1);
        expect(state.zone).toBe(1);
        expect(heightOf(state)).toBe(10000);
        expect(state.maxHeight).toBe(10000); // the highest point starts here again
        expect(onScreen()).toEqual(there);
        expect(state.platforms.filter((p) => p.y === start.y)).toEqual([start]); // not doubled
        run(state, createInput(), 0.5);
        expect(state.phase).toBe('playing'); // the zones above do not change the zone again
        expect(state.zone).toBe(1);

        // Flying up from here, the next boundary is a zone change as usual.
        const up = createInput();
        up.up = true;
        for (let i = 0; i < 1000 && state.phase === 'playing'; i++) {
          update(state, up, DT);
        }
        expect(state.zoneChange?.zone).toBe(2);
      });

      it('from the zone to its own start, and down to the start of the round', () => {
        const state = createGame(10);
        toggleCheat(state);
        const fly = createInput();
        fly.up = true;
        run(state, fly, 2);
        jumpToZone(state, 0);
        expect(heightOf(state)).toBe(0);
        expect(state.cameraY).toBe(0);
        expect(startOf(state)!.id).toBe(1); // the start platform of the round
      });

      it('the team mate comes along', () => {
        const state = createGame(6);
        toggleCheat(state);
        state.buddy = { time: BUDDY_DURATION, x: 100, y: state.player.y, vx: 0, vy: 0, facing: 1, standingOn: null, stood: 0, aim: null, goal: { kind: 'player', id: 0 }, fireCooldown: 0, shootPose: 0, meeting: 0, jetpack: 0 };
        jumpToZone(state, 2);
        expect(state.buddy.standingOn).toBe(startOf(state)!.id);
        expect(state.buddy.y).toBe(state.player.y);
      });

      it('does nothing without the cheat mode, during the pause of a zone change or for a zone that does not exist', () => {
        const state = createGame(6);
        const y = state.player.y;
        jumpToZone(state, 2);
        expect(state.player.y).toBe(y);
        toggleCheat(state);
        jumpToZone(state, 9);
        jumpToZone(state, -1);
        expect(state.player.y).toBe(y);
        state.phase = 'zoneChange';
        jumpToZone(state, 2);
        expect(state.player.y).toBe(y);
        expect(state.zone).toBe(0);
      });
    });
  });

  describe('jetpack', () => {
    function withJetpack() {
      const state = emptyGame();
      const p = state.player;
      state.powerUps.push({ id: 900, kind: 'jetpack', x: p.x, y: p.y });
      return state;
    }

    it('flies straight up for 3 s and ends with a normal jump', () => {
      const state = withJetpack();
      const startY = state.player.y;
      update(state, createInput(), DT);
      expect(state.jetpack).toBeGreaterThan(0);
      const events: string[] = [];
      let t = DT;
      while (state.jetpack > 0 && t < 5) {
        update(state, createInput(), DT);
        events.push(...state.events.map((e) => e.type));
        state.events = [];
        t += DT;
      }
      expect(t).toBeCloseTo(JETPACK_DURATION, 1);
      expect(state.jetpack).toBe(0);
      expect(state.player.vy).toBe(-JUMP_VELOCITY);
      expect(state.invulnerable).toBeGreaterThan(0.9);
      expect(startY - state.player.y).toBeCloseTo(JETPACK_SPEED * JETPACK_DURATION, -2);
      expect(events.filter((e) => e === 'jetpackSputter')).toHaveLength(1);
      expect(events.at(-1)).toBe('jetpackEnd');
    });

    it('is steerable, but no shooting and no platforms', () => {
      const state = withJetpack();
      update(state, createInput(), DT);
      const input = createInput();
      input.right = true;
      input.fire = true;
      const x = state.player.x;
      update(state, input, DT);
      run(state, input, 0.3);
      expect(state.bullets).toHaveLength(0);
      expect(state.player.x).not.toBe(x);
      expect(state.player.standingOn).toBeNull();
    });

    it('flies through monsters and exceptions without losing a heart', () => {
      const state = withJetpack();
      update(state, createInput(), DT);
      const p = state.player;
      for (let i = 0; i < 5; i++) {
        state.monsters.push({ ...newMonster(state, 'wobbler', p.x, p.y - 150 - i * 200), phase: -Math.PI / 2 });
        state.enemyBullets.push({ id: 950 + i, x: p.x + 15, y: p.y - 100 - i * 200 });
      }
      run(state, createInput(), 1.5);
      expect(state.lives).toBe(MAX_LIVES);
      expect(state.kills).toBe(0);
    });

    it('appears from 300 m on, at least 500 m apart', () => {
      const state = createGame(77);
      state.platforms = [];
      state.powerUps = [];
      fillRange(state, state.startY, state.startY - 400000);
      const jetpacks = state.powerUps.filter((p) => p.kind === 'jetpack').map((p) => state.startY - p.y).sort((a, b) => a - b);
      expect(jetpacks.length).toBeGreaterThan(2);
      expect(jetpacks[0]).toBeGreaterThanOrEqual(3000);
      for (let i = 1; i < jetpacks.length; i++) {
        expect(jetpacks[i] - jetpacks[i - 1]).toBeGreaterThanOrEqual(5000 - 100);
      }
    });

    it('never appears in the parachute area', () => {
      const state = createGame(78);
      state.platforms = [];
      state.powerUps = [];
      state.parachute = true;
      fillRange(state, state.startY - 5000, state.startY - 400000);
      expect(state.powerUps.filter((p) => p.kind === 'jetpack')).toHaveLength(0);
    });

    it('leaves a climbable chain behind after the flight', () => {
      const state = createGame(79);
      state.powerUps.push({ id: 900, kind: 'jetpack', x: state.player.x, y: state.player.y });
      run(state, createInput(), JETPACK_DURATION + 0.05);
      const visible = state.platforms.filter((p) => p.y > state.cameraY - VIEW_HEIGHT && p.y < state.cameraY + VIEW_HEIGHT);
      expectClimbable(visible, Math.max(...visible.filter(supports).map(lowestPoint)), state.cameraY - VIEW_HEIGHT + MAX_GAP, 'after the jetpack');
    });
  });

  describe('hotline', () => {
    /** The player stands on a "Bitte warten" cloud at the start of its carrying time. */
    function onCloud() {
      const state = emptyGame();
      const cloud = state.platforms[0];
      cloud.kind = 'cloud';
      cloud.phase = -state.time;
      cloud.y = cloud.baseY = 200; // high up: falling through it does not fall off the screen at once
      state.player.y = cloud.y - PLAYER_HEIGHT;
      return { state, cloud };
    }

    function dropOnto(state: GameState, cloud: Platform) {
      state.player.standingOn = null;
      state.player.x = cloud.x;
      state.player.y = cloud.y - PLAYER_HEIGHT - 10;
      state.player.vy = 200;
    }

    it('a "Bitte warten" cloud carries, freezes for 2 s and then carries again', () => {
      const { state, cloud } = onCloud();
      run(state, createInput(), CLOUD_CARRY - 0.1);
      expect(state.player.standingOn).toBe(cloud.id);
      run(state, createInput(), 0.2); // frozen: the player falls through
      expect(state.player.standingOn).toBeNull();
      expect(state.player.y).toBeGreaterThan(cloud.y - PLAYER_HEIGHT);

      dropOnto(state, cloud); // still frozen: no support
      run(state, createInput(), 0.2);
      expect(state.player.standingOn).toBeNull();
      expect(state.player.y).toBeGreaterThan(cloud.y);

      state.time += CLOUD_FROZEN - 0.2; // 0.1 s after the frozen time: it carries again
      dropOnto(state, cloud);
      run(state, createInput(), 0.2);
      expect(state.player.standingOn).toBe(cloud.id);
    });

    it('clouds are part of the chain: from 50 m on, never two in a row, the chain stays climbable', () => {
      const { cloud } = onCloud();
      expect(supports(cloud)).toBe(true);
      let clouds = 0;
      for (const seed of [1, 2, 3, 4, 5]) {
        const state = createGame(seed);
        state.platforms = [];
        fillRange(state, state.startY, state.startY - 10000);
        expectClimbable(state.platforms, state.startY, state.startY - 10000, `seed ${seed}`);
        // Decoys do not carry: what carries in the hotline is its chain, one platform per step, lowest first.
        const chain = state.platforms.filter(supports).sort((a, b) => b.y - a.y);
        chain.forEach((platform, i) => {
          if (platform.kind === 'cloud') {
            clouds++;
            expect(state.startY - platform.y).toBeGreaterThan(500);
            expect(chain[i - 1].kind, `seed ${seed}`).not.toBe('cloud');
          }
        });
      }
      expect(clouds).toBeGreaterThan(50);
    });

    it('waiting below a frozen cloud gets the player up: it carries again', () => {
      const { state, cloud } = onCloud();
      state.time = CLOUD_CARRY + 0.1 - cloud.phase; // frozen
      const below = { ...cloud, id: 901, kind: 'normal' as const, y: cloud.y + 100, baseY: cloud.y + 100, phase: 0 };
      state.platforms.push(below);
      state.player.y = below.y - PLAYER_HEIGHT;
      state.player.standingOn = below.id;
      const jump = createInput();
      jump.jump = true;
      run(state, jump, 0.4); // first jump: passes the frozen cloud and comes back down
      run(state, createInput(), 2);
      expect(state.player.standingOn).toBe(below.id);
      run(state, jump, 0.45); // the cloud carries again: up and land on it
      run(state, createInput(), 0.6);
      expect(state.player.standingOn).toBe(cloud.id);
    });

    it('the hotline has its 15 stars, only there, not near its boundaries, at least 20 m apart', () => {
      for (const seed of [31, 32, 33]) {
        const state = blankWorld(seed);
        fillRange(state, state.startY, state.startY - 30000);
        const stars = state.powerUps.filter((p) => p.kind === 'star').map((p) => state.startY - p.y).sort((a, b) => a - b);
        expect(stars, `seed ${seed}`).toHaveLength(STAR_COUNT);
        expect(stars[0]).toBeGreaterThan(ZONE_EDGE);
        expect(stars.at(-1)).toBeLessThan(10000 - ZONE_EDGE);
        for (let i = 1; i < stars.length; i++) {
          expect(stars[i] - stars[i - 1]).toBeGreaterThanOrEqual(200);
        }
      }
    });

    it('collecting a star: +50 and a satisfied customer', () => {
      const state = emptyGame();
      const p = state.player;
      state.powerUps.push({ id: 900, kind: 'star', x: p.x, y: p.y });
      update(state, createInput(), DT);
      expect(state.bonus).toBe(STAR_BONUS);
      expect(state.score).toBe(STAR_BONUS);
      expect(state.stars).toEqual({ collected: 1, missed: 0, final: false });
      expect(state.events.some((e) => e.type === 'star')).toBe(true);
    });

    it('a star that leaves the screen is missed; one that comes back in cheat mode is not (yet)', () => {
      const state = emptyGame();
      state.cameraY = -1000;
      state.player.standingOn = null;
      state.player.y = state.cameraY + 300;
      state.powerUps.push({ id: 900, kind: 'star', x: 100, y: state.cameraY + VIEW_HEIGHT + 150 });
      update(state, createInput(), DT);
      expect(state.stars.missed).toBe(1);
      expect(state.powerUps).toHaveLength(0);

      toggleCheat(state);
      const down = createInput();
      down.down = true;
      run(state, down, 0.5);
      expect(state.powerUps.map((p) => p.id)).toEqual([900]);
      expect(state.stars.missed).toBe(0);
    });

    it('rates when the hotline is done: 5 stars per collected, 1 per missed star, on average', () => {
      expect(satisfaction({ collected: 0, missed: 0, final: false })).toBeNull();
      expect(satisfaction({ collected: 0, missed: 2, final: false })).toBe(1);
      expect(satisfaction({ collected: 3, missed: 1, final: false })).toBe(4);
      expect(satisfaction({ collected: 24, missed: 1, final: false })).toBeCloseTo(4.84);

      const state = emptyGame();
      state.stars = { collected: 3, missed: 0, final: false };
      state.player.standingOn = null;
      state.player.y = state.startY - 9900; // 990 m: still in the hotline
      state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
      state.player.vy = -JUMP_VELOCITY;
      // A star left behind just below: uncollected when the hotline is done, so missed.
      state.powerUps.push({ id: 900, kind: 'star', x: 0, y: state.player.y + 200 });
      update(state, createInput(), DT);
      expect(state.stars.final).toBe(false);

      const events = collect(state, createInput(), 0.2); // crosses 1000 m: the zone change starts
      expect(state.stars).toEqual({ collected: 3, missed: 1, final: true });
      expect(events).toContainEqual({ type: 'satisfaction', rating: 4 });
      expect(state.zoneChange?.summary).toEqual({ kind: 'satisfaction', rating: 4, stars: { collected: 3, total: STAR_COUNT } });
      expect(starReport(state.stars)).toEqual({ collected: 3, total: STAR_COUNT });
      expect(collect(state, createInput(), 10).some((e) => e.type === 'satisfaction')).toBe(false);
    });

    it('after the rating no star counts any more and no new one appears', () => {
      const state = emptyGame();
      state.stars = { collected: 3, missed: 1, final: true };
      const p = state.player;
      state.powerUps.push({ id: 900, kind: 'star', x: p.x, y: p.y });
      update(state, createInput(), DT);
      expect(state.bonus).toBe(STAR_BONUS); // the points still count
      expect(state.stars).toEqual({ collected: 3, missed: 1, final: true });

      state.powerUps = [];
      fillRange(state, state.startY, state.startY - 9000); // e.g. the way back up after a fall
      expect(state.powerUps.some((power) => power.kind === 'star')).toBe(false);
    });
  });

  describe('professional service', () => {
    /** The player high up in Professional Service, in the air, nothing else in the world. */
    function inService() {
      const state = emptyGame();
      state.zone = 1;
      state.stars.final = true;
      state.player.standingOn = null;
      state.player.y = state.startY - 15000; // 1500 m
      state.maxHeight = 15000;
      state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
      return state;
    }

    it('it has its 25 tickets and 5 priority tickets, only there, not near its boundaries, at least 10 m and 30 m apart', () => {
      for (const seed of [41, 42, 43]) {
        const state = createGame(seed);
        state.platforms = [];
        state.powerUps = [];
        fillRange(state, state.startY, state.startY - 30000);
        const heights = (kind: string) =>
          state.powerUps
            .filter((p) => p.kind === kind)
            .map((p) => state.startY - p.y)
            .sort((a, b) => a - b);
        for (const [kind, distance, count] of [
          ['ticket', 100, TICKET_COUNT],
          ['prio', 300, PRIO_COUNT],
        ] as const) {
          const found = heights(kind);
          expect(found, `${kind}, seed ${seed}`).toHaveLength(count);
          expect(found[0]).toBeGreaterThan(10000 + ZONE_EDGE);
          expect(found.at(-1)).toBeLessThan(20000 - ZONE_EDGE);
          for (let i = 1; i < found.length; i++) {
            expect(found[i] - found[i - 1]).toBeGreaterThanOrEqual(distance);
          }
        }
      }
    });

    it('collecting a ticket: +50 and a fixed fault; a priority ticket: +150', () => {
      const state = inService();
      const p = state.player;
      state.powerUps.push({ id: 900, kind: 'ticket', x: p.x, y: p.y });
      update(state, createInput(), DT);
      expect(state.bonus).toBe(TICKET_BONUS);
      expect(state.tickets).toEqual({ fixed: 1, open: 0, escalated: 0, final: false });
      expect(state.events).toContainEqual(expect.objectContaining({ type: 'ticket', points: TICKET_BONUS }));

      state.powerUps.push({ id: 901, kind: 'prio', x: p.x, y: p.y });
      state.events = [];
      update(state, createInput(), DT);
      expect(state.bonus).toBe(TICKET_BONUS + PRIO_BONUS);
      expect(state.tickets).toEqual({ fixed: 2, open: 0, escalated: 0, final: false });
      expect(state.events).toContainEqual(expect.objectContaining({ type: 'prio', points: PRIO_BONUS }));
    });

    it('a ticket that leaves the screen stays open; a priority ticket escalates and costs points', () => {
      const state = inService();
      const below = state.cameraY + VIEW_HEIGHT + 150;
      state.powerUps.push({ id: 900, kind: 'ticket', x: 100, y: below }, { id: 901, kind: 'prio', x: 200, y: below });
      const score = Math.floor(state.maxHeight / 10);
      update(state, createInput(), DT);
      expect(state.tickets).toEqual({ fixed: 0, open: 1, escalated: 1, final: false });
      expect(state.bonus).toBe(-PRIO_PENALTY);
      expect(state.score).toBe(score - PRIO_PENALTY);
      expect(state.events.filter((e) => e.type === 'escalation')).toEqual([{ type: 'escalation', points: -PRIO_PENALTY }]);
      expect(state.powerUps).toHaveLength(0);
    });

    it('the score never goes below 0', () => {
      const state = emptyGame();
      state.player.standingOn = null;
      state.player.y = 300; // about 20 m: 20 points
      state.powerUps.push({ id: 900, kind: 'prio', x: 100, y: state.cameraY + VIEW_HEIGHT + 150 });
      update(state, createInput(), DT);
      expect(state.maxHeight).toBeGreaterThan(0);
      expect(state.bonus).toBe(-PRIO_PENALTY);
      expect(state.score).toBe(0);
    });

    it('cheat mode brings an escalated priority ticket back: not escalated (yet), the points come back', () => {
      const state = inService();
      state.powerUps.push({ id: 900, kind: 'prio', x: 100, y: state.cameraY + VIEW_HEIGHT + 150 });
      update(state, createInput(), DT);
      expect(state.tickets.escalated).toBe(1);
      toggleCheat(state);
      const down = createInput();
      down.down = true;
      run(state, down, 0.5);
      expect(state.powerUps.map((p) => p.id)).toEqual([900]);
      expect(state.tickets.escalated).toBe(0);
      expect(state.bonus).toBe(0);
    });

    it('reports when Professional Service is done: what is left stays open or escalates, then it is final', () => {
      expect(ticketReport({ fixed: 0, open: 0, escalated: 0 })).toBeNull();
      expect(ticketReport({ fixed: 3, open: 1, escalated: 0 })).toEqual({ fixed: 3, open: 1, escalated: 0 });

      const state = inService();
      state.tickets = { fixed: 40, open: 5, escalated: 1, final: false };
      state.player.y = state.startY - 19900; // 1990 m
      state.maxHeight = 19900;
      state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
      state.player.vy = -JUMP_VELOCITY;
      // Left behind just below, uncollected when the zone is done.
      state.powerUps.push({ id: 900, kind: 'ticket', x: 0, y: state.player.y + 200 }, { id: 901, kind: 'prio', x: 300, y: state.player.y + 250 });
      const bonus = state.bonus;
      const events = collect(state, createInput(), 0.2); // crosses 2000 m
      const report = { fixed: 40, open: 6, escalated: 2 };
      expect(state.tickets).toEqual({ ...report, final: true });
      expect(state.bonus).toBe(bonus - PRIO_PENALTY);
      expect(events).toContainEqual({ type: 'ticketReport', report });
      expect(state.zoneChange?.summary).toEqual({ kind: 'tickets', report });

      // Final: no ticket counts any more, no new one appears.
      collect(state, createInput(), 10);
      state.powerUps.push({ id: 902, kind: 'ticket', x: state.player.x, y: state.player.y });
      update(state, createInput(), DT);
      expect(state.tickets).toEqual({ ...report, final: true });
      state.powerUps = [];
      fillRange(state, state.startY - 10000, state.startY - 20000);
      expect(state.powerUps.some((p) => p.kind === 'ticket' || p.kind === 'prio')).toBe(false);
    });

    it('the hotline shows its rating at the first zone change, Professional Service its report at the second, Projektmanagement its milestones at the third', () => {
      const state = createGame(5);
      const summaries: unknown[] = [];
      for (let i = 0; i < 4000 && summaries.length < 3; i++) {
        if (state.phase === 'zoneChange') {
          if (state.zoneChange!.time === 0) {
            summaries.push(state.zoneChange!.summary?.kind);
          }
          const input = createInput();
          input.skip = true;
          update(state, input, DT);
        } else {
          state.player.standingOn = null;
          state.invulnerable = 10;
          state.player.y = state.cameraY + VIEW_HEIGHT * 0.3;
          state.player.vy = -JUMP_VELOCITY;
          update(state, createInput(), DT);
        }
      }
      expect(summaries).toEqual(['satisfaction', 'tickets', 'milestones']);
    });
  });

  describe('projektmanagement', () => {
    /** The player stands high up in Projektmanagement (2500 m), on the only platform of the world. */
    function inProject() {
      const state = emptyGame();
      state.zone = 2;
      state.stars.final = true;
      state.tickets.final = true;
      const platform = state.platforms[0];
      platform.y = platform.baseY = state.startY + PLAYER_HEIGHT - 25000;
      state.player.y = platform.y - PLAYER_HEIGHT;
      state.maxHeight = 25000;
      state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
      return state;
    }

    /** A platform of the test world, `y` its top. */
    function addPlatform(state: GameState, x: number, y: number, kind: Platform['kind'] = 'normal', width = PLATFORM_WIDTH): Platform {
      const platform: Platform = { ...state.platforms[0], id: state.nextId++, x, y, baseY: y, kind, width, vx: 0, dx: 0, belt: 0, spring: false };
      state.platforms.push(platform);
      return platform;
    }

    /** Projektmanagement with the player in the middle of a wide platform, and a team mate standing on it at `x`. */
    function withBuddy(x = 40, time = BUDDY_DURATION) {
      const state = inProject();
      const floor = state.platforms[0];
      Object.assign(floor, { x: 20, width: WORLD_WIDTH - 40 });
      state.player.x = (WORLD_WIDTH - PLAYER_WIDTH) / 2;
      state.player.standingOn = floor.id;
      const buddy: Buddy = { time, x, y: state.player.y, vx: 0, vy: 0, facing: 1, standingOn: floor.id, stood: 0, aim: null, goal: { kind: 'player', id: 0 }, fireCooldown: 0, shootPose: 0, meeting: 0, jetpack: 0 };
      state.buddy = buddy;
      return { state, floor, buddy };
    }

    /** Runs the round; fails as soon as the team mate is under the score overlay or off the screen. */
    function play(state: GameState, input: Input, seconds: number): GameState['events'] {
      const events: GameState['events'] = [];
      for (let t = 0; t < seconds; t += DT) {
        update(state, input, DT);
        events.push(...state.events);
        state.events = [];
        if (state.buddy) {
          expect(state.buddy.y).toBeGreaterThanOrEqual(state.cameraY + HUD_COVER + BUDDY_HEADROOM - 1e-6);
          expect(state.buddy.y).toBeLessThanOrEqual(state.cameraY + VIEW_HEIGHT);
        }
      }
      return events;
    }

    it('reaching a milestone: +100, counted, and it says which one', () => {
      const state = inProject();
      const p = state.player;
      state.powerUps.push({ id: 900, kind: 'milestone', x: p.x, y: p.y, milestone: 3 });
      update(state, createInput(), DT);
      expect(state.bonus).toBe(MILESTONE_BONUS);
      expect(state.milestones).toEqual({ reached: 1, missed: 0, final: false });
      expect(state.events).toContainEqual({ type: 'milestone', x: p.x + 12, y: p.y, points: MILESTONE_BONUS, number: 3 });
    });

    it('a milestone that leaves the screen is missed; one that comes back in cheat mode is not (yet)', () => {
      const state = inProject();
      state.powerUps.push({ id: 900, kind: 'milestone', x: 100, y: state.cameraY + VIEW_HEIGHT + 150, milestone: 1 });
      update(state, createInput(), DT);
      expect(state.milestones.missed).toBe(1);
      expect(state.powerUps).toHaveLength(0);
      toggleCheat(state);
      const down = createInput();
      down.down = true;
      run(state, down, 0.5);
      expect(state.powerUps.map((p) => p.id)).toEqual([900]);
      expect(state.milestones.missed).toBe(0);
    });

    it('reports when Projektmanagement is done: what is left is missed, then it is final', () => {
      expect(milestoneReport({ reached: 0, missed: 0, final: false })).toBeNull();
      expect(milestoneReport({ reached: 7, missed: 3, final: true })).toEqual({ reached: 7, total: MILESTONE_COUNT });

      const state = inProject();
      state.milestones = { reached: 8, missed: 1, final: false };
      state.player.y = state.startY - 29900; // 2990 m
      state.maxHeight = 29900;
      state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
      state.player.standingOn = null;
      state.player.vy = -JUMP_VELOCITY;
      // Left behind just below, not reached when the zone is done.
      state.powerUps.push({ id: 900, kind: 'milestone', x: 0, y: state.player.y + 200, milestone: 10 });
      const events = collect(state, createInput(), 0.2); // crosses 3000 m
      const report = { reached: 8, total: MILESTONE_COUNT };
      expect(state.milestones).toEqual({ reached: 8, missed: 2, final: true });
      expect(events).toContainEqual({ type: 'milestoneReport', report });
      expect(state.zoneChange?.summary).toEqual({ kind: 'milestones', report });

      // Final: a milestone still gives points, but counts no more.
      collect(state, createInput(), 10);
      state.powerUps.push({ id: 901, kind: 'milestone', x: state.player.x, y: state.player.y, milestone: 10 });
      update(state, createInput(), DT);
      expect(state.milestones).toEqual({ reached: 8, missed: 2, final: true });
      expect(zoneResults(state)).toEqual({ satisfaction: null, stars: null, tickets: null, milestones: report, commits: null, cables: null, deals: null, roadmap: null, figures: null });
    });

    it('the team mate joins for 30 s where the resource was, drops down and lands; a second one fills it up again', () => {
      const state = inProject();
      const p = state.player;
      state.powerUps.push({ id: 900, kind: 'buddy', x: p.x, y: p.y });
      const events = collect(state, createInput(), DT);
      expect(state.buddy?.time).toBeCloseTo(BUDDY_DURATION, 1);
      expect(events).toContainEqual({ type: 'buddy', x: p.x + 12, y: p.y });
      collect(state, createInput(), 1);
      expect(state.buddy?.standingOn).toBe(state.platforms[0].id); // the player's platform
      expect(state.buddy?.y).toBe(p.y);
      state.buddy!.time = 2;
      state.powerUps.push({ id: 901, kind: 'buddy', x: p.x, y: p.y });
      update(state, createInput(), DT);
      expect(state.buddy?.time).toBeCloseTo(BUDDY_DURATION, 1);
    });

    it('with nothing to do it joins the player: beside them, looking the same way', () => {
      const { state, buddy } = withBuddy(30);
      state.player.facing = -1;
      play(state, createInput(), 2);
      expect(Math.abs(buddy.x - state.player.x)).toBeCloseTo(BUDDY_SIDE, 0);
      expect(buddy.y).toBe(state.player.y);
      expect(buddy.facing).toBe(-1);
    });

    it('jumps from platform to platform like a player, up to the player', () => {
      const { state, floor, buddy } = withBuddy();
      const low = addPlatform(state, 20, floor.y + 300);
      addPlatform(state, 200, floor.y + 150);
      Object.assign(buddy, { x: 30, y: low.y - PLAYER_HEIGHT, standingOn: low.id });
      const events = play(state, createInput(), 4);
      expect(buddy.standingOn).toBe(floor.id);
      expect(Math.abs(buddy.x - state.player.x)).toBeCloseTo(BUDDY_SIDE, 0);
      expect(events.some((e) => e.type === 'buddyReturn')).toBe(false); // it made every jump
      expect(events.some((e) => e.type === 'jump')).toBe(false); // its jumps are quiet
    });

    it('waits a moment on a platform before it jumps on', () => {
      const { state, floor, buddy } = withBuddy();
      const low = addPlatform(state, 20, floor.y + 150);
      Object.assign(buddy, { x: 30, y: low.y - PLAYER_HEIGHT, standingOn: low.id });
      run(state, createInput(), BUDDY_REACTION - 2 * DT);
      expect(buddy.standingOn).toBe(low.id);
      run(state, createInput(), 4 * DT);
      expect(buddy.standingOn).toBeNull();
      expect(buddy.vy).toBeLessThan(0);
    });

    it('collects what is on screen, also on another platform; it counts for the player', () => {
      const { state, floor, buddy } = withBuddy(30);
      const shelf = addPlatform(state, 280, floor.y - 80);
      state.powerUps.push({ id: 901, kind: 'milestone', x: shelf.x + 22, y: shelf.y - 48, milestone: 4 });
      const x = state.player.x;
      const events = play(state, createInput(), 4);
      expect(events).toContainEqual({ type: 'milestone', x: shelf.x + 34, y: shelf.y - 48, points: MILESTONE_BONUS, number: 4 });
      expect(state.milestones.reached).toBe(1);
      expect(state.powerUps).toEqual([]);
      expect(state.player.x).toBe(x); // the player did not move
      expect(buddy.goal.kind).toBe('player'); // then back to the player
    });

    it('hops for a power-up right above it and lands back on its platform', () => {
      const { state, floor, buddy } = withBuddy(60);
      state.powerUps.push({ id: 901, kind: 'points', x: 66, y: floor.y - 120 });
      const events = play(state, createInput(), 2);
      expect(events.some((e) => e.type === 'points')).toBe(true);
      expect(buddy.standingOn).toBe(floor.id);
    });

    it('never goes up under the score overlay, its name tag neither: its jumps stay below it', () => {
      const { state, floor, buddy } = withBuddy(30);
      // A power-up just below the overlay, on a platform high up the screen, over a platform in between.
      const step = addPlatform(state, 40, state.cameraY + 250);
      const top = addPlatform(state, 60, state.cameraY + 200);
      state.powerUps.push({ id: 901, kind: 'points', x: top.x + 22, y: top.y - 48 });
      expect(top.y - 48).toBeGreaterThanOrEqual(state.cameraY + HUD_COVER);
      Object.assign(buddy, { x: floor.x + 10 });
      const events = play(state, createInput(), 5); // fails at once if it gets under the overlay
      expect(events.some((e) => e.type === 'points')).toBe(true);
      expect(buddy.y).toBeGreaterThanOrEqual(state.cameraY + HUD_COVER + BUDDY_HEADROOM);
      expect(step.broken).toBe(false);
    });

    it('fallen off the screen, it jumps back up from below: endless parachutes', () => {
      const { state, floor, buddy } = withBuddy();
      Object.assign(buddy, { x: 200, y: state.cameraY + VIEW_HEIGHT + 5, standingOn: null, vy: 400 });
      const events = collect(state, createInput(), DT);
      expect(events).toContainEqual({ type: 'buddyReturn', x: expect.any(Number) });
      expect(buddy.y).toBeLessThanOrEqual(state.cameraY + VIEW_HEIGHT);
      expect(buddy.vy).toBeLessThan(0);
      play(state, createInput(), 2);
      expect(buddy.standingOn).toBe(floor.id); // back with the player
      expect(state.lives).toBe(MAX_LIVES); // costs nothing
    });

    it('drops out from under the score overlay when the camera comes down (the player on the parachute)', () => {
      const { state, buddy } = withBuddy();
      // The camera came down 40 px: the platform the team mate stands on is now under the overlay.
      const shelf = addPlatform(state, 20, state.cameraY + HUD_COVER + BUDDY_HEADROOM + PLAYER_HEIGHT - 40);
      Object.assign(buddy, { x: 30, y: shelf.y - PLAYER_HEIGHT, standingOn: shelf.id });
      play(state, createInput(), DT);
      expect(buddy.standingOn).toBeNull();
      expect(buddy.y).toBe(state.cameraY + HUD_COVER + BUDDY_HEADROOM);
    });

    it('keeps up when the player races up: always on screen, never under the overlay, back from below as often as needed', () => {
      const state = createGame(77);
      state.zone = 2;
      state.player.y = state.startY - 22000;
      state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
      state.buddy = { time: BUDDY_DURATION, x: 100, y: state.player.y, vx: 0, vy: 0, facing: 1, standingOn: null, stood: 0, aim: null, goal: { kind: 'player', id: 0 }, fireCooldown: 0, shootPose: 0, meeting: 0, jetpack: 0 };
      let returns = 0;
      for (let i = 0; i < 600 && state.phase === 'playing'; i++) {
        state.invulnerable = 10;
        state.player.standingOn = null;
        state.player.y = state.cameraY + VIEW_HEIGHT * 0.3;
        state.player.vy = -JUMP_VELOCITY;
        update(state, createInput(), DT);
        returns += state.events.filter((e) => e.type === 'buddyReturn').length;
        state.events = [];
        expect(state.buddy!.y).toBeGreaterThanOrEqual(state.cameraY + HUD_COVER + BUDDY_HEADROOM - 1e-6);
        expect(state.buddy!.y).toBeLessThanOrEqual(state.cameraY + VIEW_HEIGHT);
      }
      expect(returns).toBeGreaterThan(0);
    });

    it('shoots the imps on screen: goes below one and fires straight up; the kill counts for the player', () => {
      const { state, floor, buddy } = withBuddy(30);
      const imp = newMonster(state, 'wobbler', 260, floor.y - 200); // high up, but out from under the overlay
      state.monsters.push(imp);
      const events = play(state, createInput(), 3);
      const shots = events.filter((e) => e.type === 'buddyShoot').length;
      expect(shots).toBeGreaterThan(0);
      expect(events).toContainEqual(expect.objectContaining({ type: 'kill', by: 'shot', points: MONSTER_TYPES.wobbler.bonus }));
      expect(state.monsters).toEqual([]);
      expect(state.kills).toBe(1);
      expect(events.some((e) => e.type === 'shoot')).toBe(false); // the player did not shoot
      expect(buddy.goal.kind).toBe('player');
    });

    it('shoots no faster than every BUDDY_FIRE_COOLDOWN', () => {
      const { state, floor, buddy } = withBuddy(150);
      const imp = newMonster(state, 'wobbler', buddy.x + (PLAYER_WIDTH - MONSTER_WIDTH) / 2, floor.y - 200);
      imp.hp = 3;
      state.monsters.push(imp);
      const times: number[] = [];
      for (let t = 0; t < 1.5 && state.monsters.length > 0; t += DT) {
        update(state, createInput(), DT);
        if (state.events.some((e) => e.type === 'buddyShoot')) {
          times.push(state.time);
        }
        state.events = [];
      }
      expect(times.length).toBeGreaterThanOrEqual(3);
      expect(times[1] - times[0]).toBeGreaterThanOrEqual(BUDDY_FIRE_COOLDOWN - 1e-9);
      expect(times[2] - times[1]).toBeGreaterThanOrEqual(BUDDY_FIRE_COOLDOWN - 1e-9);
    });

    it('jumps on an imp it comes down on', () => {
      const { state, floor, buddy } = withBuddy();
      const imp = newMonster(state, 'wobbler', 300, floor.y - 70);
      imp.phase = -2 * state.time; // in the middle of its wobble: it hardly moves now
      state.monsters.push(imp);
      Object.assign(buddy, { x: imp.baseX + 5, y: imp.y - PLAYER_HEIGHT - 4, standingOn: null, vy: 300 });
      const events = collect(state, createInput(), 0.1);
      expect(events).toContainEqual(expect.objectContaining({ type: 'kill', by: 'stomp' }));
      expect(buddy.vy).toBeLessThan(0);
    });

    /** The team mate in the air, a little above `platform`, about to come down on it. */
    function dropOn(buddy: Buddy, platform: Platform, above = 40) {
      Object.assign(buddy, { x: platform.x + 10, y: platform.y - PLAYER_HEIGHT - above, standingOn: null, vy: 0, vx: 0, aim: null });
    }

    it('sets platforms off as the player does: brown breaks under it, crumbling crumbles, spikes and springs throw it up', () => {
      const { state, floor, buddy } = withBuddy();
      const brown = addPlatform(state, 160, floor.y - 120, 'breaking');
      dropOn(buddy, brown);
      let events = play(state, createInput(), 1);
      expect(brown.broken).toBe(true);
      expect(events).toContainEqual({ type: 'break' });
      expect(buddy.standingOn).toBe(floor.id); // fell through

      const crumbling = addPlatform(state, 60, floor.y - 100, 'crumbling');
      dropOn(buddy, crumbling, 20);
      play(state, createInput(), 0.25);
      expect(crumbling.crumble).toBeGreaterThan(0);
      expect(crumbling.crumble).toBeLessThan(CRUMBLE_DELAY);

      // Below the floor: room up to the score overlay.
      const lives = state.lives;
      const spikes = addPlatform(state, 260, floor.y + 150, 'spiked');
      dropOn(buddy, spikes, 20);
      events = play(state, createInput(), 0.2);
      expect(buddy.vy).toBeLessThan(-JUMP_VELOCITY / 2);
      expect(state.lives).toBe(lives); // spikes do not hurt it
      expect(events.some((e) => e.type === 'hurt')).toBe(false);

      const spring = addPlatform(state, 160, floor.y + 150);
      spring.spring = true;
      dropOn(buddy, spring, 20);
      events = play(state, createInput(), 0.2); // up to the score overlay at most (`play` checks)
      expect(events).toContainEqual({ type: 'spring' });
      expect(buddy.vy).toBeLessThan(-JUMP_VELOCITY);
    });

    it('with the toolbox it repairs a brown platform it lands on, as the player', () => {
      const { state, floor, buddy } = withBuddy();
      state.toolbox = 5;
      const brown = addPlatform(state, 160, floor.y - 120, 'breaking');
      dropOn(buddy, brown);
      const events = play(state, createInput(), 0.3);
      expect(brown.kind).toBe('repaired');
      expect(brown.broken).toBe(false);
      expect(events).toContainEqual(expect.objectContaining({ type: 'repair', points: REPAIR_BONUS }));
    });

    it('a vanishing platform is gone when it jumps off', () => {
      const { state, floor, buddy } = withBuddy();
      const pink = addPlatform(state, 40, floor.y - 60, 'vanishing');
      Object.assign(buddy, { x: 50, y: pink.y - PLAYER_HEIGHT, standingOn: pink.id });
      const events = play(state, createInput(), 1.5); // back to the player on the floor
      expect(state.platforms).not.toContain(pink);
      expect(events).toContainEqual({ type: 'vanish' });
      expect(buddy.standingOn).toBe(floor.id);
    });

    it('a calendar holds it in a meeting: it sits still for 3 s, then goes on; the player has none', () => {
      const { state, floor, buddy } = withBuddy();
      const calendar = addPlatform(state, 40, floor.y - 100, 'calendar');
      dropOn(buddy, calendar, 20);
      let events = play(state, createInput(), 0.3);
      expect(buddy.standingOn).toBe(calendar.id);
      expect(buddy.meeting).toBeGreaterThan(MEETING_DURATION - 0.3);
      expect(events).toContainEqual({ type: 'buddyMeeting' });
      expect(state.meeting).toBe(0);
      const x = buddy.x;
      events = play(state, createInput(), MEETING_DURATION - 0.4);
      expect(buddy.standingOn).toBe(calendar.id);
      expect(buddy.x).toBe(x);
      expect(events.some((e) => e.type === 'buddyShoot' || e.type === 'meeting')).toBe(false);
      play(state, createInput(), 1.5); // over: back to the player, high up under the overlay it walks off the edge
      expect(buddy.meeting).toBe(0);
      expect(buddy.standingOn).toBe(floor.id);
    });

    it('jumps only for platforms it can stand on: not for brown ones, spikes or springs', () => {
      const { state, floor, buddy } = withBuddy(40);
      // The player high up on the right: the way there is a brown, a spiked and a spring platform, and a normal one further off.
      Object.assign(state.player, { x: 300, y: floor.y - 100 - PLAYER_HEIGHT });
      const shelf = addPlatform(state, 290, floor.y - 100);
      state.player.standingOn = shelf.id;
      const traps = [addPlatform(state, 90, floor.y - 90, 'breaking'), addPlatform(state, 150, floor.y - 90, 'spiked'), addPlatform(state, 210, floor.y - 90)];
      traps[2].spring = true;
      update(state, createInput(), BUDDY_REACTION + DT);
      update(state, createInput(), DT);
      expect(buddy.aim === null || !traps.some((p) => p.id === buddy.aim)).toBe(true);
      play(state, createInput(), 2);
      expect(traps[0].broken).toBe(false);
      expect(buddy.standingOn).toBe(shelf.id);
    });

    it('a jetpack lifts both: the player collects it, the team mate flies up beside, below the score overlay', () => {
      const { state, buddy } = withBuddy();
      const p = state.player;
      state.powerUps.push({ id: 901, kind: 'jetpack', x: p.x, y: p.y });
      const y = buddy.y;
      play(state, createInput(), 0.5);
      expect(state.jetpack).toBeGreaterThan(0);
      expect(Math.abs(buddy.jetpack - state.jetpack)).toBeLessThanOrEqual(DT + 1e-9);
      expect(buddy.standingOn).toBeNull();
      expect(buddy.y).toBeLessThan(y - 300);
      play(state, createInput(), JETPACK_DURATION - 0.4);
      expect(buddy.jetpack).toBe(0);
      expect(buddy.vy).toBeLessThan(0); // a jump at the end, as the player
      expect(state.jetpack).toBe(0);
    });

    it('a jetpack the team mate collects gives the player one too', () => {
      const { state, buddy } = withBuddy(40);
      state.powerUps.push({ id: 901, kind: 'jetpack', x: buddy.x + 8, y: buddy.y });
      const events = play(state, createInput(), DT);
      expect(state.powerUps).toHaveLength(0);
      expect(state.jetpack).toBe(JETPACK_DURATION);
      expect(buddy.jetpack).toBe(JETPACK_DURATION);
      expect(events).toContainEqual({ type: 'jetpackStart' });
    });

    it('leaves the power-ups alone that are still under the score overlay or that the jetpack pulls in', () => {
      const { state, buddy } = withBuddy();
      const covered: PowerUp = { id: 901, kind: 'milestone', x: 100, y: state.cameraY + HUD_COVER - 1, milestone: 1 };
      const pulled: PowerUp = { id: 902, kind: 'milestone', x: 300, y: state.player.y - 100, milestone: 2, pulled: true };
      state.powerUps.push(covered, pulled);
      update(state, createInput(), DT);
      expect(buddy.goal).toEqual({ kind: 'player', id: 0 });
    });

    it('leaves when its time is up', () => {
      const { state } = withBuddy(40, 0.5);
      const events = collect(state, createInput(), 0.6);
      expect(state.buddy).toBeNull();
      expect(events.filter((e) => e.type === 'buddyEnd')).toHaveLength(1);
    });

    it('comes along to the start of the next zone: on the start platform beside the player', () => {
      const { state, buddy } = withBuddy();
      state.player.standingOn = null;
      state.player.y = state.startY - 29995;
      state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
      state.player.vy = -JUMP_VELOCITY;
      buddy.y = state.player.y + 300;
      buddy.standingOn = null;
      const skip = createInput();
      run(state, createInput(), 0.6);
      skip.skip = true;
      run(state, skip, DT);
      expect(state.player.standingOn).not.toBeNull(); // at the start of Development
      expect(buddy.standingOn).toBe(state.player.standingOn);
      expect(buddy.y).toBe(state.player.y);
      expect(Math.abs(buddy.x - state.player.x)).toBeLessThanOrEqual(BUDDY_SIDE);
    });

    describe('calendar', () => {
      /** The player falls onto a calendar from just above, with jump and right held. */
      function ontoCalendar() {
        const state = emptyGame();
        const platform = state.platforms[0];
        platform.kind = 'calendar';
        state.player.standingOn = null;
        state.player.y = platform.y - PLAYER_HEIGHT - 10;
        state.player.vy = 200;
        const input = createInput();
        input.jump = true;
        input.right = true;
        return { state, platform, input };
      }

      it('landing on it is a meeting: 3 s without jumping or walking, then the player jumps on', () => {
        const { state, platform, input } = ontoCalendar();
        const events = collect(state, input, 0.1);
        expect(events).toContainEqual({ type: 'meeting' });
        expect(events.some((e) => e.type === 'jump')).toBe(false);
        expect(state.meeting).toBeGreaterThan(MEETING_DURATION - 0.1);
        const x = state.player.x;
        const sitting = collect(state, input, MEETING_DURATION - 0.3);
        expect(state.player.standingOn).toBe(platform.id);
        expect(state.player.x).toBe(x);
        expect(sitting.some((e) => e.type === 'jump' || e.type === 'meetingEnd')).toBe(false);
        const after = collect(state, input, 0.4);
        expect(after.map((e) => e.type).filter((t) => t === 'meetingEnd' || t === 'jump')).toEqual(['meetingEnd', 'jump']);
        expect(state.meeting).toBe(0);
      });

      it('every landing is another meeting', () => {
        const { state, input } = ontoCalendar();
        input.right = false;
        const events = collect(state, input, MEETING_DURATION + 1.5); // sits, jumps, comes down on it again
        expect(events.filter((e) => e.type === 'meeting')).toHaveLength(2);
      });

      it('a hit by an imp ends the meeting at once', () => {
        const { state, input } = ontoCalendar();
        collect(state, input, 0.1);
        state.monsters.push(newMonster(state, 'wobbler', state.player.x - 5, state.player.y));
        const events = collect(state, createInput(), DT);
        expect(state.lives).toBe(MAX_LIVES - 1);
        expect(state.meeting).toBe(0);
        expect(events).toContainEqual({ type: 'meetingEnd' });
      });

      it('appears only in Projektmanagement, as part of the climbable chain', () => {
        let count = 0;
        for (const seed of [81, 82, 83]) {
          const state = createGame(seed);
          state.platforms = [];
          fillRange(state, state.startY, state.startY - 40000);
          expectClimbable(state.platforms, state.startY, state.startY - 40000, `seed ${seed}`);
          const calendars = state.platforms.filter((p) => p.kind === 'calendar').map((p) => state.startY - p.y);
          // The step below decides, so one may stand a gap above the zone's top.
          expect(calendars.every((height) => height > 20000 && height < 30000 + MAX_GAP)).toBe(true);
          count += calendars.length;
        }
        expect(count).toBeGreaterThan(10);
      });
    });
  });

  describe('conveyor belt', () => {
    /** The player stands in the middle of a conveyor belt running at `belt` px/s, high up. */
    function onBelt(belt: number) {
      const state = emptyGame();
      const platform = state.platforms[0];
      platform.kind = 'conveyor';
      platform.belt = belt;
      platform.width = CONVEYOR_WIDTH;
      platform.x = (WORLD_WIDTH - CONVEYOR_WIDTH) / 2;
      state.player.x = platform.x + (CONVEYOR_WIDTH - PLAYER_WIDTH) / 2;
      platform.y = platform.baseY = 300;
      state.player.y = platform.y - PLAYER_HEIGHT;
      return { state, platform };
    }

    it('carries a standing player in its direction, until the player comes off its end', () => {
      for (const direction of [1, -1]) {
        const { state, platform } = onBelt(direction * CONVEYOR_SPEED);
        const x = state.player.x;
        run(state, createInput(), 0.25);
        expect(state.player.standingOn).toBe(platform.id);
        expect((state.player.x - x) * direction).toBeCloseTo(CONVEYOR_SPEED * 0.25, -1);
        run(state, createInput(), 1);
        expect(state.player.standingOn, `direction ${direction}`).toBeNull(); // carried off the end
        expect(state.player.y).toBeGreaterThan(platform.y);
      }
    });

    it('can be walked against', () => {
      const { state, platform } = onBelt(CONVEYOR_SPEED);
      const left = createInput();
      left.left = true;
      const x = state.player.x;
      run(state, left, 0.1);
      expect(state.player.x).toBeLessThan(x);
      expect(state.player.standingOn).toBe(platform.id);
    });

    it('appears only in Professional Service, in both directions, as part of the climbable chain', () => {
      const belts: number[] = [];
      for (const seed of [61, 62, 63]) {
        const state = createGame(seed);
        state.platforms = [];
        fillRange(state, state.startY, state.startY - 30000);
        expectClimbable(state.platforms, state.startY, state.startY - 30000, `seed ${seed}`);
        for (const platform of state.platforms.filter((p) => p.kind === 'conveyor')) {
          const height = state.startY - platform.y;
          expect(height).toBeGreaterThan(10000);
          expect(height).toBeLessThan(20000);
          expect(Math.abs(platform.belt)).toBe(CONVEYOR_SPEED);
          expect(platform.width).toBe(CONVEYOR_WIDTH);
          belts.push(platform.belt);
        }
        expect(state.platforms.filter((p) => p.kind !== 'conveyor').every((p) => p.belt === 0)).toBe(true);
      }
      expect(belts.length).toBeGreaterThan(15);
      expect(belts.some((b) => b > 0) && belts.some((b) => b < 0)).toBe(true);
    });
  });

  describe('toolbox', () => {
    /** The player falls onto a new breaking platform at height y from just above. */
    function fallOntoBreaking(state: GameState, id: number, y: number) {
      const decoy = { ...state.platforms[0], id, kind: 'breaking' as const, y, baseY: y };
      state.platforms.push(decoy);
      state.player.standingOn = null;
      state.player.x = decoy.x;
      state.player.y = decoy.y - PLAYER_HEIGHT - 10;
      state.player.vy = 200;
      return decoy;
    }

    it('lasts 20 s: a breaking platform landed on is repaired for good, +25, and carries', () => {
      const state = emptyGame();
      const p = state.player;
      state.powerUps.push({ id: 900, kind: 'toolbox', x: p.x, y: p.y });
      const events = collect(state, createInput(), DT);
      expect(state.toolbox).toBeCloseTo(TOOLBOX_DURATION, 1);
      expect(events).toContainEqual({ type: 'toolbox' });

      const decoy = fallOntoBreaking(state, 950, 300);
      const repaired = collect(state, createInput(), 0.2);
      expect(decoy.kind).toBe('repaired');
      expect(decoy.broken).toBe(false);
      expect(state.player.standingOn).toBe(decoy.id);
      expect(state.bonus).toBe(REPAIR_BONUS);
      expect(repaired.filter((e) => e.type === 'repair')).toHaveLength(1);
      expect(repaired.some((e) => e.type === 'break')).toBe(false);

      // Runs out after 20 s; the repaired platform stays repaired, a new breaking one breaks again.
      const end = collect(state, createInput(), TOOLBOX_DURATION);
      expect(state.toolbox).toBe(0);
      expect(end.filter((e) => e.type === 'toolboxEnd')).toHaveLength(1);
      expect(decoy.kind).toBe('repaired');
      expect(state.player.standingOn).toBe(decoy.id);
      const next = fallOntoBreaking(state, 951, 200);
      run(state, createInput(), 0.2);
      expect(next.broken).toBe(true);
    });

    it('a second toolbox fills it up again', () => {
      const state = emptyGame();
      state.toolbox = 2;
      const p = state.player;
      state.powerUps.push({ id: 900, kind: 'toolbox', x: p.x, y: p.y });
      update(state, createInput(), DT);
      expect(state.toolbox).toBeCloseTo(TOOLBOX_DURATION, 1);
    });

  });

  describe('development', () => {
    /** The player stands in Development (3500 m), on the only platform of the world; the zones below are done. */
    function inDevelopment() {
      const state = emptyGame();
      state.zone = 3;
      state.stars.final = true;
      state.tickets.final = true;
      state.milestones.final = true;
      const platform = state.platforms[0];
      platform.y = platform.baseY = state.startY + PLAYER_HEIGHT - 35000;
      state.player.y = platform.y - PLAYER_HEIGHT;
      state.maxHeight = 35000;
      state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
      return state;
    }

    /** A platform of the test world, `y` its top. */
    function addPlatform(state: GameState, x: number, y: number, kind: Platform['kind'] = 'normal', width = PLATFORM_WIDTH): Platform {
      const platform: Platform = { ...state.platforms[0], id: state.nextId++, x, y, baseY: y, kind, width, vx: 0, dx: 0, belt: 0, spring: false };
      state.platforms.push(platform);
      return platform;
    }

    /** A branch curve from (fromX, y) to toX, BRANCH_RISE higher, at the start of its cycle when the clock is at 0. */
    function addBranch(state: GameState, fromX: number, toX: number, y: number): Platform {
      const branch = addPlatform(state, fromX, y, 'branch');
      branch.branch = { fromX, toX, rise: BRANCH_RISE, color: 'red' };
      branch.phase = -state.time;
      return branch;
    }

    /** A merge platform at height y with its middle at `centre`, its halves just met when the clock is at 0. */
    function addMerge(state: GameState, centre: number, y: number): [Platform, Platform] {
      const left = addPlatform(state, centre - MERGE_HALF, y, 'merge', MERGE_HALF);
      const right = addPlatform(state, centre, y, 'merge', MERGE_HALF);
      left.merge = { centre, side: -1, partner: right.id, color: 'green', paid: false };
      right.merge = { centre, side: 1, partner: left.id, color: 'green', paid: false };
      left.phase = right.phase = -state.time;
      return [left, right];
    }

    /** Runs the round until its clock shows `time` (one last short step lands on it exactly). */
    function runUntil(state: GameState, input: Input, time: number) {
      while (time - state.time > DT) {
        update(state, input, DT);
        input.interrupt = false;
      }
      update(state, input, time - state.time);
    }

    /** The start of Development, as reached by climbing (the cheat mode's way), the player standing on its start platform. */
    function atDevelopmentStart(seed: number) {
      const state = createGame(seed);
      toggleCheat(state);
      jumpToZone(state, 3);
      toggleCheat(state);
      run(state, createInput(), 0.5);
      state.events = [];
      return state;
    }

    describe('branch curve', () => {
      it('waits at its lower node, runs along an S curve to the upper one, waits and runs back', () => {
        const state = inDevelopment();
        const y = state.platforms[0].y - 120;
        const branch = addBranch(state, 50, 200, y);
        const at = (time: number) => {
          runUntil(state, createInput(), time);
          return { x: branch.x, y: branch.y };
        };
        expect(at(BRANCH_HOLD - 0.1)).toEqual({ x: 50, y });
        // A quarter of the way: a quarter of the rise, but less of the shift (slow at the start).
        const quarter = at(BRANCH_HOLD + BRANCH_TRAVEL / 4);
        expect(quarter.y).toBeCloseTo(y - BRANCH_RISE / 4);
        expect(quarter.x).toBeCloseTo(50 + 150 * 0.15625);
        const half = at(BRANCH_HOLD + BRANCH_TRAVEL / 2);
        expect(half.x).toBeCloseTo(125);
        expect(half.y).toBeCloseTo(y - BRANCH_RISE / 2);
        expect(at(BRANCH_HOLD + BRANCH_TRAVEL + 0.5)).toEqual({ x: 200, y: y - BRANCH_RISE });
        expect(at(2 * (BRANCH_HOLD + BRANCH_TRAVEL) + 0.1)).toEqual({ x: 50, y });
      });

      it('carries the player along its curve', () => {
        const state = inDevelopment();
        const y = state.platforms[0].y - 120;
        const branch = addBranch(state, 50, 200, y);
        Object.assign(state.player, { x: 64, y: y - PLAYER_HEIGHT, standingOn: branch.id });
        runUntil(state, createInput(), BRANCH_HOLD + BRANCH_TRAVEL + 0.2);
        expect(state.player.standingOn).toBe(branch.id);
        expect(state.player.x).toBeCloseTo(214, 0);
        expect(state.player.y).toBeCloseTo(y - BRANCH_RISE - PLAYER_HEIGHT);
      });

      it('lies inside the screen, the next step measured from its lower node, and comes in about 6 % of the steps', () => {
        let branches = 0;
        let steps = 0;
        for (let seed = 1; seed <= 20; seed++) {
          const state = blankWorld(seed);
          const fromY = state.startY - 30000 - ZONE_EDGE;
          fillRange(state, fromY, fromY - 9000);
          const chain = state.platforms.filter((p) => supports(p) && p.kind !== 'merge');
          steps += chain.length + state.platforms.filter((p) => p.merge?.side === -1).length;
          for (const branch of state.platforms.filter((p) => p.kind === 'branch')) {
            branches++;
            const { fromX, toX, rise } = branch.branch!;
            expect(Math.abs(toX - fromX)).toBeGreaterThanOrEqual(100);
            expect(Math.abs(toX - fromX)).toBeLessThanOrEqual(160);
            expect(Math.min(fromX, toX)).toBeGreaterThanOrEqual(0);
            expect(Math.max(fromX, toX)).toBeLessThanOrEqual(WORLD_WIDTH - PLATFORM_WIDTH);
            expect(rise).toBe(BRANCH_RISE);
            expect(lowestPoint(branch)).toBe(branch.baseY);
          }
        }
        expect(branches / steps).toBeGreaterThan(0.04);
        expect(branches / steps).toBeLessThan(0.09);
      });
    });

    describe('merge platform', () => {
      it('its halves run apart until MERGE_SPREAD is free between them, and back together', () => {
        const state = inDevelopment();
        const [left, right] = addMerge(state, 200, state.platforms[0].y - 100);
        const gap = () => right.x - (left.x + left.width);
        runUntil(state, createInput(), MERGE_HOLD - 0.1);
        expect([left.x, right.x]).toEqual([200 - MERGE_HALF, 200]);
        runUntil(state, createInput(), MERGE_HOLD + MERGE_MOVE + 0.1);
        expect(gap()).toBeCloseTo(MERGE_SPREAD);
        expect(left.x + left.width / 2 + (right.x + right.width / 2)).toBeCloseTo(400); // around the middle
        runUntil(state, createInput(), MERGE_HOLD + 2 * MERGE_MOVE + 0.6 + 0.05);
        expect(gap()).toBeCloseTo(0);
      });

      it('standing on a half when they meet: +25, once per merge platform', () => {
        const state = inDevelopment();
        const y = state.platforms[0].y - 100;
        const [left] = addMerge(state, 200, y);
        Object.assign(state.player, { x: 150, y: y - PLAYER_HEIGHT, standingOn: left.id });
        const cycle = MERGE_HOLD + 2 * MERGE_MOVE + 0.6;
        const events: GameState['events'] = [];
        while (state.time < cycle + 0.1) {
          update(state, createInput(), DT);
          events.push(...state.events);
          state.events = [];
        }
        expect(state.player.standingOn).toBe(left.id); // carried apart and back
        expect(events.filter((e) => e.type === 'merged')).toEqual([{ type: 'merged', x: 200, y, points: MERGE_BONUS }]);
        expect(state.bonus).toBe(MERGE_BONUS);
        run(state, createInput(), cycle);
        expect(state.bonus).toBe(MERGE_BONUS);
      });

      it('no bonus for whoever is not on it when the halves meet', () => {
        const state = inDevelopment();
        addMerge(state, 200, state.platforms[0].y - 100);
        run(state, createInput(), 5);
        expect(state.bonus).toBe(0);
      });
    });

    it('predicts where a platform will be, as it moves: back and forth, up and down, along a branch, apart and together', () => {
      const state = inDevelopment();
      const floorY = state.platforms[0].y;
      const moving = addPlatform(state, 300, floorY - 100, 'moving');
      moving.vx = 150;
      const vertical = addPlatform(state, 20, floorY - 200, 'vertical');
      Object.assign(vertical, { phase: 1, omega: 3 });
      const branch = addBranch(state, 60, 180, floorY - 300);
      const [, right] = addMerge(state, 250, floorY - 400);
      const ahead = 1.7;
      const predicted = [moving, vertical, branch, right].map((p) => platformAt(state, p, ahead));
      runUntil(state, createInput(), ahead);
      [moving, vertical, branch, right].forEach((p, i) => {
        expect(p.x, p.kind).toBeCloseTo(predicted[i].x, 0);
        expect(p.y, p.kind).toBeCloseTo(predicted[i].y, 0);
      });
    });

    describe('commits and release tags', () => {
      it('come 25 and 5 times at fixed places: tags numbered from the bottom, commits with a hash and a colour', () => {
        const state = blankWorld(7);
        fillRange(state, state.startY, state.startY - 40000);
        const tags = state.powerUps.filter((p) => p.kind === 'tag').sort((a, b) => b.y - a.y);
        expect(tags.map((p) => p.tag)).toEqual([1, 2, 3, 4, 5]);
        const commits = state.powerUps.filter((p) => p.kind === 'commit');
        expect(commits.every((p) => /^[0-9a-f]{7}$/.test(p.hash!))).toBe(true);
        expect(new Set(commits.map((p) => p.hash)).size).toBe(COMMIT_COUNT);
        expect(new Set(commits.map((p) => p.skin)).size).toBeGreaterThan(1);
        expect(commits.every((p) => ['blue', 'red', 'violet', 'green'].includes(p.skin!))).toBe(true);
        // The git graph of the report: all in the order they lie, bottom up, none passed yet.
        const items = state.commits.items;
        expect(items).toHaveLength(COMMIT_TOTAL);
        expect(items.every((item, i) => i === 0 || item.y <= items[i - 1].y)).toBe(true);
        expect(items.filter((i) => i.tag)).toHaveLength(TAG_COUNT);
        expect(items.every((i) => i.status === 'open')).toBe(true);
        expect(commitReport(state.commits)).toBeNull();
      });

      it('a commit is merged: +50, and it shows its hash; a release tag gives +150', () => {
        const state = inDevelopment();
        const p = state.player;
        state.powerUps.push({ id: 900, kind: 'commit', x: p.x, y: p.y, hash: 'a1b2c3d', skin: 'red' }, { id: 901, kind: 'tag', x: p.x, y: p.y, tag: 2 });
        state.commits.items.push({ id: 900, y: p.y, tag: false, color: 'red', status: 'open' }, { id: 901, y: p.y, tag: true, color: 'yellow', status: 'open' });
        update(state, createInput(), DT);
        expect(state.bonus).toBe(COMMIT_BONUS + TAG_BONUS);
        expect(state.events).toContainEqual({ type: 'commit', x: p.x + 12, y: p.y, points: COMMIT_BONUS, hash: 'a1b2c3d' });
        expect(state.events).toContainEqual({ type: 'tag', x: p.x + 12, y: p.y, points: TAG_BONUS, number: 2 });
        expect(mergedCommits(state)).toBe(2);
      });

      it('a missed release tag needs a hotfix: -100; a missed commit costs nothing; the cheat mode brings both back and refunds', () => {
        const state = inDevelopment();
        const below = state.cameraY + VIEW_HEIGHT + 150;
        state.powerUps.push({ id: 900, kind: 'commit', x: 100, y: below, hash: 'a1b2c3d' }, { id: 901, kind: 'tag', x: 200, y: below, tag: 1 });
        state.commits.items.push({ id: 900, y: below, tag: false, color: 'blue', status: 'open' }, { id: 901, y: below, tag: true, color: 'yellow', status: 'open' });
        state.bonus = 500;
        update(state, createInput(), DT);
        expect(state.commits.items.map((i) => i.status)).toEqual(['missed', 'missed']);
        expect(state.bonus).toBe(500 - TAG_PENALTY);
        expect(state.events.filter((e) => e.type === 'hotfix')).toEqual([{ type: 'hotfix', points: -TAG_PENALTY }]);
        toggleCheat(state);
        const down = createInput();
        down.down = true;
        run(state, down, 0.5);
        expect(state.commits.items.map((i) => i.status)).toEqual(['open', 'open']);
        expect(state.bonus).toBe(500);
      });

      it('reports when Development is done: what is left is not pushed, then it is final', () => {
        const state = inDevelopment();
        state.player.y = state.startY - 39900; // 3990 m
        state.maxHeight = 39900;
        state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
        state.player.standingOn = null;
        state.player.vy = -JUMP_VELOCITY;
        state.commits.items.push(
          { id: 1, y: 0, tag: false, color: 'blue', status: 'merged' },
          { id: 2, y: 0, tag: true, color: 'yellow', status: 'merged' },
          { id: 3, y: 0, tag: false, color: 'red', status: 'missed' },
        );
        // Left behind just below, not collected when the zone is done.
        state.powerUps.push({ id: 900, kind: 'tag', x: 0, y: state.player.y + 200, tag: 5 });
        state.commits.items.push({ id: 900, y: state.player.y + 200, tag: true, color: 'yellow', status: 'open' });
        const events = collect(state, createInput(), 0.2); // crosses 4000 m
        const report = {
          merged: 2,
          total: COMMIT_TOTAL,
          tags: TAG_COUNT,
          items: [
            { tag: false, color: 'blue', status: 'merged' },
            { tag: true, color: 'yellow', status: 'merged' },
            { tag: false, color: 'red', status: 'missed' },
            { tag: true, color: 'yellow', status: 'missed' },
          ],
        };
        expect(state.commits.final).toBe(true);
        expect(events).toContainEqual({ type: 'hotfix', points: -TAG_PENALTY });
        expect(events).toContainEqual({ type: 'commitReport', report });
        expect(state.zoneChange?.summary).toEqual({ kind: 'commits', report });
        expect(zoneResults(state).commits).toEqual(report);
      });
    });

    describe('Claude Code', () => {
      /** Claude Code said yes to, playing from now on. */
      const playing = (): Agent => ({ asking: false, jumpHeld: false, time: AGENT_DURATION, elapsed: 0, stood: 0, aim: null, ignored: [] });
      const jump = (): Input => ({ ...createInput(), jump: true });

      it('asks first: the player plays on, unprotected, until a new jump says yes; a jump key held since before does not', () => {
        const state = inDevelopment();
        const p = state.player;
        state.powerUps.push({ id: 900, kind: 'agent', x: p.x, y: p.y });
        const held = jump();
        update(state, held, DT); // collected while the jump key is held
        expect(state.agent?.asking).toBe(true);
        run(state, held, 0.5);
        expect(state.agent?.asking).toBe(true);
        expect(state.agent?.time).toBe(AGENT_DURATION); // its time does not run yet
        // The keys steer, and imps hurt.
        const left = { ...createInput(), left: true };
        const x = p.x;
        run(state, left, 0.3);
        expect(p.x).toBeLessThan(x - 20);
        state.monsters.push(newMonster(state, 'chaser', p.x, p.y));
        run(state, createInput(), 0.1);
        expect(state.lives).toBe(MAX_LIVES - 1);
        expect(state.agent?.asking).toBe(true);
        // A new jump: yes. That press does not take the controls back again.
        state.monsters = [];
        const events = collect(state, jump(), DT);
        expect(events).toContainEqual({ type: 'agentStart' });
        expect(state.agent?.asking).toBe(false);
        expect(state.agentAllowed).toBe(true);
        run(state, createInput(), 1);
        expect(state.agent?.time).toBeCloseTo(AGENT_DURATION - 1, 1);
      });

      it('after "Ja, nicht mehr fragen" the next Claude Code plays at once', () => {
        const state = inDevelopment();
        state.agentAllowed = true;
        const p = state.player;
        state.powerUps.push({ id: 900, kind: 'agent', x: p.x, y: p.y });
        update(state, createInput(), DT);
        expect(state.agent?.asking).toBe(false);
        expect(state.events.filter((e) => e.type === 'agent' || e.type === 'agentStart').map((e) => e.type)).toEqual(['agent', 'agentStart']);
      });

      it('plays for 15 s once the player says yes: it climbs unhurt, then gives the controls back', () => {
        for (const seed of [1, 2, 3, 4]) {
          const state = atDevelopmentStart(seed);
          const start = state.maxHeight;
          // Only this one: a second one on the way would fill it up again.
          state.powerUps = state.powerUps.filter((p) => p.kind !== 'agent');
          state.powerUpsPlaced.agent = 2;
          state.powerUps.push({ id: 900, kind: 'agent', x: state.player.x, y: state.player.y });
          // Collected, a moment later a jump says yes.
          const events = [...collect(state, createInput(), 0.1), ...collect(state, jump(), DT), ...collect(state, createInput(), AGENT_DURATION + 0.2)];
          expect(events.filter((e) => e.type === 'agent')).toHaveLength(1);
          expect(state.maxHeight - start, `seed ${seed}`).toBeGreaterThan(600);
          expect(state.lives).toBe(MAX_LIVES);
          expect(events.filter((e) => e.type === 'agentEnd').map((e) => e.type === 'agentEnd' && e.interrupted)).toEqual([false]);
          expect(state.agent).toBeNull();
          expect(state.invulnerable).toBeGreaterThan(0.5);
        }
      });

      it('a second Claude Code fills its time up again', () => {
        const state = inDevelopment();
        state.agent = { ...playing(), time: 3, elapsed: 9 };
        const p = state.player;
        state.powerUps.push({ id: 900, kind: 'agent', x: p.x, y: p.y });
        update(state, createInput(), DT);
        expect(state.agent?.time).toBeCloseTo(AGENT_DURATION, 1);
        expect(state.events.filter((e) => e.type === 'agent')).toHaveLength(1);
        expect(state.events.some((e) => e.type === 'agentEnd')).toBe(false);
      });

      it('shoots an imp right above it; the kill counts', () => {
        const state = inDevelopment();
        const p = state.player;
        state.monsters.push({ ...newMonster(state, 'wobbler', p.x - 5, p.y - 200), phase: -Math.PI / 2 });
        state.time = Math.PI / 4; // the imp's side-to-side motion at its middle, as in 'shoots monsters with F'
        state.agent = playing();
        const events = collect(state, createInput(), 1);
        expect(events.some((e) => e.type === 'shoot')).toBe(true);
        expect(events).toContainEqual(expect.objectContaining({ type: 'kill', by: 'shot' }));
        expect(state.monsters).toEqual([]);
        expect(state.kills).toBe(1);
      });

      it('goes for the release tag first, then for what is nearer', () => {
        const state = inDevelopment();
        const floor = state.platforms[0];
        Object.assign(floor, { x: 0, width: WORLD_WIDTH });
        state.player.x = 180;
        const y = floor.y - 80;
        const left = addPlatform(state, 60, y);
        const right = addPlatform(state, 290, y);
        state.powerUps.push({ id: 900, kind: 'commit', x: left.x + 22, y: y - 48, hash: 'a1b2c3d' }, { id: 901, kind: 'tag', x: right.x + 22, y: y - 48, tag: 1 });
        state.agent = playing();
        const events = collect(state, createInput(), 6);
        expect(events.filter((e) => e.type === 'commit' || e.type === 'tag').map((e) => e.type)).toEqual(['tag', 'commit']);
      });

      it('a new key press takes the controls back; a key held since before does not', () => {
        const state = inDevelopment();
        state.agent = playing();
        const input = createInput();
        input.left = true;
        expect(collect(state, input, 1).some((e) => e.type === 'agentEnd')).toBe(false);
        input.interrupt = true;
        update(state, input, DT);
        expect(state.agent).toBeNull();
        expect(state.events).toContainEqual(expect.objectContaining({ type: 'agentEnd', interrupted: true }));
        expect(state.invulnerable).toBeCloseTo(LANDING_INVULNERABILITY, 1);
      });

      it('nothing hurts it, and a fall costs nothing: it jumps back up from below', () => {
        const state = inDevelopment();
        state.agent = playing();
        const p = state.player;
        state.monsters.push(newMonster(state, 'chaser', p.x, p.y));
        state.enemyBullets.push({ id: 901, x: p.x + 10, y: p.y + 10 });
        run(state, createInput(), 0.2);
        expect(state.lives).toBe(MAX_LIVES);

        state.monsters = [];
        state.platforms = []; // nothing to stand on: it falls off the screen
        p.standingOn = null;
        const events = collect(state, createInput(), 2);
        expect(events.some((e) => e.type === 'agentReturn')).toBe(true);
        expect(events.some((e) => e.type === 'hurt' || e.type === 'parachuteOpen' || e.type === 'recall')).toBe(false);
        expect(state.lives).toBe(MAX_LIVES);
        expect(state.parachute).toBe(false);
        expect(p.y).toBeLessThanOrEqual(state.cameraY + VIEW_HEIGHT);
      });

      it('in cheat mode the keys fly, and a key press does not end it', () => {
        const state = inDevelopment();
        state.agent = playing();
        toggleCheat(state);
        const input = createInput();
        input.up = true;
        input.interrupt = true;
        const y = state.player.y;
        update(state, input, DT);
        run(state, input, 0.3);
        expect(state.player.y).toBeLessThan(y - 200);
        expect(state.agent).not.toBeNull();
      });
    });
  });

  describe('operations', () => {
    /** The player stands in Operations (4500 m), on the only platform of the world; the zones below are done. */
    function inOperations() {
      const state = emptyGame();
      state.zone = 4;
      state.stars.final = true;
      state.tickets.final = true;
      state.milestones.final = true;
      state.commits.final = true;
      const platform = state.platforms[0];
      platform.y = platform.baseY = state.startY + PLAYER_HEIGHT - 45000;
      state.player.y = platform.y - PLAYER_HEIGHT;
      state.maxHeight = 45000;
      state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
      return state;
    }

    /** A platform of the test world, `y` its top. */
    function addPlatform(state: GameState, x: number, y: number, kind: Platform['kind'] = 'normal', width = PLATFORM_WIDTH): Platform {
      const platform: Platform = { ...state.platforms[0], id: state.nextId++, x, y, baseY: y, kind, width, vx: 0, dx: 0, belt: 0, spring: false };
      state.platforms.push(platform);
      return platform;
    }

    /** The player falls onto the platform from just above, the middle of the feet at `feetX`. */
    function dropOnto(state: GameState, platform: Platform, feetX = platform.x + platform.width / 2) {
      state.player.standingOn = null;
      state.player.x = feetX - PLAYER_WIDTH / 2;
      state.player.y = platform.y - PLAYER_HEIGHT - 10;
      state.player.vy = 200;
    }

    describe('patch cables and fibre uplinks', () => {
      it('come 25 and 5 times at fixed places: copper cables with a port and a colour of the background picture, uplinks orange', () => {
        const state = blankWorld(7);
        fillRange(state, state.startY, state.startY - 50000);
        const cables = state.powerUps.filter((p) => p.kind === 'cable');
        expect(cables).toHaveLength(CABLE_COUNT);
        expect(cables.every((p) => /^PP-0[1-6]:(0[1-9]|1\d|2[0-4])$/.test(p.port!))).toBe(true);
        expect(cables.every((p) => (CABLE_COLORS as readonly string[]).includes(p.skin!))).toBe(true);
        expect(new Set(cables.map((p) => p.skin)).size).toBeGreaterThan(2);
        expect(state.powerUps.filter((p) => p.kind === 'uplink')).toHaveLength(UPLINK_COUNT);
        // The patch panel of the report: all in the order they lie, bottom up, none passed yet.
        const items = state.cables.items;
        expect(items).toHaveLength(CABLE_TOTAL);
        expect(items.every((item, i) => i === 0 || item.y <= items[i - 1].y)).toBe(true);
        expect(items.filter((i) => i.uplink)).toHaveLength(UPLINK_COUNT);
        expect(items.filter((i) => i.uplink).every((i) => i.color === 'orange')).toBe(true);
        expect(items.every((i) => i.status === 'open')).toBe(true);
        expect(cableReport(state.cables)).toBeNull();
      });

      it('come back with the same ports and colours with the same seed', () => {
        const ports = (seed: number) => {
          const state = blankWorld(seed);
          fillRange(state, state.startY - 40000, state.startY - 50000);
          return state.powerUps.filter((p) => p.kind === 'cable').map((p) => `${p.port} ${p.skin}`);
        };
        expect(ports(11)).toEqual(ports(11));
        expect(ports(11)).not.toEqual(ports(12));
      });

      it('a cable is patched: +50, and it shows its port; an uplink gives +150', () => {
        const state = inOperations();
        const p = state.player;
        state.powerUps.push({ id: 900, kind: 'cable', x: p.x, y: p.y, port: 'PP-03:12', skin: 'red' }, { id: 901, kind: 'uplink', x: p.x, y: p.y });
        state.cables.items.push({ id: 900, y: p.y, uplink: false, color: 'red', status: 'open' }, { id: 901, y: p.y, uplink: true, color: 'orange', status: 'open' });
        update(state, createInput(), DT);
        expect(state.bonus).toBe(CABLE_BONUS + UPLINK_BONUS);
        expect(state.events).toContainEqual({ type: 'cable', x: p.x + 12, y: p.y, points: CABLE_BONUS, port: 'PP-03:12' });
        expect(state.events).toContainEqual({ type: 'uplink', x: p.x + 12, y: p.y, points: UPLINK_BONUS });
        expect(patchedCables(state)).toBe(2);
      });

      it('a missed uplink stays down: -100; a missed cable leaves its port open; the cheat mode brings both back and refunds', () => {
        const state = inOperations();
        const below = state.cameraY + VIEW_HEIGHT + 150;
        state.powerUps.push({ id: 900, kind: 'cable', x: 100, y: below, port: 'PP-01:01', skin: 'blue' }, { id: 901, kind: 'uplink', x: 200, y: below });
        state.cables.items.push({ id: 900, y: below, uplink: false, color: 'blue', status: 'open' }, { id: 901, y: below, uplink: true, color: 'orange', status: 'open' });
        state.bonus = 500;
        update(state, createInput(), DT);
        expect(state.cables.items.map((i) => i.status)).toEqual(['missed', 'missed']);
        expect(state.bonus).toBe(500 - UPLINK_PENALTY);
        expect(state.events.filter((e) => e.type === 'uplinkDown')).toEqual([{ type: 'uplinkDown', points: -UPLINK_PENALTY }]);
        toggleCheat(state);
        const down = createInput();
        down.down = true;
        run(state, down, 0.5);
        expect(state.cables.items.map((i) => i.status)).toEqual(['open', 'open']);
        expect(state.bonus).toBe(500);
      });

      it('reports when Operations is done: what is left stays open, then it is final', () => {
        const state = inOperations();
        state.player.y = state.startY - 49900; // 4990 m
        state.maxHeight = 49900;
        state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
        state.player.standingOn = null;
        state.player.vy = -JUMP_VELOCITY;
        state.cables.items.push(
          { id: 1, y: 0, uplink: false, color: 'blue', status: 'patched' },
          { id: 2, y: 0, uplink: true, color: 'orange', status: 'patched' },
          { id: 3, y: 0, uplink: false, color: 'red', status: 'missed' },
        );
        // Left behind just below, not collected when the zone is done.
        state.powerUps.push({ id: 900, kind: 'uplink', x: 0, y: state.player.y + 200 });
        state.cables.items.push({ id: 900, y: state.player.y + 200, uplink: true, color: 'orange', status: 'open' });
        const events = collect(state, createInput(), 0.2); // crosses 5000 m
        const report = {
          patched: 2,
          total: CABLE_TOTAL,
          uplinks: UPLINK_COUNT,
          items: [
            { uplink: false, color: 'blue', status: 'patched' },
            { uplink: true, color: 'orange', status: 'patched' },
            { uplink: false, color: 'red', status: 'missed' },
            { uplink: true, color: 'orange', status: 'missed' },
          ],
        };
        expect(state.cables.final).toBe(true);
        expect(events).toContainEqual({ type: 'uplinkDown', points: -UPLINK_PENALTY });
        expect(events).toContainEqual({ type: 'cableReport', report });
        expect(state.zoneChange?.summary).toEqual({ kind: 'cables', report });
        expect(zoneResults(state).cables).toEqual(report);
      });

      it('the cheat mode jumping past Operations finishes it silently', () => {
        const state = createGame(6);
        toggleCheat(state);
        jumpToZone(state, 5);
        expect(state.cables.final).toBe(true);
        expect(state.events.some((e) => e.type === 'cableReport')).toBe(false);
      });
    });

    describe('UPS', () => {
      it('is held, up to MAX_UPS; another one gives points instead', () => {
        const state = inOperations();
        const p = state.player;
        for (let i = 1; i <= MAX_UPS; i++) {
          state.powerUps.push({ id: 900 + i, kind: 'ups', x: p.x, y: p.y });
          update(state, createInput(), DT);
          expect(state.ups).toBe(i);
          expect(state.events).toContainEqual({ type: 'ups', x: p.x + 12, y: p.y });
          state.events = [];
        }
        state.powerUps.push({ id: 999, kind: 'ups', x: p.x, y: p.y });
        update(state, createInput(), DT);
        expect(state.ups).toBe(MAX_UPS);
        expect(state.bonus).toBe(HEART_BONUS);
        expect(state.events.some((e) => e.type === 'heartBonus')).toBe(true);
      });

      it('bridges the next hit: spikes cost no heart, the UPS is used up, the player bounces and blinks; the next hit costs a heart', () => {
        const state = inOperations();
        state.ups = 1;
        const spikes = addPlatform(state, 100, state.player.y - 100, 'spiked');
        dropOnto(state, spikes);
        const events = collect(state, createInput(), 0.1);
        expect(state.lives).toBe(MAX_LIVES);
        expect(state.ups).toBe(0);
        expect(state.player.vy).toBeLessThan(0);
        expect(state.invulnerable).toBeGreaterThan(1.5);
        expect(events.filter((e) => e.type === 'upsSave')).toEqual([expect.objectContaining({ type: 'upsSave', cause: 'spikes' })]);
        expect(events.some((e) => e.type === 'hurt')).toBe(false);

        state.invulnerable = 0;
        dropOnto(state, spikes);
        run(state, createInput(), 0.1);
        expect(state.lives).toBe(MAX_LIVES - 1);
      });

      it('bridges an imp too, and stays with the player beyond Operations', () => {
        const state = createGame(3);
        state.ups = 1;
        toggleCheat(state);
        jumpToZone(state, 6);
        toggleCheat(state);
        expect(state.ups).toBe(1);
        const p = state.player;
        state.monsters = [newMonster(state, 'wobbler', p.x, p.y)];
        state.invulnerable = 0;
        const events = collect(state, createInput(), DT);
        expect(state.lives).toBe(MAX_LIVES);
        expect(state.ups).toBe(0);
        expect(events.some((e) => e.type === 'upsSave' && e.cause === 'monster')).toBe(true);
      });
    });

    describe('cable trampoline', () => {
      function onTrampoline() {
        const state = inOperations();
        const trampoline = addPlatform(state, 100, state.player.y - 100, 'trampoline', 104);
        trampoline.cable = { color: 'green', twang: -Infinity };
        dropOnto(state, trampoline);
        return { state, trampoline };
      }

      /** How high the player rises from leaving the platform with velocity vy up to the top of the jump. */
      function rise(state: GameState): number {
        const startY = state.player.y;
        let top = startY;
        for (let i = 0; i < 120 && state.player.vy < 0; i++) {
          update(state, createInput(), DT);
          top = Math.min(top, state.player.y);
        }
        return startY - top;
      }

      it('carries; a jump off it goes about one and a half times as high, and it swings', () => {
        const { state, trampoline } = onTrampoline();
        run(state, createInput(), 0.2);
        expect(state.player.standingOn).toBe(trampoline.id);
        expect(trampoline.cable!.twang).toBeGreaterThan(0); // the landing made it give
        const input = createInput();
        input.jump = true;
        const events = collect(state, input, DT);
        expect(state.player.vy).toBeCloseTo(-TRAMPOLINE_VELOCITY + GRAVITY * DT, 0);
        expect(events.some((e) => e.type === 'trampoline')).toBe(true);
        expect(events.some((e) => e.type === 'jump')).toBe(false);
        const high = rise(state);
        const normal = JUMP_VELOCITY ** 2 / (2 * GRAVITY);
        expect(high / normal).toBeGreaterThan(1.4);
        expect(high / normal).toBeLessThan(1.7);
      });

      it('landing with jump held bounces off it just as high', () => {
        const { state } = onTrampoline();
        const input = createInput();
        input.jump = true;
        let vy = 0;
        for (let i = 0; i < 20 && vy >= 0; i++) {
          update(state, input, DT);
          vy = state.player.vy;
        }
        expect(vy).toBeLessThan(-JUMP_VELOCITY - 100);
      });
    });

    it('has more brown platforms to repair than the other zones, but no more spikes', () => {
      const count = (zone: number) => {
        let brown = 0;
        let spikes = 0;
        for (let seed = 1; seed <= 40; seed++) {
          const state = createGame(seed);
          state.platforms = [];
          const fromY = state.startY - zone * 10000;
          fillRange(state, fromY, fromY - 10000);
          brown += state.platforms.filter((p) => p.kind === 'breaking').length;
          spikes += state.platforms.filter((p) => p.kind === 'spiked').length;
        }
        return { brown, spikes };
      };
      const operations = count(4);
      const produktmanagement = count(6); // the same decoys and spikes, with the default chance
      expect(operations.brown).toBeGreaterThan(2 * produktmanagement.brown);
      expect(operations.spikes).toBeLessThan(1.4 * produktmanagement.spikes);
    });

    describe('RAID platform', () => {
      function raidAt(state: GameState, x = 100) {
        const raid = addPlatform(state, x, state.player.y - 100, 'raid', RAID_DISKS * RAID_DISK);
        raid.raid = { left: x, from: 0, to: RAID_DISKS, critical: false, failed: [] };
        return raid;
      }

      it('every landing fails the disk farthest away; the last one carries, but drops when jumped off', () => {
        const state = inOperations();
        const raid = raidAt(state);
        // Landing on the left: the right disk fails.
        dropOnto(state, raid, raid.x + 10);
        let events = collect(state, createInput(), 0.2);
        expect(state.player.standingOn).toBe(raid.id);
        expect([raid.raid!.from, raid.raid!.to, raid.x, raid.width]).toEqual([0, 2, 100, 2 * RAID_DISK]);
        expect(events.filter((e) => e.type === 'diskFail')).toHaveLength(1);
        // Landing on the right of what is left: the left disk fails.
        dropOnto(state, raid, raid.x + raid.width - 10);
        collect(state, createInput(), 0.2);
        expect([raid.raid!.from, raid.raid!.to, raid.x, raid.width]).toEqual([1, 2, 100 + RAID_DISK, RAID_DISK]);
        expect(raid.raid!.failed.map((f) => f.disk)).toEqual([2, 0]);
        // The last one: it carries, critical.
        dropOnto(state, raid);
        events = collect(state, createInput(), 0.2);
        expect(state.player.standingOn).toBe(raid.id);
        expect(raid.raid!.critical).toBe(true);
        expect(raid.broken).toBe(false);
        expect(events.some((e) => e.type === 'diskFail')).toBe(false);
        // Jumped off, it drops.
        const input = createInput();
        input.jump = true;
        events = collect(state, input, DT);
        expect(raid.broken).toBe(true);
        expect(events.some((e) => e.type === 'diskFail')).toBe(true);
      });

      it('with the toolbox a landing rebuilds a degraded one: all disks back, +25; a whole one loses none', () => {
        const state = inOperations();
        state.toolbox = 10;
        const raid = raidAt(state);
        Object.assign(raid.raid!, { from: 1, to: 2, critical: true });
        raid.x = 100 + RAID_DISK;
        raid.width = RAID_DISK;
        dropOnto(state, raid);
        const events = collect(state, createInput(), 0.2);
        expect([raid.raid!.from, raid.raid!.to, raid.raid!.critical, raid.x, raid.width]).toEqual([0, RAID_DISKS, false, 100, RAID_DISKS * RAID_DISK]);
        expect(state.bonus).toBe(REPAIR_BONUS);
        expect(events.filter((e) => e.type === 'rebuild')).toHaveLength(1);
        dropOnto(state, raid);
        collect(state, createInput(), 0.2);
        expect([raid.raid!.from, raid.raid!.to]).toEqual([0, RAID_DISKS]);
        expect(state.bonus).toBe(REPAIR_BONUS);
      });
    });
  });

  describe('power-ups at fixed places', () => {
    it('phones three times and the stars in the hotline, laptops twice and the tickets in Professional Service, milestones ten times and team mates twice in Projektmanagement, Claude Code twice and the commits in Development, toolboxes and UPS twice and the patch cables in Operations: one in each part', () => {
      // Kind, zone, count, and where its parts start and end (px above the zone's bottom): stars,
      // tickets and the project plan up to 850 m of the zone.
      const fixed = [
        ['callback', 0, 3, 0, 10000],
        ['star', 0, STAR_COUNT, ZONE_EDGE, 8500],
        ['laptop', 1, 2, 0, 10000],
        ['prio', 1, PRIO_COUNT, ZONE_EDGE, 8500],
        ['ticket', 1, TICKET_COUNT, ZONE_EDGE, 8500],
        ['milestone', 2, MILESTONE_COUNT, 0, 8500],
        ['buddy', 2, 2, 0, 10000],
        ['toolbox', 4, 2, 0, 10000],
        ['agent', 3, 2, 0, 10000],
        ['tag', 3, TAG_COUNT, ZONE_EDGE, 8500],
        ['commit', 3, COMMIT_COUNT, ZONE_EDGE, 8500],
        ['ups', 4, 2, 0, 10000],
        ['uplink', 4, UPLINK_COUNT, ZONE_EDGE, 8500],
        ['cable', 4, CABLE_COUNT, ZONE_EDGE, 8500],
      ] as const;
      const firsts = new Set<number>();
      for (let seed = 1; seed <= 30; seed++) {
        const state = blankWorld(seed);
        fillRange(state, state.startY, state.startY - 51000);
        for (const [kind, zone, count, start, span] of fixed) {
          const found = state.powerUps
            .filter((p) => p.kind === kind)
            .map((p) => state.startY - p.y)
            .sort((a, b) => a - b);
          expect(found, `${kind}, seed ${seed}`).toHaveLength(count);
          const bottom = zone * 10000;
          const part = (span - start) / count;
          const due = fixedHeights(state.seed, kind);
          found.forEach((height, i) => {
            expect(height, `${kind} ${i}, seed ${seed}`).toBeGreaterThan(bottom + start + i * part);
            // Many are close together: one may come after its part, without losing the next.
            const end = count > 3 ? bottom + 10000 : bottom + (i + 1) * part;
            expect(height, `${kind} ${i}, seed ${seed}`).toBeLessThan(end);
            expect(height).toBeGreaterThanOrEqual(due[i]);
            expect(nearZoneEdge(height)).toBe(false);
          });
          if (kind === 'laptop') {
            firsts.add(Math.round(found[0] / 1000));
          }
        }
      }
      expect(firsts.size).toBeGreaterThan(1); // where depends on the seed
    });

    it('come back at the same places with the same seed, also after a fall', () => {
      expect(fixedHeights(5, 'laptop')).toEqual(fixedHeights(5, 'laptop'));
      expect(fixedHeights(5, 'laptop')).not.toEqual(fixedHeights(6, 'laptop'));
      expect(fixedHeights(5, 'points')).toEqual([]);
    });

    it('one that comes late does not swallow the next: every star, ticket, milestone, commit, release tag, patch cable and uplink comes, over many seeds', () => {
      for (let seed = 100; seed < 300; seed++) {
        const state = blankWorld(seed);
        fillRange(state, state.startY, state.startY - 50000);
        const count = (kind: string) => state.powerUps.filter((p) => p.kind === kind).length;
        expect([count('star'), count('ticket'), count('prio')], `seed ${seed}`).toEqual([STAR_COUNT, TICKET_COUNT, PRIO_COUNT]);
        expect([count('commit'), count('tag'), count('agent')], `seed ${seed}`).toEqual([COMMIT_COUNT, TAG_COUNT, 2]);
        expect([count('cable'), count('uplink'), count('ups'), count('toolbox')], `seed ${seed}`).toEqual([CABLE_COUNT, UPLINK_COUNT, 2, 2]);
        const milestones = state.powerUps.filter((p) => p.kind === 'milestone').sort((a, b) => b.y - a.y);
        expect(milestones.map((p) => p.milestone), `seed ${seed}`).toEqual(Array.from({ length: MILESTONE_COUNT }, (_, i) => i + 1));
      }
    });
  });

  describe('remote maintenance', () => {
    it('the laptop starts 15 s of remote maintenance; a second one fills it up again', () => {
      const state = emptyGame();
      const p = state.player;
      state.powerUps.push({ id: 900, kind: 'laptop', x: p.x, y: p.y });
      const events = collect(state, createInput(), DT);
      expect(state.remote).toBeCloseTo(REMOTE_DURATION, 1);
      expect(events).toContainEqual({ type: 'laptop', x: p.x + 12, y: expect.any(Number) });
      state.remote = 2;
      state.powerUps.push({ id: 901, kind: 'laptop', x: p.x, y: p.y });
      update(state, createInput(), DT);
      expect(state.remote).toBeCloseTo(REMOTE_DURATION, 1);
    });

    it('shoots a VPN tunnel to one ticket on screen after the other, priority first; each is fixed where it is', () => {
      const state = emptyGame();
      state.zone = 1;
      const top = state.cameraY;
      state.powerUps.push(
        { id: 901, kind: 'ticket', x: 10, y: top + 300 },
        { id: 902, kind: 'prio', x: 300, y: top + HUD_COVER },
        { id: 903, kind: 'ticket', x: 10, y: top - 200 }, // above the screen
        { id: 904, kind: 'points', x: 300, y: top + 300 },
      );
      state.remote = REMOTE_DURATION;
      const shot = collect(state, createInput(), DT);
      expect(shot.filter((e) => e.type === 'tunnel')).toHaveLength(1);
      expect(state.powerUps.find((p) => p.id === 902)!.tunnel).toBeDefined();
      expect(state.powerUps.find((p) => p.id === 901)!.tunnel).toBeUndefined();

      const arrived = collect(state, createInput(), TUNNEL_TIME + DT);
      expect(state.powerUps.some((p) => p.id === 902)).toBe(false);
      expect(arrived).toContainEqual({ type: 'prio', x: 312, y: top + HUD_COVER, points: PRIO_BONUS }); // where it was
      expect(state.tickets.fixed).toBe(1);

      run(state, createInput(), TUNNEL_INTERVAL + TUNNEL_TIME);
      expect(state.powerUps.map((p) => p.id).sort()).toEqual([903, 904]);
      expect(state.tickets.fixed).toBe(2);
      expect(state.bonus).toBe(PRIO_BONUS + TICKET_BONUS);
    });

    it('targets a ticket only once it is completely out from under the score overlay', () => {
      const state = emptyGame();
      state.zone = 1;
      const ticket: PowerUp = { id: 901, kind: 'prio', x: 300, y: state.cameraY + HUD_COVER - 1 };
      state.powerUps.push(ticket);
      state.remote = REMOTE_DURATION;
      run(state, createInput(), 1);
      expect(ticket.tunnel).toBeUndefined(); // one pixel still under the overlay
      ticket.y += 1; // the camera climbed a little
      update(state, createInput(), DT);
      expect(ticket.tunnel).toBeDefined();
    });

    it('runs out after 15 s: then no more tunnels', () => {
      const state = emptyGame();
      state.remote = REMOTE_DURATION;
      const events = collect(state, createInput(), REMOTE_DURATION + DT);
      expect(state.remote).toBe(0);
      expect(events.filter((e) => e.type === 'remoteEnd')).toHaveLength(1);
      state.powerUps.push({ id: 901, kind: 'ticket', x: 10, y: state.cameraY + 300 });
      run(state, createInput(), 1);
      expect(state.powerUps[0].tunnel).toBeUndefined();
    });
  });

  describe('zone boundaries', () => {
    const edgeHeight = (height: number) => Math.min(height % 10000, 10000 - (height % 10000));

    it('no power-up within 50 m of a zone boundary, above or below it', () => {
      expect(ZONE_EDGE).toBe(500);
      for (const seed of [71, 72, 73]) {
        const state = createGame(seed);
        state.platforms = [];
        state.powerUps = [];
        fillRange(state, state.startY, state.startY - 80000);
        expect(state.powerUps.length).toBeGreaterThan(40);
        for (const powerUp of state.powerUps) {
          const bottom = state.startY - (powerUp.y + POWER_UP_SIZE);
          const top = state.startY - powerUp.y;
          expect(edgeHeight(bottom), `${powerUp.kind} at ${top}, seed ${seed}`).toBeGreaterThanOrEqual(ZONE_EDGE);
          expect(edgeHeight(top), `${powerUp.kind} at ${top}, seed ${seed}`).toBeGreaterThanOrEqual(ZONE_EDGE);
        }
      }
    });

    it('no monster within 50 m of a zone boundary, above or below it', () => {
      for (const seed of [71, 72]) {
        const state = createGame(seed);
        const monsters = new Map<number, Monster>();
        const skip = createInput();
        skip.skip = true;
        // Climbs artificially over the boundaries at 1000 m and 2000 m (monsters come from 150 m on).
        for (let i = 0; i < 8000 && state.maxHeight < 31000; i++) {
          if (state.phase === 'zoneChange') {
            update(state, skip, DT);
            continue;
          }
          state.player.standingOn = null;
          state.player.hit = false;
          state.invulnerable = 10;
          state.player.y = state.cameraY + VIEW_HEIGHT * 0.3;
          state.player.vy = -JUMP_VELOCITY;
          update(state, createInput(), DT);
          for (const monster of [...state.monsters, ...state.leftBehind.monsters]) monsters.set(monster.id, monster);
        }
        expect(state.maxHeight).toBeGreaterThanOrEqual(31000);
        const heights = [...monsters.values()].map((m) => state.startY - m.baseY);
        expect(heights.length).toBeGreaterThan(5);
        expect(heights.some((h) => h > 20000 && h < 30000)).toBe(true);
        for (const monster of monsters.values()) {
          const top = state.startY - (monster.baseY - 6);
          const bottom = state.startY - (monster.baseY + MONSTER_HEIGHT + 6);
          expect(edgeHeight(top), `${monster.kind} at ${top}, seed ${seed}`).toBeGreaterThanOrEqual(ZONE_EDGE);
          expect(edgeHeight(bottom), `${monster.kind} at ${bottom}, seed ${seed}`).toBeGreaterThanOrEqual(ZONE_EDGE);
        }
      }
    });

    it('nearZoneEdge: the last and the first 50 m of every zone', () => {
      expect(nearZoneEdge(0)).toBe(true);
      expect(nearZoneEdge(499)).toBe(true);
      expect(nearZoneEdge(500)).toBe(false);
      expect(nearZoneEdge(9500)).toBe(false);
      expect(nearZoneEdge(9501)).toBe(true);
      expect(nearZoneEdge(10000)).toBe(true);
      expect(nearZoneEdge(10499)).toBe(true);
      expect(nearZoneEdge(15000)).toBe(false);
    });
  });

  describe('jetpack magnet', () => {
    it('collects everything the player flies past, across the whole width', () => {
      const state = emptyGame();
      state.stars.final = true;
      state.zone = 1;
      const p = state.player;
      state.powerUps.push({ id: 900, kind: 'jetpack', x: p.x, y: p.y });
      // Left and right edge, at heights the 3 s flight passes; and one below, already passed before.
      const kinds = ['ticket', 'prio', 'star', 'heart'] as const;
      kinds.forEach((kind, i) => {
        state.powerUps.push({ id: 910 + i, kind, x: i % 2 === 0 ? 0 : WORLD_WIDTH - POWER_UP_SIZE, y: p.y - 400 - i * 500 });
      });
      state.powerUps.push({ id: 920, kind: 'ticket', x: 0, y: p.y + 300 });
      const events = collect(state, createInput(), JETPACK_DURATION + 0.3);
      expect(state.powerUps.map((power) => power.id).filter((id) => id !== 920)).toEqual([]);
      expect(events.filter((e) => e.type === 'ticket' || e.type === 'prio' || e.type === 'star' || e.type === 'heartBonus')).toHaveLength(4);
      expect(state.tickets).toEqual({ fixed: 2, open: 1, escalated: 0, final: false }); // the one below was left behind
    });

    it('pulls in only from a little above the head, and only on the jetpack', () => {
      const state = emptyGame();
      const p = state.player;
      p.standingOn = null;
      state.powerUps.push({ id: 900, kind: 'ticket', x: 0, y: p.y - MAGNET_LEAD - 200 });
      update(state, createInput(), DT);
      expect(state.powerUps[0].pulled).toBeUndefined();
      state.jetpack = 1;
      update(state, createInput(), DT);
      expect(state.powerUps[0].pulled).toBeUndefined(); // still too far above
      run(state, createInput(), 0.2);
      expect(state.powerUps[0]?.pulled ?? true).toBe(true);
    });
  });

  describe('"Rückruf" phone', () => {
    /** The player holds a phone and walks off the start platform. */
    function fallingWithPhone() {
      const state = emptyGame();
      state.callbacks = 1;
      state.player.standingOn = null;
      state.player.y = state.cameraY + VIEW_HEIGHT + 1; // just fell off
      state.player.vy = 500;
      return state;
    }

    it('collecting it: the player holds up to two; another one gives points instead', () => {
      const state = emptyGame();
      const p = state.player;
      for (const [i, held] of [1, 2, 2].entries()) {
        state.powerUps.push({ id: 900 + i, kind: 'callback', x: p.x, y: p.y });
        update(state, createInput(), DT);
        expect(state.callbacks).toBe(held);
      }
      expect(MAX_CALLBACKS).toBe(2);
      expect(state.events).toContainEqual({ type: 'heartBonus', x: expect.any(Number), y: expect.any(Number), points: HEART_BONUS });
      expect(state.bonus).toBe(HEART_BONUS);
    });

    it('with two phones a fall uses one of them', () => {
      const state = fallingWithPhone();
      state.callbacks = 2;
      const events = collect(state, createInput(), DT);
      expect(events).toContainEqual({ type: 'recall' });
      expect(state.callbacks).toBe(1);
      expect(state.lives).toBe(MAX_LIVES);
    });

    it('a fall with it costs no heart: the cord pulls the player up onto a platform near the bottom edge', () => {
      const state = fallingWithPhone();
      const camera = state.cameraY;
      const events = collect(state, createInput(), DT);
      expect(events).toContainEqual({ type: 'recall' });
      expect(events.some((e) => e.type === 'hurt' || e.type === 'parachuteOpen')).toBe(false);
      expect(state.callbacks).toBe(0);
      expect(state.parachute).toBe(false);
      expect(state.lives).toBe(MAX_LIVES);
      const platform = state.platforms.find((p) => p.id === state.recall!.platformId)!;
      expect(platform.y).toBe(camera + VIEW_HEIGHT - RECALL_PLATFORM_OFFSET);

      const landing = collect(state, createInput(), RECALL_DURATION);
      expect(landing.some((e) => e.type === 'recallLand')).toBe(true);
      expect(state.recall).toBeNull();
      expect(state.player.standingOn).toBe(platform.id);
      expect(state.player.y).toBe(platform.y - PLAYER_HEIGHT);
      expect(state.invulnerable).toBeGreaterThan(0);
      expect(state.cameraY).toBe(camera);
      run(state, createInput(), 1);
      expect(state.player.standingOn).toBe(platform.id); // stays there

      // The next fall opens the parachute again.
      state.player.standingOn = null;
      state.player.y = state.cameraY + VIEW_HEIGHT + 1;
      update(state, createInput(), DT);
      expect(state.parachute).toBe(true);
      expect(state.lives).toBe(MAX_LIVES - 1);
    });

    it('saves the last heart from falling', () => {
      const state = fallingWithPhone();
      state.lives = 1;
      run(state, createInput(), RECALL_DURATION + 0.1);
      expect(state.over).toBe(false);
      expect(state.lives).toBe(1);
    });

    it('nothing hurts while the cord pulls', () => {
      const state = fallingWithPhone();
      update(state, createInput(), DT);
      const p = state.player;
      state.monsters.push(newMonster(state, 'shooter', p.x, p.y - MONSTER_HEIGHT - 40));
      state.enemyBullets.push({ id: 902, x: p.x + 10, y: p.y - 60 });
      const input = createInput();
      input.left = true; // no steering either
      run(state, input, RECALL_DURATION);
      expect(state.lives).toBe(MAX_LIVES);
      expect(state.player.standingOn).not.toBeNull();
    });

    it('the platform keeps clear of spikes above it, and the chain goes on from it', () => {
      const state = fallingWithPhone();
      const y = state.cameraY + VIEW_HEIGHT - RECALL_PLATFORM_OFFSET;
      // Spikes above the place below the player: the platform moves aside, the cord pulls the player there.
      const spikes = { ...state.platforms[0], id: 903, kind: 'spiked' as const, x: state.player.x - 80, y: y - 120, baseY: y - 120 };
      state.platforms.push(spikes);
      run(state, createInput(), RECALL_DURATION + 0.1);
      const platform = state.platforms.find((p) => p.id === state.player.standingOn)!;
      expect(platform.kind).toBe('rescue');
      expect(spikeOverlaps(spikes.x, platform)).toBe(false);

      // In a real climb: the nearest platform that carries is in reach above the recall platform.
      for (const seed of [7, 8, 9]) {
        const climb = createGame(seed);
        for (let i = 0; i < 120; i++) { // about 900 m, below the first zone change
          climb.player.standingOn = null;
          climb.player.hit = false;
          climb.player.y = climb.cameraY + VIEW_HEIGHT * 0.3;
          climb.player.vy = -JUMP_VELOCITY;
          update(climb, createInput(), DT);
        }
        climb.monsters = [];
        climb.callbacks = 1;
        climb.player.y = climb.cameraY + VIEW_HEIGHT + 1; // just fell off
        climb.player.vy = 500;
        update(climb, createInput(), DT);
        expect(climb.recall).not.toBeNull();
        run(climb, createInput(), RECALL_DURATION);
        const start = climb.platforms.find((p) => p.id === climb.player.standingOn)!;
        const above = climb.platforms.filter((p) => supports(p) && p.y < start.y).map((p) => start.y - p.y);
        expect(Math.min(...above), `seed ${seed}`).toBeLessThanOrEqual(MAX_GAP);
      }
    });
  });

  describe('zone change', () => {
    /** The player jumps over the boundary of zone `zone` (index). */
    function crossing(zone: number, rating = false) {
      const state = emptyGame();
      state.stars.final = !rating;
      state.zone = zone - 1;
      state.player.standingOn = null;
      state.player.y = state.startY - zone * 10000 + 5;
      state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
      state.player.vy = -JUMP_VELOCITY;
      return state;
    }

    it('pauses at a new zone: the world stands still, input does nothing', () => {
      const state = crossing(2);
      state.monsters.push(newMonster(state, 'flyer', 100, state.player.y - 100));
      update(state, createInput(), DT);
      expect(state.phase).toBe('zoneChange');
      expect(state.events).toContainEqual({ type: 'zoneChange', zone: 2 });
      const time = state.time;
      const player = { ...state.player };
      const monster = { ...state.monsters[0] };
      const input = createInput();
      input.right = true;
      input.fire = true;
      run(state, input, 1);
      expect(state.phase).toBe('zoneChange');
      expect(state.time).toBe(time);
      expect(state.player).toEqual(player);
      expect(state.monsters[0]).toEqual(monster);
      expect(state.bullets).toHaveLength(0);
    });

    it('types the command key by key, then the round goes on at the start of the zone', () => {
      const state = crossing(3);
      update(state, createInput(), DT);
      const timeline = zoneChangeTimeline(3, null);
      expect(timeline.command).toBe('jump development');
      expect(timeline.summaryEnd).toBeLessThan(0.5); // no summary stage without tickets
      const events = collect(state, createInput(), timeline.end + 0.1);
      const keys = events.filter((e) => e.type === 'terminalKey');
      expect(keys.filter((e) => !e.enter)).toHaveLength(timeline.command.length);
      expect(keys.filter((e) => e.enter)).toHaveLength(1);
      expect(keys[keys.length - 1]).toEqual({ type: 'terminalKey', enter: true });
      expect(events.filter((e) => e.type === 'zoneEnter')).toEqual([{ type: 'zoneEnter', zone: 3 }]);
      expect(state.phase).toBe('playing');

      // Standing on a platform at exactly 3000 m, near the bottom edge like at the start of the round.
      const platform = state.platforms.find((p) => p.id === state.player.standingOn)!;
      expect(platform).toBeDefined();
      expect(heightOf(state)).toBe(30000);
      expect(platform.y - state.cameraY).toBe(VIEW_HEIGHT - 60);
      expect(state.invulnerable).toBeGreaterThan(0);
    });

    it('after the hotline it first shows the customer satisfaction', () => {
      const state = crossing(1, true);
      state.stars.collected = 4;
      update(state, createInput(), DT);
      const summary = { kind: 'satisfaction', rating: 5, stars: { collected: 4, total: STAR_COUNT } } as const;
      expect(state.zoneChange).toEqual({ zone: 1, time: 0, summary });
      const timeline = zoneChangeTimeline(1, summary);
      expect(timeline.command).toBe(zoneCommand(1));
      expect(zoneCommand(1)).toBe('jump professional-service');
      // No key before the rating is over.
      const rating = collect(state, createInput(), timeline.summaryEnd);
      expect(rating.some((e) => e.type === 'terminalKey')).toBe(false);
      collect(state, createInput(), timeline.end - timeline.summaryEnd + 0.1);
      expect(state.phase).toBe('playing');
    });

    it('can be skipped after a moment: no more keys, straight to the closing window', () => {
      const state = crossing(2);
      update(state, createInput(), DT);
      const skip = createInput();
      skip.skip = true;
      update(state, skip, DT); // too early: counts nothing
      expect(state.zoneChange!.time).toBeLessThan(ZONE_CHANGE_SKIP_GRACE);
      run(state, createInput(), ZONE_CHANGE_SKIP_GRACE);
      skip.skip = true;
      const events = collect(state, skip, DT);
      expect(state.zoneChange!.time).toBeGreaterThan(zoneChangeTimeline(2, null).close);
      expect(state.player.standingOn).not.toBeNull(); // already at the start of the zone
      events.push(...collect(state, createInput(), TERMINAL_CLOSE));
      expect(events.filter((e) => e.type === 'terminalKey')).toHaveLength(0);
      expect(state.phase).toBe('playing');
    });

    it('every zone starts on a free platform from which the chain goes on', () => {
      const state = createGame(17);
      let zones = 0;
      for (let i = 0; i < 4000 && zones < 7; i++) {
        if (state.phase === 'zoneChange') {
          const input = createInput();
          input.skip = true;
          update(state, input, DT);
        } else {
          state.player.standingOn = null;
          state.player.hit = false;
          state.invulnerable = 10;
          state.curve = 0; // no ride on a revenue curve of Vertrieb across the boundary
          state.player.y = state.cameraY + VIEW_HEIGHT * 0.3;
          state.player.vy = -JUMP_VELOCITY;
          update(state, createInput(), DT);
        }
        if (state.events.some((e) => e.type === 'zoneEnter')) {
          zones++;
          const start = state.platforms.find((p) => p.id === state.player.standingOn)!;
          expect(heightOf(state)).toBe(state.zone * 10000);
          const above = state.platforms.filter((p) => supports(p) && p !== start && p.y < start.y).map((p) => start.y - p.y);
          expect(Math.min(...above), `zone ${state.zone + 1}`).toBeLessThanOrEqual(MAX_GAP);
          const beside = state.platforms.filter((p) => p !== start && Math.abs(p.y - start.y) < 3 * 14 && p.x < start.x + start.width && p.x + p.width > start.x);
          expect(beside, `zone ${state.zone + 1}`).toHaveLength(0);
        }
        state.events = [];
      }
      expect(zones).toBe(7);
    });
  });

  describe('seed', () => {
    /** Everything generated so far, each described as it was when generated (moving things move later). */
    interface World {
      seen: Set<object>;
      entries: { type: 'platform' | 'monster' | 'powerUp'; height: number; key: string }[];
    }
    const newWorld = (): World => ({ seen: new Set(), entries: [] });

    function note(state: GameState, world: World) {
      const add = (thing: object, type: World['entries'][number]['type'], y: number, key: string) => {
        if (!world.seen.has(thing)) {
          world.seen.add(thing);
          world.entries.push({ type, height: state.startY - y, key: `${type} ${key}` });
        }
      };
      for (const p of state.platforms) add(p, 'platform', p.baseY, `${p.kind} ${p.x.toFixed(3)} ${p.y.toFixed(3)} ${p.width} ${p.spring} ${p.vx}`);
      for (const m of state.monsters) add(m, 'monster', m.baseY, `${m.kind} ${m.baseX.toFixed(3)} ${m.baseY.toFixed(3)}`);
      for (const p of state.powerUps) add(p, 'powerUp', p.y, `${p.kind} ${p.x.toFixed(3)} ${p.y.toFixed(3)}`);
    }

    /** Climbs artificially to `height` (pixels above the start) and notes everything generated on the way. */
    function climbTo(state: GameState, height: number, world: World) {
      note(state, world);
      for (let i = 0; i < 5000 && state.maxHeight < height; i++) {
        state.player.standingOn = null;
        state.player.hit = false; // monsters are not the point here
        state.invulnerable = 10;
        state.player.y = state.cameraY + VIEW_HEIGHT * 0.3;
        state.player.vy = -JUMP_VELOCITY;
        update(state, createInput(), DT);
        note(state, world);
      }
      expect(state.maxHeight).toBeGreaterThanOrEqual(height);
    }

    const keys = (world: World, from = -Infinity, to = Infinity, types = ['platform', 'monster', 'powerUp']) =>
      world.entries
        .filter((e) => types.includes(e.type) && e.height >= from && e.height < to)
        .map((e) => e.key)
        .sort();

    it('the same seed gives the same world, another seed another one', () => {
      const worlds = [5, 5, 6].map((seed) => {
        const world = newWorld();
        climbTo(createGame(seed), 8000, world);
        return keys(world, 0, 8000);
      });
      expect(worlds[0].length).toBeGreaterThan(50);
      expect(worlds[1]).toEqual(worlds[0]);
      expect(worlds[2]).not.toEqual(worlds[0]);
    });

    it('the intro shows the map that is climbed later', () => {
      const shown = newWorld();
      note(createGame(8, { intro: true }), shown);
      const climbed = newWorld();
      climbTo(createGame(8), 8000, climbed);
      expect(keys(shown, 0, 8000).length).toBeGreaterThan(50);
      expect(keys(shown, 0, 8000)).toEqual(keys(climbed, 0, 8000));
    });

    it('a fall does not change the platforms and imps above it', () => {
      const straight = newWorld();
      climbTo(createGame(12), 9000, straight);

      const fallen = newWorld();
      const state = createGame(12);
      climbTo(state, 3000, fallen);
      const fallTop = state.startY - state.cameraY; // height of the top edge of the screen when falling
      state.invulnerable = 100;
      state.callbacks = 0; // the parachute, not the "Rückruf" phone
      state.player.y = state.cameraY + VIEW_HEIGHT + 1; // just fell off
      state.player.vy = 500;
      update(state, createInput(), DT);
      expect(state.parachute).toBe(true);
      run(state, createInput(), 4); // the way back up is generated, then the landing
      expect(state.parachute).toBe(false);
      expect(state.lives).toBe(MAX_LIVES - 1);
      climbTo(state, 9000, fallen);

      const above = (world: World) => keys(world, fallTop, 9000, ['platform', 'monster']);
      expect(above(straight).length).toBeGreaterThan(50);
      expect(above(fallen)).toEqual(above(straight));
    });
  });
});

/** Every gap of the chain (without decoys) is reachable, also when vertical platforms are at their worst. */
function expectClimbable(platforms: Platform[], fromY: number, toY: number, label: string) {
  const chain = platforms.filter(supports).sort((a, b) => b.baseY - a.baseY);
  let lowerTop = fromY;
  for (const platform of chain) {
    // Vertical platforms swing up by their amplitude, branch curves run up to their upper node.
    const highest = platform.kind === 'vertical' ? platform.baseY - VERTICAL_AMPLITUDE : platform.branch ? platform.baseY - platform.branch.rise : platform.y;
    expect(lowerTop - highest, label).toBeLessThanOrEqual(MAX_GAP);
    lowerTop = lowestPoint(platform);
  }
  expect(lowerTop - toY, label).toBeLessThanOrEqual(MAX_GAP);
}