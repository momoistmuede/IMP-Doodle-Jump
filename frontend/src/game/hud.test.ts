import { describe, expect, it } from 'vitest';
import { createGame, HUD_COVER } from './engine';
import { createHud, OVERLAY_BOTTOM, scoreShake, updateHud } from './hud';

describe('hud', () => {
  it('the engine knows how far down the score overlay reaches (remote maintenance waits below it)', () => {
    expect(OVERLAY_BOTTOM).toBeLessThanOrEqual(HUD_COVER);
  });

  it('overtaking counts only for a better place, not when deducted points drop the player back', () => {
    const state = createGame(1);
    const hud = createHud([300, 200, 100], 'SEED', 'Mo');
    state.score = 150;
    expect(updateHud(hud, state, 0.01)).toBe(false); // first frame: nothing to compare with
    state.score = 250;
    expect(updateHud(hud, state, 0.01)).toBe(true); // past #3 and #2: NEXT is #1
    state.score = 180; // an escalated priority ticket: back behind #2
    expect(updateHud(hud, state, 0.01)).toBe(false);
    state.score = 320;
    expect(updateHud(hud, state, 0.01)).toBe(true); // NEW #1
  });

  it('an escalated priority ticket drops its points out of the score tab, which shakes for a moment', () => {
    const state = createGame(1);
    const hud = createHud([], 'SEED', 'Mo');
    state.events.push({ type: 'escalation', points: -100 }, { type: 'escalation', points: -100 });
    updateHud(hud, state, 0.01);
    expect(hud.penalties.map((p) => p.points)).toEqual([-200]); // at once: shown as one
    expect(hud.alarm).toBeGreaterThan(0);
    state.events = [];
    for (let i = 0; i < 200; i++) {
      updateHud(hud, state, 0.01);
    }
    expect(hud.penalties).toHaveLength(0);
    expect(scoreShake(hud)).toBe(0);
  });
});
