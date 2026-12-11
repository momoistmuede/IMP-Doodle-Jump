import { CORD_TOP, drawHandsetOnCord, HANDSET_ON_HEAD, HANDSET_SIZE, ringAngle } from './cord';
import {
  AGENT_DURATION,
  AGENT_WARNING,
  agentPlays,
  BUDDY_DURATION,
  BUDDY_WARNING,
  CABLE_TOTAL,
  COMMIT_TOTAL,
  DEAL_TOTAL,
  FIGURES_TOTAL,
  heightOf,
  JETPACK_DURATION,
  MAX_LIVES,
  MILESTONE_COUNT,
  REMOTE_DURATION,
  REMOTE_WARNING,
  ROADMAP_TOTAL,
  STAR_COUNT,
  TICKET_TOTAL,
  TOOLBOX_DURATION,
  TOOLBOX_WARNING,
  WORLD_WIDTH,
  mergedCommits,
  patchedCables,
  type GameState,
} from './engine';
import { GIT_COLORS, PALETTE, PATCH_COLORS } from './palette';
import {
  cableLegend,
  commitLegend,
  COMMITS_MERGED,
  fixedLabel,
  formatCables,
  formatCommits,
  formatCount,
  formatMilestones,
  formatSatisfaction,
  formatScore,
  gitGraph,
  hiScore,
  MILESTONES_REACHED,
  nextTarget,
  PANEL_COLUMNS,
  patchPanel,
  PORTS_PATCHED,
  PROJECT_DONE,
  projectDone,
  projectProgress,
  RELEASE_SHIPPED,
  releaseShipped,
  REPORT_PANEL,
  roundSatisfaction,
  SLA_MET,
  slaMet,
  tagVersion,
  TICKET_PARTS,
  UPLINK_COLUMNS,
  UPLINK_LABEL,
} from './scoreboard';
import { doneItems, NOTES_DURATION, NOTES_WARNING, PRAISE_DURATION, PRAISE_WARNING } from './produktmanagement';
import { drawRoadmapReport } from './produktmanagementArt';
import type { SpriteName, Sprites } from './sprites';
import { CARD_DURATION, CARD_WARNING, closedDeals, CURVE_DURATION } from './vertrieb';
import { drawDealReport } from './vertriebArt';
import { deliveredFigures } from './chefsessel';
import { drawFiguresReport } from './chefsesselArt';
import { finaleShowing } from './finale';
import { drawFinale } from './finaleArt';
import { COCKTAIL_DURATION, endlessFraction, HAMMOCK_DURATION, PENSION_RAISE_PERCENT, RENTENHIMMEL, RETIREMENT_WARNING, WINGS_DURATION } from './rentenhimmel';
import { drawInfinity, drawPension } from './rentenhimmelArt';
import {
  TERMINAL_CLOSE,
  TERMINAL_OPEN,
  terminalPrompt,
  typedCount,
  ZONE_CHANGE_DIM,
  ZONE_CHANGE_SKIP_GRACE,
  zoneChangeTimeline,
  type CableReport,
  type CommitReport,
  type MilestoneReport,
  type TicketReport,
  type ZoneChange,
  type ZoneChangeTimeline,
} from './zoneChange';
import { PIXELS_PER_METER, ZONE_HEIGHT_M, ZONE_NAMES, zoneIndexAt } from './zones';

/**
 * The arcade HUD, drawn straight onto the canvas: it scales with the game and stays sharp, and React
 * does not re-render on every point. The lower sixth of the screen stays free for touch buttons later.
 * Only the score sits outside, in a tab on the top edge of the frame (GameScreen.tsx).
 */
export const FONT_FAMILY = '"Press Start 2P"';

const POPUP_SECONDS = 0.8;
const POPUP_RISE = 40;
const PULSE_SECONDS = 0.15;
const NEXT_BLINK_SECONDS = 1;

const METER = { x: 6, top: 112, bottom: 488, width: 8 };
/** The zone label above the height meter: this far above its top, in 8 px text. */
const METER_LABEL_OFFSET = 14;
/**
 * Lowest y of the score overlay at the top: the zone label above the height meter, below the HI and
 * NEXT lines and SEED. The engine's HUD_COVER must reach at least this far.
 */
export const OVERLAY_BOTTOM = METER.top - METER_LABEL_OFFSET + 8;
const HEART_SIZE = 24;
/** Bars of the power-ups with a duration under the hearts: first one's top, distance, size of their symbols. */
const TIMER_TOP = 38;
const TIMER_SPACING = 10;
const TIMER_ICON = 12;
/** Power-up sprites are drawn in a box of this size. */
const POWER_UP_ICON = 24;
const HEART_SPACING = 28;
const FLASH_SECONDS = 0.3;
/**
 * A UPS bridged a hit: a power cut. The lights go out, flicker back for a moment, go out again and come
 * back slowly, OUTAGE_SECONDS in all. Two dark phases: fewer than three flashes in a second.
 */
export const OUTAGE_SECONDS = 0.9;
const OUTAGE_DARK = 0.85;
/** Ends of the phases: dark, flickering back, dark again; then the lights come back. */
const OUTAGE_PHASES = { cut: 0.1, flicker: 0.18, dark: 0.42 };
const BURST_SECONDS = 0.6;
/** The best-height marker appears once the player is this far below it, e.g. after a parachute fall. */
const BEST_MARKER_DISTANCE = 300;
const RATING_STARS = 5;
/**
 * Points deducted (an escalated priority ticket, a hotfix, an uplink down) drop out of the score tab in
 * red with what it was, and the tab flashes red and shakes (GameScreen.tsx) this long.
 */
const PENALTY_SECONDS = 1.2;
/** What the points deducted were for, before them: "ESKALIERT -100", "HOTFIX -100", "UPLINK DOWN -100", "DEAL VERLOREN -100", "ZUSAGE GEBROCHEN -100", "BUDGET GESTRICHEN -100". */
const PENALTY_LABELS = { escalation: 'ESKALIERT', hotfix: 'HOTFIX', uplinkDown: 'UPLINK DOWN', dealLost: 'DEAL VERLOREN', promiseBroken: 'ZUSAGE GEBROCHEN', budgetCut: 'BUDGET GESTRICHEN' } as const;
export const SCORE_ALARM_SECONDS = 0.6;
const SCORE_SHAKE = 4;
/** The ticket report: its bar fills (and the number counts up) over this time, after a short moment. */
export const REPORT_DELAY = 0.3;
export const REPORT_FILL = 1.2;
const REPORT_BAR = { x: 50, y: 272, width: 300, height: 18 };
/** On the project's progress bar a diamond marks each milestone, like the milestones of a Gantt chart. */
const MILESTONE_DIAMOND = 5;
/**
 * The git graph of the commit report: main's height on the screen, how far the branches are above and
 * below it, the distance of two commits, the size of their rings.
 */
const GIT_GRAPH = { y: 304, lane: 16, step: 11, ring: 4 };
const MERGE_COLORS = ['red', 'violet', 'green'] as const;
/**
 * The patch panel PP-07 of the cable report: its top on the screen, the ears with the screws left and
 * right, the strip with its label at the top, the distance of two ports and two rows, a port's size.
 */
const PATCH_PANEL = { y: 266, ear: 16, top: 14, step: 18, row: 30, port: 14, portHeight: 10, gap: 14 };
/**
 * The "Rückruf" phone the player holds: at the top left beside the speaker, the only free corner (the
 * score tab and NEXT fill the middle, the hearts and their lines the right).
 */
const CALLBACK_ICON = { x: 38, y: 6, size: 22, spacing: 26 };
/** After the landing the handset goes back up on its cord. */
const RETRACT_SECONDS = 0.4;
/** How dark the screen gets during the zone change. */
const ZONE_CHANGE_DARK = 0.6;
/** The terminal window of the zone change, centred on the screen; 8 px characters, monospaced. */
const TERMINAL = { width: 360, height: 112, bar: 18, padding: 10, line: 16, char: 8, radius: 6, centerY: 290 };

interface Banner {
  title: string;
  subtitle?: string;
  age: number;
  duration: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
}

interface Popup {
  text: string;
  x: number;
  y: number;
  age: number;
  /** A small line below, e.g. a commit's hash. */
  sub?: string;
  /** Its colour, if not yellow: red for points lost on "Schnell weiter". */
  color?: string;
}

/** Points deducted (negative), dropping out of the score tab; `label` says why, e.g. HOTFIX. A severance (positive) drops out in gold. */
interface Penalty {
  points: number;
  age: number;
  label: string;
}

/** Deductions this close together show as one, e.g. two priority tickets leaving the screen at once. */
const PENALTY_MERGE_SECONDS = 0.15;

export interface Hud {
  /** Scores of the filled top-10 places, best first. */
  top: readonly number[];
  /** "+50" rising from defeated monsters, in world coordinates. */
  popups: Popup[];
  /** "ESKALIERT -100" dropping out of the score tab after points were deducted. */
  penalties: Penalty[];
  /** Seconds left of the red, shaking score tab after points were deducted. */
  alarm: number;
  /** Seconds left of the score pulse (score tab in GameScreen.tsx). */
  pulse: number;
  /** Place shown in the NEXT line (null = NEW #1); undefined before the first frame. */
  nextRank: number | null | undefined;
  /** Seconds left of the NEXT blink after overtaking a place. */
  nextBlink: number;
  /** Red flash after losing a heart. */
  flash: number;
  /** Seconds left of the power cut after a UPS bridged a hit (`outageDarkness`). */
  outage: number;
  /** Pieces of the heart that just burst, in screen coordinates. */
  particles: Particle[];
  /** Sound switched off (key M): shown as a crossed-out speaker. */
  muted: boolean;
  /** The sound settings are open and the game stands still. */
  paused: boolean;
  /** Zone banner or GO! in the middle of the screen. */
  banner: Banner | null;
  /** The round's seed (seed.ts), small at the top right: whoever notes it can play the same map again. */
  seed: string;
  /** The player's name, for the prompt of the terminal in the zone change. */
  name: string;
  /** The handset going back up after a "Rückruf" landing, from (x, y), the player's top centre then. */
  retract: { x: number; y: number; age: number } | null;
  time: number;
}

export function createHud(top: readonly number[], seed: string, name: string): Hud {
  return { top, popups: [], penalties: [], alarm: 0, pulse: 0, nextRank: undefined, nextBlink: 0, flash: 0, outage: 0, particles: [], muted: false, paused: false, banner: null, seed, name, retract: null, time: 0 };
}

/**
 * Advances the animations and reacts to the events of the last `update`.
 * Returns true when the player just overtook a place of the top 10.
 */
export function updateHud(hud: Hud, state: GameState, dt: number): boolean {
  hud.time += dt;
  hud.pulse = Math.max(0, hud.pulse - dt);
  hud.nextBlink = Math.max(0, hud.nextBlink - dt);
  for (const popup of hud.popups) {
    popup.age += dt;
  }
  hud.popups = hud.popups.filter((p) => p.age < POPUP_SECONDS);
  for (const penalty of hud.penalties) {
    penalty.age += dt;
  }
  hud.penalties = hud.penalties.filter((p) => p.age < PENALTY_SECONDS);
  hud.alarm = Math.max(0, hud.alarm - dt);
  hud.flash = Math.max(0, hud.flash - dt);
  hud.outage = Math.max(0, hud.outage - dt);
  for (const particle of hud.particles) {
    particle.age += dt;
    particle.vy += 600 * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
  }
  hud.particles = hud.particles.filter((p) => p.age < BURST_SECONDS);
  if (hud.banner) {
    hud.banner.age += dt;
    if (hud.banner.age >= hud.banner.duration) {
      hud.banner = null;
    }
  }
  if (hud.retract) {
    hud.retract.age += dt;
    if (hud.retract.age >= RETRACT_SECONDS) {
      hud.retract = null;
    }
  }

  for (const event of state.events) {
    switch (event.type) {
      case 'zoneEnter':
        hud.banner = { title: `ZONE ${event.zone + 1}`, subtitle: ZONE_NAMES[event.zone], age: 0, duration: 2 };
        break;
      case 'introZone':
        // On the way down every name stays readable: one second per zone, no fanfare.
        hud.banner = { title: `ZONE ${event.zone + 1}`, subtitle: ZONE_NAMES[event.zone], age: 0, duration: 1 };
        break;
      case 'introLand':
        hud.banner = { title: 'GO!', age: 0, duration: 1 };
        break;
      case 'cheat':
        hud.banner = event.on ? { title: 'CHEAT ON', subtitle: 'ZONE: TASTE 1-9', age: 0, duration: 2 } : { title: 'CHEAT OFF', age: 0, duration: 1 };
        break;
      case 'zoneChange':
        hud.banner = null; // the zone change shows its own stages
        break;
      case 'recallLand':
        hud.retract = { x: event.x, y: event.y, age: 0 };
        break;
      case 'kill':
      case 'heartBonus':
      case 'points':
      case 'star':
      case 'ticket':
      case 'prio':
      case 'milestone':
      case 'repair':
      case 'cake':
        hud.popups.push({ text: `+${event.points}`, x: event.x, y: event.y, age: 0 });
        hud.pulse = PULSE_SECONDS;
        break;
      case 'cable':
        hud.popups.push({ text: `+${event.points}`, sub: event.port, x: event.x, y: event.y, age: 0 });
        hud.pulse = PULSE_SECONDS;
        break;
      case 'uplink':
        hud.popups.push({ text: `+${event.points}`, sub: 'LINK UP', x: event.x, y: event.y, age: 0 });
        hud.pulse = PULSE_SECONDS;
        break;
      case 'rebuild':
        hud.popups.push(label(`REBUILD +${event.points}`, event.x, event.y));
        hud.pulse = PULSE_SECONDS;
        break;
      case 'ups':
        hud.popups.push(label('USV GELADEN', event.x, event.y));
        break;
      case 'upsSave':
        hud.popups.push(label('STROMAUSFALL ÜBERBRÜCKT', event.x, event.y));
        hud.outage = OUTAGE_SECONDS;
        break;
      case 'commit':
        hud.popups.push({ text: `+${event.points}`, sub: event.hash, x: event.x, y: event.y, age: 0 });
        hud.pulse = PULSE_SECONDS;
        break;
      case 'tag':
        hud.popups.push({ text: `+${event.points}`, sub: tagVersion(event.number), x: event.x, y: event.y, age: 0 });
        hud.pulse = PULSE_SECONDS;
        break;
      case 'merged':
        hud.popups.push(label(`MERGED +${event.points}`, event.x, event.y));
        hud.pulse = PULSE_SECONDS;
        break;
      case 'agent':
        hud.popups.push(label('CLAUDE CODE', event.x, event.y));
        break;
      case 'agentEnd':
        hud.popups.push(label(event.interrupted ? 'ABGEBROCHEN' : 'FERTIG!', event.x, event.y));
        break;
      case 'roadmap':
        hud.popups.push({ text: `+${event.points}`, sub: event.feature, x: event.x, y: event.y, age: 0 });
        hud.pulse = PULSE_SECONDS;
        break;
      case 'promise':
        hud.popups.push({ text: `+${event.points}`, sub: 'KUNDENZUSAGE', x: event.x, y: event.y, age: 0 });
        hud.pulse = PULSE_SECONDS;
        break;
      case 'praise':
        hud.popups.push(label('KUNDENLOB', event.x, event.y));
        break;
      case 'praiseBlock':
        hud.popups.push(label('KUNDENLOB!', event.x, event.y));
        break;
      case 'notes':
        hud.popups.push(label('POST-ITS', event.x, event.y));
        break;
      case 'hurry':
        hud.popups.push({ text: `${event.points}`, x: event.x, y: event.y, age: 0, color: PALETTE.red });
        break;
      case 'later':
        hud.popups.push(label('KOMMT IN Q4', event.x, event.y));
        break;
      // A label rises where it happened, inside the screen.
      case 'laptop':
        hud.popups.push(label('FERNWARTUNG', event.x, event.y));
        break;
      case 'buddy':
        hud.popups.push(label('VERSTÄRKUNG!', event.x, event.y));
        break;
      case 'buddyEnd':
        hud.popups.push(label('TSCHÜSS!', event.x, event.y));
        break;
      case 'deal':
        hud.popups.push({ text: `+${event.points}`, sub: event.sector, x: event.x, y: event.y, age: 0 });
        hud.pulse = PULSE_SECONDS;
        break;
      case 'bigDeal':
        hud.popups.push({ text: `+${event.points}`, sub: 'GROSSAUFTRAG', x: event.x, y: event.y, age: 0 });
        hud.pulse = PULSE_SECONDS;
        break;
      case 'curve':
        hud.popups.push(label('UMSATZ +23 %', event.x, event.y));
        break;
      case 'card':
        hud.popups.push(label('NETWORKING', event.x, event.y));
        break;
      case 'figures':
        hud.popups.push({ text: `+${event.points}`, sub: event.kpi, x: event.x, y: event.y, age: 0 });
        hud.pulse = PULSE_SECONDS;
        break;
      case 'budget':
        hud.popups.push({ text: `+${event.points}`, sub: 'BUDGET 2027', x: event.x, y: event.y, age: 0 });
        hud.pulse = PULSE_SECONDS;
        break;
      case 'goldenChute':
        hud.popups.push(label('GOLDENER FALLSCHIRM', event.x, event.y));
        break;
      case 'severance':
        hud.penalties.push({ points: event.points, age: 0, label: 'ABFINDUNG' });
        hud.pulse = PULSE_SECONDS;
        break;
      // Rentenhimmel.
      case 'hammock':
        hud.popups.push(label('MITTAGSSCHLAF', event.x, event.y));
        break;
      case 'golf':
        hud.popups.push(label('FORE!', event.x, event.y));
        break;
      case 'cocktail':
        hud.popups.push(label('PROST!', event.x, event.y));
        break;
      case 'wings':
        hud.popups.push(label('HALLELUJA!', event.x, event.y));
        break;
      case 'hook':
        hud.popups.push(label('BEISST WAS?', event.x, event.y));
        break;
      case 'raise':
        hud.popups.push(label(`RENTE +${PENSION_RAISE_PERCENT} %`, event.x, event.y));
        break;
      case 'holeInOne':
        hud.popups.push(label(`HOLE IN ONE +${event.points}`, event.x, event.y));
        hud.pulse = PULSE_SECONDS;
        break;
      case 'escalation':
      case 'hotfix':
      case 'uplinkDown':
      case 'dealLost':
      case 'promiseBroken':
      case 'budgetCut': {
        if (event.type === 'dealLost' && event.snatched) {
          hud.popups.push(label('MEINER!', event.x, event.y)); // over the rival who snatched it
        }
        const why = PENALTY_LABELS[event.type];
        const last = hud.penalties.at(-1);
        if (last && last.age < PENALTY_MERGE_SECONDS && last.label === why) {
          last.points += event.points;
          last.age = 0;
        } else {
          hud.penalties.push({ points: event.points, age: 0, label: why });
        }
        hud.alarm = SCORE_ALARM_SECONDS;
        break;
      }
      case 'hurt': {
        hud.flash = FLASH_SECONDS;
        const heart = heartPosition(state.lives);
        for (let i = 0; i < 12; i++) {
          const angle = (i / 12) * Math.PI * 2;
          hud.particles.push({
            x: heart.x + HEART_SIZE / 2,
            y: heart.y + HEART_SIZE / 2,
            vx: Math.cos(angle) * (80 + Math.random() * 60),
            vy: Math.sin(angle) * (80 + Math.random() * 60) - 120,
            age: 0,
          });
        }
        break;
      }
    }
  }

  // Only a better place counts: deducted points can also drop the player back a place.
  const next = nextTarget(hud.top, state.score)?.rank ?? null;
  const overtaken = hud.nextRank !== undefined && (next ?? 0) < (hud.nextRank ?? 0);
  if (overtaken) {
    hud.nextBlink = NEXT_BLINK_SECONDS;
  }
  hud.nextRank = next;
  return overtaken;
}

/** A text popup at (x, y), moved inside the screen: its middle keeps half its width (16 px letters) from the edges. */
function label(text: string, x: number, y: number): Popup {
  const half = (text.length * 16) / 2 + 4;
  return { text, x: Math.min(WORLD_WIDTH - half, Math.max(half, x)), y, age: 0 };
}

/** How dark the screen is `elapsed` seconds into a power cut (0: not at all). */
export function outageDarkness(elapsed: number): number {
  const { cut, flicker, dark } = OUTAGE_PHASES;
  if (elapsed < 0 || elapsed >= OUTAGE_SECONDS) {
    return 0;
  }
  if (elapsed < cut || (elapsed >= flicker && elapsed < dark)) {
    return OUTAGE_DARK;
  }
  if (elapsed < flicker) {
    return 0.2; // the lights flicker back, not quite
  }
  return 0.55 * (1 - (elapsed - dark) / (OUTAGE_SECONDS - dark)) ** 2;
}

/**
 * The power cut after a UPS bridged a hit: the playfield goes dark and flickers (`outageDarkness`). In
 * screen coordinates, over the world but under the popups and the HUD, which run on the UPS.
 */
export function drawOutage(ctx: CanvasRenderingContext2D, hud: Hud) {
  const darkness = outageDarkness(OUTAGE_SECONDS - hud.outage);
  if (hud.outage === 0 || darkness === 0) {
    return;
  }
  ctx.globalAlpha = darkness;
  ctx.fillStyle = PALETTE.black;
  ctx.fillRect(0, 0, 400, 600);
  ctx.globalAlpha = 1;
}

/** Popups live in the world; call with the camera transform applied. */
export function drawPopups(ctx: CanvasRenderingContext2D, hud: Hud) {
  for (const popup of hud.popups) {
    ctx.globalAlpha = 1 - popup.age / POPUP_SECONDS;
    const y = popup.y - (popup.age / POPUP_SECONDS) * POPUP_RISE;
    text(ctx, popup.text, popup.x, y, 16, popup.color ?? PALETTE.yellow, 'center');
    if (popup.sub) {
      text(ctx, popup.sub, popup.x, y + 20, 8, PALETTE.white, 'center');
    }
  }
  ctx.globalAlpha = 1;
}

/** The handset going back up on its cord after the landing; in the world, like the popups. */
export function drawRetract(ctx: CanvasRenderingContext2D, hud: Hud, state: GameState, sprites: Sprites, scale: number) {
  const retract = hud.retract;
  if (!retract) {
    return;
  }
  const t = retract.age / RETRACT_SECONDS;
  const cordTop = state.cameraY + CORD_TOP;
  const from = retract.y + HANDSET_ON_HEAD;
  const to = cordTop - HANDSET_SIZE;
  drawHandsetOnCord(ctx, sprites, scale, retract.x, from + (to - from) * t * t, cordTop);
}

/** Horizontal offset of the shaking score tab, in world pixels (0 when it is still). */
export function scoreShake(hud: Hud): number {
  return hud.alarm > 0 ? Math.sin(hud.time * 70) * SCORE_SHAKE * (hud.alarm / SCORE_ALARM_SECONDS) : 0;
}

/** Draws the HUD in screen coordinates (world pixels without the camera). */
export function drawHud(ctx: CanvasRenderingContext2D, hud: Hud, state: GameState, sprites: Sprites, scale: number) {
  const blinkOn = Math.floor(hud.time * 8) % 2 === 0;
  const center = 200;
  if (finaleShowing(state)) {
    drawZoneChange(ctx, hud, state.zoneChange!, sprites, scale); // the finale has the screen to itself
    return;
  }

  if (hud.flash > 0) {
    ctx.globalAlpha = (hud.flash / FLASH_SECONDS) * 0.4;
    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(0, 0, 400, 600);
    ctx.globalAlpha = 1;
  }

  // HI and NEXT start just below the score tab, which reaches about 26 world pixels into the playfield.
  // They step back while deducted points drop out of the tab over them.
  ctx.globalAlpha = hud.penalties.length > 0 ? 0.25 : 1;
  const hi = hiScore(hud.top, state.score);
  text(ctx, `HI ${formatScore(hi.score)}`, center, 34, 16, hi.beaten && blinkOn ? PALETTE.yellow : PALETTE.white, 'center');

  if (hud.nextBlink === 0 || blinkOn) {
    const next = nextTarget(hud.top, state.score);
    const line = next ? `NEXT #${next.rank} ${formatScore(next.score)}` : 'NEW #1';
    text(ctx, line, center, 56, 16, next ? PALETTE.white : PALETTE.gold, 'center');
  }
  ctx.globalAlpha = 1;
  drawPenalties(ctx, hud);

  drawHearts(ctx, hud, state, sprites, scale);
  for (let i = 0; i < state.callbacks; i++) {
    drawCallback(ctx, hud, sprites, scale, i);
  }
  for (let i = 0; i < state.ups; i++) {
    drawUps(ctx, hud, sprites, scale, i);
  }
  for (let i = 0; i < state.goldenChutes; i++) {
    drawGoldenChute(ctx, hud, sprites, scale, i);
  }
  drawMeter(ctx, state);
  drawSpeaker(ctx, hud.muted);
  if (state.cheat) {
    // Under the hearts and the jetpack bar, as long as the cheat mode is on.
    text(ctx, 'CHEAT', 392, 50, 8, PALETTE.yellow, 'right');
  }
  if (state.phase === 'playing' && !state.stars.final) {
    drawCount(ctx, 'star', `${state.stars.collected}/${STAR_COUNT}`, sprites, scale);
  } else if (state.phase === 'playing' && state.zone === 1 && !state.tickets.final) {
    drawCount(ctx, 'ticket', `${state.tickets.fixed}/${TICKET_TOTAL}`, sprites, scale);
  } else if (state.phase === 'playing' && state.zone === 2 && !state.milestones.final) {
    drawCount(ctx, 'milestone', `${state.milestones.reached}/${MILESTONE_COUNT}`, sprites, scale);
  } else if (state.phase === 'playing' && state.zone === 3 && !state.commits.final) {
    drawCount(ctx, 'commit-blue', `${mergedCommits(state)}/${COMMIT_TOTAL}`, sprites, scale);
  } else if (state.phase === 'playing' && state.zone === 4 && !state.cables.final) {
    drawCount(ctx, 'cable-blue', `${patchedCables(state)}/${CABLE_TOTAL}`, sprites, scale);
  } else if (state.phase === 'playing' && state.zone === 5 && !state.deals.final) {
    drawCount(ctx, 'deal', `${closedDeals(state)}/${DEAL_TOTAL}`, sprites, scale);
  } else if (state.phase === 'playing' && state.zone === 6 && !state.roadmap.final) {
    drawCount(ctx, 'roadmap-yellow', `${doneItems(state)}/${ROADMAP_TOTAL}`, sprites, scale);
  } else if (state.phase === 'playing' && state.zone === 7 && !state.figures.final) {
    drawCount(ctx, 'figures', `${deliveredFigures(state)}/${FIGURES_TOTAL}`, sprites, scale);
  }
  // Below the NEXT line, which reaches x = 320: a long seed at y = 50 would run into it.
  text(ctx, `SEED ${hud.seed}`, 392, 78, 8, PALETTE.white, 'right');
  drawPension(ctx, state, sprites, scale); // Rentenhimmel: RENTE +15 %, under the seed

  if (hud.banner) {
    const { title, subtitle } = hud.banner;
    text(ctx, title, center, 236, 32, subtitle ? PALETTE.white : PALETTE.yellow, 'center');
    if (subtitle) {
      text(ctx, subtitle, center, 276, 16, PALETTE.yellow, 'center');
    }
  }
  if (state.zoneChange) {
    drawZoneChange(ctx, hud, state.zoneChange, sprites, scale);
  }
  if (hud.paused) {
    text(ctx, 'PAUSE', center, 300, 32, PALETTE.yellow, 'center');
  }
  if (skippable(state) && Math.floor(hud.time * 2) % 2 === 0) {
    text(ctx, 'SPACE > SKIP', center, 560, 8, PALETTE.white, 'center');
  }
}

/** The intro and the zone change (after a moment, until its window closes) can be skipped. */
function skippable(state: GameState): boolean {
  const change = state.zoneChange;
  if (!change) {
    return state.phase === 'intro';
  }
  if (change.finale && change.finale.stage !== 'terminal') {
    return false; // the finale says itself what can be skipped
  }
  return change.time >= ZONE_CHANGE_SKIP_GRACE && change.time < zoneChangeTimeline(change.zone, change.summary).close;
}

/** A "Rückruf" phone the player holds (`index`: the first or the second), beside the speaker; it rings now and then. */
function drawCallback(ctx: CanvasRenderingContext2D, hud: Hud, sprites: Sprites, scale: number, index: number) {
  const { x, y, size, spacing } = CALLBACK_ICON;
  ctx.save();
  ctx.translate(x + index * spacing + size / 2, y + size / 2);
  ctx.rotate(ringAngle(hud.time + index * 0.4)); // not both in step
  ctx.scale(size / HANDSET_SIZE, size / HANDSET_SIZE);
  sprites.draw(ctx, 'callback', -HANDSET_SIZE / 2, -HANDSET_SIZE / 2, scale);
  ctx.restore();
}

/**
 * A UPS the player holds (`index`: the first or the second): a battery in a row under the "Rückruf"
 * phones (beside them the score tab could cover it); a glint runs over it now and then.
 */
function drawUps(ctx: CanvasRenderingContext2D, hud: Hud, sprites: Sprites, scale: number, index: number) {
  const { x, size, spacing } = CALLBACK_ICON;
  const left = x + index * spacing;
  const y = CALLBACK_ICON.y + spacing;
  ctx.save();
  ctx.translate(left, y);
  ctx.scale(size / POWER_UP_ICON, size / POWER_UP_ICON);
  sprites.draw(ctx, 'ups', 0, 0, scale * (size / POWER_UP_ICON));
  ctx.restore();
  // Every two seconds a glint runs over it: it is charged and ready.
  const glint = ((hud.time + index * 0.3) % 2) / 0.4;
  if (glint < 1) {
    ctx.globalAlpha = 0.5 * Math.sin(glint * Math.PI);
    ctx.fillStyle = PALETTE.white;
    ctx.fillRect(left + 3 + glint * (size - 8), y + 7, 3, size - 13);
    ctx.globalAlpha = 1;
  }
}

/**
 * A golden parachute the player holds: in a third row under the UPS (beside the "Rückruf" phones the
 * score tab could cover it); it sways a little, and a glint runs over it now and then.
 */
function drawGoldenChute(ctx: CanvasRenderingContext2D, hud: Hud, sprites: Sprites, scale: number, index: number) {
  const { x, size, spacing } = CALLBACK_ICON;
  const left = x + index * spacing;
  const y = CALLBACK_ICON.y + 2 * spacing;
  ctx.save();
  ctx.translate(left + size / 2, y);
  ctx.rotate(Math.sin(hud.time * 2 + index) * 0.1);
  ctx.scale(size / POWER_UP_ICON, size / POWER_UP_ICON);
  sprites.draw(ctx, 'goldenChute', -POWER_UP_ICON / 2, 0, scale * (size / POWER_UP_ICON));
  ctx.restore();
  const glint = ((hud.time + index * 0.3) % 2.5) / 0.4;
  if (glint < 1) {
    ctx.globalAlpha = 0.6 * Math.sin(glint * Math.PI);
    ctx.fillStyle = PALETTE.white;
    ctx.fillRect(left + 3 + glint * (size - 8), y + 3, 2, size / 2 - 3);
    ctx.globalAlpha = 1;
  }
}

/**
 * The zone change (zoneChange.ts): the screen dims; after the hotline its customer satisfaction, after
 * Professional Service its ticket report, after Projektmanagement its milestones, after Development its
 * commits, after Operations its patch cables; then the terminal opens, the command is typed and the window closes again over the start of
 * the zone.
 */
function drawZoneChange(ctx: CanvasRenderingContext2D, hud: Hud, change: ZoneChange, sprites: Sprites, scale: number) {
  if (change.finale && change.finale.stage !== 'terminal') {
    // The finale (finaleArt.ts); its review shows the reports as their pauses did.
    drawFinale(ctx, hud, change.finale, (report) => drawZoneChange(ctx, hud, report, sprites, scale));
    return;
  }
  const timeline = zoneChangeTimeline(change.zone, change.summary);
  const time = change.time;
  const fadeIn = Math.min(1, time / ZONE_CHANGE_DIM);
  const closing = clamp01((time - timeline.close) / TERMINAL_CLOSE);
  ctx.globalAlpha = ZONE_CHANGE_DARK * fadeIn * (1 - closing);
  ctx.fillStyle = PALETTE.black;
  ctx.fillRect(0, 0, 400, 600);

  const center = 200;
  const summary = change.summary;
  if (summary !== null && time < timeline.summaryEnd) {
    ctx.globalAlpha = Math.min(fadeIn, (timeline.summaryEnd - time) / ZONE_CHANGE_DIM);
    if (summary.kind === 'satisfaction') {
      text(ctx, `${ZONE_NAMES[change.zone - 1]} GESCHAFFT!`, center, 196, 16, PALETTE.white, 'center');
      text(ctx, formatSatisfaction(summary.rating), center, 236, 32, PALETTE.white, 'center');
      text(ctx, 'KUNDENZUFRIEDENHEIT', center, 276, 16, PALETTE.yellow, 'center');
      drawRating(ctx, summary.rating, center, 300, sprites, scale);
      text(ctx, `${formatCount(summary.stars.collected, summary.stars.total)} STERNE`, center, 352, 16, PALETTE.white, 'center');
    } else if (summary.kind === 'tickets') {
      drawTicketReport(ctx, summary.report, ZONE_NAMES[change.zone - 1], time - ZONE_CHANGE_DIM);
    } else if (summary.kind === 'milestones') {
      drawMilestoneReport(ctx, summary.report, ZONE_NAMES[change.zone - 1], time - ZONE_CHANGE_DIM);
    } else if (summary.kind === 'commits') {
      drawCommitReport(ctx, summary.report, ZONE_NAMES[change.zone - 1], time - ZONE_CHANGE_DIM);
    } else if (summary.kind === 'cables') {
      drawCableReport(ctx, summary.report, ZONE_NAMES[change.zone - 1], time - ZONE_CHANGE_DIM);
    } else if (summary.kind === 'deals') {
      drawDealReport(ctx, summary.report, ZONE_NAMES[change.zone - 1], time - ZONE_CHANGE_DIM, sprites, scale);
    } else if (summary.kind === 'roadmap') {
      drawRoadmapReport(ctx, summary.report, ZONE_NAMES[change.zone - 1], time - ZONE_CHANGE_DIM);
    } else {
      drawFiguresReport(ctx, summary.report, ZONE_NAMES[change.zone - 1], time - ZONE_CHANGE_DIM, sprites, scale);
    }
  }
  ctx.globalAlpha = 1;

  const opening = clamp01((time - timeline.summaryEnd) / TERMINAL_OPEN);
  const size = (1 - (1 - opening) ** 3) * (1 - closing ** 2);
  if (size > 0) {
    drawTerminal(ctx, hud, timeline, time, size);
  }
}

/**
 * A terminal window: title bar with the three dots, the prompt `<name>@jump:~>` and the command as
 * far as typed, wrapped where the line is full, with a block cursor. `size` (0 to 1) scales the window
 * around its centre while it opens and closes.
 */
function drawTerminal(ctx: CanvasRenderingContext2D, hud: Hud, timeline: ZoneChangeTimeline, time: number, size: number) {
  const { width, height, bar, padding, line, char, radius, centerY } = TERMINAL;
  ctx.save();
  ctx.translate(200, centerY);
  ctx.scale(size, size);
  ctx.translate(-width / 2, -height / 2);
  ctx.globalAlpha = Math.min(1, size * 2);

  ctx.fillStyle = PALETTE.black;
  ctx.beginPath();
  ctx.roundRect(4, 4, width, height, radius);
  ctx.fill();
  ctx.fillStyle = PALETTE.night;
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, radius);
  ctx.fill();
  ctx.fillStyle = PALETTE.slate;
  ctx.beginPath();
  ctx.roundRect(0, 0, width, bar, [radius, radius, 0, 0]);
  ctx.fill();
  [PALETTE.red, PALETTE.yellow, PALETTE.green].forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(12 + i * 12, bar / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  });
  const prompt = terminalPrompt(hud.name);
  ctx.font = `${char}px ${FONT_FAMILY}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.grey;
  ctx.fillText(prompt.slice(0, -1), width / 2, (bar - char) / 2 + 1); // title: name@jump:~
  ctx.strokeStyle = PALETTE.greyDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, radius);
  ctx.stroke();

  // The prompt in colour (name@jump green, ~ blue), the command white; one character per cell.
  const host = prompt.length - ':~>'.length;
  const typed = timeline.command.slice(0, typedCount(timeline, time));
  const cells = [...prompt, ' ', ...typed].map((c, i) => ({ c, color: i < host ? PALETTE.neon : i < host + 2 ? PALETTE.blue : PALETTE.white }));
  const columns = Math.floor((width - 2 * padding) / char);
  ctx.textAlign = 'left';
  cells.forEach(({ c, color }, i) => {
    ctx.fillStyle = color;
    ctx.fillText(c, padding + (i % columns) * char, bar + padding + Math.floor(i / columns) * line);
  });
  // After Enter the terminal's answer, in yellow, wrapped at the words (only before Rentenhimmel).
  const entered = time >= timeline.enter;
  const answer = entered && timeline.output ? wrapWords(timeline.output, columns) : [];
  const answerRow = Math.ceil(cells.length / columns);
  ctx.fillStyle = PALETTE.yellow;
  answer.forEach((row, r) => [...row].forEach((c, i) => ctx.fillText(c, padding + i * char, bar + padding + (answerRow + r) * line)));
  // The cursor: after Enter at the start of the next line; it blinks while nobody types.
  const cell = entered ? (answerRow + answer.length) * columns : cells.length;
  const typing = time >= timeline.keys[0] - 0.1 && time < timeline.keys[timeline.keys.length - 1] + 0.1;
  if (typing || Math.floor(time * 2.5) % 2 === 0) {
    ctx.fillStyle = PALETTE.white;
    ctx.fillRect(padding + (cell % columns) * char, bar + padding + Math.floor(cell / columns) * line - 1, char, char + 2);
  }
  ctx.restore();
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** `text` in rows of at most `columns` characters, broken between words. */
export function wrapWords(text: string, columns: number): string[] {
  const rows: string[] = [];
  for (const word of text.split(' ')) {
    const last = rows.length - 1;
    if (last >= 0 && rows[last].length + 1 + word.length <= columns) {
      rows[last] += ` ${word}`;
    } else {
      rows.push(word);
    }
  }
  return rows;
}

/** The bars of Rentenhimmel's power-ups with a duration: the cocktail (pink), the hammock (yellow), the angel wings (white). */
function retirementTimers(state: GameState) {
  const { cocktail, hammock, wings } = state.retirement;
  return [
    { left: cocktail / COCKTAIL_DURATION, color: PALETTE.pink, icon: 'cocktail' as const, blink: cocktail < RETIREMENT_WARNING },
    { left: hammock / HAMMOCK_DURATION, color: PALETTE.yellow, icon: 'hammock' as const, blink: hammock < RETIREMENT_WARNING },
    { left: wings / WINGS_DURATION, color: PALETTE.white, icon: 'wings' as const, blink: wings < RETIREMENT_WARNING },
  ];
}

/** Small speaker at the top left; crossed out while the sound is off. A click on it opens the sound settings (GameScreen). */
function drawSpeaker(ctx: CanvasRenderingContext2D, muted: boolean) {
  ctx.save();
  ctx.translate(8, 10);
  ctx.fillStyle = PALETTE.white;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.lineTo(4, 5);
  ctx.lineTo(9, 1);
  ctx.lineTo(9, 15);
  ctx.lineTo(4, 11);
  ctx.lineTo(0, 11);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.strokeStyle = muted ? PALETTE.red : PALETTE.white;
  ctx.beginPath();
  if (muted) {
    ctx.moveTo(12, 4);
    ctx.lineTo(19, 12);
    ctx.moveTo(19, 4);
    ctx.lineTo(12, 12);
  } else {
    ctx.arc(10, 8, 4, -0.9, 0.9);
    ctx.moveTo(15.5, 2.5);
    ctx.arc(10, 8, 8, -0.75, 0.75);
  }
  ctx.stroke();
  ctx.restore();
}

/** Top left corner of heart `index` (0 = leftmost) at the top right of the screen. */
function heartPosition(index: number): { x: number; y: number } {
  return { x: 400 - 8 - (MAX_LIVES - index) * HEART_SPACING + (HEART_SPACING - HEART_SIZE), y: 10 };
}

/** Filled hearts for the lives left, outlines for the lost ones; the last one pulses. */
function drawHearts(ctx: CanvasRenderingContext2D, hud: Hud, state: GameState, sprites: Sprites, scale: number) {
  for (let i = 0; i < MAX_LIVES; i++) {
    const { x, y } = heartPosition(i);
    const filled = i < state.lives;
    const pulse = filled && state.lives === 1 ? 1 + 0.15 * Math.abs(Math.sin(hud.time * 6)) : 1;
    ctx.save();
    ctx.translate(x + HEART_SIZE / 2, y + HEART_SIZE / 2);
    ctx.scale(pulse, pulse);
    sprites.draw(ctx, filled ? 'heart' : 'heart-empty', -HEART_SIZE / 2, -HEART_SIZE / 2, scale * pulse);
    ctx.restore();
  }
  drawTimers(ctx, hud, state, sprites, scale);
  ctx.fillStyle = PALETTE.red;
  for (const particle of hud.particles) {
    ctx.globalAlpha = 1 - particle.age / BURST_SECONDS;
    ctx.fillRect(particle.x - 2, particle.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

/**
 * What the current zone collects, small under the hearts (between CHEAT and SEED), as collected of all
 * so far: the rating stars of the hotline and the tickets of Professional Service of those passed
 * (collected and missed, "12/15"), the milestones of Projektmanagement of the plan ("3/10"), the
 * merged commits of Development of all ("12/30").
 */
function drawCount(ctx: CanvasRenderingContext2D, sprite: SpriteName, value: string, sprites: Sprites, scale: number) {
  const right = 392;
  text(ctx, value, right, 64, 8, PALETTE.white, 'right');
  ctx.save();
  ctx.translate(right - value.length * 8 - 15, 61);
  ctx.scale(0.5, 0.5);
  sprites.draw(ctx, sprite, 0, 0, scale);
  ctx.restore();
}

/**
 * Time left of the power-ups with a duration, as bars under the hearts, one below the other, each
 * with its symbol in front: the jetpack, the toolbox, remote maintenance, the team mate, Claude Code,
 * the revenue curve, the business card, customer praise, the post-it pad, the cocktail, the hammock and
 * the angel wings. All but the jetpack's and the curve's blink shortly before they run out.
 */
function drawTimers(ctx: CanvasRenderingContext2D, hud: Hud, state: GameState, sprites: Sprites, scale: number) {
  const timers = [
    { left: state.jetpack / JETPACK_DURATION, color: PALETTE.orange, icon: 'jetpack' as const, blink: false },
    { left: state.toolbox / TOOLBOX_DURATION, color: PALETTE.blue, icon: 'toolbox' as const, blink: state.toolbox < TOOLBOX_WARNING },
    { left: state.remote / REMOTE_DURATION, color: PALETTE.teal, icon: 'laptop' as const, blink: state.remote < REMOTE_WARNING },
    { left: (state.buddy?.time ?? 0) / BUDDY_DURATION, color: PALETTE.violet, icon: 'buddy' as const, blink: (state.buddy?.time ?? 0) < BUDDY_WARNING },
    { left: agentPlays(state) ? state.agent!.time / AGENT_DURATION : 0, color: PALETTE.claude, icon: 'agent' as const, blink: (state.agent?.time ?? 0) < AGENT_WARNING },
    { left: state.curve / CURVE_DURATION, color: PALETTE.green, icon: 'curve' as const, blink: false },
    { left: state.card / CARD_DURATION, color: PALETTE.blueDark, icon: 'card' as const, blink: state.card < CARD_WARNING },
    { left: state.praise / PRAISE_DURATION, color: PALETTE.pink, icon: 'praise' as const, blink: state.praise < PRAISE_WARNING },
    { left: state.notes / NOTES_DURATION, color: PALETTE.yellow, icon: 'notes' as const, blink: state.notes < NOTES_WARNING },
    ...retirementTimers(state),
  ].filter((timer) => timer.left > 0);
  const { x } = heartPosition(0);
  const width = MAX_LIVES * HEART_SPACING - (HEART_SPACING - HEART_SIZE);
  timers.forEach((timer, i) => {
    const y = TIMER_TOP + i * TIMER_SPACING;
    ctx.save();
    ctx.translate(x - TIMER_ICON - 3, y + 3 - TIMER_ICON / 2);
    ctx.scale(TIMER_ICON / POWER_UP_ICON, TIMER_ICON / POWER_UP_ICON);
    sprites.draw(ctx, timer.icon, 0, 0, scale * (TIMER_ICON / POWER_UP_ICON));
    ctx.restore();
    if (timer.blink && Math.floor(hud.time * 8) % 2 === 0) {
      return;
    }
    ctx.fillStyle = PALETTE.black;
    ctx.fillRect(x, y, width, 6);
    ctx.fillStyle = timer.color;
    ctx.fillRect(x, y, width * timer.left, 6);
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, width, 6);
  });
}

/** Deducted points drop out of the score tab in red and fade, over the HI and NEXT lines, with why: "HOTFIX -100". */
function drawPenalties(ctx: CanvasRenderingContext2D, hud: Hud) {
  for (const penalty of hud.penalties) {
    const t = penalty.age / PENALTY_SECONDS;
    ctx.globalAlpha = Math.min(1, 3 * (1 - t));
    const gain = penalty.points > 0; // the severance of the golden parachute
    text(ctx, `${penalty.label} ${gain ? '+' : ''}${penalty.points}`, 200, 30 + 30 * Math.sqrt(t), 16, gain ? PALETTE.gold : PALETTE.red, 'center');
  }
  ctx.globalAlpha = 1;
}

/**
 * The ticket report after Professional Service: "42 STÖRUNGEN BEHOBEN!" and a bar in traffic-light
 * colours (fixed, left open, escalated) with a legend. The bar fills from the left while the number
 * counts up. `time` in seconds since the report appeared.
 */
function drawTicketReport(ctx: CanvasRenderingContext2D, report: TicketReport, zoneName: string, time: number) {
  const center = 200;
  const fill = clamp01((time - REPORT_DELAY) / REPORT_FILL);
  text(ctx, zoneName, center, 136, 16, PALETTE.white, 'center');
  text(ctx, 'GESCHAFFT!', center, 158, 16, PALETTE.white, 'center');
  const total = TICKET_TOTAL;
  text(ctx, formatCount(Math.round(report.fixed * fill), total), center, 196, 32, PALETTE.white, 'center');
  text(ctx, `${fixedLabel(report.fixed)}!`, center, 238, 16, PALETTE.yellow, 'center');

  const { x, y, width, height } = REPORT_BAR;
  ctx.fillStyle = PALETTE.black;
  ctx.fillRect(x, y, width, height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width * fill, height);
  ctx.clip();
  let left = x;
  for (const part of TICKET_PARTS) {
    const segment = (width * report[part.key]) / total;
    ctx.fillStyle = part.color;
    ctx.fillRect(left, y, segment, height);
    left += segment;
  }
  ctx.restore();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, width, height);

  // Legend: a coloured box, the count and what it means; centred as one line.
  const items = TICKET_PARTS.map((part) => ({ color: part.color, label: `${report[part.key]} ${part.label}` }));
  const box = 8;
  const gap = 16;
  const itemWidth = (label: string) => box + 6 + label.length * 8;
  let itemX = center - (items.reduce((sum, item) => sum + itemWidth(item.label), 0) + gap * (items.length - 1)) / 2;
  const legendY = y + height + 12;
  for (const { color, label } of items) {
    ctx.fillStyle = color;
    ctx.fillRect(itemX, legendY, box, box);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(itemX, legendY, box, box);
    text(ctx, label, itemX + box + 6, legendY, 8, PALETTE.white);
    itemX += itemWidth(label) + gap;
  }
}

/**
 * The milestones after Projektmanagement: "7 / 10" counts up, "MEILENSTEINE ERREICHT" below, and the
 * project's progress: a bar like a task in a Gantt chart that fills from the left, a diamond per
 * milestone (red as far as reached) and the percentage. With all of them reached, once the bar is full,
 * "PROJEKT ABGESCHLOSSEN!" comes in below it in gold. `time` in seconds since the report appeared.
 */
function drawMilestoneReport(ctx: CanvasRenderingContext2D, report: MilestoneReport, zoneName: string, time: number) {
  const center = 200;
  const fill = clamp01((time - REPORT_DELAY) / REPORT_FILL);
  const reached = Math.round(report.reached * fill);
  text(ctx, zoneName, center, 136, 16, PALETTE.white, 'center');
  text(ctx, 'GESCHAFFT!', center, 158, 16, PALETTE.white, 'center');
  text(ctx, formatMilestones({ ...report, reached }), center, 196, 32, PALETTE.white, 'center');
  text(ctx, MILESTONES_REACHED, center, 238, 16, PALETTE.yellow, 'center');

  const { x, y, width, height } = REPORT_BAR;
  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, height / 2);
  ctx.fill();
  const done = (width * reached) / report.total;
  if (done > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, height / 2);
    ctx.clip();
    ctx.fillStyle = PALETTE.violet;
    ctx.fillRect(x, y, done, height);
    ctx.fillStyle = PALETTE.violetDark;
    ctx.fillRect(x, y + height - 5, done, 5);
    ctx.restore();
  }
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, height / 2);
  ctx.stroke();
  for (let i = 0; i < report.total; i++) {
    const cx = x + (width * (i + 0.5)) / report.total; // in the middle of its share of the bar
    const cy = y + height / 2;
    ctx.fillStyle = i < reached ? PALETTE.red : PALETTE.grey;
    ctx.beginPath();
    ctx.moveTo(cx, cy - MILESTONE_DIAMOND);
    ctx.lineTo(cx + MILESTONE_DIAMOND, cy);
    ctx.lineTo(cx, cy + MILESTONE_DIAMOND);
    ctx.lineTo(cx - MILESTONE_DIAMOND, cy);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  text(ctx, `PROJEKTFORTSCHRITT ${projectProgress({ ...report, reached })} %`, center, y + height + 12, 8, PALETTE.white, 'center');
  if (projectDone(report) && fill === 1) {
    // The bar is full: comes in big and settles, like a stamp.
    const size = 1 + 0.6 * Math.max(0, 1 - (time - REPORT_DELAY - REPORT_FILL) / 0.25);
    ctx.save();
    ctx.translate(center, y + height + 44);
    ctx.scale(size, size);
    text(ctx, PROJECT_DONE, 0, -8, 16, PALETTE.gold, 'center');
    ctx.restore();
  }
}

/**
 * The commits after Development: "23 / 30" counts up, "COMMITS GEMERGT" below, and the round as a git
 * graph that is drawn from the left: merged commits on branches that curve back into main, those not
 * pushed grey on branches that break off, the release tags as yellow labels, missed ones as red
 * "hotfix". With every release tag collected, once the graph is drawn, "RELEASE AUSGELIEFERT!" comes in
 * below it in gold. `time` in seconds since the report appeared.
 */
function drawCommitReport(ctx: CanvasRenderingContext2D, report: CommitReport, zoneName: string, time: number) {
  const center = 200;
  const fill = clamp01((time - REPORT_DELAY) / REPORT_FILL);
  text(ctx, zoneName, center, 136, 16, PALETTE.white, 'center');
  text(ctx, 'GESCHAFFT!', center, 158, 16, PALETTE.white, 'center');
  text(ctx, formatCommits({ ...report, merged: Math.round(report.merged * fill) }), center, 196, 32, PALETTE.white, 'center');
  text(ctx, COMMITS_MERGED, center, 238, 16, PALETTE.yellow, 'center');
  drawGitGraph(ctx, report, fill);
  text(ctx, commitLegend(report), center, GIT_GRAPH.y + 44, 8, PALETTE.white, 'center');
  if (releaseShipped(report) && fill === 1) {
    // The graph is drawn: comes in big and settles, like a stamp.
    const size = 1 + 0.6 * Math.max(0, 1 - (time - REPORT_DELAY - REPORT_FILL) / 0.25);
    ctx.save();
    ctx.translate(center, GIT_GRAPH.y + 74);
    ctx.scale(size, size);
    text(ctx, RELEASE_SHIPPED, 0, -8, 16, PALETTE.gold, 'center');
    ctx.restore();
  }
}

/**
 * The git graph of the commit report (`gitGraph`), centred on the screen, drawn from the left as far as
 * `fill` (0 to 1): main in blue, the side branches in their colours, the rings of the commits.
 */
function drawGitGraph(ctx: CanvasRenderingContext2D, report: CommitReport, fill: number) {
  const { y, lane, step, ring } = GIT_GRAPH;
  const width = (report.total - 1) * step;
  const left = 200 - width / 2;
  const { nodes, branches } = gitGraph(report, step);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left - step, y - 60, (width + 2 * step) * fill, 120);
  ctx.clip();
  ctx.lineCap = 'round';
  const line = (color: string, draw: () => void) => {
    ctx.beginPath();
    draw();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();
  };
  line(GIT_COLORS.blue, () => {
    ctx.moveTo(left - step, y);
    ctx.lineTo(left + width + step, y);
  });
  let merges = 0;
  for (const branch of branches) {
    const from = left + branch.from;
    const to = left + branch.to;
    const at = y + branch.lane * lane;
    const merged = branch.lane < 0;
    // The merged branches take turns in the branch colours of the background picture.
    line(merged ? GIT_COLORS[MERGE_COLORS[merges++ % MERGE_COLORS.length]] : PALETTE.grey, () => {
      // Out of main half a step before its first commit; back into main half a step after the last,
      // or broken off there.
      ctx.moveTo(from - step, y);
      ctx.bezierCurveTo(from - step / 2, y, from - step / 2, at, from, at);
      ctx.lineTo(to, at);
      if (merged) {
        ctx.bezierCurveTo(to + step / 2, at, to + step / 2, y, to + step, y);
      } else {
        ctx.lineTo(to + step / 2, at);
      }
    });
  }
  for (const node of nodes) {
    const x = left + node.x;
    const at = y + node.lane * lane;
    ctx.beginPath();
    ctx.arc(x, at, ring, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.night;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = node.status === 'missed' ? PALETTE.grey : node.status === 'open' ? PALETTE.greyDark : (GIT_COLORS[node.color] ?? PALETTE.white);
    ctx.stroke();
    if (node.tag && node.status !== 'open') {
      const merged = node.status === 'merged';
      drawTagLabel(ctx, merged ? tagVersion(node.number) : 'hotfix', x, merged ? at - ring - 14 : at + ring + 4, merged ? PALETTE.yellow : PALETTE.red);
    }
  }
  ctx.restore();
}

/**
 * The patch cables after Operations: "27 / 30" counts up, "PORTS GEPATCHT" below, and the patch panel
 * PP-07 in the style of the background, whose ports fill in the order the cables lay: a patched copper
 * port with its plug in its colour and a green LED, an uplink port with its orange fibre plug glowing, an
 * open one empty with a red LED. With every uplink up, once the panel is full, "SLA ERFÜLLT!" comes in
 * below it in gold. `time` in seconds since the report appeared.
 */
function drawCableReport(ctx: CanvasRenderingContext2D, report: CableReport, zoneName: string, time: number) {
  const center = 200;
  const fill = clamp01((time - REPORT_DELAY) / REPORT_FILL);
  text(ctx, zoneName, center, 136, 16, PALETTE.white, 'center');
  text(ctx, 'GESCHAFFT!', center, 158, 16, PALETTE.white, 'center');
  const shown = Math.floor(fill * report.total);
  const patched = report.items.slice(0, shown).filter((item) => item.status === 'patched').length;
  text(ctx, formatCables({ ...report, patched: fill === 1 ? report.patched : patched }), center, 196, 32, PALETTE.white, 'center');
  text(ctx, PORTS_PATCHED, center, 238, 16, PALETTE.yellow, 'center');
  const bottom = drawPatchPanel(ctx, report, shown);
  text(ctx, cableLegend(report), center, bottom + 10, 8, PALETTE.white, 'center');
  if (slaMet(report) && fill === 1) {
    // The panel is full: comes in big and settles, like a stamp.
    const size = 1 + 0.6 * Math.max(0, 1 - (time - REPORT_DELAY - REPORT_FILL) / 0.25);
    ctx.save();
    ctx.translate(center, bottom + 40);
    ctx.scale(size, size);
    text(ctx, SLA_MET, 0, -8, 16, PALETTE.gold, 'center');
    ctx.restore();
  }
}

/**
 * The patch panel PP-07 of the cable report (`patchPanel`), centred on the screen: the copper ports on
 * the left, the block of uplink ports on the right, a seam between them. The ports of the first `shown`
 * cables in the order they lay are filled in; once all are, the ports nothing was ever placed for show
 * red too. Returns the y of its bottom edge.
 */
function drawPatchPanel(ctx: CanvasRenderingContext2D, report: CableReport, shown: number): number {
  const { y, ear, top, step, row, port, gap } = PATCH_PANEL;
  const ports = patchPanel(report);
  const rows = Math.max(...ports.map((p) => p.row)) + 1;
  const copperWidth = PANEL_COLUMNS * step;
  const width = ear + copperWidth + gap + UPLINK_COLUMNS * step + ear;
  const height = top + rows * row;
  const left = 200 - width / 2;
  const uplinkLeft = left + ear + copperWidth + gap;
  ctx.fillStyle = PALETTE.rackPanel;
  ctx.strokeStyle = PALETTE.greyDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(left, y, width, height, 3);
  ctx.fill();
  ctx.stroke();
  // The ears with their screws, as the panels of the rack behind.
  for (const x of [left + ear / 2, left + width - ear / 2]) {
    for (const screwY of [y + 12, y + height - 12]) {
      ctx.fillStyle = PALETTE.grey;
      ctx.beginPath();
      ctx.arc(x, screwY, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.greyDark;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 2, screwY);
      ctx.lineTo(x + 2, screwY);
      ctx.stroke();
    }
  }
  // The seam between the copper ports and the uplink module.
  ctx.strokeStyle = PALETTE.black;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(uplinkLeft - gap / 2, y + 3);
  ctx.lineTo(uplinkLeft - gap / 2, y + height - 3);
  ctx.stroke();
  text(ctx, REPORT_PANEL, left + ear + 2, y + 3, 8, PALETTE.white);
  text(ctx, UPLINK_LABEL, uplinkLeft + (UPLINK_COLUMNS * step) / 2, y + 3, 8, PALETTE.orange, 'center');
  for (const p of ports) {
    const x = (p.uplink ? uplinkLeft : left + ear) + p.column * step + (step - port) / 2;
    const portY = y + top + p.row * row + 6;
    const item = p.order < shown || shown >= report.total ? p.item : undefined;
    const patched = item?.status === 'patched';
    if (p.uplink) {
      drawUplinkPort(ctx, x, portY, patched);
    } else {
      drawCopperPort(ctx, x, portY, patched ? (PATCH_COLORS[item.color] ?? PALETTE.blue) : null);
    }
    // The LED above it, over an uplink's glow: dark until it is filled in, then green or red.
    ctx.fillStyle = item === undefined ? PALETTE.greyDark : patched ? PALETTE.neon : PALETTE.red;
    ctx.beginPath();
    ctx.arc(x + port / 2, portY - 4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  return y + height;
}

/** A copper port of the report's patch panel at x, y: a dark hole with a light rim; with a cable (`color`) its plug and the cable hanging down. */
function drawCopperPort(ctx: CanvasRenderingContext2D, x: number, y: number, color: string | null) {
  const { port, portHeight } = PATCH_PANEL;
  ctx.fillStyle = PALETTE.black;
  ctx.fillRect(x, y, port, portHeight);
  ctx.strokeStyle = PALETTE.grey;
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, port, portHeight);
  if (color === null) {
    return;
  }
  ctx.fillStyle = color;
  ctx.strokeStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 1, port - 4, portHeight - 1, 1);
  ctx.fill();
  ctx.stroke();
  drawHangingCable(ctx, x + port / 2, y + portHeight, color, 2.5);
}

/**
 * An uplink port of the report's patch panel at x, y: an LC duplex adapter, teal, with its two openings;
 * patched, the two cream plugs sit in them, the port glows orange and the orange fibre hangs down.
 */
function drawUplinkPort(ctx: CanvasRenderingContext2D, x: number, y: number, patched: boolean) {
  const { port, portHeight } = PATCH_PANEL;
  if (patched) {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = PALETTE.orange;
    ctx.beginPath();
    ctx.arc(x + port / 2, y + portHeight / 2, port * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = PALETTE.teal;
  ctx.strokeStyle = PALETTE.black;
  ctx.lineWidth = 1;
  ctx.fillRect(x, y, port, portHeight);
  ctx.strokeRect(x, y, port, portHeight);
  for (const hole of [x + 2, x + port / 2 + 1]) {
    ctx.fillStyle = patched ? PALETTE.paper : PALETTE.black;
    ctx.fillRect(hole, y + 2, port / 2 - 3, portHeight - 4);
  }
  if (patched) {
    drawHangingCable(ctx, x + port / 2, y + portHeight, PALETTE.orange, 3.5);
  }
}

/** A patch cable hanging down out of a port, from (x, y), in its colour with a dark outline. */
function drawHangingCable(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, lineWidth: number) {
  ctx.lineCap = 'round';
  for (const [stroke, strokeWidth] of [
    [PALETTE.ink, lineWidth + 1.5],
    [color, lineWidth],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x, y + 8, x + 4, y + 8, x + 5, y + 12);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
  }
}

/** A small label like a release tag of the git graph, with its middle at x and its top at `top`. */
function drawTagLabel(ctx: CanvasRenderingContext2D, label: string, x: number, top: number, color: string) {
  const width = label.length * 8 + 4;
  ctx.fillStyle = color;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - width / 2, top, width, 11, 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = `8px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = color === PALETTE.yellow ? PALETTE.night : PALETTE.white;
  ctx.fillText(label, x, top + 2);
}

/** Five stars, filled as far as the rating goes (to one decimal, as shown), e.g. 4,8: four and most of the fifth. */
function drawRating(ctx: CanvasRenderingContext2D, rating: number, center: number, y: number, sprites: Sprites, scale: number) {
  const shown = roundSatisfaction(rating);
  const left = center - (RATING_STARS * HEART_SPACING - (HEART_SPACING - HEART_SIZE)) / 2;
  for (let i = 0; i < RATING_STARS; i++) {
    const x = left + i * HEART_SPACING;
    sprites.draw(ctx, 'star-empty', x, y, scale);
    const fill = Math.min(1, Math.max(0, shown - i));
    if (fill > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, HEART_SIZE * fill, HEART_SIZE);
      ctx.clip();
      sprites.draw(ctx, 'star', x, y, scale);
      ctx.restore();
    }
  }
}

/** Height meter on the left: progress through the current zone (or 1000 m step in the endless last zone). */
function drawMeter(ctx: CanvasRenderingContext2D, state: GameState) {
  const meters = Math.max(0, heightOf(state)) / PIXELS_PER_METER;
  const zone = zoneIndexAt(meters);
  // The endless Rentenhimmel: from its start up to ∞, the bar fills ever slower (rentenhimmel.ts).
  const endless = zone === RENTENHIMMEL;
  const start = endless ? RENTENHIMMEL * ZONE_HEIGHT_M : Math.floor(meters / ZONE_HEIGHT_M) * ZONE_HEIGHT_M;
  const end = start + ZONE_HEIGHT_M;
  const share = (m: number) => (endless ? endlessFraction(m - start) : (m - start) / ZONE_HEIGHT_M);
  const fraction = share(meters);
  const { x, top, bottom, width } = METER;
  const markerY = bottom - fraction * (bottom - top);

  ctx.globalAlpha = 0.45;
  ctx.fillStyle = PALETTE.white;
  ctx.fillRect(x, top, width, bottom - top);
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(x, markerY, width, bottom - markerY);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1;
  ctx.strokeRect(x, top, width, bottom - top);

  const nextZone = zone < ZONE_NAMES.length - 1 ? ` ${ZONE_NAMES[zone + 1]}` : '';
  if (endless) {
    drawInfinity(ctx, x, top - METER_LABEL_OFFSET);
  } else {
    text(ctx, `${end} m${nextZone}`, x, top - METER_LABEL_OFFSET, 8, PALETTE.white);
  }
  text(ctx, `${start} m`, x, bottom + 4, 8, PALETTE.white);

  ctx.fillStyle = PALETTE.white;
  ctx.strokeStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.moveTo(x + width + 1, markerY);
  ctx.lineTo(x + width + 7, markerY - 4);
  ctx.lineTo(x + width + 7, markerY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  text(ctx, `${Math.floor(meters)} m`, x + width + 10, markerY - 4, 8, PALETTE.white);

  // Dashed: the highest point of this round, to be climbed again after a fall.
  if (state.maxHeight - Math.max(0, heightOf(state)) > BEST_MARKER_DISTANCE) {
    const best = state.maxHeight / PIXELS_PER_METER;
    const bestY = Math.max(top, bottom - share(best) * (bottom - top));
    ctx.setLineDash([3, 2]);
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 2, bestY);
    ctx.lineTo(x + width + 8, bestY);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, `${Math.floor(best)} m`, x + width + 10, bestY - 4, 8, PALETTE.yellow);
  }
}

/** White (or coloured) arcade text with a dark outline, readable on every background. */
export function text(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = 'left',
) {
  ctx.font = `${size}px ${FONT_FAMILY}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.5, size / 5);
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeText(value, x, y);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}
