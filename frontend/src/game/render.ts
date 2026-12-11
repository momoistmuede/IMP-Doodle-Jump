import { drawBigDealGlow, drawCardRange, drawCurveTrail, drawRival, drawSalesBack, drawSalesPlatform } from './vertriebArt';
import { drawPraiseShield, drawProductPlatform, drawRoadmapItem, isProductPlatform } from './produktmanagementArt';
import { spinTurn } from './chefsessel';
import { drawDrawer, drawSwivel } from './chefsesselArt';
import { finaleShowing } from './finale';
import { drawFinaleScene } from './finaleArt';
import { drawFormerBoss, drawQuestion, drawRetirementBehind, drawRetirementFront, drawRetirementPlatform } from './rentenhimmelArt';
import {
  AGENT_WARNING,
  agentPlays,
  BRANCH_HOLD,
  BRANCH_TRAVEL,
  branchCycle,
  branchPoint,
  BUDDY_WARNING,
  BULLET_RADIUS,
  CLOUD_CARRY,
  CLOUD_FROZEN,
  cloudCycle,
  ENEMY_BULLET_HEIGHT,
  ENEMY_BULLET_WIDTH,
  HUD_COVER,
  JETPACK_SPUTTER,
  MONSTER_HIT_FLASH,
  MONSTER_TYPES,
  MONSTER_WIDTH,
  MEETING_DURATION,
  MERGE_SPREAD,
  mergeCycle,
  mergeSpread,
  PLATFORM_HEIGHT,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  POWER_UP_SIZE,
  RAID_DISK,
  RAID_DISKS,
  RECALL_LOWER,
  SHORT_PLATFORM_WIDTH,
  TAG_BOX,
  TOOLBOX_WARNING,
  REMOTE_WARNING,
  TUNNEL_TIME,
  VIEW_HEIGHT,
  WORLD_WIDTH,
  type EnemyBullet,
  type GameState,
  type Monster,
  type Platform,
  type Player,
  type PowerUp,
} from './engine';
import type { BuddyLook } from './buddy';
import { CORD_TOP, drawHandsetOnCord, HANDSET_ON_HEAD, HANDSET_SIZE, ringAngle } from './cord';
import { drawHud, drawOutage, drawPopups, drawRetract, FONT_FAMILY, text, type Hud } from './hud';
import { GIT_COLORS, PALETTE, PATCH_COLORS, parseHex } from './palette';
import { tagVersion } from './scoreboard';
import type { Pictures } from './pictures';
import { ACCESSORY_ANCHORS, DEFAULT_SKIN, type Pose, type Skin } from './skin';
import type { SpriteName, Sprites } from './sprites';
import { viewBackground } from './background';
import { ZONES } from './zones';

/**
 * Two layers (see docs/konzept-arcade.md, "Grafik"):
 * 1. The background is pixel art: drawn into a small offscreen canvas (1 art pixel = 2 world pixels)
 *    and scaled up without smoothing. A zone with a background picture (so far the hotline) gets it
 *    drawn sharp on top.
 * 2. Everything else is drawn sharp at the full canvas resolution, with anti-aliasing.
 */
export const ART_PIXEL = 2;
const BACKGROUND_WIDTH = WORLD_WIDTH / ART_PIXEL;
const BACKGROUND_HEIGHT = VIEW_HEIGHT / ART_PIXEL;
/** Things this far above or below the screen are still drawn: springs, smoke and hit points stick out. */
const DRAW_MARGIN = 100;
/** The background picture scrolls at this share of the world's speed (parallax). */
const PICTURE_PARALLAX = 0.5;
/** A "Bitte warten" cloud shakes and flickers this long before it freezes. */
const CLOUD_WARNING = 0.6;
/** Conveyor belt: the belt runs between the rollers at both ends; an arrow every few pixels. */
const BELT_INSET = 12;
const BELT_ARROW_SPACING = 22;
const BELT_ARROW_LENGTH = 11;
/** The toolbox and the laptop the player carries, at this share of their power-up size. */
const CARRIED_TOOLBOX = 0.55;
const CARRIED_LAPTOP = 0.75;
/** A priority ticket switches between bright and dark this often per second (it blinks at half the rate). */
const PRIO_BLINK_RATE = 6;
/** Imp shirt: centre of the logo relative to the monster position. */
const LOGO_ANCHOR = { x: MONSTER_WIDTH / 2, y: 30 };
/**
 * The team mate's name tag: bottom edge this far above the top of the figure (over a hat), 8 px
 * letters. All of it fits into BUDDY_HEADROOM, which the buddy keeps below the score overlay.
 */
const NAME_TAG = { above: 16, height: 12, padding: 4, char: 8 };
/** What the player thinks in a meeting, line by line, in a speech bubble over the head. */
const MEETING_LINES = ['OH GOTT, SCHON', 'WIEDER EIN MEETING!'];
/** A branch curve's next node lights up this long before the curve runs there. */
const BRANCH_LIGHT = 0.3;
/** Radius of the commit nodes at the ends of a branch curve. */
const BRANCH_NODE = 7;
/** When the halves of a merge platform meet: a white flash this long, a small "MERGED" rising this long. */
const MERGE_FLASH = 0.25;
const MERGE_LABEL = 0.7;
/** A release tag shines every this many seconds, the shine running across it in a fifth of that. */
const TAG_SHINE = 1.2;
/**
 * Behind a release tag, so it stands out from the tags in the background picture: light rays that turn
 * (RAYS of them, RAY_LENGTH long), a pulsing glow; around it twinkles.
 */
const TAG_RAYS = 10;
const TAG_RAY_LENGTH = 46;
const TAG_TWINKLES = [
  { x: -30, y: -14, phase: 0 },
  { x: 34, y: -12, phase: 2.1 },
  { x: 26, y: 15, phase: 4.2 },
];
/** Claude's orange with some alpha, for glows (PALETTE.claude). */
const CLAUDE_GLOW = (alpha: number) => `rgba(217, 119, 87, ${alpha})`;
/**
 * Claude Code first asks, as in its terminal: a panel at the bottom of the screen until a jump says yes.
 * Then its status line over the player's head tells what it is doing, a new verb every VERB_SECONDS.
 */
const AGENT_QUESTION = 'Darf Claude springen?';
const AGENT_ANSWER = 'Ja, nicht mehr fragen';
const AGENT_CONFIRM = '(springen zum Bestätigen)';
const AGENT_VERBS = ['Committing', 'Refactoring', 'Debugging', 'Pondering', 'Shipping'];
const AGENT_VERB_SECONDS = 2;
const BUBBLE = { padding: 6, line: 12, bar: 3, radius: 6, tail: 8, above: 22 };
/**
 * Cable trampoline: its plugs at both ends, the cable between them (its middle this far below the top),
 * how far it hangs through at rest and under a figure, and how it swings after a landing or a jump.
 */
const TRAMPOLINE = { plug: 11, cable: 3, sag: 2, dip: 3, swing: 7, damping: 5, frequency: 28 };
/** A failed disk of a RAID platform falls out for this long, turning and fading. */
const DISK_FALL = 0.9;
/**
 * The light a fibre uplink still gets through, as bars below it like a signal meter: SIGNAL_BARS at the
 * top of the screen, none at its bottom edge, where the uplink goes down. The last one is red.
 */
const SIGNAL = { bars: 4, width: 3, gap: 1, step: 2, height: 3 };

export class Renderer {
  private readonly background: HTMLCanvasElement;
  private readonly backgroundCtx: CanvasRenderingContext2D;
  /** The background pictures scaled to the canvas width, once per picture and canvas size. */
  private readonly tiles = new Map<string, HTMLCanvasElement>();
  private tileScale = 0;

  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    private readonly sprites: Sprites,
    private readonly pictures: Pictures,
    /** Hat and glasses of the player's skin (the colours are already in the sprites). */
    private readonly skin: Skin = DEFAULT_SKIN,
    /** Who the team mate is, if one comes: its name, hat and glasses (its colours are in the sprites). */
    private readonly buddy: BuddyLook | null = null,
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
    if (finaleShowing(state)) {
      // The finale: a fixed picture instead of the world (finaleArt.ts), the HUD draws what is over it.
      drawFinaleScene(ctx, state.zoneChange!.finale!, this.pictures, (pose, size) => this.drawFigure(pose, size), scale);
      drawHud(ctx, hud, state, this.sprites, scale);
      return;
    }
    this.drawBackground(state);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.background, 0, 0, WORLD_WIDTH, VIEW_HEIGHT);
    ctx.imageSmoothingEnabled = true;
    this.drawPicture(state, scale);

    ctx.translate(0, -state.cameraY);
    // Only what is near the screen: after the cheat mode flew back down, the whole climb above is still there.
    const near = (thing: { y: number }) => thing.y > state.cameraY - DRAW_MARGIN && thing.y < state.cameraY + VIEW_HEIGHT + DRAW_MARGIN;
    for (const platform of state.platforms) {
      if (near(platform)) {
        this.drawPlatform(platform, state, scale);
      }
    }
    for (const monster of state.monsters) {
      if (near(monster)) {
        this.drawMonster(monster, state.time, scale);
      }
    }
    for (const rival of state.rivals) {
      if (near(rival)) {
        drawRival(ctx, rival, state.time, this.sprites, scale);
      }
    }
    for (const boss of state.retirement.bosses) {
      if (near(boss)) {
        drawFormerBoss(ctx, boss, this.sprites, scale); // Rentenhimmel
      }
    }
    drawCurveTrail(ctx, state); // the revenue curve of Vertrieb, behind what it collects
    for (const powerUp of state.powerUps) {
      if (near(powerUp)) {
        this.drawPowerUp(powerUp, state, scale);
      }
    }
    for (const bullet of state.enemyBullets) {
      this.drawEnemyBullet(bullet, state.time);
    }
    this.drawBuddy(state, scale); // behind the player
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
    drawTunnels(ctx, state); // under the player, so the laptop they start from stays visible
    if (agentPlays(state)) {
      drawAgentGlow(ctx, state);
    }
    drawCardRange(ctx, state); // the business card of Vertrieb
    this.drawPlayer(state.player, state, scale);
    // Wrapped around the edge: also draw the part that shows on the other side.
    if (state.player.x < 0 || state.player.x + PLAYER_WIDTH > WORLD_WIDTH) {
      const shift = state.player.x < 0 ? WORLD_WIDTH : -WORLD_WIDTH;
      this.drawPlayer({ ...state.player, x: state.player.x + shift }, state, scale);
    }
    ctx.globalAlpha = 1;
    drawPraiseShield(ctx, state); // customer praise of Produktmanagement, around the player
    if (state.meeting > 0) {
      drawMeetingBubble(ctx, state);
    }
    drawQuestion(ctx, state); // a former boss of Rentenhimmel holds the player
    // In its last AGENT_WARNING seconds the status line blinks, with the bar in the HUD.
    if (agentPlays(state) && !state.player.hit && (state.agent!.time >= AGENT_WARNING || Math.floor(state.time * 8) % 2 === 1)) {
      drawAgentStatus(ctx, state);
    }
    drawBuddyMeetingBubble(ctx, state);
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawOutage(ctx, hud); // a UPS bridged a hit: the lights go out for a moment
    ctx.restore();
    drawPopups(ctx, hud);
    drawRetract(ctx, hud, state, this.sprites, scale);

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (state.agent?.asking && state.phase === 'playing' && !state.player.hit) {
      this.drawAgentPrompt(state, scale);
    }
    drawHud(ctx, hud, state, this.sprites, scale);
  }

  /**
   * Claude Code asks for permission, as in its terminal: at the bottom of the screen a dark panel with its
   * mascot, the question and the answer, whose ">" blinks; a jump says yes.
   */
  private drawAgentPrompt(state: GameState, scale: number) {
    const ctx = this.ctx;
    const pad = 8;
    const icon = 24;
    const lines = [AGENT_QUESTION, `> ${AGENT_ANSWER}`, AGENT_CONFIRM];
    const width = pad + icon + pad + Math.max(...lines.map((line) => line.length)) * 8 + pad;
    const height = pad + lines.length * 13 + pad - 5;
    const left = (WORLD_WIDTH - width) / 2;
    const top = VIEW_HEIGHT - height - 26;
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 6);
    ctx.save();
    ctx.shadowColor = CLAUDE_GLOW(0.4 + 0.4 * pulse);
    ctx.shadowBlur = 12;
    ctx.fillStyle = PALETTE.night;
    ctx.beginPath();
    ctx.roundRect(left, top, width, height, 5);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = PALETTE.claude;
    ctx.lineWidth = 2;
    ctx.stroke();
    this.sprites.draw(ctx, 'agent', left + pad, top + (height - icon) / 2, scale);
    const x = left + pad + icon + pad;
    ctx.font = `8px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = PALETTE.white;
    ctx.fillText(AGENT_QUESTION, x, top + pad);
    ctx.fillStyle = PALETTE.claude;
    if (Math.floor(state.time * 3) % 2 === 0) {
      ctx.fillText('>', x, top + pad + 13);
    }
    ctx.fillText(AGENT_ANSWER, x + 16, top + pad + 13);
    ctx.fillStyle = PALETTE.grey;
    ctx.fillText(AGENT_CONFIRM, x, top + pad + 26);
    ctx.restore();
  }

  /**
   * The zone's background colour (background.ts: by height in the intro, otherwise the zone reached,
   * switching after the terminal of the zone change). Zones without a picture show only this colour.
   */
  private drawBackground(state: GameState) {
    const bg = this.backgroundCtx;
    bg.fillStyle = viewBackground(state).color;
    bg.fillRect(0, 0, BACKGROUND_WIDTH, BACKGROUND_HEIGHT);
  }

  /**
   * The zone's background picture over its colour: sharp, as wide as the playfield and repeated
   * upwards. It scrolls at half the speed of the world (parallax), so climbing is visible even
   * without platforms. At a zone change it fades over into the next zone's picture, with the colour.
   */
  private drawPicture(state: GameState, scale: number) {
    const { zone, blend } = viewBackground(state);
    this.drawPictureOf(ZONES[zone].picture, 1 - blend, state, scale);
    if (blend > 0 && zone + 1 < ZONES.length) {
      this.drawPictureOf(ZONES[zone + 1].picture, blend, state, scale);
    }
  }

  private drawPictureOf(file: string | undefined, alpha: number, state: GameState, scale: number) {
    const picture = file && this.pictures.get(file);
    if (!file || !picture || alpha <= 0) {
      return;
    }
    const tile = this.pictureTile(file, picture, scale);
    // In canvas pixels and whole: the tiles meet without a seam, slow scrolling does not flicker.
    const scroll = Math.round(-state.cameraY * PICTURE_PARALLAX * scale);
    const offset = ((scroll % tile.height) + tile.height) % tile.height;
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = alpha;
    for (let y = offset - tile.height; y < ctx.canvas.height; y += tile.height) {
      ctx.drawImage(tile, 0, y);
    }
    ctx.restore();
  }

  private pictureTile(file: string, picture: HTMLImageElement, scale: number): HTMLCanvasElement {
    if (this.tileScale !== scale) {
      this.tiles.clear();
      this.tileScale = scale;
    }
    let canvas = this.tiles.get(file);
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.width = Math.round(WORLD_WIDTH * scale);
      canvas.height = Math.round((canvas.width * picture.naturalHeight) / picture.naturalWidth);
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
      this.tiles.set(file, canvas);
    }
    return canvas;
  }

  /** `repairing`: the toolbox is on, breaking platforms show that they can be repaired. */
  private drawPlatform(platform: Platform, state: GameState, scale: number) {
    const ctx = this.ctx;
    const time = state.time;
    const repairing = state.toolbox > 0;
    if (platform.kind === 'cloud') {
      this.drawCloud(platform, time, scale);
      return;
    }
    if (platform.cable) {
      drawTrampoline(ctx, platform, time, standingOn(state, platform));
      return;
    }
    if (platform.raid) {
      drawRaid(ctx, platform, time, repairing);
      return;
    }
    if (platform.kind === 'slump' || platform.kind === 'quarter') {
      drawSalesBack(ctx, platform);
      drawSalesPlatform(ctx, platform, this.sprites, scale);
      return;
    }
    if (isProductPlatform(platform)) {
      drawProductPlatform(ctx, platform, state, this.sprites, scale); // produktmanagementArt.ts
      return;
    }
    if (platform.drawer) {
      drawDrawer(ctx, platform, time);
      return;
    }
    if (platform.swivel) {
      drawSwivel(ctx, platform, time, this.sprites, scale);
      return;
    }
    if (platform.green || platform.ship) {
      drawRetirementPlatform(ctx, platform, this.sprites, scale);
      return;
    }
    const sprite = platformSprite(platform);
    if (platform.branch) {
      drawBranchPath(ctx, platform, time);
    }
    if (platform.merge?.side === -1) {
      drawMergeGap(ctx, platform, time);
    }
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
    if (platform.kind === 'conveyor') {
      drawBelt(ctx, platform, time);
    }
    if (repairing && platform.kind === 'breaking') {
      // With the toolbox: a pulsing yellow frame, this one gets repaired when landed on.
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 8);
      ctx.strokeStyle = PALETTE.yellow;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(platform.x - 2, platform.y - 2, platform.width + 4, PLATFORM_HEIGHT + 4, 7);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (platform.spring) {
      this.sprites.draw(ctx, 'spring', platform.x + platform.width / 2 - 8, platform.y - 11, scale);
    }
    if (platform.merge) {
      drawMergeFlash(ctx, platform, time);
    }
  }

  /**
   * A "Bitte warten" cloud: white while it carries. Shortly before it freezes it shakes and flickers;
   * frozen it is grey, with a loading ring that is full when it carries again.
   */
  private drawCloud(platform: Platform, time: number, scale: number) {
    const ctx = this.ctx;
    const cycle = cloudCycle(platform, time);
    const isFrozen = cycle >= CLOUD_CARRY;
    const warning = !isFrozen && cycle > CLOUD_CARRY - CLOUD_WARNING;
    const shake = warning ? Math.sin(time * 60) * 1.2 : 0;
    const flicker = warning && Math.floor(time * 10) % 2 === 0;
    this.sprites.draw(ctx, isFrozen || flicker ? 'platform-cloud-frozen' : 'platform-cloud', platform.x + shake, platform.y, scale);
    if (!isFrozen) {
      return;
    }
    const cx = platform.x + platform.width / 2;
    const cy = platform.y + 3;
    const progress = (cycle - CLOUD_CARRY) / CLOUD_FROZEN;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = PALETTE.white;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.blueDark;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
    ctx.stroke();
    text(ctx, 'BITTE WARTEN', cx, platform.y - 20, 8, PALETTE.white, 'center');
  }

  private drawPlayer(player: Player, state: GameState, scale: number) {
    const ctx = this.ctx;
    const time = state.time;
    if (state.recall) {
      this.drawRecall(player, state, scale);
      return;
    }
    if (state.parachute || state.phase === 'intro') {
      // Swinging gently under the canopy.
      ctx.save();
      ctx.translate(player.x + PLAYER_WIDTH / 2, player.y);
      ctx.rotate(Math.sin(time * 2) * 0.08);
      this.sprites.draw(ctx, state.goldParachute ? 'parachute-gold' : 'parachute', 0, 0, scale);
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
    drawRetirementBehind(ctx, state, player); // Rentenhimmel: wings, hammock, the cocktail's glow
    const pose: Pose = player.hit ? 'dead' : player.shootPose > 0 ? 'shoot' : player.vy < 0 ? 'jump' : player.vy > 300 ? 'fall' : 'stand';
    ctx.save();
    ctx.translate(player.x + PLAYER_WIDTH / 2, player.y);
    if (player.hit) {
      ctx.rotate(Math.sin(time * 20) * 0.3);
    }
    spin(ctx, spinTurn(state.throws.player)); // thrown by a swivel chair
    if (player.facing < 0 && pose !== 'shoot') {
      ctx.scale(-1, 1);
    }
    this.drawFigure(pose, scale);
    ctx.restore();
    // The toolbox hangs at the front, swinging a little; it blinks shortly before it runs out.
    const blinking = state.toolbox < TOOLBOX_WARNING && Math.floor(time * 8) % 2 === 0;
    if (state.toolbox > 0 && !blinking && !player.hit) {
      ctx.save();
      ctx.translate(player.x + PLAYER_WIDTH / 2 + player.facing * 17, player.y + 24);
      ctx.rotate(Math.sin(time * 6) * 0.12);
      ctx.scale(CARRIED_TOOLBOX, CARRIED_TOOLBOX);
      this.sprites.draw(ctx, 'toolbox', -POWER_UP_SIZE / 2, 0, scale * CARRIED_TOOLBOX);
      ctx.restore();
    }
    // The laptop of remote maintenance, held open in front; it blinks shortly before it runs out.
    const remoteBlinking = state.remote < REMOTE_WARNING && Math.floor(time * 8) % 2 === 0;
    if (state.remote > 0 && !remoteBlinking && !player.hit) {
      const at = laptopPosition(player);
      ctx.save();
      ctx.translate(at.x, at.y + Math.sin(time * 5) * 1);
      ctx.scale(CARRIED_LAPTOP, CARRIED_LAPTOP);
      this.sprites.draw(ctx, 'laptop', -POWER_UP_SIZE / 2, -POWER_UP_SIZE / 2, scale * CARRIED_LAPTOP);
      ctx.restore();
    }
    drawRetirementFront(ctx, state, player, this.sprites, scale); // Rentenhimmel: hammock, halo, cocktail, hook
  }

  /**
   * Called back with the "Rückruf" phone: the handset drops on its curly cord from the top of the
   * screen down to the player, who holds on to it on top of the head and is pulled up, swinging a little.
   */
  private drawRecall(player: Player, state: GameState, scale: number) {
    const ctx = this.ctx;
    const recall = state.recall!;
    const x = player.x + PLAYER_WIDTH / 2;
    const cordTop = state.cameraY + CORD_TOP;
    const onHead = player.y + HANDSET_ON_HEAD;
    const lowered = Math.min(1, recall.time / RECALL_LOWER);
    const above = cordTop - HANDSET_SIZE;
    const top = above + (onHead - above) * lowered * lowered; // falling, faster and faster
    ctx.save();
    ctx.translate(x, player.y);
    ctx.rotate(Math.sin(state.time * 9) * 0.07);
    if (player.facing < 0) {
      ctx.scale(-1, 1);
    }
    this.drawFigure('jump', scale);
    ctx.restore();
    drawHandsetOnCord(ctx, this.sprites, scale, x, top, cordTop);
  }

  /**
   * The figure with glasses and hat at the anchor points of the pose; origin at the top centre. The
   * player's, or the team mate's in its own colours and accessories.
   */
  private drawFigure(pose: Pose, scale: number, who: 'player' | 'buddy' = 'player') {
    const ctx = this.ctx;
    const left = -PLAYER_WIDTH / 2;
    const skin = who === 'buddy' && this.buddy ? this.buddy.skin : this.skin;
    if (who === 'buddy') {
      this.sprites.drawBuddy(ctx, pose, left, 0, scale);
    } else {
      this.sprites.draw(ctx, `player-${pose}`, left, 0, scale);
    }
    const anchors = ACCESSORY_ANCHORS[pose];
    if (skin.glasses !== 'none') {
      this.sprites.draw(ctx, `glasses-${skin.glasses}` as SpriteName, left + anchors.glasses.x, anchors.glasses.y, scale);
    }
    if (skin.hat !== 'none') {
      ctx.save();
      ctx.translate(left + anchors.hat.x, anchors.hat.y);
      ctx.rotate((anchors.hat.angle * Math.PI) / 180);
      this.sprites.draw(ctx, `hat-${skin.hat}` as SpriteName, 0, 0, scale);
      ctx.restore();
    }
  }

  /**
   * The team mate of Projektmanagement, behind the player, in the player's poses: standing, jumping,
   * falling, shooting (nose up), with a jetpack on its back like the player's. Over its head a name tag
   * says who it is. It blinks shortly before it leaves.
   */
  private drawBuddy(state: GameState, scale: number) {
    const buddy = state.buddy;
    if (!buddy || !this.buddy || (buddy.time < BUDDY_WARNING && Math.floor(state.time * 8) % 2 === 0)) {
      return;
    }
    const ctx = this.ctx;
    const pose: Pose = buddy.shootPose > 0 ? 'shoot' : buddy.standingOn !== null ? 'stand' : buddy.vy < 0 ? 'jump' : buddy.vy > 300 ? 'fall' : 'stand';
    const y = buddy.y;
    // Around the edge of the screen like the player: also the part that shows on the other side.
    for (const shift of [0, -WORLD_WIDTH, WORLD_WIDTH]) {
      const x = buddy.x + shift;
      if (x + PLAYER_WIDTH < 0 || x > WORLD_WIDTH) {
        continue;
      }
      if (buddy.jetpack > 0) {
        const back = x + PLAYER_WIDTH / 2 - buddy.facing * 24;
        if (buddy.jetpack >= JETPACK_SPUTTER || Math.floor(state.time * 12) % 2 !== 0) {
          drawFlame(ctx, back, y + 30, 16 + Math.sin(state.time * 40) * 4);
        }
        this.sprites.draw(ctx, 'jetpack', back - 12, y + 6, scale);
      }
      ctx.save();
      ctx.translate(x + PLAYER_WIDTH / 2, y);
      spin(ctx, spinTurn(state.throws.buddy));
      if (buddy.facing < 0 && pose !== 'shoot') {
        ctx.scale(-1, 1);
      }
      this.drawFigure(pose, scale, 'buddy');
      ctx.restore();
    }
    const centre = ((buddy.x + PLAYER_WIDTH / 2) % WORLD_WIDTH + WORLD_WIDTH) % WORLD_WIDTH;
    drawNameTag(ctx, this.buddy.name, centre, y);
  }

  /** Power-ups bob up and down and sparkle, so they stand out on dark backgrounds too. */
  private drawPowerUp(powerUp: PowerUp, state: GameState, scale: number) {
    const ctx = this.ctx;
    const time = state.time;
    const bob = Math.sin(time * 4 + powerUp.id) * 3;
    if (powerUp.kind === 'points') {
      drawPointsPlaceholder(ctx, powerUp, bob);
    } else if (powerUp.kind === 'callback') {
      // The "Rückruf" phone rings now and then.
      ctx.save();
      ctx.translate(powerUp.x + POWER_UP_SIZE / 2, powerUp.y + POWER_UP_SIZE / 2 + bob);
      ctx.rotate(ringAngle(time + powerUp.id * 0.37));
      this.sprites.draw(ctx, 'callback', -POWER_UP_SIZE / 2, -POWER_UP_SIZE / 2, scale);
      ctx.restore();
    } else if (powerUp.kind === 'prio') {
      this.drawPrioTicket(powerUp, time, bob, scale);
    } else if (powerUp.kind === 'commit') {
      this.sprites.draw(ctx, `commit-${powerUp.skin ?? 'blue'}` as SpriteName, powerUp.x, powerUp.y + bob, scale);
    } else if (powerUp.kind === 'cable') {
      this.sprites.draw(ctx, `cable-${powerUp.skin ?? 'blue'}` as SpriteName, powerUp.x, powerUp.y + bob, scale);
    } else if (powerUp.kind === 'tag') {
      this.drawTag(powerUp, time, bob, scale);
    } else if (powerUp.kind === 'bigDeal' || powerUp.kind === 'budget') {
      drawBigDealGlow(ctx, powerUp, time, bob); // the same golden glow for the budget folder of Chefsessel
      this.sprites.draw(ctx, powerUp.kind, powerUp.x, powerUp.y + bob, scale);
    } else if (powerUp.kind === 'roadmap' || powerUp.kind === 'promise') {
      drawRoadmapItem(ctx, powerUp, time, bob, this.sprites, scale);
    } else {
      this.sprites.draw(ctx, powerUp.kind, powerUp.x, powerUp.y + bob, scale);
    }
    if (powerUp.kind === 'jetpack') {
      drawFlame(ctx, powerUp.x + POWER_UP_SIZE / 2, powerUp.y + bob + 25, 6 + Math.sin(time * 30) * 2);
    }
    if (powerUp.kind === 'milestone' && powerUp.milestone) {
      // Its number in the project plan, like the milestones of the Gantt chart behind it.
      text(ctx, `M${powerUp.milestone}`, powerUp.x + POWER_UP_SIZE - 2, powerUp.y + bob + 13, 8, PALETTE.white);
    }
    if (powerUp.kind === 'uplink') {
      // Its signal fades on the way down the screen: at the bottom edge the uplink goes down.
      drawSignal(ctx, uplinkSignal(powerUp.y, state.cameraY), powerUp.x + POWER_UP_SIZE / 2, powerUp.y + bob + POWER_UP_SIZE + 12);
    }
    if (powerUp.kind === 'tag') {
      return; // it has its own, around its label (`drawTag`)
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
   * A release tag: a yellow label with its version, like the tags of the git graph behind it; a shine
   * runs across it every TAG_SHINE seconds.
   */
  private drawTag(powerUp: PowerUp, time: number, bob: number, scale: number) {
    const ctx = this.ctx;
    const y = powerUp.y + bob;
    const left = powerUp.x + TAG_BOX.x;
    const top = y + TAG_BOX.y;
    const centre = { x: left + TAG_BOX.width / 2 + 4, y: top + TAG_BOX.height / 2 }; // of the label, without its point
    drawReleaseRays(ctx, centre.x, centre.y, time + powerUp.id);
    this.sprites.draw(ctx, 'tag', powerUp.x, y, scale);
    ctx.font = `8px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = PALETTE.night;
    ctx.fillText(tagVersion(powerUp.tag ?? 1), centre.x + 1, top + 7);
    for (const twinkle of TAG_TWINKLES) {
      drawTwinkle(ctx, centre.x + twinkle.x, centre.y + twinkle.y, 5 * Math.max(0, Math.sin(time * 4 + twinkle.phase + powerUp.id)));
    }
    const shine = ((time + powerUp.id * 0.13) % TAG_SHINE) / (TAG_SHINE / 5);
    if (shine < 1) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(left + 9, top + 1);
      ctx.lineTo(left + TAG_BOX.width - 1, top + 1);
      ctx.lineTo(left + TAG_BOX.width - 1, top + TAG_BOX.height - 1);
      ctx.lineTo(left + 9, top + TAG_BOX.height - 1);
      ctx.lineTo(left + 1, top + TAG_BOX.height / 2);
      ctx.closePath();
      ctx.clip();
      const x = left - 10 + shine * (TAG_BOX.width + 20);
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = PALETTE.white;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x + 6, top);
      ctx.lineTo(x - 2, top + TAG_BOX.height);
      ctx.lineTo(x - 8, top + TAG_BOX.height);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * A priority ticket blinks red, three times a second: bright with a red glow behind it, then dark.
   * It shakes a little, like an alarm.
   */
  private drawPrioTicket(powerUp: PowerUp, time: number, bob: number, scale: number) {
    const ctx = this.ctx;
    const on = Math.floor(time * PRIO_BLINK_RATE + powerUp.id * 0.5) % 2 === 0;
    const cx = powerUp.x + POWER_UP_SIZE / 2;
    const cy = powerUp.y + POWER_UP_SIZE / 2 + bob;
    if (on) {
      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, POWER_UP_SIZE);
      glow.addColorStop(0, 'rgba(230, 57, 70, 0.75)'); // PALETTE.red
      glow.addColorStop(1, 'rgba(230, 57, 70, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, POWER_UP_SIZE, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(time * 30 + powerUp.id) * 0.06);
    const size = on ? 1.1 : 1;
    ctx.scale(size, size);
    this.sprites.draw(ctx, on ? 'ticket-prio' : 'ticket-prio-off', -POWER_UP_SIZE / 2, -POWER_UP_SIZE / 2, scale * size);
    ctx.restore();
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

/**
 * The name tag over the team mate's head: white with a frame, the name in small arcade letters, kept
 * inside the screen. `x` is the middle of the figure, `top` its top.
 */
function drawNameTag(ctx: CanvasRenderingContext2D, name: string, x: number, top: number) {
  const label = name.trim().toUpperCase();
  const { above, height, padding, char } = NAME_TAG;
  const width = label.length * char + 2 * padding;
  const left = Math.min(WORLD_WIDTH - 2 - width, Math.max(2, x - width / 2));
  const y = top - above - height;
  ctx.fillStyle = PALETTE.white;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(left, y, width, height, 3);
  ctx.fill();
  ctx.stroke();
  ctx.font = `${char}px ${FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(label, left + padding, y + (height - char) / 2 + 0.5);
}

/**
 * In a meeting on a calendar: a speech bubble over the player's head, "OH GOTT, SCHON WIEDER EIN
 * MEETING!", kept inside the screen, its tail pointing at the player. A bar at its bottom runs down the
 * time the meeting still takes. With the team mate beside the player it rises above its name tag,
 * so the name stays readable.
 */
function drawMeetingBubble(ctx: CanvasRenderingContext2D, state: GameState) {
  const { tail, above } = BUBBLE;
  const player = state.player;
  const { width, height } = bubbleSize();
  const x = player.x + PLAYER_WIDTH / 2;
  const left = Math.min(WORLD_WIDTH - 4 - width, Math.max(4, x - width / 2));
  const buddy = state.buddy;
  const bottom = buddy && buddyBeside(state) ? Math.min(player.y, buddy.y) - NAME_TAG.above - NAME_TAG.height - 4 : player.y - above;
  drawBubble(ctx, left, bottom - height, { x, y: player.y - above + tail }, state.meeting / MEETING_DURATION);
}

/**
 * The team mate in a meeting: the same bubble over its name tag; high up, where that would be under
 * the score overlay, beside it, on the side with more room. In the player's meeting beside it the
 * player's bubble speaks for both.
 */
function drawBuddyMeetingBubble(ctx: CanvasRenderingContext2D, state: GameState) {
  const buddy = state.buddy;
  if (!buddy || buddy.meeting === 0 || (state.meeting > 0 && buddyBeside(state))) {
    return;
  }
  const { tail } = BUBBLE;
  const { width, height } = bubbleSize();
  const x = ((buddy.x + PLAYER_WIDTH / 2) % WORLD_WIDTH + WORLD_WIDTH) % WORLD_WIDTH;
  const tag = buddy.y - NAME_TAG.above - NAME_TAG.height;
  const share = buddy.meeting / MEETING_DURATION;
  const fit = (left: number) => Math.min(WORLD_WIDTH - 4 - width, Math.max(4, left));
  if (tag - tail - height >= state.cameraY + HUD_COVER + 2) {
    drawBubble(ctx, fit(x - width / 2), tag - tail - height, { x, y: tag - 1 }, share);
    return;
  }
  const side = x < WORLD_WIDTH / 2 ? 1 : -1;
  const head = { x: x + (side * PLAYER_WIDTH) / 2 - side * 4, y: buddy.y + 12 };
  const left = fit(side > 0 ? head.x + tail : head.x - tail - width);
  drawBubble(ctx, left, Math.max(state.cameraY + HUD_COVER + 2, head.y - height / 2), head, share);
}

/** Whether the team mate is right beside the player, under the meeting bubble's width. */
function buddyBeside(state: GameState): boolean {
  const { player, buddy } = state;
  return buddy !== null && Math.abs(buddy.y - player.y) < PLAYER_HEIGHT && Math.abs(buddy.x - player.x) < bubbleSize().width;
}

function bubbleSize(): { width: number; height: number } {
  const { padding, line, bar } = BUBBLE;
  return { width: Math.max(...MEETING_LINES.map((l) => l.length)) * 8 + 2 * padding, height: MEETING_LINES.length * line + bar + 2 * padding };
}

/**
 * The meeting bubble with its top left at (left, top): MEETING_LINES and, at its bottom, a bar running
 * down the time the meeting still takes (`share`). Its tail goes to `tip`, from below the bubble or,
 * when the tip is beside it, from its side.
 */
function drawBubble(ctx: CanvasRenderingContext2D, left: number, top: number, tip: { x: number; y: number }, share: number) {
  const { padding, line, bar, radius } = BUBBLE;
  const { width, height } = bubbleSize();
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
  // The tail covers the frame where it leaves the bubble.
  const below = tip.y > bottom;
  const tailX = Math.min(left + width - 12, Math.max(left + 12, tip.x));
  const tailY = Math.min(bottom - 10, Math.max(top + 10, tip.y));
  const edge = tip.x < left ? left : left + width;
  const inward = tip.x < left ? 1 : -1;
  const base = (spread: number, inset: number): [number, number, number, number] =>
    below ? [tailX - spread, bottom - inset, tailX + spread, bottom - inset] : [edge + inward * inset, tailY - spread, edge + inward * inset, tailY + spread];
  const [ax, ay, bx, by] = base(6, 1);
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(tip.x, tip.y);
  ctx.lineTo(bx, by);
  ctx.closePath();
  ctx.fill();
  const [cx, cy, dx, dy] = base(5, 0);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(tip.x, tip.y);
  ctx.lineTo(dx, dy);
  ctx.stroke();
  ctx.font = `8px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PALETTE.ink;
  MEETING_LINES.forEach((text, i) => ctx.fillText(text, left + width / 2, top + padding + i * line));
  const barY = bottom - padding - bar;
  const barWidth = width - 2 * padding;
  ctx.fillStyle = PALETTE.grey;
  ctx.fillRect(left + padding, barY, barWidth, bar);
  ctx.fillStyle = PALETTE.violet;
  ctx.fillRect(left + padding, barY, barWidth * share, bar);
  ctx.restore();
}

/** Where the player holds the laptop of remote maintenance: in front, at chest height (its middle). */
function laptopPosition(player: Player): { x: number; y: number } {
  return { x: player.x + PLAYER_WIDTH / 2 + player.facing * 19, y: player.y + 27 };
}

/**
 * VPN tunnels of remote maintenance, from the player's laptop to their tickets: a glowing tube that
 * grows to the ticket in TUNNEL_TIME, with data packets running along it.
 */
function drawTunnels(ctx: CanvasRenderingContext2D, state: GameState) {
  const from = laptopPosition(state.player);
  for (const powerUp of state.powerUps) {
    if (powerUp.tunnel === undefined) {
      continue;
    }
    const progress = Math.min(1, powerUp.tunnel / TUNNEL_TIME);
    const toX = powerUp.x + POWER_UP_SIZE / 2;
    const toY = powerUp.y + POWER_UP_SIZE / 2;
    const endX = from.x + (toX - from.x) * progress;
    const endY = from.y + (toY - from.y) * progress;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(endX, endY);
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = PALETTE.teal;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = PALETTE.white;
    ctx.setLineDash([3, 6]);
    ctx.lineDashOffset = -state.time * 90; // the packets run towards the ticket
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.white;
    ctx.beginPath();
    ctx.arc(endX, endY, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Arrows on a conveyor belt, between its rollers, running exactly at the speed at which the belt
 * carries the player, in its direction. Long and far apart, so the belt reads calm, not flickering.
 */
function drawBelt(ctx: CanvasRenderingContext2D, platform: Platform, time: number) {
  const left = platform.x + BELT_INSET;
  const right = platform.x + platform.width - BELT_INSET;
  const direction = Math.sign(platform.belt);
  const offset = (((time * platform.belt) % BELT_ARROW_SPACING) + BELT_ARROW_SPACING) % BELT_ARROW_SPACING;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, platform.y + 1, right - left, 7.5);
  ctx.clip();
  ctx.strokeStyle = PALETTE.white; // white, so the running arrows stand out from the hazard stripes below
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const middle = platform.y + 4.75;
  for (let x = left - BELT_ARROW_SPACING + offset; x < right + BELT_ARROW_SPACING; x += BELT_ARROW_SPACING) {
    // An arrow: shaft, and the head at its front end.
    const tip = x + (BELT_ARROW_LENGTH / 2) * direction;
    ctx.moveTo(x - (BELT_ARROW_LENGTH / 2) * direction, middle);
    ctx.lineTo(tip, middle);
    ctx.moveTo(tip - 3 * direction, middle - 2.5);
    ctx.lineTo(tip, middle);
    ctx.lineTo(tip - 3 * direction, middle + 2.5);
  }
  ctx.stroke();
  ctx.restore();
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
  if (platform.branch) {
    return `platform-branch-${platform.branch.color}`;
  }
  if (platform.merge) {
    return platform.merge.side < 0 ? `platform-merge-left-${platform.merge.color}` : 'platform-merge-right';
  }
  if (platform.width === SHORT_PLATFORM_WIDTH) {
    return platform.kind === 'moving' ? 'platform-moving-short' : 'platform-normal-short';
  }
  return `platform-${platform.kind as Exclude<Platform['kind'], 'branch' | 'merge' | 'trampoline' | 'raid' | 'quarter' | 'scope' | 'postit' | 'drawer' | 'swivel'>}`;
}

/** A figure turning once around itself (`turn` 0 to 1, null: not turning): it narrows and widens, as seen from the front. */
function spin(ctx: CanvasRenderingContext2D, turn: number | null) {
  if (turn !== null) {
    ctx.scale(Math.cos(turn * Math.PI * 2) || 0.01, 1);
  }
}

/** Signal bars of a fibre uplink at y: all SIGNAL.bars at the top of the screen (and above it), 0 at its bottom edge. */
export function uplinkSignal(y: number, cameraY: number): number {
  return Math.max(0, Math.min(SIGNAL.bars, Math.ceil((SIGNAL.bars * (cameraY + VIEW_HEIGHT - y)) / VIEW_HEIGHT)));
}

/** A signal meter of rising bars, centred on x, standing on `bottom`: `bars` of them lit, green, the last one red. */
function drawSignal(ctx: CanvasRenderingContext2D, bars: number, x: number, bottom: number) {
  const { width, gap, step, height } = SIGNAL;
  const left = x - (SIGNAL.bars * (width + gap) - gap) / 2;
  for (let i = 0; i < SIGNAL.bars; i++) {
    const barHeight = height + i * step;
    ctx.fillStyle = i >= bars ? PALETTE.greyDark : bars === 1 ? PALETTE.red : PALETTE.neon;
    ctx.strokeStyle = PALETTE.black;
    ctx.lineWidth = 1;
    ctx.fillRect(left + i * (width + gap), bottom - barHeight, width, barHeight);
    ctx.strokeRect(left + i * (width + gap), bottom - barHeight, width, barHeight);
  }
}

/** Where the player and the team mate stand on a platform: the middle of their feet. */
function standingOn(state: GameState, platform: Platform): number[] {
  return [state.player, state.buddy]
    .filter((figure) => figure !== null && figure.standingOn === platform.id)
    .map((figure) => figure!.x + PLAYER_WIDTH / 2);
}

/**
 * A cable trampoline: a patch cable in its colour spanned between two plugs. It hangs through a little,
 * more where someone stands, and after a landing or a jump it swings and settles.
 */
function drawTrampoline(ctx: CanvasRenderingContext2D, platform: Platform, time: number, feet: number[]) {
  const { plug, cable, sag, dip, swing, damping, frequency } = TRAMPOLINE;
  const left = platform.x + plug;
  const span = platform.width - 2 * plug;
  const age = time - platform.cable!.twang;
  const swingNow = age >= 0 && age < 2 ? swing * Math.exp(-age * damping) * Math.cos(age * frequency) : 0;
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    let y = platform.y + cable + (sag + swingNow) * Math.sin(Math.PI * u);
    for (const foot of feet) {
      const at = Math.min(0.9, Math.max(0.1, (foot - left) / span));
      y += dip * (u < at ? u / at : (1 - u) / (1 - at));
    }
    points.push({ x: left + u * span, y });
  }
  const color = PATCH_COLORS[platform.cable!.color] ?? PALETTE.blue;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [stroke, width] of [
    [PALETTE.ink, 6],
    [color, 4],
  ] as const) {
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y - 1) : ctx.lineTo(p.x, p.y - 1)));
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.globalAlpha = 1;
  // The plugs, their contacts facing inwards, a green link LED on each.
  for (const side of [-1, 1]) {
    const x = side < 0 ? platform.x : platform.x + platform.width - plug;
    ctx.fillStyle = color;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, platform.y - 2, plug, PLATFORM_HEIGHT, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8f4f8';
    ctx.fillRect(side < 0 ? x + plug - 4 : x + 1, platform.y, 3, PLATFORM_HEIGHT - 6);
    ctx.fillStyle = PALETTE.neon;
    ctx.beginPath();
    ctx.arc(x + plug / 2, platform.y + PLATFORM_HEIGHT - 6, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * A RAID platform: its disks side by side, each with a drive bay and an activity LED; the critical last
 * one blinks red. Failed disks fall out turning and fade. With the toolbox a degraded one is framed in
 * yellow: a landing rebuilds it.
 */
function drawRaid(ctx: CanvasRenderingContext2D, platform: Platform, time: number, repairing: boolean) {
  const raid = platform.raid!;
  for (const failed of raid.failed) {
    const age = time - failed.time;
    if (age < 0 || age >= DISK_FALL) {
      continue;
    }
    const side = failed.disk < raid.from ? -1 : 1;
    ctx.save();
    ctx.globalAlpha = 1 - age / DISK_FALL;
    ctx.translate(raid.left + (failed.disk + 0.5) * RAID_DISK + side * age * 30, platform.y + PLATFORM_HEIGHT / 2 + 900 * age * age);
    ctx.rotate(side * age * 4);
    drawDisk(ctx, -RAID_DISK / 2, -PLATFORM_HEIGHT / 2, PALETTE.red);
    ctx.restore();
  }
  const tilt = platform.broken ? Math.min(0.6, platform.fallVelocity / 1500) : 0;
  const critical = raid.critical && Math.floor(time * 6) % 2 === 0;
  ctx.save();
  ctx.translate(platform.x + platform.width / 2, platform.y + PLATFORM_HEIGHT / 2);
  ctx.rotate(tilt);
  for (let disk = raid.from; disk < raid.to; disk++) {
    const x = (disk - raid.from) * RAID_DISK - platform.width / 2;
    // Activity: each disk's LED flickers in its own rhythm.
    const busy = Math.sin(time * 23 + disk * 1.7 + platform.id) > -0.2;
    const led = platform.broken || raid.critical ? (critical || platform.broken ? PALETTE.red : PALETTE.redDark) : busy ? PALETTE.neon : PALETTE.greenDark;
    drawDisk(ctx, x, -PLATFORM_HEIGHT / 2, led);
  }
  ctx.restore();
  const degraded = raid.to - raid.from < RAID_DISKS || raid.critical;
  if (repairing && degraded && !platform.broken) {
    ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 8);
    ctx.strokeStyle = PALETTE.yellow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(platform.x - 2, platform.y - 2, platform.width + 4, PLATFORM_HEIGHT + 4, 5);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

/** One disk of a RAID platform, its top left at (x, y): a steel caddy, a dark drive bay, the LED. */
function drawDisk(ctx: CanvasRenderingContext2D, x: number, y: number, led: string) {
  ctx.fillStyle = PALETTE.grey;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x + 0.75, y, RAID_DISK - 1.5, PLATFORM_HEIGHT, 2);
  ctx.fill();
  ctx.stroke();
  const alpha = ctx.globalAlpha; // a falling disk fades
  ctx.fillStyle = PALETTE.white;
  ctx.globalAlpha = alpha * 0.5;
  ctx.fillRect(x + 3, y + 2, RAID_DISK - 6, 1.5);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = PALETTE.black;
  ctx.fillRect(x + 4, y + 5, RAID_DISK - 13, 5);
  ctx.strokeStyle = PALETTE.greyDark;
  ctx.lineWidth = 1;
  for (let slot = x + 6; slot < x + RAID_DISK - 10; slot += 3) {
    ctx.beginPath();
    ctx.moveTo(slot, y + 6);
    ctx.lineTo(slot, y + 9);
    ctx.stroke();
  }
  ctx.fillStyle = led;
  ctx.beginPath();
  ctx.arc(x + RAID_DISK - 5.5, y + PLATFORM_HEIGHT / 2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 0.8;
  ctx.stroke();
}

/**
 * The way of a branch curve, under it: an S in its branch's colour from its first commit node to its
 * second, as the branches of the git graph behind it. The node it runs to next lights up shortly
 * before it starts.
 */
function drawBranchPath(ctx: CanvasRenderingContext2D, platform: Platform, time: number) {
  const color = GIT_COLORS[platform.branch!.color];
  const centre = (progress: number) => {
    const at = branchPoint(platform, progress);
    return { x: at.x + platform.width / 2, y: at.y + PLATFORM_HEIGHT / 2 };
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 16; i++) {
    const { x, y } = centre(i / 16);
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.stroke();
  const cycle = branchCycle(platform, time);
  const atSecond = 2 * BRANCH_HOLD + BRANCH_TRAVEL;
  const next = cycle >= BRANCH_HOLD - BRANCH_LIGHT && cycle < BRANCH_HOLD ? 1 : cycle >= atSecond - BRANCH_LIGHT && cycle < atSecond ? 0 : -1;
  for (const node of [0, 1]) {
    const { x, y } = centre(node);
    const lit = node === next;
    if (lit) {
      const glow = ctx.createRadialGradient(x, y, 2, x, y, 18);
      glow.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y, BRANCH_NODE, 0, Math.PI * 2);
    ctx.fillStyle = lit ? PALETTE.white : PALETTE.night;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5.5;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

/** Between the halves of a merge platform while they are apart: a dashed line where they will meet. */
function drawMergeGap(ctx: CanvasRenderingContext2D, left: Platform, time: number) {
  const offset = (mergeSpread(left, time) * MERGE_SPREAD) / 2;
  if (offset < 3) {
    return;
  }
  const centre = left.merge!.centre;
  const y = left.y + PLATFORM_HEIGHT / 2;
  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.setLineDash([4, 4]);
  ctx.lineDashOffset = time * 12;
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(centre - offset, y);
  ctx.lineTo(centre + offset, y);
  ctx.stroke();
  ctx.restore();
}

/** The halves of a merge platform just met: each flashes white; over the left one a small "MERGED" rises. */
function drawMergeFlash(ctx: CanvasRenderingContext2D, half: Platform, time: number) {
  const since = mergeCycle(half, time);
  if (since < MERGE_FLASH) {
    ctx.save();
    ctx.globalAlpha = 0.8 * (1 - since / MERGE_FLASH);
    ctx.fillStyle = PALETTE.white;
    ctx.beginPath();
    ctx.roundRect(half.x, half.y, half.width, PLATFORM_HEIGHT, 6);
    ctx.fill();
    ctx.restore();
  }
  if (half.merge!.side < 0 && since < MERGE_LABEL) {
    ctx.globalAlpha = 1 - since / MERGE_LABEL;
    text(ctx, 'MERGED', half.merge!.centre, half.y - 14 - since * 16, 8, PALETTE.white, 'center');
    ctx.globalAlpha = 1;
  }
}

/**
 * Behind a release tag: light rays turning slowly and a pulsing yellow glow, like a prize in an arcade
 * game, so it is not taken for one of the tags in the background picture.
 */
function drawReleaseRays(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 5);
  const length = TAG_RAY_LENGTH + pulse * 6;
  ctx.save();
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, length * 0.75);
  glow.addColorStop(0, `rgba(241, 196, 15, ${0.5 + 0.25 * pulse})`); // PALETTE.yellow
  glow.addColorStop(1, 'rgba(241, 196, 15, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, length * 0.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(time * 0.9);
  const rays = ctx.createRadialGradient(0, 0, 8, 0, 0, length);
  rays.addColorStop(0, 'rgba(255, 215, 0, 0.75)'); // PALETTE.gold
  rays.addColorStop(1, 'rgba(255, 215, 0, 0)');
  ctx.fillStyle = rays;
  ctx.beginPath();
  for (let i = 0; i < TAG_RAYS; i++) {
    const angle = (i * Math.PI * 2) / TAG_RAYS;
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, length, angle, angle + Math.PI / TAG_RAYS / 1.4);
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}

/** A white four-pointed twinkle of the given size (0: none). */
function drawTwinkle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  if (size < 0.5) {
    return;
  }
  const waist = size * 0.25;
  ctx.fillStyle = PALETTE.white;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x + waist, y - waist, x + size, y);
  ctx.quadraticCurveTo(x + waist, y + waist, x, y + size);
  ctx.quadraticCurveTo(x - waist, y + waist, x - size, y);
  ctx.quadraticCurveTo(x - waist, y - waist, x, y - size);
  ctx.fill();
}

/** Under Claude Code the player glows in Claude's orange, pulsing gently. */
function drawAgentGlow(ctx: CanvasRenderingContext2D, state: GameState) {
  const player = state.player;
  const x = player.x + PLAYER_WIDTH / 2;
  const y = player.y + PLAYER_HEIGHT / 2;
  const radius = 34 + Math.sin(state.time * 5) * 3;
  const glow = ctx.createRadialGradient(x, y, 8, x, y, radius);
  glow.addColorStop(0, CLAUDE_GLOW(0.55));
  glow.addColorStop(1, CLAUDE_GLOW(0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Over the player's head while Claude Code plays: its status line, a turning spark and what it is doing,
 * and how to take the controls back.
 */
function drawAgentStatus(ctx: CanvasRenderingContext2D, state: GameState) {
  const agent = state.agent!;
  const player = state.player;
  const x = player.x + PLAYER_WIDTH / 2;
  const top = player.y - 12;
  ctx.save();
  ctx.font = `8px ${FONT_FAMILY}`;
  ctx.textBaseline = 'top';
  const verb = `${AGENT_VERBS[Math.floor(agent.elapsed / AGENT_VERB_SECONDS) % AGENT_VERBS.length]}...`;
  const hint = '(esc zum Abbrechen)';
  const width = Math.max(verb.length * 8 + 14, hint.length * 8);
  const left = Math.min(WORLD_WIDTH - 4 - width, Math.max(4, x - width / 2));
  drawSpark(ctx, left + 4, top - 22, state.time);
  text(ctx, verb, left + 14, top - 26, 8, PALETTE.claude);
  text(ctx, hint, left, top - 14, 8, PALETTE.grey);
  ctx.restore();
}

/** The spinner of the status line: a little spark of six rays that turns and breathes. */
function drawSpark(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  const size = 3 + Math.abs(Math.sin(time * 4)) * 1.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 2);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI) / 3;
    ctx.moveTo(-Math.cos(angle) * size, -Math.sin(angle) * size);
    ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
  }
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.strokeStyle = PALETTE.claude;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

/**
 * Placeholder of the points power-up until its zone motif is drawn: a circle in the zone's colour
 * with the zone number.
 */
function drawPointsPlaceholder(ctx: CanvasRenderingContext2D, powerUp: PowerUp, bob: number) {
  const zone = Math.max(0, ZONES.findIndex((z) => z.pointsSkin === powerUp.skin));
  const color = ZONES[zone].pointsColor ?? PALETTE.grey;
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
