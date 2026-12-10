import { ZONE_NAMES } from './zones';

/**
 * The pause between two zones (see docs/konzept-arcade.md, 4.6): the screen dims; after the hotline
 * the customer satisfaction is shown; then a terminal window opens, the command `jump <zone>` is typed
 * after the prompt and confirmed with Enter; the window closes and the round goes on at the start of
 * the new zone. The engine runs the clock and puts the player at the start of the zone, the HUD draws
 * the stages, the sound plays a key click per character. All times in seconds since the zone was reached.
 */
export interface ZoneChange {
  /** The zone just reached (index). */
  zone: number;
  time: number;
  /** Customer satisfaction of the hotline (1 to 5), shown before the terminal; null = no rating stage. */
  rating: number | null;
}

export interface ZoneChangeTimeline {
  /** Typed in the terminal, e.g. "jump professional-service". */
  command: string;
  /** End of the rating stage; without a rating the end of the dimming. */
  ratingEnd: number;
  /** The terminal window is fully open. */
  opened: number;
  /** When each character of the command appears. */
  keys: number[];
  /** Enter is pressed. */
  enter: number;
  /** The window starts to close; the player is put at the start of the zone. */
  close: number;
  /** The round goes on. */
  end: number;
}

export const ZONE_CHANGE_DIM = 0.3;
const RATING_SECONDS = 3;
export const TERMINAL_OPEN = 0.35;
/** The prompt stands alone for a moment before the first key. */
const PROMPT_SECONDS = 0.5;
const KEY_SECONDS = 0.075;
const ENTER_PAUSE = 0.35;
const AFTER_ENTER = 0.45;
export const TERMINAL_CLOSE = 0.35;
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

export function zoneChangeTimeline(zone: number, rating: number | null): ZoneChangeTimeline {
  const ratingEnd = ZONE_CHANGE_DIM + (rating === null ? 0 : RATING_SECONDS);
  const opened = ratingEnd + TERMINAL_OPEN;
  const command = zoneCommand(zone);
  const keys: number[] = [];
  let time = opened + PROMPT_SECONDS;
  for (let i = 0; i < command.length; i++) {
    keys.push(time);
    time += KEY_SECONDS * rhythm(i, command[i]);
  }
  const enter = keys[keys.length - 1] + ENTER_PAUSE;
  const close = enter + AFTER_ENTER;
  return { command, ratingEnd, opened, keys, enter, close, end: close + TERMINAL_CLOSE };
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
