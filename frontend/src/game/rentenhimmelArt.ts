/**
 * The pictures of Rentenhimmel (rentenhimmel.ts): the golf green with its flag, the cruise ship, the
 * former boss and the bubble of his question, the player in the hammock, with the angel wings, the
 * cocktail or on the fishing hook, and the ∞ at the top of the height bar. render.ts and hud.ts call in here.
 */
import { CORD_TOP } from './cord';
import { HUD_COVER, PLAYER_WIDTH, POWER_UP_SIZE, WORLD_WIDTH, type GameState, type Platform, type Player } from './engine';
import { FONT_FAMILY, text } from './hud';
import { PALETTE } from './palette';
import { FORMER_BOSS_WIDTH, HOLE_INSET, HOOK_LOWER, pensionPercent, QUESTION_DURATION, type FormerBoss } from './rentenhimmel';
import type { Sprites } from './sprites';

/** "Nur eine kurze Frage …" in the bubble over the former boss. */
const QUESTION_LINES = ['NUR EINE', 'KURZE FRAGE ...'];
const BUBBLE = { padding: 6, line: 12, bar: 3, radius: 6, tail: 8 };
/** The cocktail in the player's hand, smaller than as a power-up. */
const CARRIED_COCKTAIL = 0.55;
/** The float sits this far (px) above the hook on the line. */
const FLOAT_ABOVE = 46;

/**
 * A golf green (its hole on the right as drawn, mirrored when it is on the left) with the flag on the
 * short end beside the hole, never mirrored; or a cruise ship, its bow in its direction.
 */
export function drawRetirementPlatform(ctx: CanvasRenderingContext2D, platform: Platform, sprites: Sprites, scale: number) {
  const mirrored = platform.green ? platform.green.hole < platform.width / 2 : platform.vx < 0;
  ctx.save();
  ctx.translate(mirrored ? platform.x + platform.width : platform.x, platform.y);
  ctx.scale(mirrored ? -1 : 1, 1);
  sprites.draw(ctx, platform.green ? 'platform-green' : 'platform-ship', 0, 0, scale);
  ctx.restore();
  if (platform.green) {
    const pole = mirrored ? platform.x + HOLE_INSET / 2 : platform.x + platform.width - HOLE_INSET / 2;
    sprites.draw(ctx, 'flag-18', pole, platform.y, scale);
  }
}

/** The former boss on his cloud, looking towards the player. */
export function drawFormerBoss(ctx: CanvasRenderingContext2D, boss: FormerBoss, sprites: Sprites, scale: number) {
  ctx.save();
  ctx.translate(boss.facing < 0 ? boss.x + FORMER_BOSS_WIDTH : boss.x, boss.y);
  ctx.scale(boss.facing < 0 ? -1 : 1, 1);
  sprites.draw(ctx, 'former-boss', 0, 0, scale);
  ctx.restore();
}

/**
 * His question: a bubble over the former boss who asks, its tail to his head, with a bar running down
 * the time it still holds the player. Below the score overlay.
 */
export function drawQuestion(ctx: CanvasRenderingContext2D, state: GameState) {
  const question = state.retirement.question;
  const boss = question && state.retirement.bosses.find((b) => b.id === question.bossId);
  if (!question || !boss) {
    return;
  }
  const { padding, line, bar, radius, tail } = BUBBLE;
  const width = Math.max(...QUESTION_LINES.map((l) => l.length)) * 8 + 2 * padding;
  const height = QUESTION_LINES.length * line + bar + 2 * padding;
  const x = boss.x + FORMER_BOSS_WIDTH / 2;
  const left = Math.min(WORLD_WIDTH - 4 - width, Math.max(4, x - width / 2));
  const top = Math.max(state.cameraY + HUD_COVER + 2, boss.y - tail - height);
  const bottom = top + height;
  ctx.save();
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.fillStyle = PALETTE.white;
  ctx.strokeStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.roundRect(left, top, width, height, radius);
  ctx.fill();
  ctx.stroke();
  if (boss.y + 2 > bottom) {
    // The tail down to his head; it covers the frame where it leaves the bubble.
    const tailX = Math.min(left + width - 12, Math.max(left + 12, x));
    ctx.beginPath();
    ctx.moveTo(tailX - 6, bottom - 1);
    ctx.lineTo(x, boss.y + 2);
    ctx.lineTo(tailX + 6, bottom - 1);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(tailX - 5, bottom);
    ctx.lineTo(x, boss.y + 2);
    ctx.lineTo(tailX + 5, bottom);
    ctx.stroke();
  }
  ctx.font = `8px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PALETTE.ink;
  QUESTION_LINES.forEach((text, i) => ctx.fillText(text, left + width / 2, top + padding + i * line));
  const barY = bottom - padding - bar;
  const barWidth = width - 2 * padding;
  ctx.fillStyle = PALETTE.grey;
  ctx.fillRect(left + padding, barY, barWidth, bar);
  ctx.fillStyle = PALETTE.orange;
  ctx.fillRect(left + padding, barY, (barWidth * question.time) / QUESTION_DURATION, bar);
  ctx.restore();
}

/**
 * Behind the player's figure: the pink glow of the cocktail, the flapping angel wings, the ropes of the
 * hammock and the two little clouds they hang from.
 */
export function drawRetirementBehind(ctx: CanvasRenderingContext2D, state: GameState, player: Player) {
  const retirement = state.retirement;
  const x = player.x + PLAYER_WIDTH / 2;
  const time = state.time;
  if (retirement.cocktail > 0 && !player.hit) {
    ctx.save();
    ctx.globalAlpha *= 0.22 + 0.06 * Math.sin(time * 5);
    ctx.fillStyle = PALETTE.pink;
    ctx.beginPath();
    ctx.arc(x, player.y + 24, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (retirement.wings > 0) {
    const flap = Math.sin(time * 12) * 0.35;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(x + side * 6, player.y + 20);
      ctx.rotate(side * (flap - 0.2));
      ctx.scale(side, 1);
      drawWing(ctx);
      ctx.restore();
    }
  }
  if (retirement.hammock > 0) {
    const sway = Math.sin(time * 2) * 2;
    for (const side of [-1, 1]) {
      const cloud = { x: x + side * 36 + sway, y: player.y - 8 };
      ctx.strokeStyle = PALETTE.brownDark;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cloud.x, cloud.y + 4);
      ctx.lineTo(x + side * 26, player.y + 34);
      ctx.stroke();
      drawPuff(ctx, cloud.x, cloud.y);
    }
  }
}

/**
 * In front of the player's figure: the hammock's cloth and "Z z z" over it, the halo of the angel wings,
 * the cocktail in the hand, and the fishing line from the top of the screen with its float and hook.
 */
export function drawRetirementFront(ctx: CanvasRenderingContext2D, state: GameState, player: Player, sprites: Sprites, scale: number) {
  const retirement = state.retirement;
  const x = player.x + PLAYER_WIDTH / 2;
  const time = state.time;
  if (retirement.hammock > 0) {
    ctx.save();
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = PALETTE.ink;
    // The cloth over the legs, in bands of yellow, orange and red as in the background picture.
    const band = (inset: number, low: number, high: number) => {
      ctx.beginPath();
      ctx.moveTo(x - 26 + inset, player.y + 34 + inset * 0.6);
      ctx.quadraticCurveTo(x, player.y + low, x + 26 - inset, player.y + 34 + inset * 0.6);
      ctx.quadraticCurveTo(x, player.y + high, x - 26 + inset, player.y + 34 + inset * 0.6);
    };
    ([[0, 78, 50, PALETTE.yellow], [4, 74, 56, PALETTE.orange], [9, 70, 61, PALETTE.red]] as const).forEach(([inset, low, high, color]) => {
      band(inset, low, high);
      ctx.fillStyle = color;
      ctx.fill();
    });
    band(0, 78, 50);
    ctx.stroke();
    ctx.restore();
    ctx.font = `8px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = PALETTE.white;
    ['Z', 'z', 'z'].forEach((letter, i) => {
      const rise = (time * 0.8 + i / 3) % 1;
      ctx.globalAlpha = 1 - rise;
      ctx.fillText(letter, x + 14 + i * 6 + rise * 6, player.y - 8 - rise * 22);
    });
    ctx.globalAlpha = 1;
  }
  if (retirement.wings > 0) {
    ctx.save();
    ctx.lineWidth = 4;
    ctx.strokeStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.ellipse(x, player.y - 7 + Math.sin(time * 3) * 1.5, 11, 3.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.gold;
    ctx.stroke();
    ctx.restore();
  }
  if (retirement.cocktail > 0 && !player.hit) {
    ctx.save();
    ctx.translate(x + player.facing * 20, player.y + 24);
    ctx.scale(CARRIED_COCKTAIL, CARRIED_COCKTAIL);
    sprites.draw(ctx, 'cocktail', -POWER_UP_SIZE / 2, -POWER_UP_SIZE / 2, scale * CARRIED_COCKTAIL);
    ctx.restore();
  }
  if (retirement.hook) {
    const top = state.cameraY + CORD_TOP;
    const lowered = Math.min(1, retirement.hook.time / HOOK_LOWER) ** 2;
    const hookY = top + (player.y - 6 - top) * lowered;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, hookY);
    ctx.stroke();
    if (hookY - FLOAT_ABOVE > top) {
      drawFloat(ctx, x, hookY - FLOAT_ABOVE);
    }
    ctx.save();
    ctx.translate(x, hookY);
    ctx.scale(0.7, 0.7);
    sprites.draw(ctx, 'hook', -POWER_UP_SIZE / 2, -POWER_UP_SIZE / 2 - 6, scale * 0.7);
    ctx.restore();
  }
}

/** A white angel wing from the shoulder (origin) out to the right, feathers in grey. */
function drawWing(ctx: CanvasRenderingContext2D) {
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = PALETTE.ink;
  ctx.fillStyle = PALETTE.white;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(14, -16, 34, -12);
  ctx.quadraticCurveTo(30, -4, 32, 2);
  ctx.quadraticCurveTo(26, 6, 28, 12);
  ctx.quadraticCurveTo(18, 14, 16, 18);
  ctx.quadraticCurveTo(6, 14, 0, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = PALETTE.grey;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.quadraticCurveTo(18, -2, 28, -4);
  ctx.moveTo(8, 6);
  ctx.quadraticCurveTo(16, 6, 24, 8);
  ctx.stroke();
}

/** A little cloud the hammock hangs from, its middle at (x, y). */
function drawPuff(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = PALETTE.white;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(x - 6, y + 1, 5, Math.PI * 0.5, Math.PI * 1.5);
  ctx.arc(x, y - 3, 6, Math.PI, Math.PI * 2);
  ctx.arc(x + 6, y + 1, 5, Math.PI * 1.5, Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/** The red and white float of the fishing line, its middle at (x, y). */
function drawFloat(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.lineWidth = 1;
  ctx.strokeStyle = PALETTE.ink;
  ctx.fillStyle = PALETTE.red;
  ctx.beginPath();
  ctx.arc(x, y, 4, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.white;
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI);
  ctx.fill();
  ctx.stroke();
}

/**
 * The pension raise in all, once there is one, until the end of the round: "RENTE +15 %" with the
 * notice's symbol, small at the top right under the seed. Not in the counter's place of the other zones:
 * the NEXT line, which reaches x = 320, would run into a value this long.
 */
export function drawPension(ctx: CanvasRenderingContext2D, state: GameState, sprites: Sprites, scale: number) {
  if (state.retirement.raises === 0) {
    return;
  }
  const value = `RENTE +${pensionPercent(state)} %`;
  const right = 392;
  text(ctx, value, right, 90, 8, PALETTE.gold, 'right');
  ctx.save();
  ctx.translate(right - value.length * 8 - 15, 87);
  ctx.scale(0.5, 0.5);
  sprites.draw(ctx, 'raise', 0, 0, scale);
  ctx.restore();
}

/** ∞ for the top of the height bar in the endless Rentenhimmel (the arcade font has no such glyph): 16 × 8 from (x, y). */
export function drawInfinity(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 4);
  ctx.bezierCurveTo(x + 11, y - 1, x + 16, y, x + 16, y + 4);
  ctx.bezierCurveTo(x + 16, y + 8, x + 11, y + 9, x + 8, y + 4);
  ctx.bezierCurveTo(x + 5, y - 1, x, y, x, y + 4);
  ctx.bezierCurveTo(x, y + 8, x + 5, y + 9, x + 8, y + 4);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.white;
  ctx.stroke();
  ctx.restore();
}
