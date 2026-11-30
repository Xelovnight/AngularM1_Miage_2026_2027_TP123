import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WaveformComponent } from './waveform.component';
import { Loop } from '../../utils/practice-loop';

describe('WaveformComponent', () => {
  let fixture: ComponentFixture<WaveformComponent>;
  let canvas: HTMLCanvasElement;
  let fillRect: ReturnType<typeof vi.fn>;
  let seeks: number[];
  let loops: Loop[];

  // jsdom ne dessine pas : faux contexte 2D qui note les rectangles dessinés
  beforeEach(() => {
    fillRect = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      clearRect: vi.fn(),
      fillRect,
      fillStyle: '',
      globalAlpha: 1,
    } as unknown as CanvasRenderingContext2D);
    // jsdom ne calcule pas la mise en page : on donne au canvas une taille affichée
    vi.spyOn(HTMLCanvasElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
    vi.spyOn(HTMLCanvasElement.prototype, 'clientHeight', 'get').mockReturnValue(64);
  });

  afterEach(() => vi.restoreAllMocks());

  function render(loop: Loop = { a: null, b: null }): void {
    fixture = TestBed.createComponent(WaveformComponent);
    fixture.componentRef.setInput('peaks', [0.2, 1, 0.5, 0.1]);
    fixture.componentRef.setInput('duration', 60);
    fixture.componentRef.setInput('currentTime', 15);
    fixture.componentRef.setInput('loop', loop);
    seeks = [];
    loops = [];
    fixture.componentInstance.seek.subscribe((time) => seeks.push(time));
    fixture.componentInstance.loopChange.subscribe((value) => loops.push(value));
    fixture.detectChanges();
    TestBed.tick();

    canvas = (fixture.nativeElement as HTMLElement).querySelector('canvas')!;
    // le canvas fait 300 px de large, à partir du bord gauche de l'écran
    canvas.getBoundingClientRect = () => ({ left: 0, width: 300 }) as DOMRect;
  }

  // jsdom n'a pas toujours PointerEvent : un MouseEvent du même nom suffit
  function pointer(type: string, clientX: number): void {
    canvas.dispatchEvent(new MouseEvent(type, { clientX, bubbles: true }));
  }

  it('dessine une barre par pic, plus la tête de lecture', () => {
    render();
    // 4 barres + tête de lecture (aucun repère A/B)
    expect(fillRect).toHaveBeenCalledTimes(5);
  });

  it('dessine aussi la zone de boucle et les repères A et B', () => {
    render({ a: 10, b: 20 });
    // zone + 4 barres + A + B + tête de lecture
    expect(fillRect).toHaveBeenCalledTimes(8);
  });

  it('clic → demande d’aller à cet endroit', () => {
    render();
    pointer('pointerdown', 150);
    pointer('pointerup', 151);
    expect(seeks).toHaveLength(1);
    expect(seeks[0]).toBeCloseTo(30.2);
    expect(loops).toEqual([]);
  });

  it('glisser → nouvelle boucle A-B', () => {
    render();
    pointer('pointerdown', 50);
    pointer('pointermove', 80);
    pointer('pointerup', 100);
    expect(loops).toEqual([{ a: 10, b: 20 }]);
    expect(seeks).toEqual([]);
  });

  it('geste annulé (appel, notification…) → rien ne se passe', () => {
    render();
    pointer('pointerdown', 50);
    pointer('pointercancel', 100);
    pointer('pointerup', 100);
    expect(loops).toEqual([]);
    expect(seeks).toEqual([]);
  });
});
