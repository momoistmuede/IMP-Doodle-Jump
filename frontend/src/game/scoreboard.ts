import { PALETTE } from './palette';
import type { MilestoneReport, TicketReport } from './zoneChange';

/**
 * The top 10 as seen from a running game: HI, NEXT and the place a score would reach. Also how the
 * collectibles of the zones are reported (customer satisfaction, tickets, milestones).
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
