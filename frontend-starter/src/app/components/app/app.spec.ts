import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { AppComponent, COLLAPSED_KEY, GUEST_LINKS, MEMBER_LINKS } from './app';
import { AuthService } from '../../shared/services/auth.service';
import { FriendService } from '../../shared/services/friend.service';

@Component({ template: '' })
class EmptyPage {}

describe('AppComponent (menu latéral)', () => {
  let token: ReturnType<typeof signal<string | null>>;
  let incomingCount: ReturnType<typeof signal<number>>;
  let logout: ReturnType<typeof vi.fn>;

  function create() {
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([
          { path: 'tracks', component: EmptyPage },
          { path: 'explore', component: EmptyPage },
        ]),
        { provide: AuthService, useValue: { token, currentUser: signal({ name: 'Demo' }), logout } },
        {
          provide: FriendService,
          useValue: { incomingCount, refresh: vi.fn().mockReturnValue(of(undefined)), clear: vi.fn() },
        },
      ],
    });
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }

  const navLabels = (el: HTMLElement) =>
    [...el.querySelectorAll('nav a .label')].map((label) => label.textContent?.trim());

  // faux localStorage en mémoire (même principe que les autres specs)
  let store: Record<string, string> = {};
  const fakeStorage = {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = String(value);
    },
  };

  beforeEach(() => {
    store = {};
    vi.stubGlobal('localStorage', fakeStorage);
    token = signal<string | null>('jwt');
    incomingCount = signal(0);
    logout = vi.fn();
  });

  it('affiche les pages membres une fois connecté, sinon connexion / inscription', () => {
    const { el, fixture } = create();
    expect(navLabels(el)).toEqual(MEMBER_LINKS.map((link) => link.label));

    token.set(null);
    fixture.detectChanges();
    expect(navLabels(el)).toEqual(GUEST_LINKS.map((link) => link.label));
  });

  it('affiche le nombre d’invitations reçues sur le lien Amis', () => {
    incomingCount.set(2);
    const { el } = create();
    expect(el.querySelector('nav .badge')?.textContent?.trim()).toBe('2');
  });

  it('le bouton ☰ ouvre le tiroir, Échap le ferme', () => {
    const { el, fixture, component } = create();
    (el.querySelector('.topbar button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(component.menuOpen()).toBe(true);
    expect(el.querySelector('.backdrop')).not.toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(component.menuOpen()).toBe(false);
  });

  it('un clic sur le fond assombri ferme le tiroir', () => {
    const { el, fixture, component } = create();
    component.toggleMenu();
    fixture.detectChanges();
    (el.querySelector('.backdrop') as HTMLElement).click();
    expect(component.menuOpen()).toBe(false);
  });

  it('changer de page ferme le tiroir', async () => {
    const { component } = create();
    component.toggleMenu();
    await TestBed.inject(Router).navigateByUrl('/explore');
    expect(component.menuOpen()).toBe(false);
  });

  it('le repli du menu est mémorisé et relu au démarrage', () => {
    const { component } = create();
    expect(component.collapsed()).toBe(false);

    component.toggleCollapsed();
    expect(component.collapsed()).toBe(true);
    expect(localStorage.getItem(COLLAPSED_KEY)).toBe('true');

    TestBed.resetTestingModule();
    expect(create().component.collapsed()).toBe(true);
  });

  it('déconnexion : ferme le menu et appelle le service', () => {
    const { component } = create();
    component.toggleMenu();
    component.logout();
    expect(component.menuOpen()).toBe(false);
    expect(logout).toHaveBeenCalled();
  });
});
