// Règles du journal de pratique = fonctions pures (testées sans base).
// Une séance = "j'ai travaillé N minutes sur telle piste, à tel tempo".
import mongoose from "mongoose";
import { idOf } from "./ids.js";
import { BPM_MAX, BPM_MIN } from "./tracks.js";

export const MINUTES_MIN = 1;
export const MINUTES_MAX = 600; // 10 h : au-delà, c'est sûrement une erreur de saisie
export const SPEED_MIN = 50; // mêmes bornes que le lecteur de travail
export const SPEED_MAX = 100;
export const NOTE_MAX_LENGTH = 300;
export const BACKDATE_MAX_DAYS = 30; // on peut noter une séance oubliée, pas réécrire l'année
export const FUTURE_TOLERANCE_MS = 5 * 60 * 1000; // horloges client/serveur un peu décalées
export const TZ_OFFSET_MAX = 14 * 60; // fuseaux de UTC-14 à UTC+14

const DAY_MS = 24 * 60 * 60 * 1000;

const isIntegerBetween = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;

// Corps JSON de POST /api/practice → { value, errors }
export function parsePracticeInput(body = {}, now = new Date()) {
  const errors = [];
  const value = { bpm: null, speed: null, note: "", shared: false, practicedAt: now };

  // trackId mal formé → traité comme une piste inconnue (404 dans la route)
  if (typeof body.trackId !== "string" || !mongoose.isValidObjectId(body.trackId)) {
    value.trackId = null;
  } else {
    value.trackId = body.trackId;
  }

  if (isIntegerBetween(body.minutes, MINUTES_MIN, MINUTES_MAX)) value.minutes = body.minutes;
  else errors.push(`minutes doit être un entier entre ${MINUTES_MIN} et ${MINUTES_MAX}`);

  if (body.bpm !== undefined && body.bpm !== null) {
    if (isIntegerBetween(body.bpm, BPM_MIN, BPM_MAX)) value.bpm = body.bpm;
    else errors.push(`bpm doit être un entier entre ${BPM_MIN} et ${BPM_MAX}`);
  }

  if (body.speed !== undefined && body.speed !== null) {
    if (isIntegerBetween(body.speed, SPEED_MIN, SPEED_MAX)) value.speed = body.speed;
    else errors.push(`speed doit être un entier entre ${SPEED_MIN} et ${SPEED_MAX}`);
  }

  if (body.note !== undefined && body.note !== null) {
    if (typeof body.note !== "string") errors.push("note doit être un texte");
    else if (body.note.trim().length > NOTE_MAX_LENGTH) errors.push(`note : ${NOTE_MAX_LENGTH} caractères maximum`);
    else value.note = body.note.trim();
  }

  if (body.shared !== undefined) {
    if (typeof body.shared === "boolean") value.shared = body.shared;
    else errors.push("shared doit être true ou false");
  }

  if (body.practicedAt !== undefined && body.practicedAt !== null) {
    const date = typeof body.practicedAt === "string" ? new Date(body.practicedAt) : null;
    if (!date || Number.isNaN(date.getTime())) errors.push("practicedAt doit être une date ISO");
    else if (date.getTime() > now.getTime() + FUTURE_TOLERANCE_MS) errors.push("practicedAt ne peut pas être dans le futur");
    else if (date.getTime() < now.getTime() - BACKDATE_MAX_DAYS * DAY_MS) {
      errors.push(`practicedAt : ${BACKDATE_MAX_DAYS} jours en arrière maximum`);
    } else value.practicedAt = date;
  }

  return { value, errors };
}

// ?tz=-60 : décalage horaire du navigateur, en minutes (Date.getTimezoneOffset()).
// Sert à couper les journées à minuit CHEZ l'utilisateur, pas à minuit UTC.
export function parseTimezoneOffset(raw) {
  if (raw === undefined || raw === "") return { value: 0, error: null };
  const offset = typeof raw === "string" ? Number(raw) : NaN;
  if (isIntegerBetween(offset, -TZ_OFFSET_MAX, TZ_OFFSET_MAX)) return { value: offset, error: null };
  return { value: 0, error: `tz doit être un entier entre ${-TZ_OFFSET_MAX} et ${TZ_OFFSET_MAX}` };
}

// Jour "local" d'une date, ex. "2026-11-30".
// getTimezoneOffset() vaut -60 à Paris en hiver : l'heure locale = UTC - offset.
export function dayKey(date, tzOffset = 0) {
  return new Date(new Date(date).getTime() - tzOffset * 60 * 1000).toISOString().slice(0, 10);
}

// "2026-11-30" + (-1) → "2026-11-29"
export function shiftDay(key, days) {
  return new Date(new Date(`${key}T00:00:00.000Z`).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

// Séries de jours consécutifs avec au moins une séance.
// - current : la série en cours. Elle reste valable si on n'a pas encore joué aujourd'hui
//   mais qu'on a joué hier (la journée n'est pas finie).
// - longest : la meilleure série de tous les temps.
export function computeStreaks(days, today) {
  const set = new Set(days);

  let current = 0;
  let cursor = set.has(today) ? today : shiftDay(today, -1);
  while (set.has(cursor)) {
    current++;
    cursor = shiftDay(cursor, -1);
  }

  let longest = 0;
  for (const day of set) {
    if (set.has(shiftDay(day, -1))) continue; // pas le début d'une série
    let length = 1;
    while (set.has(shiftDay(day, length))) length++;
    longest = Math.max(longest, length);
  }

  return { current, longest };
}

// Statistiques du journal à partir de toutes mes séances ({ minutes, practicedAt })
export function practiceStats(sessions, now = new Date(), tzOffset = 0) {
  const today = dayKey(now, tzOffset);
  const minutesByDay = new Map();
  let totalMinutes = 0;

  for (const session of sessions) {
    const day = dayKey(session.practicedAt, tzOffset);
    minutesByDay.set(day, (minutesByDay.get(day) ?? 0) + session.minutes);
    totalMinutes += session.minutes;
  }

  const { current, longest } = computeStreaks([...minutesByDay.keys()], today);

  // les 7 derniers jours, du plus ancien à aujourd'hui (0 si pas de séance)
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const day = shiftDay(today, -i);
    last7Days.push({ day, minutes: minutesByDay.get(day) ?? 0 });
  }

  return {
    totalMinutes,
    sessionCount: sessions.length,
    currentStreak: current,
    longestStreak: longest,
    practicedToday: minutesByDay.has(today),
    last7Days,
  };
}

// Format envoyé au frontend
export function toPracticeView(session) {
  return {
    id: idOf(session._id),
    trackId: idOf(session.trackId) ?? null,
    trackTitle: session.trackTitle,
    minutes: session.minutes,
    bpm: session.bpm ?? null,
    speed: session.speed ?? null,
    note: session.note ?? "",
    shared: Boolean(session.shared),
    practicedAt: session.practicedAt,
  };
}

// Page pleine → il y a peut-être une suite : curseur = date de la dernière séance lue
export function nextPracticeCursor(items, limit) {
  return items.length === limit ? items[items.length - 1].practicedAt : null;
}
