/**
 * The pictures of Produktmanagement (produktmanagement.ts): the kanban board of its report, its three
 * platforms and the stuck post-its, the roadmap items and customer promises, and the shield of customer
 * praise. hud.ts and render.ts call in here.
 *
 * hud.ts and this module import each other: each uses the other's values only inside functions.
 */
import { PLATFORM_HEIGHT, PLAYER_HEIGHT, PLAYER_WIDTH, POWER_UP_SIZE, WORLD_WIDTH, type GameState, type Platform, type PowerUp } from './engine';
import { REPORT_DELAY, REPORT_FILL, text } from './hud';
import { PALETTE, POSTIT_COLORS } from './palette';
import {
  formatRoadmap,
  hurried,
  KANBAN_COLUMNS,
  laterQuarter,
  POSTIT_FLUTTER,
  PRAISE_WARNING,
  PROMISES_KEPT,
  promisesKept,
  ROADMAP_DONE,
  roadmapLegend,
  SCOPE_BUBBLE,
  SCOPE_SAYS,
  type RoadmapItem,
  type RoadmapReport,
} from './produktmanagement';
import type { SpriteName, Sprites } from './sprites';

/**
 * The kanban board of the report: three columns on squared paper as in the background picture, each
 * holding up to five rows of six post-its (`note` px, `pitch` apart).
 */
const BOARD = { left: 32, top: 262, width: 336, header: 18, rows: 5, columns: 6, note: 12, pitch: 16, padding: 8 };
/** Every post-it that is done moves from BACKLOG to DONE in this share of the fill. */
const MOVE_SHARE = 0.25;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * The roadmap report after Produktmanagement: "24 / 30" counting up, UMGESETZTE ROADMAP-ITEMS, the
 * kanban board on which the done post-its move one after the other from BACKLOG through IN ARBEIT to
 * DONE in the order they lay; the legend, and with every customer promise kept ZUSAGEN GEHALTEN! as a
 * stamp. `time` in seconds since the report appeared.
 */
export function drawRoadmapReport(ctx: CanvasRenderingContext2D, report: RoadmapReport, zoneName: string, time: number) {
  const center = 200;
  const fill = clamp01((time - REPORT_DELAY) / REPORT_FILL);
  text(ctx, zoneName, center, 136, 16, PALETTE.white, 'center');
  text(ctx, 'GESCHAFFT!', center, 158, 16, PALETTE.white, 'center');
  const arrived = report.items.filter((item, i) => item.status === 'done' && moveProgress(report, i, fill) === 1).length;
  text(ctx, formatRoadmap({ ...report, done: fill === 1 ? report.done : arrived }), center, 196, 32, PALETTE.white, 'center');
  text(ctx, ROADMAP_DONE, center, 238, 16, PALETTE.yellow, 'center');
  const bottom = drawBoard(ctx, report, fill);
  text(ctx, roadmapLegend(report), center, bottom + 10, 8, PALETTE.white, 'center');
  if (promisesKept(report) && fill === 1) {
    // The board is through: comes in big and settles, like a stamp.
    const size = 1 + 0.6 * Math.max(0, 1 - (time - REPORT_DELAY - REPORT_FILL) / 0.25);
    ctx.save();
    ctx.translate(center, bottom + 40);
    ctx.scale(size, size);
    text(ctx, PROMISES_KEPT, 0, -8, 16, PALETTE.gold, 'center');
    ctx.restore();
  }
}

/** How far the i-th item has moved from the backlog to DONE (0 to 1): the done ones one after the other. */
function moveProgress(report: RoadmapReport, i: number, fill: number): number {
  if (report.items[i].status !== 'done') {
    return 0;
  }
  const k = doneBefore(report, i);
  const start = report.done <= 1 ? 0 : (k / (report.done - 1)) * (1 - MOVE_SHARE);
  return clamp01((fill - start) / MOVE_SHARE);
}

/** How many items before the i-th are done: its place in the DONE column. */
function doneBefore(report: RoadmapReport, i: number): number {
  return report.items.slice(0, i).filter((item) => item.status === 'done').length;
}

/** The board, its columns and the post-its; returns the y of its bottom edge. */
function drawBoard(ctx: CanvasRenderingContext2D, report: RoadmapReport, fill: number): number {
  const { left, top, width, header, rows, columns, note, pitch, padding } = BOARD;
  const columnWidth = width / KANBAN_COLUMNS.length;
  const height = header + padding * 2 + rows * pitch;
  ctx.fillStyle = PALETTE.roadmapPaper;
  ctx.fillRect(left, top, width, height);
  // Squared paper, as on the wall.
  ctx.strokeStyle = 'rgba(74, 163, 223, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = left + 8; x < left + width; x += 8) {
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + height);
  }
  for (let y = top + 8; y < top + height; y += 8) {
    ctx.moveTo(left, y);
    ctx.lineTo(left + width, y);
  }
  ctx.stroke();
  KANBAN_COLUMNS.forEach((name, c) => {
    const x = left + c * columnWidth;
    text(ctx, name, x + columnWidth / 2, top + 5, 8, c === 2 ? PALETTE.green : PALETTE.white, 'center');
    if (c > 0) {
      ctx.strokeStyle = PALETTE.ink;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x, top + 3);
      ctx.lineTo(x, top + height - 3);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  });
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(left, top, width, height);
  ctx.beginPath();
  ctx.moveTo(left, top + header);
  ctx.lineTo(left + width, top + header);
  ctx.stroke();

  const slot = (column: number, n: number) => ({
    x: left + column * columnWidth + (columnWidth - columns * pitch) / 2 + (n % columns) * pitch + (pitch - note) / 2,
    y: top + header + padding + Math.floor(n / columns) * pitch + (pitch - note) / 2,
  });
  // First what stays in the backlog, then what moves (over it).
  const moving: { item: RoadmapItem; x: number; y: number; lift: number }[] = [];
  report.items.forEach((item, i) => {
    const from = slot(0, i);
    const progress = moveProgress(report, i, fill);
    if (item.status !== 'done' || progress === 0) {
      drawNote(ctx, from.x, from.y, item, item.status === 'done' || fill < 1 ? 1 : 0.45);
      return;
    }
    const to = slot(2, doneBefore(report, i));
    // Through the middle column (IN ARBEIT), a little lifted on the way.
    const via = { x: left + columnWidth * 1.5 - note / 2, y: (from.y + to.y) / 2 - 10 };
    const t = progress < 1 ? 0.5 - Math.cos(progress * Math.PI) / 2 : 1;
    const x = (1 - t) ** 2 * from.x + 2 * (1 - t) * t * via.x + t ** 2 * to.x;
    const y = (1 - t) ** 2 * from.y + 2 * (1 - t) * t * via.y + t ** 2 * to.y;
    moving.push({ item, x, y, lift: Math.sin(progress * Math.PI) });
  });
  for (const { item, x, y, lift } of moving) {
    if (lift > 0) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(x + 2 + lift * 2, y + 2 + lift * 3, note, note);
    }
    drawNote(ctx, x - lift, y - lift * 2, item, 1);
  }
  return top + height;
}

/** A post-it of the board: its colour, a folded corner; a promise with its pin; a broken one crossed out. */
function drawNote(ctx: CanvasRenderingContext2D, x: number, y: number, item: RoadmapItem, alpha: number) {
  const size = BOARD.note;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = POSTIT_COLORS[item.color] ?? PALETTE.yellow;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + size, y);
  ctx.lineTo(x + size, y + size - 3);
  ctx.lineTo(x + size - 3, y + size);
  ctx.lineTo(x, y + size);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (item.promise) {
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + 1, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (item.promise && item.status === 'backlog') {
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 1, y - 1);
    ctx.lineTo(x + size + 1, y + size + 1);
    ctx.moveTo(x + size + 1, y - 1);
    ctx.lineTo(x - 1, y + size + 1);
    ctx.stroke();
  }
}

/** Whether render.ts draws a platform here instead of its own way. */
export function isProductPlatform(platform: Platform): boolean {
  return platform.kind === 'hurry' || platform.kind === 'scope' || platform.kind === 'later' || platform.kind === 'postit';
}

/**
 * A platform of Produktmanagement: "Schnell weiter" (blinking red with a warning while someone stands on
 * it), scope creep (narrower with every jump, its speech bubble), "Kommt in Q3" (its quarter) and a stuck
 * post-it (fluttering before it comes off, then falling).
 */
export function drawProductPlatform(ctx: CanvasRenderingContext2D, platform: Platform, state: GameState, sprites: Sprites, scale: number) {
  const time = state.time;
  if (platform.kind === 'hurry') {
    sprites.draw(ctx, 'platform-hurry', platform.x, platform.y, scale);
    if (hurried(state, platform) && Math.floor(time * 8) % 2 === 0) {
      ctx.fillStyle = 'rgba(230, 57, 70, 0.55)';
      ctx.beginPath();
      ctx.roundRect(platform.x + 1, platform.y + 1, platform.width - 2, PLATFORM_HEIGHT - 2, 6);
      ctx.fill();
    }
    if (hurried(state, platform)) {
      text(ctx, 'SCHNELL WEITER!', platform.x + platform.width / 2, platform.y + PLATFORM_HEIGHT + 4, 8, PALETTE.red, 'center');
    }
  } else if (platform.kind === 'scope') {
    drawScope(ctx, platform, time);
  } else if (platform.kind === 'later') {
    sprites.draw(ctx, 'platform-later', platform.x, platform.y, scale);
    text(ctx, laterQuarter(platform), platform.x + 54, platform.y + 3, 8, PALETTE.white, 'center');
    if (platform.later?.at !== null && platform.later?.at !== undefined && time - platform.later.at < 0.4) {
      // Whoosh: lines below, where it was.
      ctx.globalAlpha = 1 - (time - platform.later.at) / 0.4;
      ctx.strokeStyle = PALETTE.white;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const dx of [12, 34, 56]) {
        ctx.moveTo(platform.x + dx, platform.y + PLATFORM_HEIGHT + 4);
        ctx.lineTo(platform.x + dx, platform.baseY + PLATFORM_HEIGHT);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  } else {
    drawPostit(ctx, platform, time);
  }
}

/** Scope creep: a pink post-it tile as wide as it still is, a "+1" at its end; after it shrank its speech bubble. */
function drawScope(ctx: CanvasRenderingContext2D, platform: Platform, time: number) {
  const { x, y, width } = platform;
  ctx.fillStyle = PALETTE.pink;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, width - 2, PLATFORM_HEIGHT - 2, 3);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = PALETTE.pinkDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 5, y + 10.5);
  ctx.lineTo(x + width - 5, y + 10.5);
  ctx.stroke();
  text(ctx, '+1', x + width - 4, y + 2, 8, PALETTE.white, 'right');
  const since = time - (platform.scope ?? -Infinity);
  if (since >= SCOPE_BUBBLE) {
    return;
  }
  // The speech bubble, above it, kept on the screen; white with a dark outline like those of the wall.
  ctx.globalAlpha = Math.min(1, (SCOPE_BUBBLE - since) / 0.3);
  const bubbleWidth = 148;
  const centre = x + width / 2;
  const left = Math.min(WORLD_WIDTH - bubbleWidth - 2, Math.max(2, centre - bubbleWidth / 2));
  const top = y - 42;
  ctx.fillStyle = PALETTE.white;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(left, top, bubbleWidth, 30, 6);
  ctx.moveTo(centre - 5, top + 30);
  ctx.lineTo(centre, top + 38);
  ctx.lineTo(centre + 5, top + 30);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.white;
  ctx.fillRect(centre - 4, top + 28, 8, 3);
  SCOPE_SAYS.forEach((line, i) => text(ctx, line, left + bubbleWidth / 2, top + 5 + i * 11, 8, PALETTE.ink, 'center'));
  ctx.globalAlpha = 1;
}

/** A stuck post-it: yellow with tape and a shadow; in its last second a corner lifts; coming off it falls and turns. */
function drawPostit(ctx: CanvasRenderingContext2D, platform: Platform, time: number) {
  const { x, y, width } = platform;
  const left = (platform.postit ?? time) - time;
  ctx.save();
  ctx.translate(x, y);
  if (platform.broken) {
    ctx.translate(width / 2, PLATFORM_HEIGHT / 2);
    ctx.rotate(Math.min(1.2, platform.fallVelocity / 900));
    ctx.translate(-width / 2, -PLATFORM_HEIGHT / 2);
  } else if (left < POSTIT_FLUTTER) {
    ctx.rotate(Math.sin(time * 30) * 0.06);
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.fillRect(2, 3, width, PLATFORM_HEIGHT);
  ctx.fillStyle = PALETTE.yellow;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width, 0);
  ctx.lineTo(width, PLATFORM_HEIGHT - 4);
  ctx.lineTo(width - 4, PLATFORM_HEIGHT);
  ctx.lineTo(0, PLATFORM_HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.fillRect(width / 2 - 8, -3, 16, 5);
  ctx.restore();
}

/** A roadmap item in its post-it's colour, or a customer promise in its slowly pulsing golden glow. */
export function drawRoadmapItem(ctx: CanvasRenderingContext2D, powerUp: PowerUp, time: number, bob: number, sprites: Sprites, scale: number) {
  if (powerUp.kind === 'promise') {
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(time * 3 + powerUp.id);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(powerUp.x + POWER_UP_SIZE / 2, powerUp.y + bob + POWER_UP_SIZE / 2, POWER_UP_SIZE * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    sprites.draw(ctx, 'promise', powerUp.x, powerUp.y + bob, scale);
    return;
  }
  sprites.draw(ctx, `roadmap-${powerUp.skin ?? 'yellow'}` as SpriteName, powerUp.x, powerUp.y + bob, scale);
}

/**
 * Customer praise around the player: a pink shimmer and three small speech bubbles circling; it lights
 * up when it blocks a hit, and blinks in its last PRAISE_WARNING seconds.
 */
export function drawPraiseShield(ctx: CanvasRenderingContext2D, state: GameState) {
  if (state.praise <= 0 || state.player.hit || (state.praise < PRAISE_WARNING && Math.floor(state.time * 8) % 2 === 1)) {
    return;
  }
  const time = state.time;
  const cx = state.player.x + PLAYER_WIDTH / 2;
  const cy = state.player.y + PLAYER_HEIGHT / 2;
  const flash = Math.max(0, 1 - (time - state.praiseBlock) / 0.3);
  ctx.globalAlpha = 0.18 + 0.4 * flash;
  ctx.fillStyle = PALETTE.pink;
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.7 + 0.3 * flash;
  ctx.strokeStyle = PALETTE.pink;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.globalAlpha = 1;
  for (let i = 0; i < 3; i++) {
    const angle = time * 2.2 + (i * Math.PI * 2) / 3;
    const bx = cx + Math.cos(angle) * 32;
    const by = cy + Math.sin(angle) * 32;
    ctx.fillStyle = PALETTE.white;
    ctx.strokeStyle = PALETTE.pinkDark;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx - 6, by - 4.5, 12, 8, 3);
    ctx.moveTo(bx - 2, by + 3.5);
    ctx.lineTo(bx - 4, by + 7);
    ctx.lineTo(bx + 1, by + 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.pink;
    ctx.beginPath();
    ctx.arc(bx, by - 0.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}
