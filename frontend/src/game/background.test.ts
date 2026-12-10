import { describe, expect, it } from 'vitest';
import { viewBackground } from './background';
import { createGame, createInput, update, VIEW_HEIGHT } from './engine';
import { TERMINAL_CLOSE, zoneChangeTimeline } from './zoneChange';
import { ZONES } from './zones';

const DT = 1 / 60;

/** Playing just below 1000 m, the camera's middle already close to the boundary. */
function belowBoundary() {
  const state = createGame(1);
  state.stars.final = true;
  state.player.standingOn = null;
  state.player.y = state.startY - 9990;
  state.cameraY = state.player.y - VIEW_HEIGHT * 0.4;
  state.player.vy = -900;
  return state;
}

describe('view background', () => {
  it('while playing shows the zone reached, without blending before the boundary', () => {
    const state = belowBoundary();
    expect(viewBackground(state)).toEqual({ zone: 0, blend: 0, color: expect.any(String) });
    expect(viewBackground(state).color).toBe(viewBackground(createGame(1)).color);
  });

  it('shows the new zone only after the terminal: it blends over while the window closes', () => {
    const state = belowBoundary();
    for (let i = 0; i < 30 && state.phase !== 'zoneChange'; i++) {
      update(state, createInput(), DT);
    }
    expect(state.phase).toBe('zoneChange');
    const timeline = zoneChangeTimeline(1, state.zoneChange!.summary);
    state.zoneChange!.time = timeline.close - 0.01; // the command is typed, Enter pressed
    expect(viewBackground(state)).toMatchObject({ zone: 0, blend: 0 });
    state.zoneChange!.time = timeline.close + TERMINAL_CLOSE / 2;
    expect(viewBackground(state).zone).toBe(0);
    expect(viewBackground(state).blend).toBeCloseTo(0.5);
    state.zoneChange!.time = timeline.end;
    expect(viewBackground(state).blend).toBeCloseTo(1);

    state.zoneChange!.time = timeline.end - DT / 2;
    update(state, createInput(), DT); // the round goes on
    expect(state.phase).toBe('playing');
    expect(viewBackground(state)).toEqual({ zone: 1, blend: 0, color: viewBackground(state).color });
  });

  it('stays in the zone reached when the player falls back below its boundary', () => {
    const state = createGame(1);
    state.zone = 1;
    state.cameraY = state.startY - 9800 - VIEW_HEIGHT / 2; // the screen's middle at 980 m
    expect(viewBackground(state).zone).toBe(1);
  });

  it('in the intro the zones pass by with the height', () => {
    const state = createGame(1, { intro: true });
    expect(viewBackground(state).zone).toBe(ZONES.length - 1);
  });
});
