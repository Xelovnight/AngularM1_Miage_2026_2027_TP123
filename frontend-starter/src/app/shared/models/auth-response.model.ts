import { User } from './user.model';

// Réponse de /login et /register : le JWT + mon profil
export interface AuthResponse {
  token: string;
  user: User;
}
