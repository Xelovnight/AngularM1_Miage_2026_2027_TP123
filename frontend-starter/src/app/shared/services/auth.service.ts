import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { AuthResponse } from '../models/auth-response.model';
import { User } from '../models/user.model';

// Connexion / inscription / profil. Le JWT est gardé dans le localStorage.
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly currentUser = signal<User | null>(null);
  readonly token = signal<string | null>(localStorage.getItem('gpc_token'));

  constructor() {
    // Page rechargée avec un token → on recharge le profil (token expiré → déconnexion).
    // queueMicrotask : on attend la fin du constructeur. Sinon la requête passe par
    // l'intercepteur, qui demande AuthService... pas encore créé → erreur NG0200
    // (dépendance circulaire) → déconnexion à chaque rechargement de page.
    if (this.token()) queueMicrotask(() => this.restoreSession());
  }

  restoreSession(): void {
    this.profile().subscribe({ error: () => this.logout() });
  }

  login(email: string, password: string) {
    return this.http
      .post<AuthResponse>('/api/auth/login', { email, password })
      .pipe(tap((response) => this.storeAuthentication(response)));
  }

  register(name: string, email: string, password: string) {
    return this.http
      .post<AuthResponse>('/api/auth/register', { name, email, password })
      .pipe(tap((response) => this.storeAuthentication(response)));
  }

  profile() {
    return this.http
      .get<User>('/api/users/me')
      .pipe(tap((user) => this.currentUser.set(user)));
  }

  update(name: string) {
    return this.http
      .put<User>('/api/users/me', { name })
      .pipe(tap((user) => this.currentUser.set(user)));
  }

  logout(): void {
    localStorage.removeItem('gpc_token');
    this.token.set(null);
    this.currentUser.set(null);
    void this.router.navigateByUrl('/login');
  }

  // après login/register : on garde le token + le profil
  private storeAuthentication(response: AuthResponse): void {
    localStorage.setItem('gpc_token', response.token);
    this.token.set(response.token);
    this.currentUser.set(response.user);
  }
}
