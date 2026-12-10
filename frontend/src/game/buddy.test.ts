import { describe, expect, it } from 'vitest';
import { BUDDY_NAMES, buddyLook } from './buddy';
import { DEFAULT_SKIN, sanitizeSkin, type Skin } from './skin';

describe('buddy', () => {
  const crown: Skin = { ...DEFAULT_SKIN, hat: 'krone' };
  const cap: Skin = { ...DEFAULT_SKIN, hat: 'basecap' };
  const top = [
    { name: 'MAX', skin: crown },
    { name: 'Lea Sommer', skin: cap },
    { name: 'TOM', skin: null },
  ];

  /** A fixed sequence of random numbers, so a random colleague is the same every time. */
  function seeded(seed: number): () => number {
    let n = seed;
    return () => (n = (n * 48271) % 2147483647) / 2147483647;
  }

  it('is place 1 of the top list: its name on the name tag, in its skin', () => {
    expect(buddyLook(top, 'ANNA')).toEqual({ name: 'MAX', skin: sanitizeSkin(crown) });
  });

  it('is place 2 when the player is place 1 themselves', () => {
    expect(buddyLook(top, 'MAX')).toEqual({ name: 'Lea Sommer', skin: sanitizeSkin(cap) });
    // The same player as the backend counts it: spaces around and inside do not matter, case does.
    expect(buddyLook(top, '  MAX ')).toEqual({ name: 'Lea Sommer', skin: sanitizeSkin(cap) });
    expect(buddyLook(top, 'max').name).toBe('MAX');
  });

  it('is place 1 when the player is place 2 or lower', () => {
    expect(buddyLook(top, 'Lea  Sommer').name).toBe('MAX');
    expect(buddyLook(top, 'TOM').name).toBe('MAX');
  });

  it('comes with the default figure when that place has no saved skin', () => {
    expect(buddyLook([{ name: 'MAX', skin: null }], 'ANNA')).toEqual({ name: 'MAX', skin: DEFAULT_SKIN });
    expect(buddyLook([{ name: 'MAX' }], 'ANNA')).toEqual({ name: 'MAX', skin: DEFAULT_SKIN });
  });

  it('without a place 1, or with only the player on it, a colleague with a random name and skin helps out', () => {
    for (const list of [[], [{ name: 'MAX', skin: crown }]]) {
      const looks = Array.from({ length: 40 }, (_, i) => buddyLook(list, 'MAX', seeded(i * 7919 + 1)));
      expect(looks.every((look) => (BUDDY_NAMES as readonly string[]).includes(look.name))).toBe(true);
      expect(looks.every((look) => JSON.stringify(sanitizeSkin(look.skin)) === JSON.stringify(look.skin))).toBe(true);
      expect(new Set(looks.map((look) => look.name)).size).toBeGreaterThan(5);
      expect(new Set(looks.map((look) => look.skin.body)).size).toBeGreaterThan(2);
    }
  });
});
