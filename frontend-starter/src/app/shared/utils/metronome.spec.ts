import { describe, it, expect } from 'vitest';
import { clampBpm, DEFAULT_BPM, effectiveBpm, nextBeat, secondsPerBeat, startingBpm } from './metronome';

describe('metronome', () => {
  it('BPM de départ : celui de la piste, sinon la valeur par défaut', () => {
    expect(startingBpm(92)).toBe(92);
    expect(startingBpm(null)).toBe(DEFAULT_BPM);
    expect(startingBpm(undefined)).toBe(DEFAULT_BPM);
  });

  it('le BPM reste entier et dans les bornes de l’API', () => {
    expect(clampBpm(5)).toBe(20);
    expect(clampBpm(999)).toBe(300);
    expect(clampBpm(91.6)).toBe(92);
  });

  it('suit la vitesse de lecture', () => {
    expect(effectiveBpm(92, 100)).toBe(92);
    expect(effectiveBpm(92, 75)).toBe(69);
    expect(effectiveBpm(120, 50)).toBe(60);
  });

  it('écart entre deux clics', () => {
    expect(secondsPerBeat(60)).toBe(1);
    expect(secondsPerBeat(120)).toBe(0.5);
  });

  it('tourne sur 4 temps', () => {
    expect([0, 1, 2, 3].map(nextBeat)).toEqual([1, 2, 3, 0]);
  });
});
