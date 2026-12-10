import { describe, expect, it } from 'vitest';
import { createGame, HUD_COVER } from './engine';
import { createHud, OUTAGE_SECONDS, outageDarkness, OVERLAY_BOTTOM, scoreShake, updateHud } from './hud';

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

  it('a UPS bridging a hit cuts the power: dark at once, flickering back, dark again, then the lights come back; fewer than three flashes', () => {
    const state = createGame(1);
    const hud = createHud([], 'SEED', 'Mo');
    state.events.push({ type: 'upsSave', x: 100, y: 100, cause: 'monster' });
    updateHud(hud, state, 0.01);
    expect(hud.outage).toBe(OUTAGE_SECONDS);
    expect(hud.popups.map((p) => p.text)).toEqual(['STROMAUSFALL ÜBERBRÜCKT']);
    const samples = Array.from({ length: 100 }, (_, i) => outageDarkness((i / 100) * OUTAGE_SECONDS));
    expect(samples[0]).toBeGreaterThan(0.7);
    const flashes = samples.filter((dark, i) => i > 0 && dark > 0.5 && samples[i - 1] <= 0.5).length + 1;
    expect(flashes).toBe(2);
    expect(outageDarkness(OUTAGE_SECONDS)).toBe(0);
    state.events = [];
    for (let i = 0; i < 100; i++) {
      updateHud(hud, state, 0.01);
    }
    expect(hud.outage).toBe(0);
  });

  it('an escalated priority ticket drops "ESKALIERT -100" out of the score tab, which shakes for a moment', () => {
    const state = createGame(1);
    const hud = createHud([], 'SEED', 'Mo');
    state.events.push({ type: 'escalation', points: -100 }, { type: 'escalation', points: -100 });
    updateHud(hud, state, 0.01);
    expect(hud.penalties.map((p) => [p.label, p.points])).toEqual([['ESKALIERT', -200]]); // at once: shown as one
    expect(hud.alarm).toBeGreaterThan(0);
    state.events = [];
    for (let i = 0; i < 200; i++) {
      updateHud(hud, state, 0.01);
    }
    expect(hud.penalties).toHaveLength(0);
    expect(scoreShake(hud)).toBe(0);
  });

  it('a missed release tag drops "HOTFIX -100", a missed uplink "UPLINK DOWN -100", each apart from the others', () => {
    const state = createGame(1);
    const hud = createHud([], 'SEED', 'Mo');
    state.events.push(
      { type: 'hotfix', points: -100 },
      { type: 'escalation', points: -100 },
      { type: 'hotfix', points: -100 },
      { type: 'uplinkDown', points: -100 },
      { type: 'uplinkDown', points: -100 },
    );
    updateHud(hud, state, 0.01);
    expect(hud.penalties.map((p) => [p.label, p.points])).toEqual([
      ['HOTFIX', -100],
      ['ESKALIERT', -100],
      ['HOTFIX', -100],
      ['UPLINK DOWN', -200],
    ]);
    expect(hud.alarm).toBeGreaterThan(0);
  });

  it('a commit shows its points and its hash, a release tag its version, Claude Code says what it does', () => {
    const state = createGame(1);
    const hud = createHud([], 'SEED', 'Mo');
    state.events.push(
      { type: 'commit', x: 100, y: 200, points: 50, hash: 'a1b2c3d' },
      { type: 'tag', x: 100, y: 200, points: 150, number: 3 },
      { type: 'merged', x: 100, y: 200, points: 25 },
      { type: 'agent', x: 100, y: 200 },
      { type: 'agentEnd', interrupted: true, x: 100, y: 200 },
    );
    updateHud(hud, state, 0.01);
    expect(hud.popups.map((p) => [p.text, p.sub])).toEqual([
      ['+50', 'a1b2c3d'],
      ['+150', 'v4.3.2'],
      ['MERGED +25', undefined],
      ['CLAUDE CODE', undefined],
      ['ABGEBROCHEN', undefined],
    ]);
  });
});
