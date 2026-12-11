/**
 * The pictures of the finale (finale.ts): the Chefsessel scene, drawn by render.ts in place of the world,
 * and over it the title, the review and the dialog, drawn by hud.ts.
 *
 * hud.ts and this module import each other: each uses the other's values only inside functions.
 */
import { PLAYER_HEIGHT } from './engine';
import type { Pose } from './skin';
import {
  DIALOG_BUTTONS,
  FINALE_CHOICES,
  FINALE_QUESTION,
  FINALE_SCENE,
  FINALE_SKIP_GRACE,
  FINALE_TITLE,
  SCENE_BOSS_RISES,
  SCENE_JUMP,
  SCENE_LAND,
  SCENE_PORTRAIT,
  type Finale,
} from './finale';
import { text, type Hud } from './hud';
import { PALETTE } from './palette';
import type { Pictures } from './pictures';
import { summarySeconds, ZONE_CHANGE_DIM, type ZoneChange } from './zoneChange';

/** The scene shows chefsessel.png from this row (picture pixels) down, as wide as the screen: chair, desk and frame. */
const SCENE_TOP = 240;
const PICTURE_WIDTH = 512;
const PICTURE_HEIGHT = 1024;
/** World pixels per picture pixel. */
const K = 400 / PICTURE_WIDTH;
/** Where the boss sits (chef.png, cut out of the picture), and the desk's nameplate in front of him. */
const BOSS = { x: 170, y: 403, width: 172, height: 259, nameplate: 650 } as const;
/** The seat cushion of the chair: its middle and top. */
const SEAT = { x: 256, y: 596 } as const;
/** The frame "Mitarbeiter des Monats": the portrait's middle, top and height, and the paper around it. */
const PORTRAIT = { x: 106, y: 921, height: 46, paper: '#fef5e4' } as const;
/**
 * The player's figure in the scene: anderthalbfach; it jumps in from the bottom right. Its sprite reaches
 * `above` over the top of the player's box and is `height` high (the high-score figure shows all of it).
 */
const FIGURE = { scale: 1.5, above: 12, height: 58, sink: 3, fromX: 330, fromY: 640, arc: 260 } as const;
const FLASH_SECONDS = 0.35;

/** Picture pixels to world pixels of the screen. */
const sx = (x: number) => x * K;
const sy = (y: number) => (y - SCENE_TOP) * K;

/**
 * The Chefsessel scene, a fixed picture: the boss rises from his chair in a golden glow and floats up out
 * of the picture, the player's figure jumps onto the seat, and after the photo flash the frame shows the
 * player's mini figure. In the review and the dialog it stays at its end, behind them.
 * `figure` draws the player's figure (with hat and glasses) with its top centre at the origin.
 */
export function drawFinaleScene(ctx: CanvasRenderingContext2D, finale: Finale, pictures: Pictures, figure: (pose: Pose, scale: number) => void, scale: number) {
  const time = finale.stage === 'scene' ? finale.time : FINALE_SCENE;
  ctx.fillStyle = PALETTE.walnut;
  ctx.fillRect(0, 0, 400, 600);
  const empty = pictures.get('chefsessel-leer.png');
  if (empty) {
    ctx.drawImage(empty, 0, sy(0), 400, PICTURE_HEIGHT * K);
  }
  drawBoss(ctx, pictures.get('chef.png'), time);
  if (time >= SCENE_PORTRAIT) {
    // The photo is taken: the player hangs in the frame now, the same mini figure as in the high scores.
    ctx.fillStyle = PORTRAIT.paper;
    ctx.beginPath();
    ctx.ellipse(sx(PORTRAIT.x), sy(944), 23 * K, 23 * K, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(sx(PORTRAIT.x - 27), sy(PORTRAIT.y - 2), 54 * K, (PORTRAIT.height + 3) * K);
    const size = (PORTRAIT.height * K) / FIGURE.height;
    ctx.save();
    ctx.translate(sx(PORTRAIT.x), sy(PORTRAIT.y) + FIGURE.above * size);
    ctx.scale(size, size);
    figure('stand', scale * size);
    ctx.restore();
  }
  drawJump(ctx, figure, time, scale);
  const flash = 1 - (time - SCENE_PORTRAIT) / FLASH_SECONDS;
  if (flash > 0 && flash <= 1) {
    ctx.globalAlpha = 0.35 * flash;
    ctx.fillStyle = PALETTE.white;
    ctx.fillRect(0, 0, 400, 600);
    ctx.globalAlpha = flash;
    ctx.beginPath();
    ctx.ellipse(sx(PORTRAIT.x), sy(944), 60 * K, 52 * K, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/** The boss in his chair; from SCENE_BOSS_RISES he floats up in a golden glow, faster and faster. */
function drawBoss(ctx: CanvasRenderingContext2D, boss: HTMLImageElement | undefined, time: number) {
  const rise = Math.max(0, time - SCENE_BOSS_RISES);
  const lift = 60 * rise + 170 * rise * rise;
  if (!boss || sy(BOSS.y + BOSS.height) - lift < 0) {
    return; // gone into Rentenhimmel
  }
  const centreX = sx(BOSS.x + BOSS.width / 2);
  const centreY = sy(BOSS.y + BOSS.height / 2) - lift;
  if (rise > 0) {
    const glow = ctx.createRadialGradient(centreX, centreY, 10, centreX, centreY, 130);
    glow.addColorStop(0, 'rgba(255, 215, 0, 0.6)');
    glow.addColorStop(1, 'rgba(255, 215, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(centreX - 130, centreY - 130, 260, 260);
    // A trail of golden sparks below him.
    ctx.fillStyle = PALETTE.gold;
    for (let i = 0; i < 10; i++) {
      const age = (rise * 3 + i * 0.37) % 1;
      ctx.globalAlpha = 1 - age;
      ctx.fillRect(centreX - 50 + ((i * 37) % 100), centreY + 70 + age * 90, 3, 3);
    }
    ctx.globalAlpha = 1;
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, -600, 400, sy(BOSS.nameplate) + 600); // behind the nameplate on the desk while he sits
  ctx.clip();
  ctx.drawImage(boss, sx(BOSS.x), sy(BOSS.y) - lift, BOSS.width * K, BOSS.height * K);
  ctx.restore();
}

/** The player's figure jumps in an arc from the bottom right onto the seat and lands there. */
function drawJump(ctx: CanvasRenderingContext2D, figure: (pose: Pose, scale: number) => void, time: number, scale: number) {
  if (time < SCENE_JUMP) {
    return;
  }
  const u = Math.min(1, (time - SCENE_JUMP) / (SCENE_LAND - SCENE_JUMP));
  const seatX = sx(SEAT.x);
  const seatTop = sy(SEAT.y) + FIGURE.sink - PLAYER_HEIGHT * FIGURE.scale; // the feet a little in the leather
  const x = FIGURE.fromX + (seatX - FIGURE.fromX) * u;
  const y = FIGURE.fromY + (seatTop - FIGURE.fromY) * u - FIGURE.arc * 4 * u * (1 - u);
  const pose: Pose = u === 1 ? 'stand' : u < 0.5 ? 'jump' : 'fall';
  // A little squash when landing in the leather.
  const squash = u === 1 ? Math.max(0, 1 - (time - SCENE_LAND) / 0.25) * 0.12 : 0;
  ctx.save();
  ctx.translate(x, y + PLAYER_HEIGHT * FIGURE.scale * squash);
  ctx.scale(FIGURE.scale * (u < 1 ? -1 : 1) * (1 + squash / 2), FIGURE.scale * (1 - squash));
  figure(pose, scale * FIGURE.scale);
  ctx.restore();
}

/**
 * Over the scene: its title; the review with the report of its zone, as its pause showed it
 * (`drawReport` draws a zone change's summary), and RÜCKBLICK 3/8; the dialog with its two buttons.
 */
export function drawFinale(ctx: CanvasRenderingContext2D, hud: Hud, finale: Finale, drawReport: (change: ZoneChange) => void) {
  const blinkOn = Math.floor(hud.time * 2) % 2 === 0;
  if (finale.stage === 'scene') {
    ctx.globalAlpha = Math.min(1, finale.time / 0.3);
    text(ctx, FINALE_TITLE, 200, 40, 16, PALETTE.gold, 'center'); // below the score tab
    ctx.globalAlpha = 1;
    if (finale.time >= FINALE_SKIP_GRACE && blinkOn) {
      text(ctx, 'SPACE > WEITER   ESC > ÜBERSPRINGEN', 200, 64, 8, PALETTE.white, 'center');
    }
    return;
  }
  if (finale.stage === 'review') {
    const report = finale.reports[finale.review];
    // The report as in its pause, run to its end and held there; the screen already dimmed.
    const time = Math.min(ZONE_CHANGE_DIM + finale.time, summarySeconds(report.summary));
    drawReport({ zone: report.zone, time, summary: report.summary });
    text(ctx, `RÜCKBLICK ${finale.review + 1}/${finale.reports.length}`, 200, 104, 8, PALETTE.gold, 'center');
    if (finale.time >= FINALE_SKIP_GRACE && blinkOn) {
      text(ctx, 'SPACE > WEITER   ESC > ÜBERSPRINGEN', 200, 560, 8, PALETTE.white, 'center');
    }
    return;
  }
  drawDialog(ctx, finale);
}

/** The question whether to rise into Rentenhimmel, and its two buttons; the chosen one is gold. */
function drawDialog(ctx: CanvasRenderingContext2D, finale: Finale) {
  ctx.globalAlpha = 0.6 * Math.min(1, finale.time / 0.2);
  ctx.fillStyle = PALETTE.black;
  ctx.fillRect(0, 0, 400, 600);
  ctx.globalAlpha = 1;
  const panel = { x: 24, y: 214, width: 352, height: 168 };
  ctx.fillStyle = PALETTE.walnut;
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(panel.x, panel.y, panel.width, panel.height, 8);
  ctx.fill();
  ctx.stroke();
  text(ctx, FINALE_QUESTION[0], 200, 240, 16, PALETTE.white, 'center');
  text(ctx, FINALE_QUESTION[1], 200, 264, 16, PALETTE.white, 'center');
  DIALOG_BUTTONS.forEach((button, i) => {
    const chosen = finale.choice === i;
    ctx.fillStyle = chosen ? PALETTE.gold : PALETTE.walnut;
    ctx.strokeStyle = chosen ? PALETTE.gold : PALETTE.white;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(button.x, button.y, button.width, button.height, 4);
    ctx.fill();
    ctx.stroke();
    text(ctx, FINALE_CHOICES[i], button.x + button.width / 2, button.y + 11, 8, chosen ? PALETTE.ink : PALETTE.white, 'center');
  });
  text(ctx, '< > WÄHLEN   ENTER OK', 200, 362, 8, PALETTE.grey, 'center');
}
