import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse, HttpEventType } from '@angular/common/http';
import {
  BPM_MAX,
  BPM_MIN,
  MUSICAL_KEYS,
  Track,
  TrackMetadata,
  Visibility,
  VISIBILITY_OPTIONS,
} from '../../shared/models/track.model';
import { TrackService } from '../../shared/services/track.service';
import { SnackbarService } from '../../shared/services/snackbar.service';
import { FriendService } from '../../shared/services/friend.service';
import { PublicUser } from '../../shared/models/friend.model';
import { ShareDialogComponent } from '../../shared/components/share-dialog/share-dialog.component';
import { TrackCardComponent } from '../../shared/components/track-card/track-card.component';
import { AudioPlayerComponent } from '../../shared/components/audio-player/audio-player.component';
import { toTrackMetadata } from '../../shared/utils/track-format';

// Erreur HTTP : on n'utilise que le statut et le message du backend
type ApiError = Pick<HttpErrorResponse, 'status'> & { error?: { message?: string } | null };

// Mêmes règles que Multer côté backend : on prévient l'utilisateur avant l'envoi
const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 Mo
const ALLOWED_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a',
]);

// Page "Ma bibliothèque" : upload, liste paginée, modification, partage, suppression
@Component({
  imports: [ReactiveFormsModule, TrackCardComponent, AudioPlayerComponent, ShareDialogComponent],
  templateUrl: './tracks-page.html',
  styleUrl: './tracks-page.css',
})
export class TracksPageComponent {
  private readonly service = inject(TrackService);
  private readonly snackbar = inject(SnackbarService);
  private readonly friendService = inject(FriendService);

  // --- Liste paginée ---
  readonly tracks = signal<Track[]>([]);
  readonly page = signal(1);
  readonly pages = signal(1);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly error = signal('');

  // --- Actions en cours (anti double-clic) ---
  readonly deletingId = signal<string | null>(null);
  readonly editingId = signal<string | null>(null); // carte en mode édition
  readonly savingId = signal<string | null>(null); // modification ou partage en cours
  readonly sharingTrack = signal<Track | null>(null); // fenêtre de partage ouverte

  // Mes amis (pour la fenêtre de partage) + id → nom (pour « Partagée avec »)
  readonly friends = computed(() => this.friendService.overview().friends.map((f) => f.user));
  private readonly friendNames = computed(
    () => new Map(this.friends().map((friend) => [friend.id, friend.name])),
  );

  // --- Upload : un seul état + la progression ---
  readonly uploadState = signal<'idle' | 'uploading' | 'success' | 'error'>('idle');
  readonly uploading = computed(() => this.uploadState() === 'uploading');
  readonly uploadProgress = signal<number | null>(null); // en %
  readonly fileError = signal('');

  readonly currentTrack = signal<Track | null>(null); // piste dans le lecteur

  // --- Formulaire d'upload ---
  readonly title = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  readonly metadata = new FormGroup({
    visibility: new FormControl<Visibility>('private', { nonNullable: true }),
    bpm: new FormControl<number | null>(null, [Validators.min(BPM_MIN), Validators.max(BPM_MAX)]),
    key: new FormControl<string | null>(null),
    genre: new FormControl('', { nonNullable: true }),
    tags: new FormControl('', { nonNullable: true }),
  });
  file?: File;

  readonly visibilityOptions = VISIBILITY_OPTIONS;
  readonly musicalKeys = MUSICAL_KEYS;

  constructor() {
    this.load();
    // noms des amis pour le partage (si ça échoue, la page marche quand même)
    this.friendService.refresh().subscribe({
      error: (err) => console.error('[TracksPage] Amis indisponibles', err),
    });
  }

  // Choix du fichier : on vérifie type et taille tout de suite
  choose(event: Event): void {
    this.fileError.set('');
    const input = event.target as HTMLInputElement;
    const selected = input.files?.[0];
    this.file = undefined;
    if (!selected) return;

    if (!ALLOWED_MIME_TYPES.has(selected.type)) {
      this.fileError.set(
        `Format non supporté (${selected.type || 'type inconnu'}). Formats acceptés : MP3, WAV, OGG, M4A.`,
      );
      input.value = '';
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      this.fileError.set(
        `Fichier trop volumineux (${(selected.size / (1024 * 1024)).toFixed(1)} Mo). Limite : 25 Mo.`,
      );
      input.value = '';
      return;
    }

    this.file = selected;
    // titre vide → nom du fichier sans l'extension
    if (!this.title.value.trim()) this.title.setValue(selected.name.replace(/\.[^/.]+$/, ''));
  }

  // Charge la page courante depuis le backend
  load(): void {
    this.loading.set(true);
    this.error.set('');

    this.service.list(this.page(), 5).subscribe({
      next: (response) => {
        this.tracks.set(response.items);
        this.pages.set(Math.max(1, response.pages));
        this.total.set(response.total);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.error?.message ?? 'Impossible de charger la bibliothèque.');
        this.loading.set(false);
      },
    });
  }

  go(targetPage: number): void {
    if (targetPage < 1 || targetPage > this.pages() || targetPage === this.page()) return;
    this.page.set(targetPage);
    this.load();
  }

  // Upload multipart avec barre de progression.
  // Le service renvoie des événements : UploadProgress (pendant) puis Response (fin).
  upload(fileInput?: HTMLInputElement): void {
    if (!this.file || this.uploading() || this.metadata.invalid) return;

    const metadata: TrackMetadata = {
      ...toTrackMetadata(this.metadata.getRawValue()),
      title: this.title.value.trim() || this.file.name,
    };
    this.uploadState.set('uploading');
    this.uploadProgress.set(0);
    this.setFormEnabled(false);

    this.service.upload(this.file, metadata).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          this.uploadProgress.set(Math.round((100 * event.loaded) / event.total));
        } else if (event.type === HttpEventType.Response) {
          this.uploadProgress.set(100);
          this.uploadState.set('success');
          this.setFormEnabled(true);
          this.snackbar.showSuccess(`Morceau « ${event.body!.title} » importé avec succès !`);

          // formulaire vidé, retour page 1 pour voir le nouveau morceau
          this.title.reset('');
          this.metadata.reset();
          this.file = undefined;
          if (fileInput) fileInput.value = '';
          this.page.set(1);
          this.load();
        }
      },
      error: (err: ApiError) => {
        this.uploadState.set('error');
        this.uploadProgress.set(null);
        this.setFormEnabled(true);
        this.snackbar.showError(err.error?.message ?? "Erreur lors de l'envoi du fichier.");
      },
    });
  }

  play(track: Track): void {
    this.currentTrack.set(track); // le lecteur charge l'audio lui-même
  }

  // PATCH : la piste renvoyée par le backend remplace celle affichée
  updateTrack(track: Track, changes: TrackMetadata): void {
    if (this.savingId()) return;
    this.savingId.set(track.id);

    this.service.update(track.id, changes).subscribe({
      next: (updated) => {
        this.savingId.set(null);
        this.editingId.set(null);
        this.replaceTrack(updated);
        if (this.currentTrack()?.id === updated.id) this.currentTrack.set(updated);

        const onlyVisibility = changes.visibility && Object.keys(changes).length === 1;
        this.snackbar.showSuccess(
          onlyVisibility
            ? `« ${updated.title} » est maintenant ${this.visibilityLabel(updated.visibility)}.`
            : `Morceau « ${updated.title} » mis à jour.`,
        );
      },
      error: (err: ApiError) => {
        this.savingId.set(null);
        if (err.status === 404) this.editingId.set(null);
        this.showError(err, 'Erreur lors de la modification.', "Cette piste n'existe plus ou ne vous appartient pas.");
      },
    });
  }

  // Destinataires du partage avec leur nom (un ex-ami est affiché « Ancien ami »)
  shareTargetsOf(track: Track): PublicUser[] {
    const names = this.friendNames();
    return (track.sharedWith ?? []).map((id) => ({ id, name: names.get(id) ?? 'Ancien ami' }));
  }

  // Fenêtre de partage validée : on envoie la liste complète
  saveShares(userIds: string[]): void {
    const track = this.sharingTrack();
    if (!track) return;
    this.changeShares(track, () => this.service.setShares(track.id, userIds), (updated) => {
      this.sharingTrack.set(null);
      const count = updated.sharedWith?.length ?? 0;
      return count
        ? `« ${updated.title} » est partagée avec ${count} ami${count > 1 ? 's' : ''}.`
        : `« ${updated.title} » n'est plus partagée.`;
    });
  }

  // Bouton ✕ sur un ami : arrête le partage avec lui seulement
  unshare(track: Track, friend: PublicUser): void {
    this.changeShares(
      track,
      () => this.service.unshare(track.id, friend.id),
      (updated) => `« ${updated.title} » n'est plus partagée avec ${friend.name}.`,
    );
  }

  // Code commun aux 2 actions de partage.
  // request est une fonction : la requête n'est créée qu'après le test anti double-clic.
  private changeShares(
    track: Track,
    request: () => ReturnType<TrackService['setShares']>,
    successMessage: (updated: Track) => string,
  ): void {
    if (this.savingId()) return;
    this.savingId.set(track.id);

    request().subscribe({
      next: (updated) => {
        this.savingId.set(null);
        this.replaceTrack(updated);
        this.snackbar.showSuccess(successMessage(updated));
      },
      error: (err: ApiError) => {
        this.savingId.set(null);
        if (err.status === 404) this.sharingTrack.set(null);
        this.showError(err, 'Erreur lors du partage.', "Cette piste ou ce partage n'existe plus.");
      },
    });
  }

  deleteTrack(track: Track): void {
    if (this.deletingId()) return;
    if (!window.confirm(`Voulez-vous vraiment supprimer « ${track.title} » ?`)) return;

    this.deletingId.set(track.id);
    this.service.delete(track.id).subscribe({
      next: () => {
        this.deletingId.set(null);
        this.snackbar.showSuccess(`Morceau « ${track.title} » supprimé avec succès.`);

        if (this.currentTrack()?.id === track.id) this.currentTrack.set(null); // ferme le lecteur
        // dernière piste d'une page > 1 supprimée → page précédente
        if (this.tracks().length === 1 && this.page() > 1) this.page.update((p) => p - 1);
        this.load();
      },
      error: (err: ApiError) => {
        this.deletingId.set(null);
        this.showError(
          err,
          'Erreur lors de la suppression.',
          "Cette piste n'existe plus (déjà supprimée, par exemple dans un autre onglet) ou ne vous appartient pas.",
        );
      },
    });
  }

  // --- Petits utilitaires ---

  // 404 = la piste a changé ailleurs (autre onglet...) → message + liste rechargée.
  // Sinon on affiche le message du backend.
  private showError(err: ApiError, fallback: string, notFoundMessage: string): void {
    if (err.status === 404) {
      this.snackbar.showError(notFoundMessage);
      this.load();
    } else {
      this.snackbar.showError(err.error?.message ?? fallback);
    }
  }

  private replaceTrack(updated: Track): void {
    this.tracks.update((list) => list.map((t) => (t.id === updated.id ? updated : t)));
  }

  private setFormEnabled(enabled: boolean): void {
    if (enabled) {
      this.title.enable();
      this.metadata.enable();
    } else {
      this.title.disable();
      this.metadata.disable();
    }
  }

  private visibilityLabel(visibility: Visibility | undefined): string {
    if (visibility === 'public') return 'publique';
    if (visibility === 'friends') return 'visible par vos amis';
    return 'privée';
  }
}
