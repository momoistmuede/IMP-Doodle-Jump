import { CORD_TOP, drawHandsetOnCord, HANDSET_ON_HEAD, HANDSET_SIZE, ringAngle } from './cord';
import { heightOf, JETPACK_DURATION, MAX_LIVES, type GameState } from './engine';
import { PALETTE } from './palette';
import { formatSatisfaction, formatScore, hiScore, nextTarget, roundSatisfaction } from './scoreboard';
import type { Sprites } from './sprites';
import {
  TERMINAL_CLOSE,
  TERMINAL_OPEN,
  terminalPrompt,
  typedCount,
  ZONE_CHANGE_DIM,
  ZONE_CHANGE_SKIP_GRACE,
  zoneChangeTimeline,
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
const HEART_SIZE = 24;
const HEART_SPACING = 28;
const FLASH_SECONDS = 0.3;
const BURST_SECONDS = 0.6;
/** The best-height marker appears once the player is this far below it, e.g. after a parachute fall. */
const BEST_MARKER_DISTANCE = 300;
const RATING_STARS = 5;
/**
 * The "Rückruf" phone the player holds: at the top left beside the speaker, the only free corner (the
 * score tab and NEXT fill the middle, the hearts and their lines the right).
 */
const CALLBACK_ICON = { x: 38, y: 6, size: 22 };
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
}

export interface Hud {
  /** Scores of the filled top-10 places, best first. */
  top: readonly number[];
  /** "+50" rising from defeated monsters, in world coordinates. */
  popups: Popup[];
  /** Seconds left of the score pulse (score tab in GameScreen.tsx). */
  pulse: number;
  /** Place shown in the NEXT line (null = NEW #1); undefined before the first frame. */
  nextRank: number | null | undefined;
  /** Seconds left of the NEXT blink after overtaking a place. */
  nextBlink: number;
  /** Red flash after losing a heart. */
  flash: number;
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
  return { top, popups: [], pulse: 0, nextRank: undefined, nextBlink: 0, flash: 0, particles: [], muted: false, paused: false, banner: null, seed, name, retract: null, time: 0 };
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
  hud.flash = Math.max(0, hud.flash - dt);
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
        hud.banner = { title: event.on ? 'CHEAT ON' : 'CHEAT OFF', age: 0, duration: 1 };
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
        hud.popups.push({ text: `+${event.points}`, x: event.x, y: event.y, age: 0 });
        hud.pulse = PULSE_SECONDS;
        break;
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

  const next = nextTarget(hud.top, state.score)?.rank ?? null;
  const overtaken = hud.nextRank !== undefined && next !== hud.nextRank;
  if (overtaken) {
    hud.nextBlink = NEXT_BLINK_SECONDS;
  }
  hud.nextRank = next;
  return overtaken;
}

/** Popups live in the world; call with the camera transform applied. */
export function drawPopups(ctx: CanvasRenderingContext2D, hud: Hud) {
  for (const popup of hud.popups) {
    ctx.globalAlpha = 1 - popup.age / POPUP_SECONDS;
    text(ctx, popup.text, popup.x, popup.y - (popup.age / POPUP_SECONDS) * POPUP_RISE, 16, PALETTE.yellow, 'center');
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

/** Draws the HUD in screen coordinates (world pixels without the camera). */
export function drawHud(ctx: CanvasRenderingContext2D, hud: Hud, state: GameState, sprites: Sprites, scale: number) {
  const blinkOn = Math.floor(hud.time * 8) % 2 === 0;
  const center = 200;

  if (hud.flash > 0) {
    ctx.globalAlpha = (hud.flash / FLASH_SECONDS) * 0.4;
    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(0, 0, 400, 600);
    ctx.globalAlpha = 1;
  }

  // HI and NEXT start just below the score tab, which reaches about 26 world pixels into the playfield.
  const hi = hiScore(hud.top, state.score);
  text(ctx, `HI ${formatScore(hi.score)}`, center, 34, 16, hi.beaten && blinkOn ? PALETTE.yellow : PALETTE.white, 'center');

  if (hud.nextBlink === 0 || blinkOn) {
    const next = nextTarget(hud.top, state.score);
    const line = next ? `NEXT #${next.rank} ${formatScore(next.score)}` : 'NEW #1';
    text(ctx, line, center, 56, 16, next ? PALETTE.white : PALETTE.gold, 'center');
  }

  drawHearts(ctx, hud, state, sprites, scale);
  if (state.callback) {
    drawCallback(ctx, hud, sprites, scale);
  }
  drawMeter(ctx, state);
  drawSpeaker(ctx, hud.muted);
  if (state.cheat) {
    // Under the hearts and the jetpack bar, as long as the cheat mode is on.
    text(ctx, 'CHEAT', 392, 50, 8, PALETTE.yellow, 'right');
  }
  if (state.phase === 'playing' && !state.stars.final) {
    drawStarCount(ctx, state.stars.collected, sprites, scale);
  }
  // Below the NEXT line, which reaches x = 320: a long seed at y = 50 would run into it.
  text(ctx, `SEED ${hud.seed}`, 392, 78, 8, PALETTE.white, 'right');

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
  return change.time >= ZONE_CHANGE_SKIP_GRACE && change.time < zoneChangeTimeline(change.zone, change.rating).close;
}

/** The "Rückruf" phone the player holds, beside the speaker; it rings now and then. */
function drawCallback(ctx: CanvasRenderingContext2D, hud: Hud, sprites: Sprites, scale: number) {
  const { x, y, size } = CALLBACK_ICON;
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);
  ctx.rotate(ringAngle(hud.time));
  ctx.scale(size / HANDSET_SIZE, size / HANDSET_SIZE);
  sprites.draw(ctx, 'callback', -HANDSET_SIZE / 2, -HANDSET_SIZE / 2, scale);
  ctx.restore();
}

/**
 * The zone change (zoneChange.ts): the screen dims; after the hotline its customer satisfaction; then
 * the terminal opens, the command is typed and the window closes again over the start of the zone.
 */
function drawZoneChange(ctx: CanvasRenderingContext2D, hud: Hud, change: ZoneChange, sprites: Sprites, scale: number) {
  const timeline = zoneChangeTimeline(change.zone, change.rating);
  const time = change.time;
  const fadeIn = Math.min(1, time / ZONE_CHANGE_DIM);
  const closing = clamp01((time - timeline.close) / TERMINAL_CLOSE);
  ctx.globalAlpha = ZONE_CHANGE_DARK * fadeIn * (1 - closing);
  ctx.fillStyle = PALETTE.black;
  ctx.fillRect(0, 0, 400, 600);

  const center = 200;
  if (change.rating !== null && time < timeline.ratingEnd) {
    ctx.globalAlpha = Math.min(fadeIn, (timeline.ratingEnd - time) / ZONE_CHANGE_DIM);
    text(ctx, `${ZONE_NAMES[change.zone - 1]} GESCHAFFT!`, center, 196, 16, PALETTE.white, 'center');
    text(ctx, formatSatisfaction(change.rating), center, 236, 32, PALETTE.white, 'center');
    text(ctx, 'KUNDENZUFRIEDENHEIT', center, 276, 16, PALETTE.yellow, 'center');
    drawRating(ctx, change.rating, center, 300, sprites, scale);
  }
  ctx.globalAlpha = 1;

  const opening = clamp01((time - timeline.ratingEnd) / TERMINAL_OPEN);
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
  // The cursor: after Enter at the start of the next line; it blinks while nobody types.
  const entered = time >= timeline.enter;
  const cell = entered ? Math.ceil(cells.length / columns) * columns : cells.length;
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
  // Time left on the jetpack, as a bar under the hearts.
  if (state.jetpack > 0) {
    const { x } = heartPosition(0);
    const width = MAX_LIVES * HEART_SPACING - (HEART_SPACING - HEART_SIZE);
    ctx.fillStyle = PALETTE.black;
    ctx.fillRect(x, 38, width, 6);
    ctx.fillStyle = PALETTE.orange;
    ctx.fillRect(x, 38, width * (state.jetpack / JETPACK_DURATION), 6);
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, 38, width, 6);
  }
  ctx.fillStyle = PALETTE.red;
  for (const particle of hud.particles) {
    ctx.globalAlpha = 1 - particle.age / BURST_SECONDS;
    ctx.fillRect(particle.x - 2, particle.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

/** Rating stars collected in the hotline, small under the hearts (between CHEAT and SEED). */
function drawStarCount(ctx: CanvasRenderingContext2D, count: number, sprites: Sprites, scale: number) {
  const value = String(count);
  const right = 392;
  text(ctx, value, right, 64, 8, PALETTE.white, 'right');
  ctx.save();
  ctx.translate(right - value.length * 8 - 15, 61);
  ctx.scale(0.5, 0.5);
  sprites.draw(ctx, 'star', 0, 0, scale);
  ctx.restore();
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
  const start = Math.floor(meters / ZONE_HEIGHT_M) * ZONE_HEIGHT_M;
  const end = start + ZONE_HEIGHT_M;
  const fraction = (meters - start) / ZONE_HEIGHT_M;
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
  text(ctx, `${end} m${nextZone}`, x, top - 14, 8, PALETTE.white);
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
    const bestY = Math.max(top, bottom - ((best - start) / ZONE_HEIGHT_M) * (bottom - top));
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
