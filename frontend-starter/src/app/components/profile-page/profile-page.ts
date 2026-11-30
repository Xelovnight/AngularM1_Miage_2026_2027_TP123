import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../shared/services/auth.service';

@Component({
  imports: [ReactiveFormsModule],
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.css',
})
export class ProfilePageComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly message = signal('');
  readonly error = signal('');

  readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  ngOnInit(): void {
    // affichage immédiat si le profil est déjà en mémoire, puis mise à jour depuis l'API
    const current = this.auth.currentUser();
    if (current) {
      this.form.setValue({ name: current.name });
    }
    this.load();
  }

  load(): void {
    this.message.set('');
    this.error.set('');
    this.auth.profile().subscribe({
      next: (user) => this.form.setValue({ name: user.name }),
      error: (error: { error?: { message?: string } }) => {
        this.error.set(error.error?.message ?? 'Impossible de charger le profil');
      },
    });
  }

  save(): void {
    if (this.form.invalid) return;

    this.message.set('');
    this.error.set('');
    const newName = this.form.getRawValue().name.trim();

    this.auth.update(newName).subscribe({
      next: () => this.message.set('Nom mis à jour avec succès !'),
      error: (error: { error?: { message?: string } }) => {
        this.error.set(error.error?.message ?? 'Erreur lors de la mise à jour du profil');
      },
    });
  }
}
