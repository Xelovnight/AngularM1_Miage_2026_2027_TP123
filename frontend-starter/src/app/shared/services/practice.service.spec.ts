import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PracticeService } from './practice.service';

describe('PracticeService', () => {
  let service: PracticeService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(PracticeService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('create() envoie la séance en JSON', () => {
    service.create({ trackId: 't1', minutes: 25, speed: 75, shared: true }).subscribe();
    const req = http.expectOne('/api/practice');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ trackId: 't1', minutes: 25, speed: 75, shared: true });
    req.flush({});
  });

  it('list() demande une page, avec le curseur s’il y en a un', () => {
    service.list().subscribe();
    expect(http.expectOne('/api/practice?limit=10').request.method).toBe('GET');

    service.list('2026-11-28T10:00:00.000Z', 5).subscribe();
    http.expectOne('/api/practice?limit=5&before=2026-11-28T10:00:00.000Z').flush({ items: [], nextBefore: null });
  });

  it('stats() envoie le décalage horaire du navigateur', () => {
    service.stats(-60).subscribe();
    http.expectOne('/api/practice/stats?tz=-60').flush({});
  });

  it('remove() supprime une séance', () => {
    service.remove('s1').subscribe();
    const req = http.expectOne('/api/practice/s1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});
