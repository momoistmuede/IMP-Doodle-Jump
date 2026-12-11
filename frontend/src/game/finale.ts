/**
 * The finale at the end of Chefsessel (docs/konzept-arcade.md, 4.21): the first time the player reaches
 * 8000 m, a special zone change: the Chefsessel scene, a review of every zone's report, then the question
 * whether to rise into Rentenhimmel (on with the terminal, as at any zone change) or to end the round.
 * The engine runs it from `updateZoneChange`; finaleArt.ts draws it.
 *
 * engine.ts and this module import each other. Each uses the other's values only inside functions,
 * never at the top level, so it does not matter which of the two is loaded first.
 */
import type { GameEvent, GameState, Input } from './engine';
import { CHEFSESSEL } from './chefsessel';
import { summarySeconds, ZONE_CHANGE_DIM, type ZoneSummary } from './zoneChange';

/**
 * A zone's report as its pause showed it (`zone`: the zone reached then), kept for the review; `sound`
 * the event its pause made a sound of (the stamp with its fanfare), played again in the review.
 */
export interface ZoneReport {
  zone: number;
  summary: ZoneSummary;
  sound: GameEvent | null;
}

export type FinaleStage = 'scene' | 'review' | 'dialog' | 'terminal';

export interface Finale {
  stage: FinaleStage;
  /** Seconds in this stage (in the review: in this report). */
  time: number;
  /** The report shown in the review (index into `reports`). */
  review: number;
  reports: ZoneReport[];
  /** The button chosen in the dialog: 0 Rentenhimmel, 1 end the round. */
  choice: 0 | 1;
  /** Left or right held in the last frame (-1, 0, 1): a new press moves the choice. */
  move: number;
}

/** The scene takes this long; its moments, in seconds since it began. */
export const FINALE_SCENE = 6.5;
export const SCENE_BOSS_RISES = 0.6;
export const SCENE_JUMP = 1.4;
export const SCENE_LAND = 2.4;
export const SCENE_PORTRAIT = 3.2;
/** Each report of the review stays this long after it has run, then the next one comes. */
export const REVIEW_HOLD = 2;
/** Space or Enter only count after this time in a stage, so a key held from before does not skip it. */
export const FINALE_SKIP_GRACE = 0.5;
export const FINALE_TITLE = 'CHEFSESSEL ERREICHT!';
export const FINALE_QUESTION = ['IN DEN RENTENHIMMEL', 'AUFSTEIGEN?'] as const;
export const FINALE_CHOICES = ['RENTENHIMMEL (ENDLOSSPIEL)', 'BEENDEN'] as const;
/** The dialog's buttons, in world pixels: the first is wider for its longer label. */
export const DIALOG_BUTTONS = [
  { x: 40, y: 318, width: 222, height: 30 },
  { x: 272, y: 318, width: 88, height: 30 },
] as const;
/** The pictures of the scene besides the zone's own (public/backgrounds). */
export const FINALE_PICTURES = ['chefsessel-leer.png', 'chef.png'] as const;

/**
 * The zone change to `zone` starts the finale, if it is the end of Chefsessel and the finale has not
 * been yet: the reports so far (`state.reports`, the figures last) go into its review.
 */
export function startFinale(state: GameState, zone: number): Finale | undefined {
  if (zone !== CHEFSESSEL + 1 || state.finaleDone) {
    return undefined;
  }
  state.finaleDone = true;
  const last = state.reports.at(-1);
  if (last?.zone === zone && last.sound) {
    state.events.splice(state.events.indexOf(last.sound), 1); // Chefsessel's report sounds in the review only
  }
  state.events.push({ type: 'finale' });
  return { stage: 'scene', time: 0, review: 0, reports: [...state.reports], choice: 0, move: 0 };
}

/** The finale is showing its own pictures (not the terminal at its end). */
export function finaleShowing(state: GameState): boolean {
  const stage = state.zoneChange?.finale?.stage;
  return stage !== undefined && stage !== 'terminal';
}

/** How long a report of the review stays: as in its pause, then REVIEW_HOLD. */
export function reviewSeconds(report: ZoneReport): number {
  return summarySeconds(report.summary) + REVIEW_HOLD;
}

/** The button at a point of the screen (world pixels), or null. */
export function dialogButton(x: number, y: number): 0 | 1 | null {
  const index = DIALOG_BUTTONS.findIndex((b) => x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height);
  return index < 0 ? null : (index as 0 | 1);
}

/**
 * A frame of the finale; false once it has handed over to the terminal (then the zone change runs on as
 * usual and takes the player to Rentenhimmel).
 */
export function updateFinale(state: GameState, input: Input, dt: number): boolean {
  const finale = state.zoneChange!.finale!;
  if (finale.stage === 'terminal') {
    return false;
  }
  const before = finale.time;
  finale.time += dt;
  const skip = input.skip && before >= FINALE_SKIP_GRACE;
  if (input.escape && (finale.stage === 'scene' || finale.stage === 'review')) {
    toDialog(state, finale);
    return true;
  }
  if (finale.stage === 'scene') {
    const at = (moment: number) => before < moment && finale.time >= moment;
    if (at(SCENE_BOSS_RISES)) {
      state.events.push({ type: 'bossLeaves' });
    }
    if (at(SCENE_LAND)) {
      state.events.push({ type: 'chairLand' });
    }
    if (at(SCENE_PORTRAIT)) {
      state.events.push({ type: 'portrait' });
    }
    if (skip || finale.time >= FINALE_SCENE) {
      toReview(state, finale, 0);
    }
  } else if (finale.stage === 'review') {
    if (skip || finale.time >= reviewSeconds(finale.reports[finale.review])) {
      toReview(state, finale, finale.review + 1);
    }
  } else {
    choose(state, finale, input);
  }
  return true;
}

/** The review shows its `index`-th report, from the start; after the last one comes the dialog. */
function toReview(state: GameState, finale: Finale, index: number) {
  if (index >= finale.reports.length) {
    toDialog(state, finale);
    return;
  }
  finale.stage = 'review';
  finale.review = index;
  finale.time = 0;
  state.events.push({ type: 'review', sound: finale.reports[index].sound, first: index === 0 });
}

function toDialog(state: GameState, finale: Finale) {
  finale.stage = 'dialog';
  finale.time = 0;
  finale.choice = 0;
  state.events.push({ type: 'retireQuestion' });
}

/** The dialog: ← → (a new press) or the mouse choose, Enter or Space or a click confirm. */
function choose(state: GameState, finale: Finale, input: Input) {
  const move = Number(input.right) - Number(input.left);
  if (move !== 0 && move !== finale.move) {
    select(state, finale, move < 0 ? 0 : 1);
  }
  finale.move = move;
  const pointed = input.pointer ? dialogButton(input.pointer.x, input.pointer.y) : null;
  if (pointed !== null) {
    select(state, finale, pointed);
  }
  if ((input.skip && finale.time > FINALE_SKIP_GRACE) || (pointed !== null && input.pointer!.click)) {
    confirm(state, finale);
  }
}

function select(state: GameState, finale: Finale, choice: 0 | 1) {
  if (finale.choice !== choice) {
    finale.choice = choice;
    state.events.push({ type: 'dialogMove' });
  }
}

/**
 * Rentenhimmel: the terminal opens as at any zone change and types `jump rentenhimmel`, then the player
 * stands at its start. Ending: the round is over, as with the last heart.
 */
function confirm(state: GameState, finale: Finale) {
  if (finale.choice === 1) {
    state.over = true;
    state.events.push({ type: 'retire' });
    return;
  }
  const change = state.zoneChange!;
  finale.stage = 'terminal';
  change.summary = null;
  change.time = ZONE_CHANGE_DIM; // dimmed already: the terminal opens right away
  state.events.push({ type: 'ascend' });
}
