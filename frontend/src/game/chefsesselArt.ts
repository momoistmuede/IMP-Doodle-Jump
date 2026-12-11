/**
 * The pictures of Chefsessel (chefsessel.ts): the desk drawer and the swivel chair, and the report to
 * the management with its figures and budget folders. hud.ts and render.ts call in here.
 *
 * hud.ts and this module import each other: each uses the other's values only inside functions.
 */
import { PLATFORM_HEIGHT, POWER_UP_SIZE, type Platform } from './engine';
import { REPORT_DELAY, REPORT_FILL, text } from './hud';
import { PALETTE } from './palette';
import type { Sprites } from './sprites';
import {
  DRAWER_BODY,
  drawerRattles,
  FIGURES_DELIVERED,
  FIGURES_RIGHT,
  figuresLegend,
  figuresRight,
  formatFigures,
  SWIVEL_SPIN,
  type FiguresReport,
} from './chefsessel';

/** The wood of the desk in the background picture: the drawer's front, its light edge, the desk, the seam. */
const WOOD = { front: '#7a4a2c', edge: '#a8724a', desk: '#4b2e1c', seam: '#2b1a10' } as const;
/** The drawer's front panel at its free end: a little higher than the drawer, with the golden handle. */
const FRONT = { width: 5, over: 3 } as const;

/**
 * A desk drawer: the desk (fixed, darker, reaching below the platform) and as much of the drawer as
 * sticks out, with its front panel and golden handle at the free end. Before it slides in it rattles
 * and the handle blinks.
 */
export function drawDrawer(ctx: CanvasRenderingContext2D, platform: Platform, time: number) {
  const drawer = platform.drawer!;
  const rattle = drawerRattles(platform, time);
  const shake = rattle ? Math.sin(time * 70) * 1.2 : 0;
  const top = platform.y;
  const deskLeft = drawer.side > 0 ? drawer.anchor - DRAWER_BODY : drawer.anchor;
  ctx.fillStyle = WOOD.desk;
  ctx.strokeStyle = WOOD.seam;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(deskLeft, top - FRONT.over - 2, DRAWER_BODY, PLATFORM_HEIGHT + 14, 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(deskLeft + 3, top + PLATFORM_HEIGHT + 4);
  ctx.lineTo(deskLeft + DRAWER_BODY - 3, top + PLATFORM_HEIGHT + 4);
  ctx.stroke();

  const left = platform.x + shake;
  const width = platform.width;
  if (width > 0.5) {
    ctx.fillStyle = WOOD.front;
    ctx.beginPath();
    ctx.rect(left, top, width, PLATFORM_HEIGHT);
    ctx.fill();
    ctx.fillStyle = WOOD.edge;
    ctx.fillRect(left, top, width, 3);
    ctx.strokeStyle = WOOD.seam;
    ctx.lineWidth = 2;
    ctx.strokeRect(left, top, width, PLATFORM_HEIGHT);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left + 3, top + PLATFORM_HEIGHT / 2 + 2);
    ctx.lineTo(left + width - 3, top + PLATFORM_HEIGHT / 2 + 2);
    ctx.stroke();
  }
  // The front panel at the free end, flush with the desk when shut.
  const front = drawer.side > 0 ? left + width : left - FRONT.width;
  ctx.fillStyle = WOOD.front;
  ctx.strokeStyle = WOOD.seam;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(front, top - FRONT.over, FRONT.width, PLATFORM_HEIGHT + 2 * FRONT.over, 1.5);
  ctx.fill();
  ctx.stroke();
  const blink = rattle && Math.floor(time * 12) % 2 === 0;
  ctx.fillStyle = blink ? PALETTE.white : PALETTE.gold;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(drawer.side > 0 ? front + FRONT.width : front - 3, top + PLATFORM_HEIGHT / 2 - 4, 3, 8, 1);
  ctx.fill();
  ctx.stroke();
}

/** A swivel chair; after a throw its seat and back turn once (they narrow and widen, as seen from the front). */
export function drawSwivel(ctx: CanvasRenderingContext2D, platform: Platform, time: number, sprites: Sprites, scale: number) {
  const swivel = platform.swivel!;
  const turn = (time - swivel.at) / SWIVEL_SPIN;
  ctx.save();
  ctx.translate(platform.x + platform.width / 2, platform.y);
  if (turn >= 0 && turn < 1) {
    ctx.scale(Math.cos(turn * Math.PI * 2 * swivel.direction) || 0.01, 1);
  }
  sprites.draw(ctx, 'swivel-chair', -platform.width / 2, 0, scale);
  ctx.restore();
}

/** The report's sheet, its bars and the row of budget folders. */
const SHEET = { left: 70, top: 258, width: 260, height: 144, corner: 12 } as const;
const BARS = { left: 86, base: 348, pitch: 9.2, width: 6.4, low: 16, rise: 1.5, jitter: 3 } as const;
const FOLDERS = { left: 186, top: 362, pitch: 26, size: 20 } as const;

/**
 * The report to the management after Chefsessel: "24 / 30", ZAHLEN GELIEFERT, and a sheet BERICHT 2026
 * whose bar chart fills in, a bar for each report (missing ones only outlined, in red), and below it the
 * row BUDGET 2027 with its folders; with every folder delivered the stamp ZAHLEN STIMMEN!
 */
export function drawFiguresReport(ctx: CanvasRenderingContext2D, report: FiguresReport, zoneName: string, time: number, sprites: Sprites, scale: number) {
  const center = 200;
  const fill = Math.min(1, Math.max(0, (time - REPORT_DELAY) / REPORT_FILL));
  text(ctx, zoneName, center, 136, 16, PALETTE.white, 'center');
  text(ctx, 'GESCHAFFT!', center, 158, 16, PALETTE.white, 'center');
  const shown = fill === 1 ? report.items.length : Math.floor(fill * report.total);
  const delivered = report.items.slice(0, shown).filter((item) => item.status === 'delivered').length;
  text(ctx, formatFigures({ ...report, delivered }), center, 196, 32, PALETTE.white, 'center');
  text(ctx, FIGURES_DELIVERED, center, 238, 16, PALETTE.yellow, 'center');
  drawSheet(ctx);
  const bars = report.total - report.budgets;
  let bar = 0;
  let folder = 0;
  report.items.forEach((item, i) => {
    const seen = i < shown;
    if (item.budget) {
      drawFolderSlot(ctx, folder++, seen ? item.status : 'open', sprites, scale);
    } else {
      drawBar(ctx, bar++, seen ? item.status : 'open');
    }
  });
  for (; bar < bars; bar++) {
    drawBar(ctx, bar, 'open');
  }
  for (; folder < report.budgets; folder++) {
    drawFolderSlot(ctx, folder, 'open', sprites, scale);
  }
  text(ctx, figuresLegend(report), center, SHEET.top + SHEET.height + 10, 8, PALETTE.white, 'center');
  if (figuresRight(report) && fill === 1) {
    // All figures are in: comes in big and settles, like a stamp.
    const size = 1 + 0.6 * Math.max(0, 1 - (time - REPORT_DELAY - REPORT_FILL) / 0.25);
    ctx.save();
    ctx.translate(center, SHEET.top + SHEET.height + 44);
    ctx.rotate(-0.06);
    ctx.scale(size, size);
    text(ctx, FIGURES_RIGHT, 0, -8, 16, PALETTE.gold, 'center');
    ctx.restore();
  }
}

/** The sheet of paper with a folded corner, the header and the axis. */
function drawSheet(ctx: CanvasRenderingContext2D) {
  const { left, top, width, height, corner } = SHEET;
  ctx.fillStyle = PALETTE.paper;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left + width - corner, top);
  ctx.lineTo(left + width, top + corner);
  ctx.lineTo(left + width, top + height);
  ctx.lineTo(left, top + height);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.grey;
  ctx.beginPath();
  ctx.moveTo(left + width - corner, top);
  ctx.lineTo(left + width - corner, top + corner);
  ctx.lineTo(left + width, top + corner);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  text(ctx, 'BERICHT 2026', left + 12, top + 8, 8, PALETTE.ink);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(BARS.left - 4, top + 22);
  ctx.lineTo(BARS.left - 4, BARS.base);
  ctx.lineTo(left + width - 12, BARS.base);
  ctx.stroke();
  text(ctx, 'BUDGET 2027', left + 12, FOLDERS.top + 6, 8, PALETTE.ink);
}

/** The k-th bar of the chart: its height rises over the year, a little up and down. */
function drawBar(ctx: CanvasRenderingContext2D, k: number, status: FiguresReport['items'][number]['status']) {
  const height = BARS.low + k * BARS.rise + ((k * 7) % 5) * BARS.jitter;
  const x = BARS.left + k * BARS.pitch;
  const y = BARS.base - height;
  if (status === 'delivered') {
    ctx.fillStyle = k % 2 === 0 ? PALETTE.salesBlue : PALETTE.green;
    ctx.fillRect(x, y, BARS.width, height);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, BARS.width, height);
  } else if (status === 'missed') {
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);
    ctx.strokeRect(x, y, BARS.width, height);
    ctx.setLineDash([]);
  } else {
    ctx.fillStyle = 'rgba(59, 58, 47, 0.12)';
    ctx.fillRect(x, y, BARS.width, height);
  }
}

/** The k-th budget folder: delivered the folder, cut a red cross, not yet an empty slot. */
function drawFolderSlot(ctx: CanvasRenderingContext2D, k: number, status: FiguresReport['items'][number]['status'], sprites: Sprites, scale: number) {
  const { size } = FOLDERS;
  const x = FOLDERS.left + k * FOLDERS.pitch;
  const y = FOLDERS.top;
  ctx.fillStyle = status === 'delivered' ? PALETTE.gold : 'rgba(59, 58, 47, 0.12)';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 2);
  ctx.fill();
  ctx.stroke();
  if (status === 'delivered') {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / POWER_UP_SIZE, size / POWER_UP_SIZE);
    sprites.draw(ctx, 'budget', 0, 0, scale * (size / POWER_UP_SIZE));
    ctx.restore();
  } else if (status === 'missed') {
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 3);
    ctx.lineTo(x + size - 3, y + size - 3);
    ctx.moveTo(x + size - 3, y + 3);
    ctx.lineTo(x + 3, y + size - 3);
    ctx.stroke();
  }
}
