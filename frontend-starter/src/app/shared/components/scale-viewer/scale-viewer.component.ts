import { Component, computed, effect, input, signal } from '@angular/core';
import { FRET_COUNT, fretboardNotes, noteName, parseKey, scaleNotes, scalesFor } from '../../utils/scales';

// Dessin du manche (unités du viewBox SVG, l'image se redimensionne toute seule)
const NUT_X = 40; // sillet
const FRET_WIDTH = 50;
const FIRST_STRING_Y = 22;
const STRING_GAP = 24;
const INLAYS = [3, 5, 7, 9]; // repères simples (la case 12 a un double repère)

// Gammes conseillées pour la tonalité de la piste, dessinées sur un manche en SVG
@Component({
  selector: 'app-scale-viewer',
  templateUrl: './scale-viewer.component.html',
  styleUrl: './scale-viewer.component.css',
})
export class ScaleViewerComponent {
  readonly musicalKey = input<string | null | undefined>(null);

  readonly scales = computed(() => scalesFor(this.musicalKey()));
  readonly selectedId = signal('');
  readonly showDegrees = signal(false); // étiquettes : nom de note ou degré (R, b3, 5...)

  readonly parsedKey = computed(() => parseKey(this.musicalKey()));
  readonly rootName = computed(() => {
    const key = this.parsedKey();
    return key ? noteName(key.root, key.sharps) : '';
  });
  // si l'id choisi n'existe pas (tonalité changée), on prend la 1re gamme
  readonly selected = computed(() => this.scales().find((s) => s.id === this.selectedId()) ?? this.scales()[0]);
  readonly notes = computed(() => {
    const key = this.parsedKey();
    return key && this.selected() ? scaleNotes(key, this.selected()) : [];
  });
  readonly fretNotes = computed(() => {
    const key = this.parsedKey();
    return key && this.selected() ? fretboardNotes(key, this.selected()) : [];
  });

  // ---- géométrie du manche, calculée une seule fois ----
  readonly width = NUT_X + FRET_COUNT * FRET_WIDTH + 20;
  readonly height = FIRST_STRING_Y + 5 * STRING_GAP + 34;
  readonly nutX = NUT_X;
  readonly boardEnd = NUT_X + FRET_COUNT * FRET_WIDTH;
  readonly stringYs = [0, 1, 2, 3, 4, 5].map((s) => this.stringY(s));
  readonly fretXs = Array.from({ length: FRET_COUNT }, (_, i) => NUT_X + (i + 1) * FRET_WIDTH);
  readonly inlayXs = INLAYS.map((fret) => this.noteX(fret));
  readonly octaveX = this.noteX(12);
  readonly middleY = (this.stringY(0) + this.stringY(5)) / 2;
  readonly fretLabels = [...INLAYS, 12].map((fret) => ({ fret, x: this.noteX(fret) }));

  constructor() {
    // nouvelle piste → on repart sur la 1re gamme conseillée
    effect(() => {
      this.musicalKey();
      this.selectedId.set('');
    });
  }

  select(id: string): void {
    this.selectedId.set(id);
  }

  // corde aiguë (1re) en haut, comme sur une tablature
  stringY(string: number): number {
    return FIRST_STRING_Y + (5 - string) * STRING_GAP;
  }

  // corde à vide : devant le sillet ; sinon au milieu de la case
  noteX(fret: number): number {
    return fret === 0 ? NUT_X / 2 : NUT_X + (fret - 0.5) * FRET_WIDTH;
  }
}
