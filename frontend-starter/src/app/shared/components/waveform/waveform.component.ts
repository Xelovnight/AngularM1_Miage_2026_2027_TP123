import {
  afterNextRender,
  afterRenderEffect,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { isLoopActive, Loop } from '../../utils/practice-loop';
import { pointerAction } from '../../utils/waveform';

// Forme d'onde cliquable : clic = aller à cet endroit, glisser = créer une boucle A-B.
// Dessinée dans un <canvas> (240 barres + boucle + tête de lecture).
@Component({
  selector: 'app-waveform',
  templateUrl: './waveform.component.html',
  styleUrl: './waveform.component.css',
})
export class WaveformComponent {
  readonly peaks = input.required<number[]>();
  readonly duration = input.required<number>();
  readonly currentTime = input(0);
  readonly loop = input.required<Loop>();

  readonly seek = output<number>();
  readonly loopChange = output<Loop>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  // largeur affichée (suivie pour redessiner si le panneau change de taille)
  private readonly width = signal(0);
  // boucle en cours de tracé (pendant le glisser), dessinée en aperçu
  private readonly preview = signal<Loop | null>(null);
  private dragStartX: number | null = null;

  constructor() {
    // redessine dès qu'une entrée change (après le rendu : le canvas existe)
    afterRenderEffect(() => this.draw());

    // panneau redimensionné (menu replié, rotation du téléphone...) → on redessine
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return; // absent des tests (jsdom)
      const observer = new ResizeObserver(([entry]) => this.width.set(entry.contentRect.width));
      observer.observe(this.canvas().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  // ---- Souris / doigt (pointer events = les deux à la fois) ----

  onPointerDown(event: PointerEvent): void {
    this.dragStartX = this.xOf(event);
    // on continue à suivre le geste même si le pointeur sort du canvas
    this.canvas().nativeElement.setPointerCapture?.(event.pointerId);
  }

  onPointerMove(event: PointerEvent): void {
    if (this.dragStartX == null) return;
    const action = pointerAction(this.dragStartX, this.xOf(event), this.canvasWidth(), this.duration());
    this.preview.set(action.kind === 'loop' ? action.loop : null);
  }

  onPointerUp(event: PointerEvent): void {
    if (this.dragStartX == null) return;
    const action = pointerAction(this.dragStartX, this.xOf(event), this.canvasWidth(), this.duration());
    this.dragStartX = null;
    this.preview.set(null);
    if (action.kind === 'seek') this.seek.emit(action.time);
    else this.loopChange.emit(action.loop);
  }

  onPointerCancel(): void {
    this.dragStartX = null;
    this.preview.set(null);
  }

  private xOf(event: PointerEvent): number {
    return event.clientX - this.canvas().nativeElement.getBoundingClientRect().left;
  }

  private canvasWidth(): number {
    return this.canvas().nativeElement.getBoundingClientRect().width;
  }

  // ---- Dessin ----

  private draw(): void {
    const canvas = this.canvas().nativeElement;
    const peaks = this.peaks();
    const duration = this.duration();
    const time = this.currentTime();
    const loop = this.preview() ?? this.loop();
    const cssWidth = this.width() || canvas.clientWidth;

    // taille réelle en pixels de l'écran (écrans "retina" : 2 pixels par pixel CSS)
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(cssWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio) || 64;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context || width === 0) return;

    // couleurs du thème (variables CSS)
    const style = getComputedStyle(this.host);
    const accent = style.getPropertyValue('--accent').trim() || '#f2b134';
    const muted = style.getPropertyValue('--surface-3').trim() || '#34343e';
    const text = style.getPropertyValue('--text').trim() || '#ece9e1';

    const xOfTime = (t: number) => (Number.isFinite(duration) && duration > 0 ? (t / duration) * width : 0);
    context.clearRect(0, 0, width, height);

    // zone de la boucle en fond
    if (isLoopActive(loop)) {
      context.globalAlpha = 0.18;
      context.fillStyle = accent;
      context.fillRect(xOfTime(loop.a!), 0, xOfTime(loop.b!) - xOfTime(loop.a!), height);
      context.globalAlpha = 1;
    }

    // barres : ambre pour la partie déjà jouée, gris pour la suite
    const step = width / peaks.length;
    const playedX = xOfTime(time);
    peaks.forEach((peak, i) => {
      const barHeight = Math.max(2 * ratio, peak * (height - 4 * ratio));
      const x = i * step;
      context.fillStyle = x < playedX ? accent : muted;
      context.fillRect(x, (height - barHeight) / 2, Math.max(1, step * 0.7), barHeight);
    });

    // repères A et B
    context.fillStyle = accent;
    for (const point of [loop.a, loop.b]) {
      if (point != null) context.fillRect(xOfTime(point) - ratio, 0, 2 * ratio, height);
    }

    // tête de lecture
    context.fillStyle = text;
    context.fillRect(playedX - ratio, 0, 2 * ratio, height);
  }
}
