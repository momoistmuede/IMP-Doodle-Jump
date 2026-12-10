import { VIEW_HEIGHT, type GameState } from './engine';
import { TERMINAL_CLOSE, zoneChangeTimeline } from './zoneChange';
import { backgroundAt, PIXELS_PER_METER, zoneBackground, type ZoneBackground } from './zones';

/**
 * Which zone's background the screen shows (colour and picture, render.ts; the score tab takes the
 * colour, GameScreen.tsx):
 * - In the intro descent the zones pass by with the height of the screen's middle, blending over.
 * - While playing, the zone the player has reached. A new zone only shows after the terminal of the
 *   zone change (zoneChange.ts): until its window closes the old zone stays, and while it closes (the
 *   player is already at the start of the new zone) the background blends over. It does not go back
 *   when the player falls below the zone boundary.
 */
export function viewBackground(state: GameState): ZoneBackground {
  if (state.phase === 'intro') {
    return backgroundAt((state.startY - (state.cameraY + VIEW_HEIGHT / 2)) / PIXELS_PER_METER);
  }
  const change = state.zoneChange;
  if (change) {
    const close = zoneChangeTimeline(change.zone, change.summary).close;
    return zoneBackground(change.zone - 1, Math.min(1, Math.max(0, (change.time - close) / TERMINAL_CLOSE)));
  }
  return zoneBackground(state.zone);
}
