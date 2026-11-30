import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { PracticeService } from '../../services/practice.service';
import { of, throwError } from 'rxjs';
import { AudioPlayerComponent } from './audio-player.component';
import { TrackService } from '../../services/track.service';
import { Track } from '../../models/track.model';

describe('AudioPlayerComponent', () => {
  let fixture: ComponentFixture<AudioPlayerComponent>;
  let element: HTMLElement;
  let trackServiceMock: { audio: ReturnType<typeof vi.fn> };
  let revoke: ReturnType<typeof vi.fn>;

  const track: Track = {
    id: 'track-1',
    title: 'Blues en La',
    originalName: 'blues-en-la.mp3',
    mimeType: 'audio/mpeg',
    size: 2048,
    createdAt: '2026-10-01T00:00:00.000Z',
  };

  function render(): void {
    fixture = TestBed.createComponent(AudioPlayerComponent);
    element = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('track', track);
    fixture.detectChanges();
    TestBed.tick();
    fixture.detectChanges();
  }

  beforeEach(() => {
    // jsdom ne fournit pas les ObjectURL
    URL.createObjectURL = vi.fn().mockReturnValue('blob:http://localhost/audio-1');
    revoke = vi.fn();
    URL.revokeObjectURL = revoke as unknown as typeof URL.revokeObjectURL;

    trackServiceMock = { audio: vi.fn().mockReturnValue(of(new Blob(['abc'], { type: 'audio/mpeg' }))) };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), // lien « Mon journal »
        { provide: TrackService, useValue: trackServiceMock },
        { provide: PracticeService, useValue: { create: vi.fn() } },
      ],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('charge le flux authentifié et propose de le télécharger sous son nom d’origine', () => {
    render();

    expect(trackServiceMock.audio).toHaveBeenCalledWith('track-1');
    const link = element.querySelector<HTMLAnchorElement>('.btn-download');
    expect(link).not.toBeNull();
    expect(link!.getAttribute('href')).toBe('blob:http://localhost/audio-1');
    expect(link!.getAttribute('download')).toBe('blues-en-la.mp3');
    expect(element.querySelector('audio')?.getAttribute('src')).toBe('blob:http://localhost/audio-1');
  });

  it('n’affiche ni lecteur ni téléchargement si la piste est inaccessible', async () => {
    trackServiceMock.audio.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404, error: new Blob(['{}']) })),
    );
    render();
    await new Promise((resolve) => setTimeout(resolve)); // lecture asynchrone du corps d'erreur
    fixture.detectChanges();

    expect(element.querySelector('.btn-download')).toBeNull();
    expect(element.querySelector('audio')).toBeNull();
    expect(element.textContent).toContain("n'existe plus ou n'est plus accessible");
  });

  it('révoque l’ObjectURL à la destruction du lecteur', () => {
    render();
    fixture.destroy();

    expect(revoke).toHaveBeenCalledWith('blob:http://localhost/audio-1');
  });

  describe('lecteur de travail', () => {
    // jsdom ne joue pas l'audio : on fixe nous-mêmes la position et la durée
    function audioAt(time: number, duration = 120): HTMLAudioElement {
      const audio = element.querySelector('audio')!;
      Object.defineProperty(audio, 'duration', { configurable: true, value: duration });
      audio.currentTime = time;
      return audio;
    }

    function click(selector: string): void {
      element.querySelector<HTMLButtonElement>(selector)!.click();
      fixture.detectChanges();
    }

    it('la vitesse est appliquée à la balise audio sans changer la hauteur', () => {
      render();
      const range = element.querySelector<HTMLInputElement>('.speed-range')!;
      range.value = '75';
      range.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      TestBed.tick();

      const audio = element.querySelector('audio')!;
      expect(audio.playbackRate).toBe(0.75);
      expect(audio.defaultPlaybackRate).toBe(0.75);
      expect(audio.preservesPitch).toBe(true);
      expect(element.querySelector('.speed-value')?.textContent).toContain('75 %');
    });

    it('marque A puis B et revient en A quand la lecture atteint B', () => {
      render();
      audioAt(10);
      click('.btn-mark-a');
      audioAt(20);
      click('.btn-mark-b');

      expect(element.querySelector('.loop-readout')?.textContent).toContain('A 0:10 → B 0:20');
      expect(element.querySelector('.loop-segment')).not.toBeNull();

      const audio = audioAt(20.1);
      audio.dispatchEvent(new Event('timeupdate'));
      expect(audio.currentTime).toBe(10);
    });

    it('« Effacer » retire la boucle : la lecture continue après B', () => {
      render();
      audioAt(10);
      click('.btn-mark-a');
      audioAt(20);
      click('.btn-mark-b');
      click('.btn-clear');

      const audio = audioAt(25);
      audio.dispatchEvent(new Event('timeupdate'));
      expect(audio.currentTime).toBe(25);
      expect(element.querySelector('.loop-segment')).toBeNull();
    });

    it('une nouvelle piste remet la boucle à zéro mais garde la vitesse', () => {
      render();
      fixture.componentInstance.setSpeed(60);
      audioAt(10);
      click('.btn-mark-a');

      fixture.componentRef.setInput('track', { ...track, id: 'track-2' });
      fixture.detectChanges();
      TestBed.tick();

      expect(fixture.componentInstance.loop()).toEqual({ a: null, b: null });
      expect(fixture.componentInstance.speed()).toBe(60);
    });
  });

  describe('forme d’onde', () => {
    afterEach(() => vi.unstubAllGlobals());

    // faux OfflineAudioContext : "décode" en renvoyant des échantillons connus, ou échoue
    function stubDecoder(result: 'ok' | 'fail'): void {
      vi.stubGlobal(
        'OfflineAudioContext',
        class {
          decodeAudioData() {
            return result === 'ok'
              ? Promise.resolve({ getChannelData: () => new Float32Array([0.5, -1, 0.25]) })
              : Promise.reject(new Error('format inconnu'));
          }
        },
      );
    }

    async function settle(): Promise<void> {
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
    }

    it('fichier décodé → forme d’onde à la place de la barre simple', async () => {
      stubDecoder('ok');
      render();
      await settle();

      expect(fixture.componentInstance.peaks()).toEqual([0.5, 1, 0.25]);
      expect(element.querySelector('app-waveform')).not.toBeNull();
      expect(element.querySelector('.loop-bar')).toBeNull();
    });

    it('décodage impossible → on garde la barre simple', async () => {
      stubDecoder('fail');
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      render();
      await settle();

      expect(fixture.componentInstance.peaks()).toBeNull();
      expect(element.querySelector('app-waveform')).toBeNull();
      expect(element.querySelector('.loop-bar')).not.toBeNull();
    });

    it('clic sur la forme d’onde → la lecture se place à cet endroit', () => {
      render();
      fixture.componentInstance.seekTo(42);
      expect(element.querySelector('audio')!.currentTime).toBe(42);
      expect(fixture.componentInstance.currentTime()).toBe(42);
    });
  });
});
