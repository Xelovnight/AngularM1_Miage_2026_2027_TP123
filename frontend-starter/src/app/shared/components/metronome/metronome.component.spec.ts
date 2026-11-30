import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MetronomeComponent } from './metronome.component';

// jsdom n'a pas Web Audio : faux AudioContext dont on règle l'horloge à la main,
// et qui note chaque "bip" programmé (heure + fréquence)
class FakeAudioContext {
  static last: FakeAudioContext;
  currentTime = 0;
  destination = {};
  clicks: { time: number; frequency: number }[] = [];
  closed = false;

  constructor() {
    FakeAudioContext.last = this;
  }
  resume() {
    return Promise.resolve();
  }
  close() {
    this.closed = true;
    return Promise.resolve();
  }
  createGain() {
    return { gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: (node: unknown) => node };
  }
  createOscillator() {
    const oscillator = {
      frequency: { value: 0 },
      connect: (node: unknown) => node,
      start: (time: number) => this.clicks.push({ time, frequency: oscillator.frequency.value }),
      stop: vi.fn(),
    };
    return oscillator;
  }
}

describe('MetronomeComponent', () => {
  let fixture: ComponentFixture<MetronomeComponent>;
  let element: HTMLElement;

  function render(trackBpm: number | null, speed = 100): void {
    fixture = TestBed.createComponent(MetronomeComponent);
    element = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('trackBpm', trackBpm);
    fixture.componentRef.setInput('speed', speed);
    fixture.detectChanges();
  }

  // async : le démarrage attend resume() du contexte audio
  async function toggle(): Promise<void> {
    element.querySelector<HTMLButtonElement>('.btn-metro-toggle')!.click();
    await Promise.resolve();
    await Promise.resolve();
    fixture.detectChanges();
  }

  // l'horloge audio avance, puis le prochain "tick" de programmation passe
  function advanceTo(seconds: number): void {
    FakeAudioContext.last.currentTime = seconds;
    vi.advanceTimersByTime(25);
    fixture.detectChanges();
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('AudioContext', FakeAudioContext);
  });

  afterEach(() => {
    fixture?.destroy();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('part du BPM de la piste et suit la vitesse de lecture', () => {
    render(92, 75);
    expect(element.querySelector<HTMLInputElement>('.bpm-input')!.value).toBe('92');
    expect(element.querySelector('.played-bpm')?.textContent).toContain('69 BPM à 75 %');
  });

  it('piste sans BPM → 90 par défaut, et rien n’est affiché à 100 %', () => {
    render(null);
    expect(element.querySelector<HTMLInputElement>('.bpm-input')!.value).toBe('90');
    expect(element.querySelector('.played-bpm')).toBeNull();
  });

  it('programme un clic par temps, le temps 1 plus aigu', async () => {
    render(120); // 120 BPM → un clic toutes les 0,5 s
    await toggle();
    advanceTo(0.5);
    advanceTo(1.0);

    const clicks = FakeAudioContext.last.clicks;
    expect(clicks.map((c) => c.time)).toEqual([0.05, 0.55, 1.05]);
    expect(clicks.map((c) => c.frequency)).toEqual([1500, 1000, 1000]);
  });

  it('à 50 % de vitesse, les clics sont deux fois plus espacés', async () => {
    render(120, 50);
    await toggle();
    advanceTo(0.5);
    advanceTo(1.0);

    expect(FakeAudioContext.last.clicks.map((c) => c.time)).toEqual([0.05, 1.05]);
  });

  it('allume la LED du temps joué, avec le texte à côté', async () => {
    render(120);
    await toggle();
    advanceTo(0.04);
    expect(element.querySelector('.beat-led.on')).toBeNull(); // pas encore entendu
    advanceTo(0.06); // l'horloge audio a passé le 1er clic (0,05 s)

    const leds = element.querySelectorAll('.beat-led');
    expect(leds[0].classList).toContain('on');
    expect(leds[1].classList).not.toContain('on');
    expect(element.querySelector('.beat-label')?.textContent).toContain('Temps 1/4');
    expect(element.querySelector('.btn-metro-toggle')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('« Arrêter » coupe les clics et éteint les LED', async () => {
    render(120);
    await toggle();
    advanceTo(0.06);
    await toggle();
    const count = FakeAudioContext.last.clicks.length;
    advanceTo(3);

    expect(FakeAudioContext.last.clicks.length).toBe(count);
    expect(element.querySelector('.beat-led.on')).toBeNull();
    expect(element.querySelector('.beat-label')?.textContent).toContain('À l’arrêt');
  });

  it('les boutons −/+ et la saisie restent dans les bornes de l’API', () => {
    render(300);
    element.querySelector<HTMLButtonElement>('.btn-bpm-up')!.click();
    expect(fixture.componentInstance.bpm()).toBe(300);
    element.querySelector<HTMLButtonElement>('.btn-bpm-down')!.click();
    expect(fixture.componentInstance.bpm()).toBe(299);

    const input = element.querySelector<HTMLInputElement>('.bpm-input')!;
    input.value = '5';
    input.dispatchEvent(new Event('change'));
    expect(fixture.componentInstance.bpm()).toBe(20);
  });

  it('« Arrêter » pendant le démarrage : aucun clic n’est programmé', async () => {
    render(120);
    element.querySelector<HTMLButtonElement>('.btn-metro-toggle')!.click(); // démarrer
    element.querySelector<HTMLButtonElement>('.btn-metro-toggle')!.click(); // arrêter aussitôt
    await Promise.resolve();
    await Promise.resolve();
    advanceTo(1);

    expect(FakeAudioContext.last.clicks).toEqual([]);
  });

  it('le composant détruit ferme le contexte audio', async () => {
    render(120);
    await toggle();
    fixture.destroy();
    expect(FakeAudioContext.last.closed).toBe(true);
  });
});
