import { describe, it, expect } from 'vitest';
import {
  formatTime,
  isLoopActive,
  loopJumpTarget,
  NO_LOOP,
  percentOf,
  setLoopPoint,
} from './practice-loop';

describe('formatTime', () => {
  it('minutes:secondes, secondes sur 2 chiffres', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(65.4)).toBe('1:05');
    expect(formatTime(600)).toBe('10:00');
  });

  it('valeur inconnue (durée pas encore chargée) → tirets', () => {
    expect(formatTime(null)).toBe('–:––');
    expect(formatTime(Number.NaN)).toBe('–:––');
    expect(formatTime(Infinity)).toBe('–:––');
  });
});

describe('setLoopPoint', () => {
  it('pose A puis B', () => {
    const withA = setLoopPoint(NO_LOOP, 'a', 10, 120);
    expect(withA).toEqual({ a: 10, b: null });
    expect(setLoopPoint(withA, 'b', 20, 120)).toEqual({ a: 10, b: 20 });
  });

  it('A posé après B → les deux repères sont échangés', () => {
    expect(setLoopPoint({ a: 10, b: 20 }, 'a', 30, 120)).toEqual({ a: 20, b: 30 });
  });

  it('le repère reste entre 0 et la fin du morceau', () => {
    expect(setLoopPoint(NO_LOOP, 'b', 500, 120)).toEqual({ a: null, b: 120 });
    expect(setLoopPoint(NO_LOOP, 'a', -3, 120)).toEqual({ a: 0, b: null });
  });

  it('boucle trop courte → on garde seulement le dernier repère posé', () => {
    expect(setLoopPoint({ a: 10, b: null }, 'b', 10.2, 120)).toEqual({ a: null, b: 10.2 });
    expect(setLoopPoint({ a: null, b: 10 }, 'a', 10, 120)).toEqual({ a: 10, b: null });
  });

  it('durée inconnue : pas de limite haute', () => {
    expect(setLoopPoint(NO_LOOP, 'a', 42, Number.NaN)).toEqual({ a: 42, b: null });
  });
});

describe('loopJumpTarget', () => {
  it('revient en A quand la lecture atteint B', () => {
    const loop = { a: 10, b: 20 };
    expect(isLoopActive(loop)).toBe(true);
    expect(loopJumpTarget(loop, 15)).toBeNull();
    expect(loopJumpTarget(loop, 20)).toBe(10);
    expect(loopJumpTarget(loop, 25)).toBe(10);
  });

  it('pas de boucle tant que A ou B manque', () => {
    expect(isLoopActive({ a: 10, b: null })).toBe(false);
    expect(loopJumpTarget({ a: 10, b: null }, 50)).toBeNull();
    expect(loopJumpTarget(NO_LOOP, 50)).toBeNull();
  });
});

describe('percentOf', () => {
  it('position en % bornée entre 0 et 100', () => {
    expect(percentOf(30, 120)).toBe(25);
    expect(percentOf(200, 120)).toBe(100);
    expect(percentOf(null, 120)).toBe(0);
    expect(percentOf(10, Number.NaN)).toBe(0);
  });
});
