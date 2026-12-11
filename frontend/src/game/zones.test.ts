import { describe, expect, it } from 'vitest';
import { backgroundAt, CAP, DIFFICULTY_RISES, ZONES, zoneIndexAt, zoneParams } from './zones';
import { mixColors } from './palette';

const M = 10; // px per metre

describe('zones', () => {
  it('has 9 zones of 1000 m, the last one endless', () => {
    expect(ZONES).toHaveLength(9);
    expect(zoneIndexAt(0)).toBe(0);
    expect(zoneIndexAt(999)).toBe(0);
    expect(zoneIndexAt(1000)).toBe(1);
    expect(zoneIndexAt(7000)).toBe(7);
    expect(zoneIndexAt(8000)).toBe(8);
    expect(zoneIndexAt(50000)).toBe(8);
    expect(zoneIndexAt(-300)).toBe(0); // below the start after a parachute fall
  });

  // The rising difficulty is switched off for now (DIFFICULTY_RISES); these tests are for when it is back on.
  it.skipIf(!DIFFICULTY_RISES)('starts every zone with its own values', () => {
    ZONES.forEach((zone, i) => expect(zoneParams(i * 1000 * M)).toEqual(zone.params));
  });

  it.skipIf(!DIFFICULTY_RISES)('gets harder within a zone and jumps at the zone change', () => {
    const start = zoneParams(1000 * M);
    const end = zoneParams(1999 * M);
    const next = zoneParams(2000 * M);
    expect(end.maxGap).toBeGreaterThan(start.maxGap);
    expect(next.maxGap).toBeGreaterThan(end.maxGap);
    expect(end.monsterChance).toBeGreaterThan(start.monsterChance);
  });

  it.skipIf(!DIFFICULTY_RISES)('rises linearly in Rentenhimmel up to 9000 m, then stays at the cap', () => {
    const heaven = ZONES[8].params;
    expect(zoneParams(8500 * M).minGap).toBeCloseTo((heaven.minGap + CAP.minGap) / 2);
    expect(zoneParams(9000 * M)).toEqual(CAP);
    expect(zoneParams(20000 * M)).toEqual(CAP);
  });

  it.skipIf(DIFFICULTY_RISES)('for now gets no harder: every zone keeps the start of the hotline, only its share of special platforms is its own; spikes from Operations on, never more than there', () => {
    const hotline = ZONES[0].params;
    const operations = ZONES[4].params.spikeShare;
    expect(operations).toBeGreaterThan(0);
    for (let m = 0; m <= 9000; m += 250) {
      const zone = zoneIndexAt(m);
      const spikeShare = zone >= 4 ? operations : 0;
      expect(zoneParams(m * M), `${m} m`).toEqual({ ...hotline, specialShare: ZONES[zone].params.specialShare, spikeShare });
    }
  });

  it('never allows gaps beyond what a jump can reach', () => {
    for (let m = 0; m <= 9000; m += 100) {
      expect(zoneParams(m * M).maxGap).toBeLessThanOrEqual(170);
    }
  });

  it('blends the background into the next zone over the last 20 m', () => {
    expect(backgroundAt(0)).toEqual({ zone: 0, blend: 0, color: mixColors(ZONES[0].background, ZONES[1].background, 0) });
    expect(backgroundAt(980).blend).toBe(0);
    expect(backgroundAt(990)).toEqual({ zone: 0, blend: 0.5, color: mixColors(ZONES[0].background, ZONES[1].background, 0.5) });
    expect(backgroundAt(1000)).toEqual({ zone: 1, blend: 0, color: mixColors(ZONES[1].background, ZONES[2].background, 0) });
    expect(backgroundAt(7999)).toEqual({ zone: 7, blend: 0.95, color: mixColors(ZONES[7].background, ZONES[8].background, 0.95) });
    expect(backgroundAt(8999)).toEqual({ zone: 8, blend: 0, color: mixColors(ZONES[8].background, ZONES[8].background, 0) });
  });
});
