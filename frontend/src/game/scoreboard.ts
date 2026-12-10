import { PALETTE } from './palette';
import type { CableItem, CableReport, CommitReport, CommitStatus, MilestoneReport, TicketReport } from './zoneChange';

/**
 * The top 10 as seen from a running game: HI, NEXT and the place a score would reach. Also how the
 * collectibles of the zones are reported (customer satisfaction, tickets, milestones, commits).
 */

export const TOP_PLACES = 10;
const SCORE_DIGITS = 6;

/** Six digits with leading zeros, as on an arcade machine. */
export function formatScore(score: number): string {
  return String(Math.min(Math.max(0, Math.floor(score)), 10 ** SCORE_DIGITS - 1)).padStart(SCORE_DIGITS, '0');
}

/** HI: the score of place 1, or the player's own score once it is higher. */
export function hiScore(top: readonly number[], score: number): { score: number; beaten: boolean } {
  const best = top[0] ?? 0;
  return score > best ? { score, beaten: true } : { score: best, beaten: false };
}

/**
 * NEXT: the lowest place of the top 10 the player has not overtaken yet, or null once even place 1
 * is beaten (NEW #1). Empty places count as 0 points and are overtaken right away.
 * `top` holds the scores of the filled places, best first.
 */
export function nextTarget(top: readonly number[], score: number): { rank: number; score: number } | null {
  for (let i = Math.min(top.length, TOP_PLACES) - 1; i >= 0; i--) {
    if (top[i] >= score) {
      return { rank: i + 1, score: top[i] };
    }
  }
  return null;
}

/** The place the score would take in the top 10, or null if it does not make it (or is 0). */
export function placeFor(top: readonly number[], score: number): number | null {
  if (score <= 0) {
    return null;
  }
  const rank = top.filter((s) => s > score).length + 1;
  return rank <= TOP_PLACES ? rank : null;
}

/** Customer satisfaction (1 to 5) to one decimal, as shown. */
export function roundSatisfaction(rating: number): number {
  return Math.round(rating * 10) / 10;
}

/** Customer satisfaction as on a rating portal: one decimal with a comma, e.g. "4,8/5". */
export function formatSatisfaction(rating: number): string {
  return `${roundSatisfaction(rating).toFixed(1).replace('.', ',')}/5`;
}

/**
 * The parts of the ticket report of Professional Service, in the order of its bar, in traffic-light
 * colours: fixed green, left open yellow, escalated red.
 */
export const TICKET_PARTS = [
  { key: 'fixed', label: 'BEHOBEN', color: PALETTE.green },
  { key: 'open', label: 'OFFEN', color: PALETTE.yellow },
  { key: 'escalated', label: 'ESKALIERT', color: PALETTE.red },
] as const satisfies readonly { key: keyof TicketReport; label: string; color: string }[];

/** What the number of fixed tickets is: "STÖRUNGEN BEHOBEN", for one "STÖRUNG BEHOBEN". */
export function fixedLabel(fixed: number): string {
  return fixed === 1 ? 'STÖRUNG BEHOBEN' : 'STÖRUNGEN BEHOBEN';
}

/** A count of a whole: "7 / 10". */
export function formatCount(part: number, total: number): string {
  return `${part} / ${total}`;
}

/** What the milestone count means, under "7 / 10". */
export const MILESTONES_REACHED = 'MEILENSTEINE ERREICHT';
/** All milestones of the plan reached. */
export const PROJECT_DONE = 'PROJEKT ABGESCHLOSSEN!';

/** Milestones reached of the plan, as counted: "7 / 10". */
export function formatMilestones(report: MilestoneReport): string {
  return formatCount(report.reached, report.total);
}

/** Every milestone of the plan reached: the project is done. */
export function projectDone(report: MilestoneReport): boolean {
  return report.reached >= report.total;
}

/** The project's progress in percent, rounded down: 100 only when it is done. */
export function projectProgress(report: MilestoneReport): number {
  return Math.min(100, Math.floor((100 * report.reached) / report.total));
}

/** What the commit count means, under "23 / 30". */
export const COMMITS_MERGED = 'COMMITS GEMERGT';
/** Every release tag collected. */
export const RELEASE_SHIPPED = 'RELEASE AUSGELIEFERT!';

/** Commits merged (release tags included) of all: "23 / 30". */
export function formatCommits(report: CommitReport): string {
  return formatCount(report.merged, report.total);
}

/** Every release tag collected: the release is shipped. */
export function releaseShipped(report: CommitReport): boolean {
  return report.items.filter((item) => item.tag && item.status === 'merged').length >= report.tags;
}

/** Under the git graph: "23 GEMERGT · 7 NICHT GEPUSHT". */
export function commitLegend(report: CommitReport): string {
  return `${report.merged} GEMERGT · ${report.items.filter((item) => item.status === 'missed').length} NICHT GEPUSHT`;
}

/** The version of the n-th release tag (1, 2, …): "v4.3.0", "v4.3.1", … */
export function tagVersion(n: number): string {
  return `v4.3.${n - 1}`;
}

/** Under the count of the cable report. */
export const PORTS_PATCHED = 'PORTS GEPATCHT';
/** Every uplink up. */
export const SLA_MET = 'SLA ERFÜLLT!';
/** The patch panel of the cable report, in the style of the panels PP-01 to PP-06 of the background. */
export const REPORT_PANEL = 'PP-07';
/** Over the block of uplink ports on it. */
export const UPLINK_LABEL = 'UPLINK';
/** Copper ports per row of the report's patch panel; beside them the uplink ports, UPLINK_COLUMNS to a row. */
export const PANEL_COLUMNS = 13;
export const UPLINK_COLUMNS = 3;

/** Patch cables patched (uplinks included) of all: "27 / 30". */
export function formatCables(report: CableReport): string {
  return formatCount(report.patched, report.total);
}

/** Uplinks up (patched). */
function uplinksUp(report: CableReport): number {
  return report.items.filter((item) => item.uplink && item.status === 'patched').length;
}

/** Every uplink up: the SLA is met. */
export function slaMet(report: CableReport): boolean {
  return uplinksUp(report) >= report.uplinks;
}

/** Under the patch panel: the copper cables, then the uplinks, "23 GEPATCHT · 2 OFFEN · 4/5 UPLINKS". */
export function cableLegend(report: CableReport): string {
  const copper = report.patched - uplinksUp(report);
  return `${copper} GEPATCHT · ${report.total - report.uplinks - copper} OFFEN · ${uplinksUp(report)}/${report.uplinks} UPLINKS`;
}

/**
 * A port of the report's patch panel: a copper port or one of the uplink ports beside them, its row and
 * column within its block, and what is patched into it (null: nothing, never placed). `order`: when the
 * report fills it in, the place of its cable in the order they lay (Infinity: none).
 */
export interface PatchPort {
  uplink: boolean;
  row: number;
  column: number;
  item: CableItem | null;
  order: number;
}

/**
 * The patch panel of the cable report: on the left a port for every copper cable, PANEL_COLUMNS to a row,
 * on the right one for every uplink, UPLINK_COLUMNS to a row; each block in the order its cables lay,
 * from the left. A shorter last row of the uplink block is centred (half columns).
 */
export function patchPanel(report: CableReport): PatchPort[] {
  const block = (uplink: boolean, count: number, columns: number): PatchPort[] => {
    const cables = report.items.map((item, order) => ({ item, order })).filter(({ item }) => item.uplink === uplink);
    const rows = Math.ceil(count / columns);
    return Array.from({ length: count }, (_, i) => {
      const row = Math.floor(i / columns);
      const inRow = row < rows - 1 ? columns : count - row * columns;
      const shift = uplink ? (columns - inRow) / 2 : 0;
      return { uplink, row, column: (i % columns) + shift, item: cables[i]?.item ?? null, order: cables[i]?.order ?? Infinity };
    });
  };
  return [...block(false, report.total - report.uplinks, PANEL_COLUMNS), ...block(true, report.uplinks, UPLINK_COLUMNS)];
}

/** A commit or release tag in the git graph of the report: where it lies (0 is main, −1 above, 1 below). */
export interface GitNode {
  x: number;
  lane: -1 | 0 | 1;
  color: string;
  tag: boolean;
  /** Release tags: their number, from the bottom (1: v4.3.0). */
  number: number;
  status: CommitStatus;
}

/** A side branch of the git graph: from the x of its first node to that of its last, on its lane. */
export interface GitBranch {
  from: number;
  to: number;
  lane: -1 | 1;
}

/**
 * The git graph of the commit report, left to right in the order they lay, `step` apart (x from 0):
 * merged ones on a branch above main that curves back into it, those not pushed on a branch below that
 * breaks off; side by side ones of a kind share their branch. Those not passed yet stay on main.
 */
export function gitGraph(report: CommitReport, step: number): { nodes: GitNode[]; branches: GitBranch[] } {
  let tags = 0;
  const nodes = report.items.map((item, i): GitNode => {
    const lane = item.status === 'merged' ? -1 : item.status === 'missed' ? 1 : 0;
    return { x: i * step, lane, color: item.color, tag: item.tag, number: item.tag ? ++tags : 0, status: item.status };
  });
  const branches: GitBranch[] = [];
  for (const node of nodes) {
    const last = branches.at(-1);
    if (node.lane === 0) {
      continue;
    }
    if (last && last.lane === node.lane && last.to === node.x - step) {
      last.to = node.x;
    } else {
      branches.push({ from: node.x, to: node.x, lane: node.lane });
    }
  }
  return { nodes, branches };
}
