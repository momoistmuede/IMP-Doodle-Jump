import { randomSkin, sanitizeSkin, type Skin } from './skin';

/**
 * Who the team mate of Projektmanagement is (the engine only knows that one helps, engine.ts `teamwork`):
 * place 1 of the top list, in that player's skin and with that name on the name tag; if the player is
 * place 1 themselves, place 2. One without a saved skin played with the default figure, so it comes
 * with that one. Without such a place a colleague with a random name and a random skin helps out.
 */
export interface BuddyLook {
  name: string;
  skin: Skin;
}

/** Names for a random colleague when nobody is on the top list yet. */
export const BUDDY_NAMES = ['ANNA', 'BEN', 'CEM', 'DANA', 'EMIL', 'FINN', 'GRETA', 'HANNES', 'IDA', 'JONAS', 'KIM', 'LEA', 'MILO', 'NORA', 'OSKAR', 'PIA'] as const;

/** `top`: the top list, best first; `player`: the name of who plays. */
export function buddyLook(top: readonly { name: string; skin?: Skin | null }[], player: string, random: () => number = Math.random): BuddyLook {
  const mate = top.find((entry, place) => place < 2 && !samePlayer(entry.name, player));
  if (mate) {
    return { name: mate.name, skin: sanitizeSkin(mate.skin) };
  }
  return { name: BUDDY_NAMES[Math.floor(random() * BUDDY_NAMES.length)], skin: randomSkin(random) };
}

/** Same player as the backend counts it (PlayerName.java): trimmed, inner spaces collapsed, case as typed. */
function samePlayer(a: string, b: string): boolean {
  const normalize = (name: string) => name.trim().replace(/\s+/g, ' ');
  return normalize(a) === normalize(b);
}
