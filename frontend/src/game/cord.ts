import { PALETTE } from './palette';
import type { Sprites } from './sprites';

/** The curly cord of the "Rückruf" phone: px per coil, coil radius, and how far the coils are tilted towards the viewer. */
const PITCH = 5;
const RADIUS = 4;
const TILT = 2.5;
/** The last pixels at both ends run straight into the handset and out of the screen. */
const STRAIGHT_ENDS = 6;
/** While the cord pulls, the player holds the handset on top of the head: its top edge relative to the player. */
export const HANDSET_ON_HEAD = -14;
/** The cord comes from just above the top edge of the screen (relative to the camera). */
export const CORD_TOP = -10;
/** Size of the handset sprite. */
export const HANDSET_SIZE = 24;
/** Where the cord meets the handset sprite, from its top left corner. */
const HANDSET_ANCHOR = { x: 12, y: 7 };

/**
 * The handset of the "Rückruf" phone at (x, top) (its centre line and top edge, world coordinates),
 * hanging on its curly cord, which comes straight down from `cordTop`. The coils are seen at a slant,
 * so they show as loops like a real phone cord.
 */
export function drawHandsetOnCord(ctx: CanvasRenderingContext2D, sprites: Sprites, scale: number, x: number, top: number, cordTop: number) {
  const bottom = top + HANDSET_ANCHOR.y;
  const length = bottom - cordTop;
  if (length > 0) {
    const turns = length / PITCH;
    const steps = Math.ceil(turns * 8);
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const along = (i / steps) * length;
      const coil = Math.min(1, along / STRAIGHT_ENDS, (length - along) / STRAIGHT_ENDS);
      const angle = (along / PITCH) * Math.PI * 2;
      const px = x + Math.sin(angle) * RADIUS * coil;
      const py = cordTop + along - Math.cos(angle) * TILT * coil;
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  sprites.draw(ctx, 'callback', x - HANDSET_ANCHOR.x, top, scale);
}

/** A phone that rings now and then: it shakes for a moment every 1.6 s. Rotation in rad. */
export function ringAngle(time: number): number {
  return time % 1.6 < 0.4 ? Math.sin(time * 50) * 0.25 : 0;
}
