import { describe, expect, it } from 'vitest';
import { terminalPrompt, typedCount, zoneChangeTimeline, zoneCommand } from './zoneChange';
import { ZONE_NAMES } from './zones';

describe('zone change', () => {
  it('types "jump" and the zone name in lower case, words joined by hyphens', () => {
    expect(zoneCommand(1)).toBe('jump professional-service');
    expect(zoneCommand(ZONE_NAMES.length - 1)).toBe('jump rentenhimmel');
  });

  it('prompts with the player name, without spaces', () => {
    expect(terminalPrompt('Mo')).toBe('Mo@jump:~>');
    expect(terminalPrompt('  Max  Muster ')).toBe('Max-Muster@jump:~>');
    expect(terminalPrompt('')).toBe('player@jump:~>');
  });

  it('shows a summary only when there is one, then opens the terminal, types, presses Enter and closes', () => {
    const plain = zoneChangeTimeline(3, null);
    const rated = zoneChangeTimeline(1, { kind: 'satisfaction', rating: 4.2, stars: { collected: 41, total: 51 } });
    const reported = zoneChangeTimeline(2, { kind: 'tickets', report: { fixed: 42, open: 7, escalated: 2 } });
    const planned = zoneChangeTimeline(3, { kind: 'milestones', report: { reached: 7, total: 10 } });
    const merged = zoneChangeTimeline(4, { kind: 'commits', report: { merged: 1, total: 30, tags: 5, items: [{ tag: false, color: 'red', status: 'merged' }] } });
    const patched = zoneChangeTimeline(5, { kind: 'cables', report: { patched: 1, total: 30, uplinks: 5, items: [{ uplink: false, color: 'red', status: 'patched' }] } });
    expect(rated.summaryEnd - plain.summaryEnd).toBeGreaterThanOrEqual(2.5);
    expect(reported.summaryEnd - plain.summaryEnd).toBeGreaterThanOrEqual(3);
    expect(planned.summaryEnd - plain.summaryEnd).toBeGreaterThanOrEqual(3);
    expect(merged.summaryEnd - plain.summaryEnd).toBeGreaterThanOrEqual(3);
    expect(patched.summaryEnd - plain.summaryEnd).toBeGreaterThanOrEqual(3);
    for (const t of [plain, rated, reported, planned, merged, patched]) {
      expect(t.keys).toHaveLength(t.command.length);
      expect(t.keys[0]).toBeGreaterThan(t.opened);
      for (let i = 1; i < t.keys.length; i++) {
        expect(t.keys[i]).toBeGreaterThan(t.keys[i - 1]);
      }
      expect(t.enter).toBeGreaterThan(t.keys[t.keys.length - 1]);
      expect(t.close).toBeGreaterThan(t.enter);
      expect(t.end).toBeGreaterThan(t.close);
    }
    // Short enough to stay a pause: a few seconds, with the rating a few more.
    expect(plain.end).toBeLessThan(5);
    expect(rated.end).toBeLessThan(8);
    expect(reported.end).toBeLessThan(8);
    expect(planned.end).toBeLessThan(8);
    expect(merged.end).toBeLessThan(8);
  });

  it('counts the typed characters', () => {
    const t = zoneChangeTimeline(3, null);
    expect(typedCount(t, 0)).toBe(0);
    expect(typedCount(t, t.keys[0])).toBe(1);
    expect(typedCount(t, t.keys[4] + 0.001)).toBe(5);
    expect(typedCount(t, t.enter)).toBe(t.command.length);
  });
});
