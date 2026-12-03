/**
 * Every round's world comes from a seed: the same seed, the same map. The seed is a short code of
 * letters and digits, shown in the game, so a map can be played again. Without an entered seed every
 * round gets a random one; it avoids characters that are easy to confuse when read off the screen.
 */

/** Pseudo random numbers in [0, 1). */
export type Random = () => number;

/** Longest seed that can be entered; letters A–Z and digits, what the arcade font shows well. */
export const SEED_MAX_LENGTH = 10;
const RANDOM_SEED_LENGTH = 6;
/** Without 0/O, 1/I/L. */
const RANDOM_SEED_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Upper case, only A–Z and 0–9, at most SEED_MAX_LENGTH characters. */
export function normalizeSeed(text: string): string {
  return text
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, SEED_MAX_LENGTH);
}

export function randomSeed(random: Random = Math.random): string {
  let seed = '';
  for (let i = 0; i < RANDOM_SEED_LENGTH; i++) {
    seed += RANDOM_SEED_ALPHABET[Math.floor(random() * RANDOM_SEED_ALPHABET.length)];
  }
  return seed;
}

/** The number the engine is seeded with (FNV-1a of the normalized seed). */
export function seedNumber(seed: string): number {
  let hash = 0x811c9dc5;
  for (const char of normalizeSeed(seed)) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  }
  return hash >>> 0;
}

/** Mixes numbers into one 32-bit seed, so neighbouring keys (step 7, step 8) give unrelated numbers. */
export function mixSeed(...keys: number[]): number {
  let hash = 0x9e3779b9;
  for (const key of keys) {
    hash = Math.imul(hash ^ key, 0x85ebca6b);
    hash ^= hash >>> 13;
    hash = Math.imul(hash, 0xc2b2ae35);
    hash ^= hash >>> 16;
  }
  return hash >>> 0;
}

/** Deterministic pseudo random numbers (mulberry32): the same seed, the same numbers. */
export function seededRandom(seed: number): Random {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
