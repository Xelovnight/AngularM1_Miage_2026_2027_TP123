import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { PracticeLoggerComponent } from './practice-logger.component';
import { PracticeService } from '../../services/practice.service';
import { SnackbarService } from '../../services/snackbar.service';
import { Track } from '../../models/track.model';

describe('PracticeLoggerComponent', () => {
  let fixture: ComponentFixture<PracticeLoggerComponent>;
  let element: HTMLElement;
  let service: { create: ReturnType<typeof vi.fn> };
  let snackbar: { showSuccess: ReturnType<typeof vi.fn>; showError: ReturnType<typeof vi.fn> };

  const track: Track = {
    id: 'track-1',
    title: 'Blues en La',
    originalName: 'blues.mp3',
    mimeType: 'audio/mpeg',
    size: 1024,
    createdAt: '2026-11-30T00:00:00.000Z',
    bpm: 92,
  };

  beforeEach(() => {
    vi.useFakeTimers();
    service = {
      create: vi.fn().mockReturnValue(of({ id: 's1', minutes: 3, trackTitle: 'Blues en La' })),
    };
    snackbar = { showSuccess: vi.fn(), showError: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: PracticeService, useValue: service },
        { provide: SnackbarService, useValue: snackbar },
      ],
    });
    fixture = TestBed.createComponent(PracticeLoggerComponent);
    element = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('track', track);
    fixture.componentRef.setInput('speed', 75);
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  const minutesInput = () => element.querySelector<HTMLInputElement>('.field-minutes input')!;
  const submit = () => {
    element.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };

  it('la durée proposée suit le temps passé sur la piste', () => {
    expect(minutesInput().value).toBe('1');
    vi.advanceTimersByTime(3 * 60_000);
    fixture.detectChanges();
    expect(minutesInput().value).toBe('3');
  });

  it('une durée saisie à la main n’est plus modifiée', () => {
    minutesInput().value = '45';
    minutesInput().dispatchEvent(new Event('input'));
    vi.advanceTimersByTime(5 * 60_000);
    fixture.detectChanges();
    expect(minutesInput().value).toBe('45');
  });

  it('envoie la séance avec le tempo réellement joué et la vitesse', () => {
    vi.advanceTimersByTime(3 * 60_000);
    const note = element.querySelector<HTMLInputElement>('.field-note')!;
    note.value = 'solo';
    note.dispatchEvent(new Event('input'));
    element.querySelector<HTMLInputElement>('.field-shared input')!.click();
    submit();

    expect(service.create).toHaveBeenCalledWith({
      trackId: 'track-1',
      minutes: 3,
      note: 'solo',
      shared: true,
      speed: 75,
      bpm: 69, // 92 BPM × 75 %
    });
    expect(snackbar.showSuccess).toHaveBeenCalledWith('Séance notée : 3 min sur « Blues en La »');
    // chronomètre relancé, note vidée, choix de partage gardé
    expect(minutesInput().value).toBe('1');
    expect(element.querySelector<HTMLInputElement>('.field-note')!.value).toBe('');
    expect(element.querySelector<HTMLInputElement>('.field-shared input')!.checked).toBe(true);
  });

  it('durée hors limites → bouton désactivé, rien n’est envoyé', () => {
    minutesInput().value = '0';
    minutesInput().dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(element.querySelector<HTMLButtonElement>('.btn-save')!.disabled).toBe(true);
    submit();
    expect(service.create).not.toHaveBeenCalled();
  });

  it('erreur du serveur → message affiché', () => {
    service.create.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404, error: { message: 'Piste inconnue' } })),
    );
    submit();
    expect(snackbar.showError).toHaveBeenCalledWith('Piste inconnue');
    expect(element.querySelector<HTMLButtonElement>('.btn-save')!.disabled).toBe(false);
  });
});
