import { describe, expect, it } from 'vitest';
import {
  cableLegend,
  commitLegend,
  formatCables,
  formatCommits,
  formatMilestones,
  formatSatisfaction,
  formatScore,
  gitGraph,
  hiScore,
  nextTarget,
  PANEL_COLUMNS,
  patchPanel,
  placeFor,
  projectDone,
  projectProgress,
  releaseShipped,
  slaMet,
  tagVersion,
} from './scoreboard';
import type { CableItem, CableReport, CommitItem, CommitReport } from './zoneChange';

/** A cable report of the given items, as at the end of Operations (5 uplinks of 30). */
function cableReport(items: CableItem[]): CableReport {
  return { patched: items.filter((i) => i.status === 'patched').length, total: 30, uplinks: 5, items };
}

const cable = (status: CableItem['status'], color = 'blue'): CableItem => ({ uplink: false, color, status });
const uplink = (status: CableItem['status']): CableItem => ({ uplink: true, color: 'orange', status });

/** A commit report of the given items, as at the end of Development (5 release tags of 30). */
function commitReport(items: CommitItem[]): CommitReport {
  return { merged: items.filter((i) => i.status === 'merged').length, total: 30, tags: 5, items };
}

const commit = (status: CommitItem['status'], color = 'blue'): CommitItem => ({ tag: false, color, status });
const tag = (status: CommitItem['status']): CommitItem => ({ tag: true, color: 'yellow', status });

describe('scoreboard', () => {
  it('counts the commits as "merged / all", with a legend; the release is shipped with every tag', () => {
    const report = commitReport([commit('merged'), tag('merged'), commit('missed'), tag('missed'), commit('open')]);
    expect(formatCommits(report)).toBe('2 / 30');
    expect(commitLegend(report)).toBe('2 GEMERGT · 2 NICHT GEPUSHT');
    expect(releaseShipped(report)).toBe(false);
    expect(releaseShipped(commitReport(Array.from({ length: 5 }, () => tag('merged'))))).toBe(true);
    expect([1, 2, 5].map(tagVersion)).toEqual(['v4.3.0', 'v4.3.1', 'v4.3.4']);
  });

  it('counts the patch cables as "patched / all", with a legend of copper and uplinks; the SLA is met with every uplink up', () => {
    const report = cableReport([cable('patched'), uplink('patched'), cable('missed'), uplink('missed'), cable('open')]);
    expect(formatCables(report)).toBe('2 / 30');
    expect(cableLegend(report)).toBe('1 GEPATCHT · 24 OFFEN · 1/5 UPLINKS');
    expect(slaMet(report)).toBe(false);
    expect(slaMet(cableReport(Array.from({ length: 5 }, () => uplink('patched'))))).toBe(true);
  });

  it('lays out the patch panel: copper ports on the left, uplink ports on the right, each in the order they lay', () => {
    const items = [cable('patched', 'red'), uplink('missed'), cable('missed'), uplink('patched')];
    const ports = patchPanel(cableReport(items));
    expect(ports).toHaveLength(30);
    const copper = ports.filter((p) => !p.uplink);
    const uplinks = ports.filter((p) => p.uplink);
    expect(copper).toHaveLength(25);
    expect(uplinks).toHaveLength(5);
    expect(copper.slice(0, 2).map((p) => [p.item, p.order])).toEqual([
      [items[0], 0],
      [items[2], 2],
    ]);
    expect(uplinks.slice(0, 2).map((p) => [p.item, p.order])).toEqual([
      [items[1], 1],
      [items[3], 3],
    ]);
    expect([...copper.slice(2), ...uplinks.slice(2)].every((p) => p.item === null && p.order === Infinity)).toBe(true); // never placed: empty
    expect(copper.map((p) => [p.row, p.column]).slice(PANEL_COLUMNS - 1, PANEL_COLUMNS + 1)).toEqual([
      [0, PANEL_COLUMNS - 1],
      [1, 0],
    ]);
    // Three uplink ports on top, the other two centred below them.
    expect(uplinks.map((p) => [p.row, p.column])).toEqual([
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 0.5],
      [1, 1.5],
    ]);
  });

  it('lays out the git graph: merged above main, not pushed below, side by side on one branch; tags numbered', () => {
    const report = commitReport([commit('merged', 'red'), commit('merged', 'green'), commit('missed'), tag('merged'), commit('open'), tag('missed')]);
    const { nodes, branches } = gitGraph(report, 10);
    expect(nodes.map((n) => [n.x, n.lane])).toEqual([
      [0, -1],
      [10, -1],
      [20, 1],
      [30, -1],
      [40, 0],
      [50, 1],
    ]);
    expect(nodes.filter((n) => n.tag).map((n) => n.number)).toEqual([1, 2]);
    expect(branches).toEqual([
      { from: 0, to: 10, lane: -1 },
      { from: 20, to: 20, lane: 1 },
      { from: 30, to: 30, lane: -1 },
      { from: 50, to: 50, lane: 1 },
    ]);
  });

  it('shows the customer satisfaction with one decimal and a comma', () => {
    expect(formatSatisfaction(4.84)).toBe('4,8/5');
    expect(formatSatisfaction(4.86)).toBe('4,9/5');
    expect(formatSatisfaction(5)).toBe('5,0/5');
    expect(formatSatisfaction(1)).toBe('1,0/5');
  });

  it('counts the milestones as "reached / planned"; the project is done with all of them', () => {
    expect(formatMilestones({ reached: 7, total: 10 })).toBe('7 / 10');
    expect(projectDone({ reached: 7, total: 10 })).toBe(false);
    expect(projectDone({ reached: 10, total: 10 })).toBe(true);
  });

  it('shows the project progress in whole percent, not 100 before it is done', () => {
    expect(projectProgress({ reached: 0, total: 10 })).toBe(0);
    expect(projectProgress({ reached: 7, total: 10 })).toBe(70);
    expect(projectProgress({ reached: 2, total: 3 })).toBe(66);
    expect(projectProgress({ reached: 10, total: 10 })).toBe(100);
  });

  it('formats scores with six digits', () => {
    expect(formatScore(0)).toBe('000000');
    expect(formatScore(1234)).toBe('001234');
    expect(formatScore(12345678)).toBe('999999');
  });

  it('shows place 1 as HI until the player beats it', () => {
    expect(hiScore([500, 300], 100)).toEqual({ score: 500, beaten: false });
    expect(hiScore([500, 300], 500)).toEqual({ score: 500, beaten: false });
    expect(hiScore([500, 300], 501)).toEqual({ score: 501, beaten: true });
    expect(hiScore([], 0)).toEqual({ score: 0, beaten: false });
  });

  it('targets the lowest place not yet overtaken', () => {
    const top = [12345, 8210, 4210, 1980];
    expect(nextTarget(top, 0)).toEqual({ rank: 4, score: 1980 });
    expect(nextTarget(top, 1980)).toEqual({ rank: 4, score: 1980 });
    expect(nextTarget(top, 1981)).toEqual({ rank: 3, score: 4210 });
    expect(nextTarget(top, 12346)).toBeNull();
  });

  it('counts empty places as overtaken', () => {
    expect(nextTarget([], 0)).toBeNull();
  });

  it('computes the place a score would reach', () => {
    const top = [500, 400, 300, 200, 100, 90, 80, 70, 60, 50];
    expect(placeFor(top, 450)).toBe(2);
    expect(placeFor(top, 55)).toBe(10);
    expect(placeFor(top, 50)).toBe(10);
    expect(placeFor(top, 49)).toBeNull();
    expect(placeFor([], 1)).toBe(1);
    expect(placeFor([], 0)).toBeNull();
  });
});
