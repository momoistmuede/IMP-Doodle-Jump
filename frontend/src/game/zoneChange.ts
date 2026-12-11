import type { FiguresReport } from './chefsessel';
import type { Finale } from './finale';
import type { RoadmapReport } from './produktmanagement';
import type { DealReport } from './vertrieb';
import { ZONE_NAMES } from './zones';

/**
 * Tickets of Professional Service: fixed (collected, priority tickets included), left open (missed)
 * and escalated (missed priority tickets).
 */
export interface TicketReport {
  fixed: number;
  open: number;
  escalated: number;
}

/** Milestones of Projektmanagement: reached (collected) of the project plan's `total`. */
export interface MilestoneReport {
  reached: number;
  total: number;
}

/** What became of a commit or release tag of Development: merged (collected), missed, or not passed yet. */
export type CommitStatus = 'merged' | 'missed' | 'open';

/** A commit or release tag of Development, as the report draws it in its git graph; `color` from COMMIT_COLORS. */
export interface CommitItem {
  tag: boolean;
  color: string;
  status: CommitStatus;
}

/**
 * Commits of Development: merged (collected, release tags included) of the `total`, of which `tags` are
 * release tags; `items` in the order they lay, bottom up (those not placed yet are missing).
 */
export interface CommitReport {
  merged: number;
  total: number;
  tags: number;
  items: CommitItem[];
}

/** What became of a patch cable or fibre uplink of Operations: patched (collected), missed, or not passed yet. */
export type CableStatus = 'patched' | 'missed' | 'open';

/**
 * A patch cable of Operations, as the report draws it on its patch panel: a copper cable on a copper port
 * (`color` from CABLE_COLORS), or a fibre uplink on an uplink port (orange).
 */
export interface CableItem {
  uplink: boolean;
  color: string;
  status: CableStatus;
}

/**
 * Patch cables of Operations: patched (collected, uplinks included) of the `total`, of which `uplinks`
 * are fibre uplinks; `items` in the order they lay, bottom up (those not placed yet are missing).
 */
export interface CableReport {
  patched: number;
  total: number;
  uplinks: number;
  items: CableItem[];
}

/** The rating stars of the hotline: collected of all that came (collected and missed). */
export interface StarReport {
  collected: number;
  total: number;
}

/**
 * What the zone just finished brings, shown before the terminal: the customer satisfaction of the
 * hotline (1 to 5) with its stars, the ticket report of Professional Service, the milestones of
 * Projektmanagement, the commits of Development, the patch cables of Operations, the deals of Vertrieb, or
 * the roadmap of Produktmanagement.
 */
export type ZoneSummary =
  | { kind: 'satisfaction'; rating: number; stars: StarReport }
  | { kind: 'tickets'; report: TicketReport }
  | { kind: 'milestones'; report: MilestoneReport }
  | { kind: 'commits'; report: CommitReport }
  | { kind: 'cables'; report: CableReport }
  | { kind: 'deals'; report: DealReport }
  | { kind: 'roadmap'; report: RoadmapReport }
  | { kind: 'figures'; report: FiguresReport };

/**
 * The pause between two zones (see docs/konzept-arcade.md, 4.6): the screen dims; after the hotline,
 * Professional Service, Projektmanagement, Development, Operations, Vertrieb and Produktmanagement their summary is shown; then a terminal window opens, the command
 * `jump <zone>` is typed after the prompt and confirmed with Enter; the window closes and the round
 * goes on at the start of the new zone. The engine runs the clock and puts the player at the start of
 * the zone, the HUD draws the stages, the sound plays a key click per character. All times in seconds
 * since the zone was reached.
 */
export interface ZoneChange {
  /** The zone just reached (index). */
  zone: number;
  time: number;
  /** Shown before the terminal; null = no summary stage. */
  summary: ZoneSummary | null;
  /** At the end of Chefsessel: the finale comes before the terminal (finale.ts). */
  finale?: Finale;
}

export interface ZoneChangeTimeline {
  /** Typed in the terminal, e.g. "jump professional-service". */
  command: string;
  /** End of the summary stage; without a summary the end of the dimming. */
  summaryEnd: number;
  /** The terminal window is fully open. */
  opened: number;
  /** When each character of the command appears. */
  keys: number[];
  /** Enter is pressed. */
  enter: number;
  /** Printed after Enter, before the endless Rentenhimmel only: ENDLESS_NOTICE. */
  output: string | null;
  /** The window starts to close; the player is put at the start of the zone. */
  close: number;
  /** The round goes on. */
  end: number;
}

export const ZONE_CHANGE_DIM = 0.3;
/** The ticket report, the milestones, the commits, the cables, the deals, the roadmap and the figures take a little longer: their bar, graph, panel, funnel, board or report fills first. */
const SUMMARY_SECONDS: Record<ZoneSummary['kind'], number> = { satisfaction: 3, tickets: 3.5, milestones: 3.5, commits: 3.5, cables: 3.5, deals: 3.5, roadmap: 3.5, figures: 3.5 };
export const TERMINAL_OPEN = 0.35;
/** The prompt stands alone for a moment before the first key. */
const PROMPT_SECONDS = 0.5;
const KEY_SECONDS = 0.075;
const ENTER_PAUSE = 0.35;
const AFTER_ENTER = 0.45;
export const TERMINAL_CLOSE = 0.35;
/** The terminal's answer to `jump rentenhimmel`, the last zone, and how much longer it stays open for it. */
export const ENDLESS_NOTICE = 'Achtung: Ab hier geht es endlos weiter – keiner weiß, wie lange du noch lebst.';
const NOTICE_SECONDS = 2.5;
/** Skipping (Space or Enter) only counts after this time, so a jump right at the boundary does not skip. */
export const ZONE_CHANGE_SKIP_GRACE = 0.5;

/** The command for a zone: its name in lower case, words joined by hyphens. */
export function zoneCommand(zone: number): string {
  return `jump ${ZONE_NAMES[zone].toLowerCase().replaceAll(' ', '-')}`;
}

/** The prompt before the command: `<name>@jump:~>`, without spaces in the name. */
export function terminalPrompt(name: string): string {
  return `${name.trim().replace(/\s+/g, '-') || 'player'}@jump:~>`;
}

/** How long a summary is shown (after the dimming). */
export function summarySeconds(summary: ZoneSummary): number {
  return SUMMARY_SECONDS[summary.kind];
}

export function zoneChangeTimeline(zone: number, summary: ZoneSummary | null): ZoneChangeTimeline {
  const summaryEnd = ZONE_CHANGE_DIM + (summary === null ? 0 : summarySeconds(summary));
  const opened = summaryEnd + TERMINAL_OPEN;
  const command = zoneCommand(zone);
  const keys: number[] = [];
  let time = opened + PROMPT_SECONDS;
  for (let i = 0; i < command.length; i++) {
    keys.push(time);
    time += KEY_SECONDS * rhythm(i, command[i]);
  }
  const enter = keys[keys.length - 1] + ENTER_PAUSE;
  const output = zone === ZONE_NAMES.length - 1 ? ENDLESS_NOTICE : null;
  const close = enter + AFTER_ENTER + (output === null ? 0 : NOTICE_SECONDS);
  return { command, summaryEnd, opened, keys, enter, output, close, end: close + TERMINAL_CLOSE };
}

/** Characters of the command typed by `time`. */
export function typedCount(timeline: ZoneChangeTimeline, time: number): number {
  return timeline.keys.filter((key) => key <= time).length;
}

/** Typing like a person: the gaps vary a little (always the same way), a word start takes longer. */
function rhythm(index: number, char: string): number {
  const jitter = Math.sin(index * 12.9898 + 4.1414) * 43758.5453;
  return (0.7 + 0.6 * (jitter - Math.floor(jitter))) * (char === ' ' || char === '-' ? 1.8 : 1);
}
