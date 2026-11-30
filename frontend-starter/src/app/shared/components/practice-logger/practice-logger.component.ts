import { Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Track } from '../../models/track.model';
import { PRACTICE_MINUTES_MAX, PRACTICE_MINUTES_MIN, PRACTICE_NOTE_MAX_LENGTH } from '../../models/practice.model';
import { PracticeService } from '../../services/practice.service';
import { SnackbarService } from '../../services/snackbar.service';
import { effectiveBpm } from '../../utils/metronome';
import { elapsedMinutes, formatMinutes } from '../../utils/practice-format';

const REFRESH_MS = 30_000; // la durée proposée suit le temps passé, toutes les 30 s

// « Noter la séance » dans le lecteur de travail.
// Durée proposée = temps passé sur la piste ; tempo et vitesse viennent du lecteur.
@Component({
  selector: 'app-practice-logger',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './practice-logger.component.html',
  styleUrl: './practice-logger.component.css',
})
export class PracticeLoggerComponent {
  private readonly service = inject(PracticeService);
  private readonly snackbar = inject(SnackbarService);

  readonly track = input.required<Track>();
  readonly speed = input(100);

  readonly minutesMin = PRACTICE_MINUTES_MIN;
  readonly minutesMax = PRACTICE_MINUTES_MAX;
  readonly noteMax = PRACTICE_NOTE_MAX_LENGTH;

  readonly form = new FormGroup({
    minutes: new FormControl(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(PRACTICE_MINUTES_MIN), Validators.max(PRACTICE_MINUTES_MAX)],
    }),
    note: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(PRACTICE_NOTE_MAX_LENGTH)] }),
    shared: new FormControl(false, { nonNullable: true }),
  });

  readonly saving = signal(false);
  private startedAt = Date.now();

  constructor() {
    // nouvelle piste → le chronomètre repart
    effect(() => {
      this.track();
      this.restart();
    });

    // tant que l'utilisateur n'a pas modifié la durée, elle suit le temps passé
    const timer = setInterval(() => this.refreshMinutes(), REFRESH_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  save(): void {
    if (this.form.invalid || this.saving()) return;
    const track = this.track();
    const { minutes, note, shared } = this.form.getRawValue();
    this.saving.set(true);

    this.service
      .create({
        trackId: track.id,
        minutes,
        note,
        shared,
        speed: this.speed(),
        // tempo réellement joué : BPM de la piste × vitesse du lecteur
        bpm: track.bpm ? effectiveBpm(track.bpm, this.speed()) : null,
      })
      .subscribe({
        next: (session) => {
          this.saving.set(false);
          this.snackbar.showSuccess(`Séance notée : ${formatMinutes(session.minutes)} sur « ${session.trackTitle} »`);
          this.restart();
        },
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          this.snackbar.showError(err.error?.message ?? 'Impossible de noter la séance.');
        },
      });
  }

  private restart(): void {
    this.startedAt = Date.now();
    this.form.reset({ minutes: 1, note: '', shared: this.form.controls.shared.value });
  }

  private refreshMinutes(): void {
    const control = this.form.controls.minutes;
    if (control.pristine) control.setValue(elapsedMinutes(this.startedAt));
  }
}
