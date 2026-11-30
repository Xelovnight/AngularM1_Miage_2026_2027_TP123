import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { PracticeSession, PracticeStats } from '../../shared/models/practice.model';
import { PracticeService } from '../../shared/services/practice.service';
import { SnackbarService } from '../../shared/services/snackbar.service';
import {
  barPercents,
  formatMinutes,
  sessionDetails,
  streakLabel,
  weekdayLabel,
} from '../../shared/utils/practice-format';

export const JOURNAL_PAGE_SIZE = 10;

// Page Journal : mes statistiques de pratique et la liste de mes séances
@Component({
  imports: [RouterLink],
  templateUrl: './journal-page.html',
  styleUrl: './journal-page.css',
})
export class JournalPageComponent {
  private readonly service = inject(PracticeService);
  private readonly snackbar = inject(SnackbarService);

  readonly stats = signal<PracticeStats | null>(null);
  readonly sessions = signal<PracticeSession[]>([]);
  readonly nextBefore = signal<string | null>(null);
  readonly loading = signal(false);
  readonly loadingMore = signal(false);
  readonly error = signal('');
  readonly deletingId = signal<string | null>(null);

  readonly formatMinutes = formatMinutes;
  readonly streakLabel = streakLabel;
  readonly details = sessionDetails;

  // graphique des 7 derniers jours : libellé, minutes, hauteur de barre en %
  readonly week = computed(() => {
    const days = this.stats()?.last7Days ?? [];
    const heights = barPercents(days.map((d) => d.minutes));
    return days.map((d, i) => ({ ...d, label: weekdayLabel(d.day), height: heights[i] }));
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.loadStats();
    this.service.list(null, JOURNAL_PAGE_SIZE).subscribe({
      next: (page) => {
        this.sessions.set(page.items);
        this.nextBefore.set(page.nextBefore);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(err.error?.message ?? 'Impossible de charger votre journal.');
        this.loading.set(false);
      },
    });
  }

  loadMore(): void {
    const before = this.nextBefore();
    if (!before || this.loadingMore()) return;
    this.loadingMore.set(true);
    this.service.list(before, JOURNAL_PAGE_SIZE).subscribe({
      next: (page) => {
        const known = new Set(this.sessions().map((s) => s.id));
        this.sessions.update((list) => [...list, ...page.items.filter((s) => !known.has(s.id))]);
        this.nextBefore.set(page.nextBefore);
        this.loadingMore.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(err.error?.message ?? 'Impossible de charger la suite du journal.');
        this.loadingMore.set(false);
      },
    });
  }

  remove(session: PracticeSession): void {
    if (this.deletingId()) return; // une suppression à la fois (double clic)
    this.deletingId.set(session.id);
    this.service.remove(session.id).subscribe({
      next: () => {
        this.sessions.update((list) => list.filter((s) => s.id !== session.id));
        this.deletingId.set(null);
        this.snackbar.showSuccess('Séance supprimée');
        this.loadStats(); // totaux et séries recalculés
      },
      error: (err: HttpErrorResponse) => {
        this.deletingId.set(null);
        this.snackbar.showError(err.error?.message ?? 'Impossible de supprimer la séance.');
      },
    });
  }

  // "lundi 30 novembre · 14:10"
  when(session: PracticeSession): string {
    const date = new Date(session.practicedAt);
    const day = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    const time = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return `${day} · ${time}`;
  }

  private loadStats(): void {
    this.service.stats().subscribe({
      next: (stats) => this.stats.set(stats),
      error: (err) => console.error('[JournalPage] Statistiques indisponibles', err),
    });
  }
}
