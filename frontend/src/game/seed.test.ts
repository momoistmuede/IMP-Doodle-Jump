import { describe, expect, it } from 'vitest';
import { mixSeed, normalizeSeed, randomSeed, SEED_MAX_LENGTH, seededRandom, seedNumber } from './seed';

describe('seed', () => {
  it('normalizes an entered seed: upper case, only letters and digits, not too long', () => {
    expect(normalizeSeed(' imp-Jump 42 ')).toBe('IMPJUMP42');
    expect(normalizeSeed('äöü!?')).toBe('');
    expect(normalizeSeed('A'.repeat(SEED_MAX_LENGTH + 5))).toHaveLength(SEED_MAX_LENGTH);
  });

  it('makes random seeds of six characters that are hard to confuse', () => {
    const seeds = Array.from({ length: 200 }, () => randomSeed());
    for (const seed of seeds) {
      expect(seed).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
      expect(normalizeSeed(seed)).toBe(seed);
    }
    expect(new Set(seeds).size).toBeGreaterThan(190);
  });

  it('turns the same seed into the same number, however it was typed', () => {
    expect(seedNumber('imp-jump')).toBe(seedNumber('IMPJUMP'));
    expect(seedNumber('IMPJUMP')).not.toBe(seedNumber('IMPJUMQ'));
    expect(seedNumber('A')).not.toBe(seedNumber('B'));
  });

  it('gives the same numbers for the same seed, unrelated ones for neighbouring keys', () => {
    const numbers = (seed: number) => Array.from({ length: 5 }, seededRandom(seed));
    expect(numbers(mixSeed(7, 1, 3))).toEqual(numbers(mixSeed(7, 1, 3)));
    expect(numbers(mixSeed(7, 1, 3))).not.toEqual(numbers(mixSeed(7, 1, 4)));
    for (const value of numbers(mixSeed(1, 2))) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
