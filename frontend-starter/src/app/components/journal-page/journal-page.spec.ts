import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { JournalPageComponent } from './journal-page';
import { PracticeService } from '../../shared/services/practice.service';
import { SnackbarService } from '../../shared/services/snackbar.service';
import { PracticeSession, PracticeStats } from '../../shared/models/practice.model';

describe('JournalPageComponent', () => {
  let fixture: ComponentFixture<JournalPageComponent>;
  let element: HTMLElement;
  let service: {
    list: ReturnType<typeof vi.fn>;
    stats: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  const session = (id: string, extra: Partial<PracticeSession> = {}): PracticeSession => ({
    id,
    trackId: 't1',
    trackTitle: 'Blues en La',
    minutes: 25,
    bpm: 69,
    speed: 75,
    note: '',
    shared: false,
    practicedAt: '2026-11-30T14:10:00.000Z',
    ...extra,
  });

  const stats: PracticeStats = {
    totalMinutes: 95,
    sessionCount: 4,
    currentStreak: 2,
    longestStreak: 5,
    practicedToday: false,
    last7Days: [
      { day: '2026-11-24', minutes: 0 },
      { day: '2026-11-25', minutes: 0 },
      { day: '2026-11-26', minutes: 0 },
      { day: '2026-11-27', minutes: 0 },
      { day: '2026-11-28', minutes: 0 },
      { day: '2026-11-29', minutes: 30 },
      { day: '2026-11-30', minutes: 60 },
    ],
  };

  function render(): void {
    fixture = TestBed.createComponent(JournalPageComponent);
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  const text = (selector: string) => element.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();

  beforeEach(() => {
    service = {
      list: vi.fn().mockReturnValue(of({ items: [session('s1', { note: 'solo mesures 9-12', shared: true }), session('s2')], nextBefore: null })),
      stats: vi.fn().mockReturnValue(of(stats)),
      remove: vi.fn().mockReturnValue(of(undefined)),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: PracticeService, useValue: service },
        { provide: SnackbarService, useValue: { showSuccess: vi.fn(), showError: vi.fn() } },
      ],
    });
  });

  it('affiche les statistiques et la série en cours', () => {
    render();
    const values = [...element.querySelectorAll('.stat-value')].map((v) => v.textContent?.replace(/\s+/g, ' ').trim());
    expect(values).toEqual(['1 h 35', '4', '🔥 2 jours', '5 jours']);
    // pas encore joué aujourd'hui : rappel pour ne pas casser la série
    expect(text('.stat-hint')).toBe("Jouez aujourd'hui pour la prolonger");
  });

  it('graphique des 7 jours : barres relatives au meilleur jour, aujourd’hui en dernier', () => {
    render();
    const bars = [...element.querySelectorAll<HTMLElement>('.bar')].map((b) => b.style.height);
    expect(bars).toEqual(['0%', '0%', '0%', '0%', '0%', '50%', '100%']);
    expect(element.querySelector('.day.today .day-label')?.textContent).toContain('auj.');
  });

  it('liste les séances avec leurs détails', () => {
    render();
    const items = element.querySelectorAll('.session');
    expect(items).toHaveLength(2);
    expect(text('.session-title b')).toBe('Blues en La');
    expect(text('.session-title .badge-shared')).toBe('👥 partagée');
    expect(items[1].querySelector('.badge-shared')).toBeNull();
    expect(text('.session-meta')).toContain('69 BPM · vitesse 75 %');
    expect(text('.session-note')).toBe('solo mesures 9-12');
  });

  it('supprimer une séance la retire et recalcule les statistiques', () => {
    render();
    element.querySelector<HTMLButtonElement>('.btn-delete')!.click();
    fixture.detectChanges();

    expect(service.remove).toHaveBeenCalledWith('s1');
    expect(element.querySelectorAll('.session')).toHaveLength(1);
    expect(service.stats).toHaveBeenCalledTimes(2);
  });

  it('« Voir plus » ajoute les séances plus anciennes, sans doublon', () => {
    service.list.mockReturnValueOnce(of({ items: [session('s1')], nextBefore: '2026-11-30T14:10:00.000Z' }));
    render();
    service.list.mockReturnValueOnce(of({ items: [session('s1'), session('s3')], nextBefore: null }));
    element.querySelector<HTMLButtonElement>('.more button')!.click();
    fixture.detectChanges();

    expect(service.list).toHaveBeenLastCalledWith('2026-11-30T14:10:00.000Z', 10);
    expect(element.querySelectorAll('.session')).toHaveLength(2);
    expect(element.querySelector('.more')).toBeNull();
  });

  it('journal vide → invitation à noter une séance depuis la bibliothèque', () => {
    service.list.mockReturnValue(of({ items: [], nextBefore: null }));
    render();
    expect(text('.empty-state')).toContain('Aucune séance');
    expect(element.querySelector('.empty-state a')?.getAttribute('href')).toBe('/tracks');
  });
});
