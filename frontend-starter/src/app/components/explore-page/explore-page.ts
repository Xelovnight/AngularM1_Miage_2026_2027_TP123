import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { debounceTime, Subscription } from 'rxjs';
import {
  BPM_MAX,
  BPM_MIN,
  MUSICAL_KEYS,
  SEARCH_SCOPE_OPTIONS,
  SearchScope,
  Track,
  TrackSearchCriteria,
} from '../../shared/models/track.model';
import { TrackService } from '../../shared/services/track.service';
import { AuthService } from '../../shared/services/auth.service';
import { TrackCardComponent } from '../../shared/components/track-card/track-card.component';
import { AudioPlayerComponent } from '../../shared/components/audio-player/audio-player.component';
import {
  hasSearchCriteria,
  sameSearchCriteria,
  toSearchCriteria,
} from '../../shared/utils/track-format';

// Attente après la dernière frappe avant de chercher
export const SEARCH_DEBOUNCE_MS = 300;

// Validateur de groupe : BPM min ne doit pas dépasser BPM max
// (un champ vide = pas de limite, donc pas d'erreur)
function bpmRangeValidator(group: AbstractControl): ValidationErrors | null {
  const min = group.get('bpmMin')?.value;
  const max = group.get('bpmMax')?.value;
  if (min == null || max == null || min === '' || max === '') return null;
  return Number(min) > Number(max) ? { bpmRange: true } : null;
}

// Page Explorer
// - sans critère → pistes publiques récentes ("récemment ajoutés")
// - avec critères → recherche dans tout ce que je peux écouter
@Component({
  imports: [ReactiveFormsModule, TrackCardComponent, AudioPlayerComponent],
  templateUrl: './explore-page.html',
  styleUrl: './explore-page.css',
})
export class ExplorePageComponent {
  private readonly service = inject(TrackService);
  readonly auth = inject(AuthService);

  readonly tracks = signal<Track[]>([]);
  readonly page = signal(1);
  readonly pages = signal(1);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly currentTrack = signal<Track | null>(null);

  // critères vraiment appliqués (≠ formulaire en cours de saisie)
  readonly criteria = signal<TrackSearchCriteria>({});
  readonly searching = computed(() => hasSearchCriteria(this.criteria()));
  readonly showFilters = signal(false);

  readonly searchForm = new FormGroup(
    {
      q: new FormControl('', { nonNullable: true }),
      scope: new FormControl<SearchScope>('all', { nonNullable: true }),
      genre: new FormControl('', { nonNullable: true }),
      key: new FormControl<string | null>(null),
      bpmMin: new FormControl<number | null>(null, [
        Validators.min(BPM_MIN),
        Validators.max(BPM_MAX),
      ]),
      bpmMax: new FormControl<number | null>(null, [
        Validators.min(BPM_MIN),
        Validators.max(BPM_MAX),
      ]),
    },
    { validators: bpmRangeValidator },
  );

  readonly scopeOptions = SEARCH_SCOPE_OPTIONS;
  readonly musicalKeys = MUSICAL_KEYS;

  // requête en cours : annulée si une nouvelle part avant sa réponse
  private request?: Subscription;

  constructor() {
    // recherche pendant la frappe : on attend une pause (debounce)
    this.searchForm.valueChanges
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), takeUntilDestroyed())
      .subscribe(() => this.applySearch());

    this.load();
  }

  load(): void {
    this.request?.unsubscribe();
    this.loading.set(true);
    this.error.set('');

    const criteria = this.criteria();
    const source = hasSearchCriteria(criteria)
      ? this.service.search(criteria, this.page(), 10)
      : this.service.listPublic(this.page(), 10);

    this.request = source.subscribe({
      next: (response) => {
        this.tracks.set(response.items);
        this.pages.set(Math.max(1, response.pages));
        this.total.set(response.total);
        this.loading.set(false);
      },
      error: (err: { error?: { message?: string } | null }) => {
        this.error.set(err.error?.message ?? 'Impossible de charger les pistes.');
        this.loading.set(false);
      },
    });
  }

  // formulaire invalide ou critères identiques → rien ; sinon page 1 + rechargement
  applySearch(): void {
    if (this.searchForm.invalid) return;
    const next = toSearchCriteria(this.searchForm.getRawValue());
    if (sameSearchCriteria(next, this.criteria())) return;

    this.criteria.set(next);
    this.page.set(1);
    this.load();
  }

  // clic sur un tag → on cherche ce tag
  searchTag(tag: string): void {
    this.searchForm.patchValue({ q: tag });
    this.applySearch();
  }

  resetSearch(): void {
    this.searchForm.reset();
    this.applySearch();
  }

  go(targetPage: number): void {
    if (targetPage < 1 || targetPage > this.pages() || targetPage === this.page()) return;
    this.page.set(targetPage);
    this.load();
  }

  play(track: Track): void {
    this.currentTrack.set(track);
  }

  // ma piste ? (badge « vous »)
  isMine(track: Track): boolean {
    const me = this.auth.currentUser();
    return !!me && track.ownerId === me.id;
  }
}
