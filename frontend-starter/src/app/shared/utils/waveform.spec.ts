import { describe, it, expect } from 'vitest';
import { computePeaks, pointerAction, timeAtX } from './waveform';

describe('computePeaks', () => {
  it('un pic par tranche, ramené entre 0 et 1', () => {
    const samples = new Float32Array([0.1, -0.5, 0.2, 0.25, 0, -0.1]);
    const peaks = computePeaks(samples, 3);
    // Float32 : 0.2 devient 0.2000000029... → comparaison approchée
    [1, 0.5, 0.2].forEach((expected, i) => expect(peaks[i]).toBeCloseTo(expected));
  });

  it('jamais plus de barres que demandé', () => {
    expect(computePeaks(new Float32Array(1001).fill(0.3), 100)).toHaveLength(100);
  });

  it('silence → barres à 0 (pas de division par zéro)', () => {
    expect(computePeaks(new Float32Array(8), 4)).toEqual([0, 0, 0, 0]);
  });

  it('pas d’échantillons → pas de barres', () => {
    expect(computePeaks(new Float32Array(0), 10)).toEqual([]);
  });
});

describe('timeAtX', () => {
  it('position → temps, bornée au morceau', () => {
    expect(timeAtX(150, 300, 60)).toBe(30);
    expect(timeAtX(-20, 300, 60)).toBe(0);
    expect(timeAtX(400, 300, 60)).toBe(60);
  });

  it('durée inconnue → 0', () => {
    expect(timeAtX(100, 300, Number.NaN)).toBe(0);
  });
});

describe('pointerAction', () => {
  it('clic → aller à cet endroit', () => {
    const action = pointerAction(150, 152, 300, 60);
    expect(action.kind).toBe('seek');
    expect(action.kind === 'seek' && action.time).toBeCloseTo(30.4);
  });

  it('glisser → boucle A-B, quel que soit le sens', () => {
    expect(pointerAction(50, 100, 300, 60)).toEqual({ kind: 'loop', loop: { a: 10, b: 20 } });
    expect(pointerAction(100, 50, 300, 60)).toEqual({ kind: 'loop', loop: { a: 10, b: 20 } });
  });

  it('glisser sur moins de 0,5 s (morceau très court) → simple déplacement', () => {
    // 6 px sur 1200 px d'un morceau de 0,6 s ≈ 0,003 s : trop court pour une boucle
    expect(pointerAction(100, 106, 1200, 0.6).kind).toBe('seek');
  });
});
