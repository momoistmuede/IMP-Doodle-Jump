import {
  BULLET_RADIUS,
  ENEMY_BULLET_HEIGHT,
  ENEMY_BULLET_WIDTH,
  JETPACK_SPUTTER,
  MONSTER_HIT_FLASH,
  MONSTER_TYPES,
  MONSTER_WIDTH,
  PLATFORM_HEIGHT,
  PLAYER_WIDTH,
  POWER_UP_SIZE,
  SHORT_PLATFORM_WIDTH,
  VIEW_HEIGHT,
  WORLD_WIDTH,
  type EnemyBullet,
  type GameState,
  type Monster,
  type Platform,
  type Player,
  type PowerUp,
} from './engine';
import { drawHud, drawPopups, FONT_FAMILY, type Hud } from './hud';
import { PALETTE, parseHex } from './palette';
import { ACCESSORY_ANCHORS, DEFAULT_SKIN, type Pose, type Skin } from './skin';
import type { SpriteName, Sprites } from './sprites';
import { backgroundAt, PIXELS_PER_METER, ZONES } from './zones';

/**
 * Two layers (see docs/konzept-arcade.md, "Grafik"):
 * 1. The background is pixel art: drawn into a small offscreen canvas (1 art pixel = 2 world pixels)
 *    and scaled up without smoothing.
 * 2. Everything else is drawn sharp at the full canvas resolution, with anti-aliasing.
 */
export const ART_PIXEL = 2;
const BACKGROUND_WIDTH = WORLD_WIDTH / ART_PIXEL;
const BACKGROUND_HEIGHT = VIEW_HEIGHT / ART_PIXEL;
/** Things this far above or below the screen are still drawn: springs, smoke and hit points stick out. */
const DRAW_MARGIN = 100;
/** Spacing of the notepad grid, in art pixels. */
const GRID = 10;
/** Imp shirt: centre of the logo relative to the monster position. */
const LOGO_ANCHOR = { x: MONSTER_WIDTH / 2, y: 30 };

/**
 * Background of what the screen shows: chosen by the height of the screen's middle, so it also
 * follows the camera during the intro descent. The score tab takes the same colour (GameScreen.tsx).
 */
export function viewBackground(state: GameState): ReturnType<typeof backgroundAt> {
  return backgroundAt((state.startY - (state.cameraY + VIEW_HEIGHT / 2)) / PIXELS_PER_METER);
}

export class Renderer {
  private readonly background: HTMLCanvasElement;
  private readonly backgroundCtx: CanvasRenderingContext2D;

  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    private readonly sprites: Sprites,
    /** Hat and glasses of the player's skin (the colours are already in the sprites). */
    private readonly skin: Skin = DEFAULT_SKIN,
  ) {
    this.background = document.createElement('canvas');
    this.background.width = BACKGROUND_WIDTH;
    this.background.height = BACKGROUND_HEIGHT;
    this.backgroundCtx = this.background.getContext('2d')!;
  }

  /** Draws a frame; `scale` maps world pixels to canvas pixels. */
  render(state: GameState, hud: Hud, scale: number) {
    const ctx = this.ctx;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    this.drawBackground(state);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.background, 0, 0, WORLD_WIDTH, VIEW_HEIGHT);
    ctx.imageSmoothingEnabled = true;

    ctx.translate(0, -state.cameraY);
    // Only what is near the screen: after the cheat mode flew back down, the whole climb above is still there.
    const near = (thing: { y: number }) => thing.y > state.cameraY - DRAW_MARGIN && thing.y < state.cameraY + VIEW_HEIGHT + DRAW_MARGIN;
    for (const platform of state.platforms) {
      if (near(platform)) {
        this.drawPlatform(platform, state.time, scale);
      }
    }
    for (const monster of state.monsters) {
      if (near(monster)) {
        this.drawMonster(monster, state.time, scale);
      }
    }
    for (const powerUp of state.powerUps) {
      if (near(powerUp)) {
        this.drawPowerUp(powerUp, state.time, scale);
      }
    }
    for (const bullet of state.enemyBullets) {
      this.drawEnemyBullet(bullet, state.time);
    }
    ctx.fillStyle = PALETTE.redDark;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.5;
    for (const bullet of state.bullets) {
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, BULLET_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Blinking while invulnerable.
    if (state.invulnerable > 0 && Math.floor(state.time * 10) % 2 === 0) {
      ctx.globalAlpha = 0.35;
    }
    this.drawPlayer(state.player, state, scale);
    // Wrapped around the edge: also draw the part that shows on the other side.
    if (state.player.x < 0 || state.player.x + PLAYER_WIDTH > WORLD_WIDTH) {
      const shift = state.player.x < 0 ? WORLD_WIDTH : -WORLD_WIDTH;
      this.drawPlayer({ ...state.player, x: state.player.x + shift }, state, scale);
    }
    ctx.globalAlpha = 1;
    drawPopups(ctx, hud);

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawHud(ctx, hud, state, this.sprites, scale);
  }

  /**
   * The zone's background, chosen by the camera height, so it also works during the intro descent.
   * Until the pixel-art pictures exist, every zone is a flat placeholder colour; only the hotline has
   * its notepad grid. Before a zone boundary the colours blend over.
   * Positions are whole art pixels, otherwise slow scrolling flickers.
   */
  private drawBackground(state: GameState) {
    const bg = this.backgroundCtx;
    const { zone, blend, color } = viewBackground(state);
    bg.fillStyle = color;
    bg.fillRect(0, 0, BACKGROUND_WIDTH, BACKGROUND_HEIGHT);
    if (zone === 0) {
      bg.globalAlpha = 1 - blend;
      this.drawNotepad(state.cameraY);
      bg.globalAlpha = 1;
    }
  }

  /** The hotline's notepad grid. */
  private drawNotepad(cameraY: number) {
    const bg = this.backgroundCtx;
    bg.fillStyle = PALETTE.paperLine;
    for (let x = GRID; x < BACKGROUND_WIDTH; x += GRID) {
      bg.fillRect(x, 0, 1, BACKGROUND_HEIGHT);
    }
    // The horizontal lines scroll with the world, so climbing is visible even without platforms.
    const scroll = Math.round(-cameraY / ART_PIXEL);
    const offset = ((scroll % GRID) + GRID) % GRID;
    for (let y = offset; y < BACKGROUND_HEIGHT; y += GRID) {
      bg.fillRect(0, y, BACKGROUND_WIDTH, 1);
    }
    bg.fillStyle = PALETTE.pink;
    bg.fillRect(16, 0, 1, BACKGROUND_HEIGHT);
  }

  private drawPlatform(platform: Platform, time: number, scale: number) {
    const ctx = this.ctx;
    const sprite = platformSprite(platform);
    if (platform.broken) {
      // Two halves tilting away from each other while falling.
      const tilt = Math.min(0.6, platform.fallVelocity / 1500);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(platform.x + platform.width / 2 + side * 4, platform.y + PLATFORM_HEIGHT / 2);
        ctx.rotate(side * tilt);
        ctx.beginPath();
        ctx.rect(side < 0 ? -platform.width / 2 : 0, -PLATFORM_HEIGHT, platform.width / 2, PLATFORM_HEIGHT * 2);
        ctx.clip();
        this.sprites.draw(ctx, sprite, -platform.width / 2, -PLATFORM_HEIGHT / 2, scale);
        ctx.restore();
      }
      return;
    }
    // A crumbling platform shakes before it breaks.
    const shake = platform.crumble > 0 ? Math.sin(time * 70) * 1.5 : 0;
    this.sprites.draw(ctx, sprite, platform.x + shake, platform.y, scale);
    if (platform.spring) {
      this.sprites.draw(ctx, 'spring', platform.x + platform.width / 2 - 8, platform.y - 11, scale);
    }
  }

  private drawPlayer(player: Player, state: GameState, scale: number) {
    const ctx = this.ctx;
    const time = state.time;
    if (state.parachute || state.phase === 'intro') {
      // Swinging gently under the canopy.
      ctx.save();
      ctx.translate(player.x + PLAYER_WIDTH / 2, player.y);
      ctx.rotate(Math.sin(time * 2) * 0.08);
      this.sprites.draw(ctx, 'parachute', 0, 0, scale);
      this.drawFigure('stand', scale);
      ctx.restore();
      return;
    }
    if (state.jetpack > 0) {
      // The jetpack hangs on the back (opposite the facing), the flame flickers; it sputters at the end.
      const back = player.x + PLAYER_WIDTH / 2 - player.facing * 24;
      const sputtering = state.jetpack < JETPACK_SPUTTER && Math.floor(time * 12) % 2 === 0;
      if (!sputtering) {
        drawFlame(ctx, back, player.y + 30, 16 + Math.sin(time * 40) * 4);
      }
      this.sprites.draw(ctx, 'jetpack', back - 12, player.y + 6, scale);
    }
    const pose: Pose = player.hit ? 'dead' : player.shootPose > 0 ? 'shoot' : player.vy < 0 ? 'jump' : player.vy > 300 ? 'fall' : 'stand';
    ctx.save();
    ctx.translate(player.x + PLAYER_WIDTH / 2, player.y);
    if (player.hit) {
      ctx.rotate(Math.sin(time * 20) * 0.3);
    }
    if (player.facing < 0 && pose !== 'shoot') {
      ctx.scale(-1, 1);
    }
    this.drawFigure(pose, scale);
    ctx.restore();
  }

  /** The figure with glasses and hat at the anchor points of the pose; origin at the top centre. */
  private drawFigure(pose: Pose, scale: number) {
    const ctx = this.ctx;
    const left = -PLAYER_WIDTH / 2;
    this.sprites.draw(ctx, `player-${pose}`, left, 0, scale);
    const anchors = ACCESSORY_ANCHORS[pose];
    if (this.skin.glasses !== 'none') {
      this.sprites.draw(ctx, `glasses-${this.skin.glasses}` as SpriteName, left + anchors.glasses.x, anchors.glasses.y, scale);
    }
    if (this.skin.hat !== 'none') {
      ctx.save();
      ctx.translate(left + anchors.hat.x, anchors.hat.y);
      ctx.rotate((anchors.hat.angle * Math.PI) / 180);
      this.sprites.draw(ctx, `hat-${this.skin.hat}` as SpriteName, 0, 0, scale);
      ctx.restore();
    }
  }

  /** Power-ups bob up and down and sparkle, so they stand out on dark backgrounds too. */
  private drawPowerUp(powerUp: PowerUp, time: number, scale: number) {
    const ctx = this.ctx;
    const bob = Math.sin(time * 4 + powerUp.id) * 3;
    if (powerUp.kind === 'points') {
      drawPointsPlaceholder(ctx, powerUp, bob);
    } else {
      this.sprites.draw(ctx, powerUp.kind, powerUp.x, powerUp.y + bob, scale);
    }
    if (powerUp.kind === 'jetpack') {
      drawFlame(ctx, powerUp.x + POWER_UP_SIZE / 2, powerUp.y + bob + 25, 6 + Math.sin(time * 30) * 2);
    }
    ctx.fillStyle = PALETTE.white;
    for (let i = 0; i < 3; i++) {
      const t = time * 3 + i * 2.1 + powerUp.id;
      const size = Math.max(0, Math.sin(t)) * 3;
      if (size > 0.3) {
        const sx = powerUp.x + POWER_UP_SIZE / 2 + Math.cos(i * 2.1) * 16;
        const sy = powerUp.y + POWER_UP_SIZE / 2 + bob + Math.sin(i * 2.1) * 16;
        ctx.beginPath();
        ctx.moveTo(sx, sy - size * 2);
        ctx.lineTo(sx + size / 2, sy);
        ctx.lineTo(sx, sy + size * 2);
        ctx.lineTo(sx - size / 2, sy);
        ctx.closePath();
        ctx.moveTo(sx - size * 2, sy);
        ctx.lineTo(sx, sy + size / 2);
        ctx.lineTo(sx + size * 2, sy);
        ctx.lineTo(sx, sy - size / 2);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  /**
   * An imp in the look of its zone; the IMP logo is a layer of its own on the shirt, never mirrored.
   * Each behaviour moves a little differently. Imps that take more than one shot show their hit
   * points; a hit they survive makes them flash white and jolt, and from then on they smoke.
   */
  private drawMonster(monster: Monster, time: number, scale: number) {
    const ctx = this.ctx;
    const bob = monster.kind === 'flyer' ? 0 : Math.sin(time * 6 + monster.phase) * 2;
    const hit = monster.flash / MONSTER_HIT_FLASH; // 1 right after the hit, fading to 0
    const jolt = Math.sin(hit * Math.PI * 6) * 4 * hit;
    const mirror = monster.kind === 'flyer' && monster.vx < 0 ? -1 : 1;
    ctx.save();
    ctx.translate(monster.x + MONSTER_WIDTH / 2 + jolt, monster.y + bob);
    switch (monster.kind) {
      case 'wobbler':
        ctx.rotate(Math.sin(time * 18 + monster.phase) * 0.06); // wobbling to the ring
        break;
      case 'flyer':
        ctx.rotate(Math.sin(time * 3 + monster.phase) * 0.05);
        break;
      case 'chaser': {
        const pulse = 1 + Math.sin(time * 8) * 0.04; // ticking
        ctx.scale(pulse, pulse);
        break;
      }
      case 'shooter':
        break;
    }
    ctx.save();
    ctx.scale(mirror, 1);
    this.sprites.drawImp(ctx, monster.skin, -MONSTER_WIDTH / 2, 0, scale);
    ctx.restore();
    this.sprites.draw(ctx, 'imp-logo', LOGO_ANCHOR.x - MONSTER_WIDTH / 2, LOGO_ANCHOR.y, scale);
    // The flash flickers (3 times), so it also shows on light backgrounds; the outline stays visible.
    if (hit > 0 && Math.floor(hit * 6) % 2 === 1) {
      ctx.save();
      ctx.scale(mirror, 1);
      this.sprites.drawImpFlash(ctx, monster.skin, -MONSTER_WIDTH / 2, 0, scale, 0.8);
      ctx.restore();
    }
    ctx.restore();

    const maxHp = MONSTER_TYPES[monster.kind].hp;
    if (monster.hp < maxHp) {
      drawSmoke(ctx, monster, time);
    }
    if (maxHp > 1) {
      drawHitPoints(ctx, monster, maxHp);
    }
  }

  /** An exception thrown by a bug imp: a red box with an exclamation mark. */
  private drawEnemyBullet(bullet: EnemyBullet, time: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(bullet.x + ENEMY_BULLET_WIDTH / 2, bullet.y + ENEMY_BULLET_HEIGHT / 2);
    ctx.rotate(Math.sin(time * 12 + bullet.id) * 0.25);
    ctx.fillStyle = PALETTE.red;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-ENEMY_BULLET_WIDTH / 2, -ENEMY_BULLET_HEIGHT / 2, ENEMY_BULLET_WIDTH, ENEMY_BULLET_HEIGHT, 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(0, 1.5);
    ctx.moveTo(0, 4);
    ctx.lineTo(0, 4.2);
    ctx.stroke();
    ctx.restore();
  }
}

/** A damaged imp smokes: grey puffs rise from its right horn and fade. */
function drawSmoke(ctx: CanvasRenderingContext2D, monster: Monster, time: number) {
  ctx.fillStyle = PALETTE.grey;
  ctx.strokeStyle = PALETTE.greyDark;
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    const t = (time * 0.9 + i / 3 + monster.phase) % 1;
    ctx.globalAlpha = (1 - t) * 0.8;
    ctx.beginPath();
    ctx.arc(monster.x + MONSTER_WIDTH / 2 + 14 + Math.sin((t + i) * 5) * 3, monster.y - 6 - t * 24, 2.5 + t * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Hit points left, as dots above the head: red for each shot it still takes, grey for those it took. */
function drawHitPoints(ctx: CanvasRenderingContext2D, monster: Monster, maxHp: number) {
  const spacing = 10;
  const left = monster.x + MONSTER_WIDTH / 2 - ((maxHp - 1) * spacing) / 2;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < maxHp; i++) {
    ctx.fillStyle = i < monster.hp ? PALETTE.red : PALETTE.grey;
    ctx.beginPath();
    ctx.arc(left + i * spacing, monster.y - 18, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

/** Jetpack flame: an orange flickering triangle with a yellow core. */
function drawFlame(ctx: CanvasRenderingContext2D, x: number, top: number, length: number) {
  ctx.fillStyle = PALETTE.orange;
  ctx.beginPath();
  ctx.moveTo(x - 5, top);
  ctx.lineTo(x + 5, top);
  ctx.lineTo(x, top + length);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.yellow;
  ctx.beginPath();
  ctx.moveTo(x - 2.5, top);
  ctx.lineTo(x + 2.5, top);
  ctx.lineTo(x, top + length * 0.6);
  ctx.closePath();
  ctx.fill();
}

function platformSprite(platform: Platform): SpriteName {
  if (platform.width === SHORT_PLATFORM_WIDTH) {
    return platform.kind === 'moving' ? 'platform-moving-short' : 'platform-normal-short';
  }
  return `platform-${platform.kind}`;
}

/**
 * Placeholder of the points power-up until its zone motif is drawn: a circle in the zone's colour
 * with the zone number.
 */
function drawPointsPlaceholder(ctx: CanvasRenderingContext2D, powerUp: PowerUp, bob: number) {
  const zone = Math.max(0, ZONES.findIndex((z) => z.pointsSkin === powerUp.skin));
  const color = ZONES[zone].pointsColor;
  const cx = powerUp.x + POWER_UP_SIZE / 2;
  const cy = powerUp.y + POWER_UP_SIZE / 2 + bob;
  ctx.fillStyle = color;
  ctx.strokeStyle = PALETTE.black;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, POWER_UP_SIZE / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = `16px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = luminance(color) > 0.5 ? PALETTE.black : PALETTE.white;
  ctx.fillText(String(zone + 1), cx + 1, cy + 1);
}

/** Linear mix of two #rrggbb colours. */
function luminance(color: string): number {
  const [r, g, b] = parseHex(color);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
