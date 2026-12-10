import { describe, expect, it } from 'vitest';
import { distantCry, howl, nextCryDelay, scream, splat, unlockSound } from './sounds';

describe('sounds', () => {
  it('waits between 6 and 14 seconds between distant cries', () => {
    expect(nextCryDelay(() => 0)).toBe(6);
    expect(nextCryDelay(() => 0.5)).toBe(10);
    expect(nextCryDelay(() => 0.999)).toBeLessThan(14);
  });

  it('stays silent, without throwing, where there is no Web Audio', () => {
    expect(() => {
      unlockSound();
      howl();
      scream();
      splat();
      distantCry(() => 0);
      distantCry(() => 0.9);
    }).not.toThrow();
  });
});
