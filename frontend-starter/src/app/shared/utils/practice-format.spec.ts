import { describe, it, expect } from 'vitest';
import { barPercents, elapsedMinutes, formatMinutes, sessionDetails, streakLabel, weekdayLabel } from './practice-format';
import { PracticeSession } from '../models/practice.model';

describe('practice-format', () => {
  it('formatMinutes : minutes puis heures', () => {
    expect(formatMinutes(25)).toBe('25 min');
    expect(formatMinutes(65)).toBe('1 h 05');
    expect(formatMinutes(120)).toBe('2 h');
  });

  it('weekdayLabel : jour de la semaine en français, sans décalage de fuseau', () => {
    expect(weekdayLabel('2026-11-30')).toBe('lun.');
    expect(weekdayLabel('2026-11-29')).toBe('dim.');
  });

  it('barPercents : relatif au plus grand, 0 si tout est vide', () => {
    expect(barPercents([0, 15, 30])).toEqual([0, 50, 100]);
    expect(barPercents([0, 0])).toEqual([0, 0]);
  });

  it('streakLabel : singulier / pluriel', () => {
    expect(streakLabel(0)).toBe('—');
    expect(streakLabel(1)).toBe('1 jour');
    expect(streakLabel(4)).toBe('4 jours');
  });

  it('sessionDetails : tempo et vitesse si renseignés (100 % n’est pas affiché)', () => {
    const session = { bpm: 69, speed: 75 } as PracticeSession;
    expect(sessionDetails(session)).toBe('69 BPM · vitesse 75 %');
    expect(sessionDetails({ ...session, speed: 100 })).toBe('69 BPM');
    expect(sessionDetails({ ...session, bpm: null, speed: null })).toBe('');
  });

  it('elapsedMinutes : arrondi, entre 1 et 600', () => {
    const start = 1_000_000;
    expect(elapsedMinutes(start, start + 10_000)).toBe(1);
    expect(elapsedMinutes(start, start + 24.6 * 60_000)).toBe(25);
    expect(elapsedMinutes(start, start + 900 * 60_000)).toBe(600);
  });
});
