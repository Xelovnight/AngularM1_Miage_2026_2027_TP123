import { Component, computed, effect, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { PublicUser } from '../../models/friend.model';
import {
  BPM_MAX,
  BPM_MIN,
  MUSICAL_KEYS,
  Track,
  TrackMetadata,
  Visibility,
  VISIBILITY_OPTIONS,
} from '../../models/track.model';
import {
  formatDate,
  formatFormat,
  formatSize,
  toTrackMetadata,
  visibilityOption,
} from '../../utils/track-format';
import { genreColor } from '../../utils/genre-color';

// Carte d'une piste, réutilisée sur toutes les pages.
// Composant "présentation" : pas d'appel API. Il reçoit des input() et émet des output(),
// la page parente décide quoi faire. Boutons de modification seulement si owned.
@Component({
  selector: 'app-track-card',
  host: { '[class.wide]': 'editing()' }, // en édition, la pédale prend toute la largeur de la grille
  imports: [ReactiveFormsModule],
  templateUrl: './track-card.component.html',
  styleUrl: './track-card.component.css',
})
export class TrackCardComponent {
  readonly track = input.required<Track>();
  readonly playing = input(false);
  readonly owned = input(false);
  readonly showOwner = input(false);
  readonly editing = input(false);
  readonly busy = input(false);
  readonly deleting = input(false);
  readonly clickableTags = input(false); // Explorer : clic sur un tag = recherche
  readonly shareTargets = input<PublicUser[]>([]); // amis avec qui la piste est partagée

  readonly play = output<Track>();
  readonly remove = output<Track>();
  readonly editStart = output<Track>();
  readonly editCancel = output<void>();
  readonly save = output<TrackMetadata>();
  readonly tagClick = output<string>();
  readonly share = output<Track>();
  readonly unshare = output<PublicUser>();

  // couleur du boîtier selon le genre + visibilité (privé par défaut) pour la LED
  readonly pedalColor = computed(() => genreColor(this.track().genre));
  readonly visibility = computed(() => this.track().visibility ?? 'private');

  readonly visibilityOptions = VISIBILITY_OPTIONS;
  readonly musicalKeys = MUSICAL_KEYS;
  readonly formatSize = formatSize;
  readonly formatDate = formatDate;
  readonly formatFormat = formatFormat;
  readonly visibilityOption = visibilityOption;

  readonly form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    bpm: new FormControl<number | null>(null, [
      Validators.min(BPM_MIN),
      Validators.max(BPM_MAX),
    ]),
    key: new FormControl<string | null>(null),
    genre: new FormControl('', { nonNullable: true }),
    tags: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    // mode édition ouvert → formulaire rempli avec les valeurs actuelles
    effect(() => {
      if (!this.editing()) return;
      const track = this.track();
      this.form.reset({
        title: track.title,
        bpm: track.bpm ?? null,
        key: track.key ?? null,
        genre: track.genre ?? '',
        tags: (track.tags ?? []).join(', '),
      });
    });
  }

  // le select de visibilité enregistre directement
  changeVisibility(event: Event): void {
    const visibility = (event.target as HTMLSelectElement).value as Visibility;
    if (visibility !== this.track().visibility) this.save.emit({ visibility });
  }

  submit(): void {
    if (this.form.invalid || this.busy()) return;
    this.save.emit(toTrackMetadata(this.form.getRawValue()));
  }
}
