import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { PracticeSession } from "../src/models/PracticeSession.js";
import {
  computeStreaks,
  dayKey,
  nextPracticeCursor,
  parsePracticeInput,
  parseTimezoneOffset,
  practiceStats,
  shiftDay,
  toPracticeView,
} from "../src/rules/practice.js";

// Tests des règles du journal de pratique, sans base de données.

const TRACK = String(new mongoose.Types.ObjectId());
const NOW = new Date("2026-11-30T15:00:00.000Z");

test("parsePracticeInput : séance minimale, valeurs par défaut", () => {
  const { value, errors } = parsePracticeInput({ trackId: TRACK, minutes: 25 }, NOW);
  assert.deepEqual(errors, []);
  assert.deepEqual(value, {
    trackId: TRACK,
    minutes: 25,
    bpm: null,
    speed: null,
    note: "",
    shared: false, // privé par défaut : on choisit de partager
    practicedAt: NOW,
  });
});

test("parsePracticeInput : séance complète, note nettoyée", () => {
  const { value, errors } = parsePracticeInput(
    { trackId: TRACK, minutes: 40, bpm: 69, speed: 75, note: "  solo mesures 9-12  ", shared: true, practicedAt: "2026-11-29T20:00:00.000Z" },
    NOW,
  );
  assert.deepEqual(errors, []);
  assert.equal(value.note, "solo mesures 9-12");
  assert.equal(value.shared, true);
  assert.equal(value.practicedAt.toISOString(), "2026-11-29T20:00:00.000Z");
});

test("parsePracticeInput : valeurs invalides refusées une par une", () => {
  const cases = [
    { minutes: 0 },
    { minutes: 601 },
    { minutes: 12.5 },
    { minutes: "30" }, // JSON : le nombre doit être un nombre
    { minutes: 30, bpm: 10 },
    { minutes: 30, speed: 120 },
    { minutes: 30, note: "x".repeat(301) },
    { minutes: 30, note: 42 },
    { minutes: 30, shared: "oui" },
    { minutes: 30, practicedAt: "pas une date" },
    { minutes: 30, practicedAt: "2026-12-01T00:00:00.000Z" }, // futur
    { minutes: 30, practicedAt: "2026-10-01T00:00:00.000Z" }, // plus de 30 jours
  ];
  for (const body of cases) {
    assert.equal(parsePracticeInput({ trackId: TRACK, ...body }, NOW).errors.length, 1, JSON.stringify(body));
  }
});

test("parsePracticeInput : trackId mal formé → null (la route répond 404)", () => {
  for (const trackId of [undefined, "abc", 42, { $ne: null }]) {
    assert.equal(parsePracticeInput({ trackId, minutes: 10 }, NOW).value.trackId, null);
  }
});

test("parseTimezoneOffset : décalage du navigateur en minutes", () => {
  assert.deepEqual(parseTimezoneOffset(undefined), { value: 0, error: null });
  assert.deepEqual(parseTimezoneOffset("-60"), { value: -60, error: null });
  for (const raw of ["abc", "1000", "30.5", ["60"]]) {
    assert.notEqual(parseTimezoneOffset(raw).error, null, String(raw));
  }
});

test("dayKey : la journée se coupe à minuit chez l'utilisateur", () => {
  const lateEvening = "2026-11-29T23:30:00.000Z"; // 23h30 UTC = 0h30 à Paris (UTC+1)
  assert.equal(dayKey(lateEvening, 0), "2026-11-29");
  assert.equal(dayKey(lateEvening, -60), "2026-11-30");
  assert.equal(shiftDay("2026-12-01", -1), "2026-11-30");
  assert.equal(shiftDay("2026-12-31", 1), "2027-01-01");
});

test("computeStreaks : série en cours et meilleure série", () => {
  const days = ["2026-11-20", "2026-11-21", "2026-11-22", "2026-11-28", "2026-11-29", "2026-11-30"];
  assert.deepEqual(computeStreaks(days, "2026-11-30"), { current: 3, longest: 3 });
  // pas encore joué aujourd'hui : la série d'hier compte toujours
  assert.deepEqual(computeStreaks(days.slice(0, 5), "2026-11-30"), { current: 2, longest: 3 });
  // un jour sauté : la série est cassée
  assert.deepEqual(computeStreaks(days.slice(0, 5), "2026-12-01"), { current: 0, longest: 3 });
  assert.deepEqual(computeStreaks([], "2026-11-30"), { current: 0, longest: 0 });
});

test("practiceStats : totaux, série, 7 derniers jours en heure locale", () => {
  const sessions = [
    { minutes: 20, practicedAt: new Date("2026-11-30T09:00:00.000Z") },
    { minutes: 15, practicedAt: new Date("2026-11-30T18:00:00.000Z") },
    { minutes: 30, practicedAt: new Date("2026-11-28T23:30:00.000Z") }, // le 29 à Paris
    { minutes: 10, practicedAt: new Date("2026-11-10T10:00:00.000Z") },
  ];
  const stats = practiceStats(sessions, NOW, -60);

  assert.equal(stats.totalMinutes, 75);
  assert.equal(stats.sessionCount, 4);
  assert.equal(stats.currentStreak, 2); // 29 et 30 novembre
  assert.equal(stats.longestStreak, 2);
  assert.equal(stats.practicedToday, true);
  assert.deepEqual(stats.last7Days.map((d) => d.day), [
    "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30",
  ]);
  assert.deepEqual(stats.last7Days.map((d) => d.minutes), [0, 0, 0, 0, 0, 30, 35]);
});

test("toPracticeView et curseur", () => {
  const session = {
    _id: new mongoose.Types.ObjectId(),
    userId: new mongoose.Types.ObjectId(),
    trackId: new mongoose.Types.ObjectId(TRACK),
    trackTitle: "Blues en La",
    minutes: 25,
    practicedAt: NOW,
  };
  const view = toPracticeView(session);
  assert.equal(view.trackId, TRACK);
  assert.equal(view.note, "");
  assert.equal(view.shared, false);
  assert.equal("userId" in view, false); // inutile au client : ce sont toujours mes séances

  assert.equal(nextPracticeCursor([session, session], 2), NOW);
  assert.equal(nextPracticeCursor([session], 2), null);
});

test("schéma PracticeSession : 2e barrière après la validation de la route", () => {
  const error = new PracticeSession({ minutes: 0, speed: 20 }).validateSync();
  for (const field of ["userId", "trackId", "trackTitle", "practicedAt", "minutes", "speed"]) {
    assert.ok(error.errors[field], field);
  }
});
