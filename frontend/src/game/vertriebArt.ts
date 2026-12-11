/**
 * The pictures of Vertrieb (vertrieb.ts): the sales funnel of its report, the rival, the quarter
 * column and the price drop, the trail of the revenue curve and the range of the business card.
 * hud.ts and render.ts call in here.
 *
 * hud.ts and this module import each other: each uses the other's values only inside functions.
 */
import { PLATFORM_HEIGHT, PLAYER_HEIGHT, PLAYER_WIDTH, POWER_UP_SIZE, VIEW_HEIGHT, WORLD_WIDTH, type GameState, type Platform, type PowerUp } from './engine';
import { REPORT_DELAY, REPORT_FILL, text } from './hud';
import { mixColors, PALETTE } from './palette';
import type { Sprites } from './sprites';
import {
  CARD_RANGE,
  CARD_WARNING,
  CURVE_FADE,
  DEALS_CLOSED,
  dealLegend,
  FUNNEL_COLUMNS,
  FUNNEL_STAGES,
  formatDeals,
  QUARTER_STEP,
  QUARTER_VALUES,
  quarterStage,
  QUOTA_MET,
  quotaMet,
  RIVAL_WIDTH,
  slumpPercent,
  type DealReport,
  type Rival,
} from './vertrieb';

/**
 * The sales funnel of the report: four stages as in the background picture, each a trapezoid from its
 * top width to its bottom width; the last, DEALS, holds a field for every deal.
 */
const FUNNEL = { top: 262, height: 28, gap: 4, widths: [320, 280, 270, 230, 220, 180, 170, 146], dealsHeight: 60, field: 11, pitch: 13 };
/** How far the bar of a quarter column reaches below its height in Q1: the axis of the chart. */
const QUARTER_AXIS = 40;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** The blue of funnel stage `k` (0 to 3) or a quarter column in its stage: light at the top or in Q1, strong at the bottom or in Q4. */
function salesBlue(share: number): string {
  return mixColors(PALETTE.salesBlueLight, PALETTE.salesBlue, share);
}

/**
 * The deal report after Vertrieb: "27 / 30" counting up, ABGESCHLOSSENE DEALS, the sales funnel whose
 * stages light up one after the other while a deal slides down its middle, and the fields of the DEALS
 * stage filling in the order the deals lay; the legend, and with every big deal QUOTE ERFÜLLT! as a stamp.
 * `time` in seconds since the report appeared.
 */
export function drawDealReport(ctx: CanvasRenderingContext2D, report: DealReport, zoneName: string, time: number, sprites: Sprites, scale: number) {
  const center = 200;
  const fill = clamp01((time - REPORT_DELAY) / REPORT_FILL);
  text(ctx, zoneName, center, 136, 16, PALETTE.white, 'center');
  text(ctx, 'GESCHAFFT!', center, 158, 16, PALETTE.white, 'center');
  const shown = Math.floor(fill * report.total);
  const closed = report.items.slice(0, shown).filter((item) => item.status === 'closed').length;
  text(ctx, formatDeals({ ...report, closed: fill === 1 ? report.closed : closed }), center, 196, 32, PALETTE.white, 'center');
  text(ctx, DEALS_CLOSED, center, 238, 16, PALETTE.yellow, 'center');
  const bottom = drawFunnel(ctx, report, fill, shown, time, sprites, scale);
  text(ctx, dealLegend(report), center, bottom + 10, 8, PALETTE.white, 'center');
  if (quotaMet(report) && fill === 1) {
    // The funnel is through: comes in big and settles, like a stamp.
    const size = 1 + 0.6 * Math.max(0, 1 - (time - REPORT_DELAY - REPORT_FILL) / 0.25);
    ctx.save();
    ctx.translate(center, bottom + 40);
    ctx.scale(size, size);
    text(ctx, QUOTA_MET, 0, -8, 16, PALETTE.gold, 'center');
    ctx.restore();
  }
}

/** The funnel, centred; returns the y of its bottom edge. */
function drawFunnel(ctx: CanvasRenderingContext2D, report: DealReport, fill: number, shown: number, time: number, sprites: Sprites, scale: number): number {
  const { top, height, gap, widths, dealsHeight, field, pitch } = FUNNEL;
  let y = top;
  FUNNEL_STAGES.forEach((stage, k) => {
    const h = k === FUNNEL_STAGES.length - 1 ? dealsHeight : height;
    // One after the other in the first part of the fill, top down.
    const lit = clamp01((fill - k * 0.12) / 0.12);
    ctx.globalAlpha = 0.35 + 0.65 * lit;
    trapezoid(ctx, 200, y, widths[2 * k], widths[2 * k + 1], h);
    ctx.fillStyle = salesBlue(k / (FUNNEL_STAGES.length - 1));
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 1;
    text(ctx, stage, 200, y + (k === FUNNEL_STAGES.length - 1 ? 4 : (h - 8) / 2), 8, PALETTE.white, 'center');
    y += h + gap;
  });
  const dealsTop = y - gap - dealsHeight;
  // The fields of the DEALS stage: closed a handshake (gold for a big deal), lost a red cross, missed empty.
  const left = 200 - (FUNNEL_COLUMNS * pitch) / 2 + (pitch - field) / 2;
  for (let i = 0; i < report.total; i++) {
    const x = left + (i % FUNNEL_COLUMNS) * pitch;
    const fy = dealsTop + 16 + Math.floor(i / FUNNEL_COLUMNS) * pitch;
    const item = i < shown || fill === 1 ? report.items[i] : undefined;
    ctx.fillStyle = item?.status === 'closed' ? (item.big ? PALETTE.gold : PALETTE.white) : 'rgba(255, 255, 255, 0.35)';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, fy, field, field, 2);
    ctx.fill();
    ctx.stroke();
    if (item?.status === 'closed') {
      ctx.save();
      ctx.translate(x, fy);
      ctx.scale(field / POWER_UP_SIZE, field / POWER_UP_SIZE);
      sprites.draw(ctx, item.big ? 'bigDeal' : 'deal', 0, 0, scale * (field / POWER_UP_SIZE));
      ctx.restore();
    } else if (item?.status === 'lost') {
      ctx.strokeStyle = PALETTE.red;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 2.5, fy + 2.5);
      ctx.lineTo(x + field - 2.5, fy + field - 2.5);
      ctx.moveTo(x + field - 2.5, fy + 2.5);
      ctx.lineTo(x + 2.5, fy + field - 2.5);
      ctx.stroke();
    }
  }
  // While it fills, a deal slides down the middle of the funnel, again and again.
  if (fill > 0 && fill < 1) {
    const share = (time * 2.5) % 1;
    const size = 14;
    ctx.save();
    ctx.globalAlpha = Math.min(1, 4 * (1 - share));
    ctx.translate(200 - size / 2, top + share * (dealsTop - top));
    ctx.scale(size / POWER_UP_SIZE, size / POWER_UP_SIZE);
    sprites.draw(ctx, 'deal', 0, 0, scale * (size / POWER_UP_SIZE));
    ctx.restore();
  }
  return y - gap;
}

/** A trapezoid path, centred on x: `top` wide at y, `bottom` wide at y + height. */
function trapezoid(ctx: CanvasRenderingContext2D, x: number, y: number, top: number, bottom: number, height: number) {
  ctx.beginPath();
  ctx.moveTo(x - top / 2, y);
  ctx.lineTo(x + top / 2, y);
  ctx.lineTo(x + bottom / 2, y + height);
  ctx.lineTo(x - bottom / 2, y + height);
  ctx.closePath();
}

/**
 * A rival: the sprite, looking the way he goes, bobbing a little while he walks. Right after a snatch he
 * holds the deal up over his head.
 */
export function drawRival(ctx: CanvasRenderingContext2D, rival: Rival, time: number, sprites: Sprites, scale: number) {
  const bob = rival.standingOn !== null ? Math.abs(Math.sin(time * 10 + rival.id)) * -1.5 : 0;
  ctx.save();
  ctx.translate(rival.x + RIVAL_WIDTH / 2, rival.y + bob);
  ctx.scale(rival.facing, 1);
  sprites.draw(ctx, 'rival', 0, 0, scale);
  ctx.restore();
  const since = time - rival.snatched;
  if (since >= 0 && since < 1) {
    const size = 16;
    ctx.save();
    ctx.globalAlpha = Math.min(1, 3 * (1 - since));
    ctx.translate(rival.x + (RIVAL_WIDTH - size) / 2, rival.y - size - 4 + bob);
    ctx.scale(size / POWER_UP_SIZE, size / POWER_UP_SIZE);
    sprites.draw(ctx, 'deal', 0, 0, scale * (size / POWER_UP_SIZE));
    ctx.restore();
  }
}

/**
 * Behind the platforms: the bar of a quarter column down to its axis, with its value in it (whoever
 * stands on it would hide it above); the rest height of a price drop that sank, dashed.
 */
export function drawSalesBack(ctx: CanvasRenderingContext2D, platform: Platform) {
  if (platform.kind === 'quarter') {
    const stage = quarterStage(platform);
    const bottom = platform.baseY + QUARTER_AXIS;
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = salesBlue(Math.min(1, (platform.baseY - platform.y) / (3 * QUARTER_STEP)));
    ctx.beginPath();
    ctx.roundRect(platform.x + 4, platform.y + 4, platform.width - 8, bottom - platform.y - 4, [0, 0, 2, 2]);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = PALETTE.grey;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(platform.x - 6, bottom);
    ctx.lineTo(platform.x + platform.width + 6, bottom);
    ctx.stroke();
    text(ctx, String(QUARTER_VALUES[stage]), platform.x + platform.width / 2, platform.y + 20, 8, PALETTE.white, 'center');
    return;
  }
  if (platform.kind === 'slump' && platform.y - platform.baseY > 2) {
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = PALETTE.grey;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(platform.x, platform.baseY + 7);
    ctx.lineTo(platform.x + platform.width, platform.baseY + 7);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

/** A quarter column's top, the platform: a cap in the blue of its stage with Q1 to Q4 on it; a price drop: its sprite, and how far the price fell under it. */
export function drawSalesPlatform(ctx: CanvasRenderingContext2D, platform: Platform, sprites: Sprites, scale: number) {
  if (platform.kind === 'quarter') {
    const stage = quarterStage(platform);
    ctx.fillStyle = salesBlue(stage / 3);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(platform.x + 1, platform.y + 1, platform.width - 2, 12, [5, 5, 2, 2]);
    ctx.fill();
    ctx.stroke();
    text(ctx, `Q${stage + 1}`, platform.x + platform.width / 2, platform.y + 3, 8, PALETTE.white, 'center');
    return;
  }
  sprites.draw(ctx, 'platform-slump', platform.x, platform.y, scale);
  const percent = slumpPercent(platform);
  if (percent > 0) {
    text(ctx, `-${percent} %`, platform.x + platform.width / 2, platform.y + PLATFORM_HEIGHT + 3, 8, PALETTE.red, 'center');
  }
}

/** A big deal's golden glow, pulsing slowly, behind its sprite. */
export function drawBigDealGlow(ctx: CanvasRenderingContext2D, powerUp: PowerUp, time: number, bob: number) {
  ctx.globalAlpha = 0.25 + 0.2 * Math.sin(time * 3 + powerUp.id);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(powerUp.x + POWER_UP_SIZE / 2, powerUp.y + POWER_UP_SIZE / 2 + bob, POWER_UP_SIZE / 2 + 4 + 2 * Math.sin(time * 3 + powerUp.id), 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/**
 * The trail of the revenue curve, as the chart in the picture: a green line with a light green area
 * under it down to the bottom of the screen, white data points; it fades after the ride. Where the
 * player went round the edge of the screen, the line breaks.
 */
export function drawCurveTrail(ctx: CanvasRenderingContext2D, state: GameState) {
  const trail = state.curveTrail;
  if (!trail || trail.points.length < 2) {
    return;
  }
  const alpha = state.curve > 0 ? 1 : 1 - trail.age / CURVE_FADE;
  const bottom = state.cameraY + VIEW_HEIGHT;
  const runs: (typeof trail.points)[] = [[]];
  trail.points.forEach((point, i) => {
    if (i > 0 && Math.abs(point.x - trail.points[i - 1].x) > WORLD_WIDTH / 2) {
      runs.push([]);
    }
    runs[runs.length - 1].push(point);
  });
  for (const run of runs.filter((r) => r.length > 1)) {
    ctx.globalAlpha = 0.18 * alpha;
    ctx.fillStyle = PALETTE.green;
    ctx.beginPath();
    ctx.moveTo(run[0].x, bottom);
    run.forEach((point) => ctx.lineTo(point.x, point.y));
    ctx.lineTo(run[run.length - 1].x, bottom);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = PALETTE.greenDark;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    run.forEach((point, i) => (i === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y)));
    ctx.stroke();
  }
  ctx.globalAlpha = alpha;
  for (const point of trail.points.filter((p) => p.dot)) {
    ctx.fillStyle = PALETTE.white;
    ctx.strokeStyle = PALETTE.greenDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/**
 * The business card's range around the player: a dashed circle that turns slowly, and three small cards
 * circling the figure. In its last CARD_WARNING seconds it blinks, with the bar in the HUD.
 */
export function drawCardRange(ctx: CanvasRenderingContext2D, state: GameState) {
  if (state.card === 0 || (state.card < CARD_WARNING && Math.floor(state.time * 8) % 2 === 0)) {
    return;
  }
  const x = state.player.x + PLAYER_WIDTH / 2;
  const y = state.player.y + PLAYER_HEIGHT / 2;
  ctx.globalAlpha = 0.45;
  ctx.setLineDash([6, 6]);
  ctx.lineDashOffset = -state.time * 20;
  ctx.strokeStyle = PALETTE.blueDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, CARD_RANGE, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
  ctx.globalAlpha = 1;
  for (let i = 0; i < 3; i++) {
    const angle = state.time * 2.5 + (i * Math.PI * 2) / 3;
    ctx.save();
    ctx.translate(x + Math.cos(angle) * 34, y + Math.sin(angle) * 34);
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.white;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1;
    ctx.fillRect(-6, -4, 12, 8);
    ctx.strokeRect(-6, -4, 12, 8);
    ctx.fillStyle = PALETTE.blueDark;
    ctx.fillRect(-6, -4, 3, 8);
    ctx.restore();
  }
}
