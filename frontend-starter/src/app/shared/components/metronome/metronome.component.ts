import { Component, computed, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { BPM_MAX, BPM_MIN } from '../../models/track.model';
import {
  BEATS_PER_BAR,
  clampBpm,
  effectiveBpm,
  nextBeat,
  secondsPerBeat,
  startingBpm,
} from '../../utils/metronome';

// Toutes les 25 ms on programme les clics des 100 prochaines ms.
// Le son est calé sur l'horloge Web Audio (précise), pas sur setInterval (qui dérive) :
// setInterval sert seulement à "remplir le carnet de rendez-vous" un peu à l'avance.
const TICK_MS = 25;
const LOOKAHEAD_S = 0.1;

// Métronome du lecteur de travail : BPM de la piste × vitesse, 4 LED (temps 1 accentué)
@Component({
  selector: 'app-metronome',
  templateUrl: './metronome.component.html',
  styleUrl: './metronome.component.css',
})
export class MetronomeComponent {
  readonly trackBpm = input<number | null | undefined>(null);
  readonly speed = input(100); // vitesse de lecture en %

  readonly bpmMin = BPM_MIN;
  readonly bpmMax = BPM_MAX;
  readonly leds = Array.from({ length: BEATS_PER_BAR }, (_, i) => i);

  readonly bpm = signal(startingBpm(null)); // tempo du morceau (modifiable)
  readonly running = signal(false);
  readonly beat = signal(-1); // LED allumée, -1 = aucune

  // tempo réellement joué : suit le ralentissement du morceau
  readonly playedBpm = computed(() => effectiveBpm(this.bpm(), this.speed()));

  private context: AudioContext | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextClickTime = 0;
  private nextBeatIndex = 0;
  // temps programmés mais pas encore entendus : la LED s'allume quand l'horloge audio les atteint
  private pendingBeats: { beat: number; time: number }[] = [];

  constructor() {
    // nouvelle piste → on repart de son BPM
    effect(() => this.bpm.set(startingBpm(this.trackBpm())));

    inject(DestroyRef).onDestroy(() => {
      this.stop();
      void this.context?.close();
    });
  }

  toggle(): void {
    if (this.running()) this.stop();
    else void this.start();
  }

  setBpm(value: number | string): void {
    if (value === '') return;
    const bpm = Number(value);
    if (Number.isFinite(bpm)) this.bpm.set(clampBpm(bpm));
  }

  nudge(delta: number): void {
    this.setBpm(this.bpm() + delta);
  }

  private async start(): Promise<void> {
    // AudioContext créé au premier clic : les navigateurs bloquent le son sans geste de l'utilisateur
    this.context ??= new AudioContext();
    this.running.set(true);
    // on attend que l'horloge audio tourne vraiment, sinon la 1re LED s'allume en avance sur le son
    await this.context.resume();
    if (!this.running() || this.timer) return; // arrêté (ou relancé) pendant l'attente

    this.nextClickTime = this.context.currentTime + 0.05;
    this.nextBeatIndex = 0;
    this.schedule();
    this.timer = setInterval(() => this.schedule(), TICK_MS);
  }

  private stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.pendingBeats = [];
    this.running.set(false);
    this.beat.set(-1);
  }

  // à chaque tick : allumer la LED du temps qu'on entend, puis programmer les clics à venir
  private schedule(): void {
    const context = this.context!;
    while (this.pendingBeats.length && this.pendingBeats[0].time <= context.currentTime) {
      this.beat.set(this.pendingBeats.shift()!.beat);
    }

    while (this.nextClickTime < context.currentTime + LOOKAHEAD_S) {
      this.click(context, this.nextClickTime, this.nextBeatIndex === 0);
      this.pendingBeats.push({ beat: this.nextBeatIndex, time: this.nextClickTime });
      // relu à chaque clic : un changement de BPM ou de vitesse s'applique tout de suite
      this.nextClickTime += secondsPerBeat(this.playedBpm());
      this.nextBeatIndex = nextBeat(this.nextBeatIndex);
    }
  }

  // un "bip" très court : aigu sur le temps 1, plus grave sur les autres
  private click(context: AudioContext, time: number, accent: boolean): void {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = accent ? 1500 : 1000;
    gain.gain.setValueAtTime(accent ? 0.5 : 0.3, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(time);
    oscillator.stop(time + 0.06);
  }
}
