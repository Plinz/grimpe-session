import type { Exercise } from '../../types/training';
import type { FavoriteExercise, FavoriteSession, FavoritesState, SessionExercise } from '../../types/session';
import { getExerciseMinTime, getSessionDuration } from '../session/sessionRules';

export const FAVORITE_EXERCISES_STORAGE_KEY = 'climb-app:favorite-exercises:v1';
export const FAVORITE_SESSIONS_STORAGE_KEY = 'climb-app:favorite-sessions:v1';
export const LEGACY_FAVORITES_STORAGE_KEY = 'grimpe-session:favorites:v1';
export const FAVORITES_STORAGE_KEY = FAVORITE_SESSIONS_STORAGE_KEY;
export const FAVORITES_CHANGED_EVENT = 'grimpe-session:favorites-changed';

const DEFAULT_FAVORITES: FavoritesState = {
  schemaVersion: 1,
  sessions: [],
  exercises: [],
};

interface StoredFavoriteSessions {
  schemaVersion: 1;
  sessions: FavoriteSession[];
}

interface StoredFavoriteExercises {
  schemaVersion: 1;
  exercises: FavoriteExercise[];
}

type LegacyFavoritesState = Partial<FavoritesState> & { version?: unknown };

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function createId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  return `${prefix}-${randomPart}`;
}

function cloneDefaults(): FavoritesState {
  return {
    schemaVersion: 1,
    sessions: [],
    exercises: [],
  };
}

function readJson(key: string): unknown | null {
  const rawValue = window.localStorage.getItem(key);

  if (!rawValue) {
    return null;
  }

  try {
    return JSON.parse(rawValue) as unknown;
  } catch {
    return null;
  }
}

function hasSchemaVersion(value: unknown): value is { schemaVersion?: unknown; version?: unknown } {
  return typeof value === 'object' && value !== null;
}

function isVersionOne(value: unknown): value is { schemaVersion?: unknown; version?: unknown } {
  return hasSchemaVersion(value) && (value.schemaVersion === 1 || value.version === 1);
}

function normalizeFavorites(value: LegacyFavoritesState | null): FavoritesState {
  if (!value || !isVersionOne(value)) {
    return cloneDefaults();
  }

  return {
    schemaVersion: 1,
    sessions: Array.isArray(value.sessions) ? value.sessions : [],
    exercises: Array.isArray(value.exercises) ? value.exercises : [],
  };
}

function normalizeStoredSessions(value: unknown): FavoriteSession[] {
  if (!isVersionOne(value) || !('sessions' in value)) {
    return [];
  }

  return Array.isArray(value.sessions) ? value.sessions : [];
}

function normalizeStoredExercises(value: unknown): FavoriteExercise[] {
  if (!isVersionOne(value) || !('exercises' in value)) {
    return [];
  }

  return Array.isArray(value.exercises) ? value.exercises : [];
}

function persistFavorites(favorites: FavoritesState, notify: boolean): void {
  window.localStorage.setItem(
    FAVORITE_SESSIONS_STORAGE_KEY,
    JSON.stringify({ schemaVersion: 1, sessions: favorites.sessions } satisfies StoredFavoriteSessions),
  );
  window.localStorage.setItem(
    FAVORITE_EXERCISES_STORAGE_KEY,
    JSON.stringify({ schemaVersion: 1, exercises: favorites.exercises } satisfies StoredFavoriteExercises),
  );
  window.localStorage.removeItem(LEGACY_FAVORITES_STORAGE_KEY);

  if (notify) {
    window.dispatchEvent(new Event(FAVORITES_CHANGED_EVENT));
  }
}

export function readFavorites(): FavoritesState {
  if (!canUseStorage()) {
    return cloneDefaults();
  }

  const storedSessions = readJson(FAVORITE_SESSIONS_STORAGE_KEY);
  const storedExercises = readJson(FAVORITE_EXERCISES_STORAGE_KEY);

  if (storedSessions || storedExercises) {
    return {
      schemaVersion: 1,
      sessions: normalizeStoredSessions(storedSessions),
      exercises: normalizeStoredExercises(storedExercises),
    };
  }

  const legacyFavorites = normalizeFavorites(readJson(LEGACY_FAVORITES_STORAGE_KEY) as LegacyFavoritesState | null);

  if (legacyFavorites.sessions.length > 0 || legacyFavorites.exercises.length > 0) {
    persistFavorites(legacyFavorites, false);
  }

  return legacyFavorites;
}

export function writeFavorites(favorites: FavoritesState): void {
  if (!canUseStorage()) {
    return;
  }

  persistFavorites(favorites, true);
}

export function getSessionSignature(exercises: SessionExercise[]): string {
  return exercises
    .map((sessionExercise) => `${sessionExercise.exercise.id}:${sessionExercise.selectedTime.duration}`)
    .sort()
    .join('|');
}

function getFavoriteSessionSignature(session: FavoriteSession): string {
  return session.exercises
    .map((sessionExercise) => `${sessionExercise.exerciseId}:${sessionExercise.selectedTime.duration}`)
    .sort()
    .join('|');
}

export function findFavoriteSession(favorites: FavoritesState, exercises: SessionExercise[]): FavoriteSession | undefined {
  const nextSignature = getSessionSignature(exercises);

  return favorites.sessions.find((session) => getFavoriteSessionSignature(session) === nextSignature);
}

function createFavoriteSession(exercises: SessionExercise[]): FavoriteSession {
  const createdAt = new Date().toISOString();
  const totalDuration = getSessionDuration(exercises);

  return {
    id: createId('session'),
    createdAt,
    name: `Séance du ${new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(createdAt))}`,
    totalDuration,
    exercises: exercises.map((sessionExercise) => ({
      exerciseId: sessionExercise.exercise.id,
      exerciseName: sessionExercise.exercise.name,
      category: sessionExercise.exercise.category,
      subCategory: sessionExercise.exercise.subCategory,
      detailCategory: sessionExercise.exercise.detailCategory,
      level: sessionExercise.exercise.level,
      subStructures: sessionExercise.exercise.subStructures,
      selectedTime: sessionExercise.selectedTime,
    })),
  };
}

function createFavoriteExercise(exercise: Exercise): FavoriteExercise {
  return {
    id: createId('exercise'),
    createdAt: new Date().toISOString(),
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    category: exercise.category,
    subCategory: exercise.subCategory,
    detailCategory: exercise.detailCategory,
    level: exercise.level,
    subStructures: exercise.subStructures,
    minDuration: getExerciseMinTime(exercise)?.duration ?? null,
  };
}

export function addSessionToFavorites(
  favorites: FavoritesState,
  exercises: SessionExercise[],
): { favorites: FavoritesState; status: 'added' | 'exists'; session: FavoriteSession } {
  const nextSession = createFavoriteSession(exercises);
  const existingSession = findFavoriteSession(favorites, exercises);

  if (existingSession) {
    return { favorites, status: 'exists', session: existingSession };
  }

  return {
    favorites: {
      ...favorites,
      sessions: [nextSession, ...favorites.sessions],
    },
    status: 'added',
    session: nextSession,
  };
}

export function addExerciseToFavorites(
  favorites: FavoritesState,
  exercise: Exercise,
): { favorites: FavoritesState; status: 'added' | 'exists'; exercise: FavoriteExercise } {
  const existingExercise = favorites.exercises.find((favoriteExercise) => favoriteExercise.exerciseId === exercise.id);

  if (existingExercise) {
    return { favorites, status: 'exists', exercise: existingExercise };
  }

  const nextExercise = createFavoriteExercise(exercise);

  return {
    favorites: {
      ...favorites,
      exercises: [nextExercise, ...favorites.exercises],
    },
    status: 'added',
    exercise: nextExercise,
  };
}

export function removeSessionFromFavorites(favorites: FavoritesState, favoriteSessionId: string): FavoritesState {
  return {
    ...favorites,
    sessions: favorites.sessions.filter((session) => session.id !== favoriteSessionId),
  };
}

export function removeExerciseFromFavorites(favorites: FavoritesState, exerciseId: string): FavoritesState {
  return {
    ...favorites,
    exercises: favorites.exercises.filter((exercise) => exercise.exerciseId !== exerciseId),
  };
}

export function clearFavorites(): FavoritesState {
  writeFavorites(DEFAULT_FAVORITES);
  return cloneDefaults();
}
