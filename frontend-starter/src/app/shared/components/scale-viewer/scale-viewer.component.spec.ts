import { describe, it, expect } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ScaleViewerComponent } from './scale-viewer.component';

describe('ScaleViewerComponent', () => {
  let fixture: ComponentFixture<ScaleViewerComponent>;
  let element: HTMLElement;

  function render(key: string | null): void {
    fixture = TestBed.createComponent(ScaleViewerComponent);
    element = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('musicalKey', key);
    fixture.detectChanges();
  }

  const tabs = () => [...element.querySelectorAll<HTMLButtonElement>('.scale-tab')];
  const notesText = () => element.querySelector('.scale-notes')?.textContent?.replace(/\s+/g, ' ').trim();

  it('piste sans tonalité → rien n’est affiché', () => {
    render(null);
    expect(element.querySelector('.scales')).toBeNull();
  });

  it('Am → 3 gammes conseillées, la pentatonique mineure sélectionnée', () => {
    render('Am');
    expect(tabs().map((t) => t.textContent?.trim())).toEqual([
      'Pentatonique mineure',
      'Gamme blues',
      'Mineure naturelle',
    ]);
    expect(tabs()[0].getAttribute('aria-pressed')).toBe('true');
    expect(notesText()).toBe('Notes : A – C – D – E – G');
    expect(element.querySelector('summary')?.textContent).toContain('en Am · Pentatonique mineure');
  });

  it('dessine les notes sur le manche, fondamentales en évidence', () => {
    render('Am');
    const notes = element.querySelectorAll('.note');
    const roots = element.querySelectorAll('.note.root');
    expect(notes.length).toBeGreaterThan(30);
    // A sur chaque corde au moins une fois entre les cases 0 et 12
    expect(roots.length).toBeGreaterThanOrEqual(6);
    expect([...roots].every((r) => r.textContent?.trim() === 'A')).toBe(true);
    expect(element.querySelector('svg')?.getAttribute('aria-label')).toContain('Pentatonique mineure de A');
  });

  it('cliquer une autre gamme change les notes', () => {
    render('Am');
    tabs()[1].click();
    fixture.detectChanges();
    expect(notesText()).toBe('Notes : A – C – D – Eb – E – G');
    expect(tabs()[1].getAttribute('aria-pressed')).toBe('true');
  });

  it('la case à cocher affiche les degrés au lieu des notes', () => {
    render('Am');
    const box = element.querySelector<HTMLInputElement>('.degree-toggle input')!;
    box.checked = true;
    box.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect([...element.querySelectorAll('.note.root')].every((r) => r.textContent?.trim() === 'R')).toBe(true);
  });

  it('nouvelle tonalité → retour à la 1re gamme conseillée', () => {
    render('Am');
    tabs()[2].click();
    fixture.componentRef.setInput('musicalKey', 'G');
    fixture.detectChanges();
    expect(tabs()[0].textContent?.trim()).toBe('Pentatonique majeure');
    expect(tabs()[0].getAttribute('aria-pressed')).toBe('true');
    expect(notesText()).toBe('Notes : G – A – B – D – E');
  });

  it('tonalité à dièses : Mi majeur écrit avec G#, pas Ab', () => {
    render('E');
    tabs()[1].click(); // gamme majeure
    fixture.detectChanges();
    expect(notesText()).toBe('Notes : E – F# – G# – A – B – C# – D#');
    expect(element.textContent).not.toContain('Ab');
  });
});
