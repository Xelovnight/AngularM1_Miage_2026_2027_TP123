import { Component, computed, effect, input, output, signal, untracked } from '@angular/core';
import { PublicUser } from '../../models/friend.model';
import { Track } from '../../models/track.model';

// Fenêtre de partage : une case à cocher par ami.
// Enregistrer → envoie la liste complète (liste vide = plus de partage)
@Component({
  selector: 'app-share-dialog',
  templateUrl: './share-dialog.component.html',
  styleUrl: './share-dialog.component.css',
})
export class ShareDialogComponent {
  readonly track = input.required<Track>();
  readonly friends = input<PublicUser[]>([]);
  readonly busy = input(false);

  readonly save = output<string[]>();
  readonly cancel = output<void>();

  readonly selected = signal<ReadonlySet<string>>(new Set());

  // bouton Enregistrer actif seulement si la sélection a changé
  readonly changed = computed(() => {
    const current = new Set(this.track().sharedWith ?? []);
    const next = this.selected();
    return current.size !== next.size || [...next].some((id) => !current.has(id));
  });

  constructor() {
    // à l'ouverture : on coche les destinataires actuels
    effect(() => {
      const sharedWith = this.track().sharedWith ?? [];
      untracked(() => this.selected.set(new Set(sharedWith)));
    });
  }

  isSelected(userId: string): boolean {
    return this.selected().has(userId);
  }

  toggle(userId: string): void {
    this.selected.update((current) => {
      const next = new Set(current);
      if (!next.delete(userId)) next.add(userId);
      return next;
    });
  }

  submit(): void {
    if (this.busy() || !this.changed()) return;
    // on ne garde que les amis actuels (un ex-ami ne peut plus recevoir de partage)
    const friendIds = new Set(this.friends().map((f) => f.id));
    this.save.emit([...this.selected()].filter((id) => friendIds.has(id)));
  }
}
