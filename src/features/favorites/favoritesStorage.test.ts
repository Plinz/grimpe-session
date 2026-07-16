import { afterEach, describe, expect, it, vi } from 'vitest';

import type { FavoriteExercise, FavoriteSession, FavoritesState } from '../../types/session';
import {
  FAVORITE_EXERCISES_STORAGE_KEY,
  FAVORITE_SESSIONS_STORAGE_KEY,
  LEGACY_FAVORITES_STORAGE_KEY,
  readFavorites,
  writeFavorites,
} from './favoritesStorage';

function installStorage(initialValues: Record<string, unknown> = {}) {
  const store = new Map(Object.entries(initialValues).map(([key, value]) => [key, JSON.stringify(value)]));
  const localStorage = {
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => store.set(key, value)),
    removeItem: vi.fn((key: string) => store.delete(key)),
  };

  vi.stubGlobal('window', {
    localStorage,
    dispatchEvent: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });

  return { store, localStorage };
}

const favoriteSession: FavoriteSession = {
  id: 'session-1',
  createdAt: '2026-06-26T10:00:00.000Z',
  name: 'Session test',
  totalDuration: 600,
  exercises: [],
};

const favoriteExercise: FavoriteExercise = {
  id: 'exercise-1',
  createdAt: '2026-06-26T10:00:00.000Z',
  exerciseId: 'catalog-1',
  exerciseName: 'Suspension',
  category: 'Physique',
  subCategory: 'Force',
  detailCategory: 'Force des doigts',
  level: 'Débutant',
  subStructures: ['Poutre'],
  minDuration: 600,
};

describe('favoritesStorage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('stocke les seances et exercices favoris dans les cles versionnees du plan', () => {
    const { store } = installStorage();
    const favorites: FavoritesState = {
      schemaVersion: 1,
      sessions: [favoriteSession],
      exercises: [favoriteExercise],
    };

    writeFavorites(favorites);

    expect(JSON.parse(store.get(FAVORITE_SESSIONS_STORAGE_KEY) ?? '{}')).toEqual({
      schemaVersion: 1,
      sessions: [favoriteSession],
    });
    expect(JSON.parse(store.get(FAVORITE_EXERCISES_STORAGE_KEY) ?? '{}')).toEqual({
      schemaVersion: 1,
      exercises: [favoriteExercise],
    });
    expect(readFavorites()).toEqual(favorites);
  });

  it('migre les anciens favoris combines sans les perdre', () => {
    const { store } = installStorage({
      [LEGACY_FAVORITES_STORAGE_KEY]: {
        version: 1,
        sessions: [favoriteSession],
        exercises: [favoriteExercise],
      },
    });

    expect(readFavorites()).toEqual({
      schemaVersion: 1,
      sessions: [favoriteSession],
      exercises: [favoriteExercise],
    });
    expect(store.has(LEGACY_FAVORITES_STORAGE_KEY)).toBe(false);
    expect(store.has(FAVORITE_SESSIONS_STORAGE_KEY)).toBe(true);
    expect(store.has(FAVORITE_EXERCISES_STORAGE_KEY)).toBe(true);
  });
});
