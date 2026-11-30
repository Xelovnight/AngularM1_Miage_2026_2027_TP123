import { describe, it, expect } from 'vitest';
import { DEFAULT_PEDAL_COLOR, genreColor } from './genre-color';

describe('genreColor', () => {
  it('donne une couleur par genre connu', () => {
    expect(genreColor('Blues')).toBe('#e7b43a');
    expect(genreColor('funk')).toBe('#4fa3d9');
    expect(genreColor('Rock')).toBe('#e0625e');
  });

  it('ignore la casse, les accents et reconnaît le mot dans un genre composé', () => {
    expect(genreColor('ÉLECTRO-FUNK')).toBe(genreColor('funk'));
    expect(genreColor('Hard rock')).toBe(genreColor('rock'));
  });

  it('suit l’ordre de la liste : « blues rock » est un blues, « heavy metal » pas un rock', () => {
    expect(genreColor('Blues rock')).toBe(genreColor('blues'));
    expect(genreColor('Heavy metal')).toBe('#8a9099');
  });

  it('couleur neutre si le genre est vide ou inconnu', () => {
    expect(genreColor(null)).toBe(DEFAULT_PEDAL_COLOR);
    expect(genreColor(undefined)).toBe(DEFAULT_PEDAL_COLOR);
    expect(genreColor('')).toBe(DEFAULT_PEDAL_COLOR);
    expect(genreColor('Flamenco')).toBe(DEFAULT_PEDAL_COLOR);
  });
});
