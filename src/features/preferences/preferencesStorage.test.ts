import { afterEach, describe, expect, it, vi } from 'vitest';

import type { TrainingPreferences } from '../../types/session';
import {
  LEGACY_PREFERENCES_STORAGE_KEY,
  PREFERENCES_STORAGE_KEY,
  readPreferences,
  updatePreferences,
  writePreferences,
} from './preferencesStorage';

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

  return { store };
}

describe('preferencesStorage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('stocke les preferences dans la cle versionnee du plan', () => {
    const { store } = installStorage();
    const preferences: TrainingPreferences = {
      schemaVersion: 1,
      levelChoice: 'Intermédiaire',
      structures: ['Mur'],
      subStructures: ['Bloc'],
      durationMinutes: 40,
    };

    writePreferences(preferences);

    expect(JSON.parse(store.get(PREFERENCES_STORAGE_KEY) ?? '{}')).toEqual(preferences);
    expect(readPreferences()).toEqual(preferences);
  });

  it('migre les anciennes preferences locales', () => {
    const { store } = installStorage({
      [LEGACY_PREFERENCES_STORAGE_KEY]: {
        version: 1,
        levelChoice: 'Avancé',
        structures: ['Hors mur'],
        subStructures: ['Poutre'],
        durationMinutes: 60,
      },
    });

    expect(readPreferences()).toEqual({
      schemaVersion: 1,
      levelChoice: 'Avancé',
      structures: ['Hors mur'],
      subStructures: ['Poutre'],
      durationMinutes: 60,
    });
    expect(store.has(LEGACY_PREFERENCES_STORAGE_KEY)).toBe(false);
    expect(store.has(PREFERENCES_STORAGE_KEY)).toBe(true);
  });

  it('met a jour les preferences en conservant schemaVersion', () => {
    installStorage();

    expect(updatePreferences({ durationMinutes: 50 })).toMatchObject({
      schemaVersion: 1,
      durationMinutes: 50,
    });
  });
});
