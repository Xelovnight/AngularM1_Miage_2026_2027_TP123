import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

// Intercepteur = passe sur TOUTES les requêtes HttpClient.
// 1. ajoute "Authorization: Bearer <token>" si on est connecté
// 2. réponse 401 (token expiré/invalide) → déconnexion (sauf sur /login : mauvais mot de passe)
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const token = auth.token();

  const authRequest = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(authRequest).pipe(
    catchError((error: unknown) => {
      const expired = error instanceof HttpErrorResponse && error.status === 401;
      if (expired && !request.url.includes('/api/auth/login')) {
        auth.logout(); // logout() renvoie aussi vers /login
      }
      return throwError(() => error);
    }),
  );
};
