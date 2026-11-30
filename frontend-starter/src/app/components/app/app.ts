import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../shared/services/auth.service';
import { FriendService } from '../../shared/services/friend.service';
import { SnackbarComponent } from '../../shared/components/snackbar/snackbar.component';

// Icônes = un seul tracé SVG (trait, pas de remplissage), pas besoin de librairie
const ICONS = {
  library: 'M9 18V5l12-2v13M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  explore: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  shared: 'M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13',
  friends: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M21 21v-2a4 4 0 0 0-3-3.9',
  activity: 'M3 12h4l3-9 4 18 3-9h4',
  journal: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5M9 7h7M9 11h5',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
  login: 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3',
  register: 'M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M8.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM20 8v6M23 11h-6',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
};

export interface NavLink {
  path: string;
  label: string;
  icon: string;
  badge?: boolean; // affiche le nombre d'invitations reçues
}

// Pages accessibles une fois connecté (dans l'ordre du menu)
export const MEMBER_LINKS: NavLink[] = [
  { path: '/tracks', label: 'Ma bibliothèque', icon: ICONS.library },
  { path: '/explore', label: 'Explorer', icon: ICONS.explore },
  { path: '/shared', label: 'Partagés avec moi', icon: ICONS.shared },
  { path: '/friends', label: 'Amis', icon: ICONS.friends, badge: true },
  { path: '/activity', label: 'Activité', icon: ICONS.activity },
  { path: '/journal', label: 'Journal', icon: ICONS.journal },
];

export const GUEST_LINKS: NavLink[] = [
  { path: '/login', label: 'Connexion', icon: ICONS.login },
  { path: '/register', label: 'Inscription', icon: ICONS.register },
];

// Choix "menu replié" mémorisé dans le navigateur
export const COLLAPSED_KEY = 'gpc_menu_collapsed';

// Coquille de l'application : menu latéral + page courante.
// - ordinateur : menu fixe à gauche, repliable en « icônes seules »
// - mobile : menu caché, ouvert en tiroir par le bouton ☰
@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, SnackbarComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '(document:keydown.escape)': 'closeMenu()' }, // Échap ferme le tiroir
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly friends = inject(FriendService);
  private readonly router = inject(Router);

  readonly memberLinks = MEMBER_LINKS;
  readonly guestLinks = GUEST_LINKS;
  readonly icons = ICONS;

  readonly menuOpen = signal(false); // tiroir mobile
  readonly collapsed = signal(readCollapsed()); // menu replié sur ordinateur

  constructor() {
    // connecté → on charge les amitiés (badge d'invitations) ; déconnecté → on les oublie
    effect(() => {
      if (!this.auth.token()) {
        this.friends.clear();
        return;
      }
      this.friends.refresh().subscribe({
        error: (err) => console.error('[App] Chargement des invitations impossible', err),
      });
    });

    // on change de page → le tiroir se ferme
    const navigation = this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => this.closeMenu());
    inject(DestroyRef).onDestroy(() => navigation.unsubscribe());
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  toggleCollapsed(): void {
    this.collapsed.update((value) => !value);
    try {
      localStorage.setItem(COLLAPSED_KEY, String(this.collapsed()));
    } catch {
      // stockage indisponible (navigation privée...) : le choix ne sera juste pas mémorisé
    }
  }

  logout(): void {
    this.closeMenu();
    this.auth.logout();
  }
}

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === 'true';
  } catch {
    return false;
  }
}
