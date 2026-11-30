import { describe, it, expect } from 'vitest';
import { fretboardNotes, noteName, parseKey, scaleNotes, scalesFor } from './scales';
import { MUSICAL_KEYS } from '../models/track.model';

describe('parseKey', () => {
  it('lit la fondamentale et le mode', () => {
    expect(parseKey('Am')).toEqual({ root: 9, minor: true, sharps: false });
    expect(parseKey('E')).toEqual({ root: 4, minor: false, sharps: true });
    expect(parseKey('F#m')).toEqual({ root: 6, minor: true, sharps: true });
    expect(parseKey('Bb')).toEqual({ root: 10, minor: false, sharps: false });
  });

  it('tonalité absente ou inconnue → null', () => {
    expect(parseKey(null)).toBeNull();
    expect(parseKey('')).toBeNull();
    expect(parseKey('H')).toBeNull();
    expect(parseKey('Db')).toBeNull(); // pas dans la liste de l'API (on écrit C#)
  });

  it('accepte toutes les tonalités proposées par le formulaire', () => {
    expect(MUSICAL_KEYS.every((key) => parseKey(key) !== null)).toBe(true);
  });
});

describe('scalesFor', () => {
  it('tonalité mineure → pentatonique mineure en premier', () => {
    expect(scalesFor('Am').map((s) => s.id)).toEqual(['minor-penta', 'minor-blues', 'natural-minor']);
  });

  it('tonalité majeure → pentatonique majeure en premier', () => {
    expect(scalesFor('E')[0].id).toBe('major-penta');
  });

  it('pas de tonalité → aucune gamme', () => {
    expect(scalesFor(undefined)).toEqual([]);
  });
});

describe('scaleNotes', () => {
  it('La pentatonique mineure : A C D E G (et la blue note Eb en blues)', () => {
    const [minorPenta, blues] = scalesFor('Am');
    expect(scaleNotes(parseKey('Am')!, minorPenta)).toEqual(['A', 'C', 'D', 'E', 'G']);
    expect(scaleNotes(parseKey('Am')!, blues)).toEqual(['A', 'C', 'D', 'Eb', 'E', 'G']);
  });

  it('tonalité à dièses : Mi majeur = E F# G# A B C# D#', () => {
    const major = scalesFor('E')[1];
    expect(scaleNotes(parseKey('E')!, major)).toEqual(['E', 'F#', 'G#', 'A', 'B', 'C#', 'D#']);
  });

  it('tonalité à bémols : Fa majeur = F G A Bb C D E', () => {
    const major = scalesFor('F')[1];
    expect(scaleNotes(parseKey('F')!, major)).toEqual(['F', 'G', 'A', 'Bb', 'C', 'D', 'E']);
  });

  it('noteName boucle sur 12 demi-tons', () => {
    expect(noteName(12)).toBe('C');
    expect(noteName(-1)).toBe('B');
    expect(noteName(8)).toBe('Ab');
    expect(noteName(8, true)).toBe('G#');
  });
});

describe('fretboardNotes', () => {
  const minorPenta = scalesFor('Am')[0];
  const notes = fretboardNotes(parseKey('Am')!, minorPenta);

  it('La sur la corde grave : case 5 (et case 17 hors du manche affiché)', () => {
    const roots = notes.filter((n) => n.string === 0 && n.root).map((n) => n.fret);
    expect(roots).toEqual([5]);
  });

  it('Mi grave à vide = quinte de La', () => {
    expect(notes).toContainEqual({ string: 0, fret: 0, note: 'E', degree: '5', root: false });
  });

  it('5 notes par octave → 2 ou 3 cases par corde sur 13 cases (0 à 12)', () => {
    for (let string = 0; string < 6; string++) {
      const count = notes.filter((n) => n.string === string).length;
      expect(count).toBeGreaterThanOrEqual(5);
      expect(count).toBeLessThanOrEqual(7);
    }
    expect(notes.every((n) => n.fret >= 0 && n.fret <= 12)).toBe(true);
  });
});
