import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { Track } from '../../models/track.model';
import { TrackService } from '../../services/track.service';
import { formatFormat } from '../../utils/track-format';
import { MetronomeComponent } from '../metronome/metronome.component';
import { ScaleViewerComponent } from '../scale-viewer/scale-viewer.component';
import { WaveformComponent } from '../waveform/waveform.component';
import { PracticeLoggerComponent } from '../practice-logger/practice-logger.component';
import { computePeaks } from '../../utils/waveform';
import {
  formatTime,
  isLoopActive,
  Loop,
  loopJumpTarget,
  NO_LOOP,
  percentOf,
  setLoopPoint,
  SPEED_MAX,
  SPEED_MIN,
  SPEED_STEP,
} from '../../utils/practice-loop';

// Lecteur audio utilisé par toutes les pages.
// <audio src="/api/..."> n'enverrait pas le JWT, donc :
// HttpClient (avec JWT) → Blob → URL.createObjectURL → <audio>
@Component({
  selector: 'app-audio-player',
  imports: [MetronomeComponent, ScaleViewerComponent, WaveformComponent, PracticeLoggerComponent],
  templateUrl: './audio-player.component.html',
  styleUrl: './audio-player.component.css',
})
export class AudioPlayerComponent {
  private readonly service = inject(TrackService);

  readonly track = input.required<Track>();

  readonly loading = signal(false);
  readonly error = signal('');
  readonly url = signal('');

  readonly formatFormat = formatFormat;
  readonly formatTime = formatTime;
  readonly speedMin = SPEED_MIN;
  readonly speedMax = SPEED_MAX;
  readonly speedStep = SPEED_STEP;

  // balise <audio> (présente seulement quand l'URL est prête)
  private readonly audio = viewChild<ElementRef<HTMLAudioElement>>('audio');

  // ---- Lecteur de travail ----
  readonly speed = signal(100); // en %
  readonly loop = signal<Loop>(NO_LOOP);
  readonly currentTime = signal(0);
  readonly duration = signal(Number.NaN);
  // forme d'onde (null = pas encore décodée, ou impossible → barre simple à la place)
  readonly peaks = signal<number[] | null>(null);
  private decodeId = 0; // ignore le résultat d'un décodage dont la piste a changé entre-temps

  readonly loopActive = computed(() => isLoopActive(this.loop()));
  // positions en % pour la barre A-B
  readonly playheadPercent = computed(() => percentOf(this.currentTime(), this.duration()));
  readonly aPercent = computed(() => percentOf(this.loop().a, this.duration()));
  readonly bPercent = computed(() => percentOf(this.loop().b, this.duration()));

  constructor() {
    effect((onCleanup) => {
      const track = this.track();
      // nouvelle piste → nouveau chargement (untracked : seul track() est suivi)
      const subscription = untracked(() => this.load(track));
      onCleanup(() => subscription.unsubscribe());
    });

    // vitesse → appliquée à la balise audio (et réappliquée si la balise est recréée)
    effect(() => {
      const element = this.audio()?.nativeElement;
      if (element) this.applySpeed(element, this.speed());
    });

    // composant détruit → on libère l'URL du Blob (sinon fuite mémoire)
    inject(DestroyRef).onDestroy(() => {
      this.decodeId++;
      this.revoke();
    });
  }

  // erreur de la balise <audio> elle-même (fichier corrompu...)
  onAudioError(): void {
    this.error.set(
      'Le navigateur ne parvient pas à décoder ce fichier audio (fichier corrompu ou format non pris en charge).',
    );
  }

  // ---- Événements de la balise <audio> ----

  onLoadedMetadata(element: HTMLAudioElement): void {
    this.duration.set(element.duration);
    // le navigateur remet playbackRate à 1 au chargement d'une source
    this.applySpeed(element, this.speed());
  }

  onTimeUpdate(element: HTMLAudioElement): void {
    const jump = loopJumpTarget(this.loop(), element.currentTime);
    if (jump != null) element.currentTime = jump;
    this.currentTime.set(element.currentTime);
  }

  // ---- Commandes ----

  setSpeed(value: number | string): void {
    const speed = Math.min(SPEED_MAX, Math.max(SPEED_MIN, Number(value)));
    if (Number.isFinite(speed)) this.speed.set(speed);
  }

  // Marquer A / B à la position actuelle de lecture
  mark(point: 'a' | 'b'): void {
    const element = this.audio()?.nativeElement;
    if (!element) return;
    this.loop.update((loop) => setLoopPoint(loop, point, element.currentTime, element.duration));
  }

  clearLoop(): void {
    this.loop.set(NO_LOOP);
  }

  // clic sur la forme d'onde
  seekTo(time: number): void {
    const element = this.audio()?.nativeElement;
    if (!element) return;
    element.currentTime = time;
    this.currentTime.set(time);
  }

  // Forme d'onde : on décode le Blob déjà téléchargé (aucune requête en plus).
  // Échec (format que Web Audio ne lit pas, pas de Web Audio) → la barre simple reste.
  private async decodeWaveform(blob: Blob): Promise<void> {
    const id = ++this.decodeId;
    if (typeof OfflineAudioContext === 'undefined') return;
    try {
      // OfflineAudioContext : décode sans jouer de son ni demander l'autorisation audio
      const context = new OfflineAudioContext(1, 1, 44100);
      const buffer = await context.decodeAudioData(await blob.arrayBuffer());
      if (id === this.decodeId) this.peaks.set(computePeaks(buffer.getChannelData(0)));
    } catch (error) {
      console.warn('[lecteur] forme d’onde indisponible', error);
    }
  }

  private applySpeed(element: HTMLAudioElement, speed: number): void {
    element.playbackRate = speed / 100;
    element.defaultPlaybackRate = speed / 100;
    element.preservesPitch = true; // ralentir sans faire descendre la note
  }

  private load(track: Track): Subscription {
    this.error.set('');
    // nouvelle piste → la boucle de l'ancienne n'a plus de sens (la vitesse, elle, est gardée)
    this.loop.set(NO_LOOP);
    this.currentTime.set(0);
    this.duration.set(Number.NaN);
    this.peaks.set(null);
    this.decodeId++;
    this.loading.set(true);

    return this.service.audio(track.id).subscribe({
      next: (blob) => {
        this.revoke();
        this.url.set(URL.createObjectURL(blob));
        void this.decodeWaveform(blob);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.revoke();
        this.loading.set(false);
        void this.describeError(err).then((message) => this.error.set(message));
      },
    });
  }

  private revoke(): void {
    const current = this.url();
    if (current) {
      URL.revokeObjectURL(current);
      this.url.set('');
    }
  }

  // En mode blob, l'erreur JSON du backend arrive aussi en Blob : on la lit pour avoir le message.
  // Sinon message selon le statut HTTP.
  private async describeError(err: HttpErrorResponse): Promise<string> {
    if (err.error instanceof Blob) {
      try {
        const body = JSON.parse(await err.error.text()) as { message?: string };
        if (body.message && err.status !== 404) return body.message;
      } catch {
        // pas du JSON → message par défaut
      }
    }
    switch (err.status) {
      case 0:
        return 'Serveur injoignable : vérifiez que le backend est lancé.';
      case 401:
        return 'Session expirée : reconnectez-vous pour écouter ce morceau.';
      case 404:
        return "Ce morceau n'existe plus ou n'est plus accessible.";
      default:
        return 'Impossible de lire ce morceau.';
    }
  }
}
